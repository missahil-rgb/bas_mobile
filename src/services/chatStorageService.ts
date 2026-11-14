// Breadcrumb: bas_mobile/src/services/chatStorageService.ts
import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Message, Conversation, chatService } from './chatService';

export interface ConversationCacheEntry {
  lastUpdated: string;
  lastMessageTime?: string;
  messages: Message[];
}

export interface ChatStorageFileSchema {
  version: number;
  userId?: string;
  updatedAt: string;
  conversations: Record<string, ConversationCacheEntry>;
}

const CACHE_VERSION = 1;
const MAX_MESSAGES_PER_CHAT = 200; // Keeps file size ultra-compact while providing rich offline history
const ASYNC_STORAGE_FALLBACK_KEY = 'bas_single_file_chat_cache_v1';

class ChatStorageService {
  private inMemoryCache: ChatStorageFileSchema | null = null;
  private currentUserId: string | null = null;
  private isSaving = false;
  private pendingSave = false;
  private isSyncingAll = false;
  private syncQueuePromise: Promise<void> = Promise.resolve();

  /**
   * Determine the single file path on device filesystem.
   * Namespaced by userId so multiple users on the same phone never conflict.
   */
  private getFilePath(): string | null {
    if (Platform.OS === 'web' || !FileSystem.documentDirectory) {
      return null;
    }
    const safeUser = this.currentUserId ? `_${this.currentUserId}` : '';
    return `${FileSystem.documentDirectory}bas_chats_cache${safeUser}.json`;
  }

  /**
   * Initialize or switch active user for the cache.
   */
  public async init(userId?: string): Promise<void> {
    if (userId && this.currentUserId !== userId) {
      this.currentUserId = userId;
      this.inMemoryCache = null;
    }
    await this.ensureLoaded();
  }

  /**
   * Ensure the single file is loaded into memory.
   */
  private async ensureLoaded(): Promise<ChatStorageFileSchema> {
    if (this.inMemoryCache) {
      return this.inMemoryCache;
    }

    const defaultSchema: ChatStorageFileSchema = {
      version: CACHE_VERSION,
      userId: this.currentUserId || undefined,
      updatedAt: new Date().toISOString(),
      conversations: {},
    };

    const filePath = this.getFilePath();

    try {
      if (filePath) {
        const fileInfo = await FileSystem.getInfoAsync(filePath);
        if (fileInfo.exists) {
          const raw = await FileSystem.readAsStringAsync(filePath, {
            encoding: FileSystem.EncodingType.UTF8,
          });
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object' && parsed.conversations) {
            this.inMemoryCache = parsed;
            return this.inMemoryCache!;
          }
        }
      } else {
        // Fallback for Web or environments without documentDirectory
        const key = this.currentUserId
          ? `${ASYNC_STORAGE_FALLBACK_KEY}_${this.currentUserId}`
          : ASYNC_STORAGE_FALLBACK_KEY;
        const raw = await AsyncStorage.getItem(key);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object' && parsed.conversations) {
            this.inMemoryCache = parsed;
            return this.inMemoryCache!;
          }
        }
      }
    } catch (e) {
      console.warn('[ChatStorageService] Error loading cache file, resetting:', e);
    }

    this.inMemoryCache = defaultSchema;
    await this.persistToDisk();
    return this.inMemoryCache;
  }

  /**
   * Persist current in-memory cache to the single consolidated file.
   * Debounced and mutex-protected against race conditions.
   */
  private async persistToDisk(): Promise<void> {
    if (!this.inMemoryCache) return;

    if (this.isSaving) {
      this.pendingSave = true;
      return;
    }

    this.isSaving = true;
    try {
      this.inMemoryCache.updatedAt = new Date().toISOString();
      const jsonStr = JSON.stringify(this.inMemoryCache);
      const filePath = this.getFilePath();

      if (filePath) {
        await FileSystem.writeAsStringAsync(filePath, jsonStr, {
          encoding: FileSystem.EncodingType.UTF8,
        });
      } else {
        const key = this.currentUserId
          ? `${ASYNC_STORAGE_FALLBACK_KEY}_${this.currentUserId}`
          : ASYNC_STORAGE_FALLBACK_KEY;
        await AsyncStorage.setItem(key, jsonStr);
      }
    } catch (e) {
      console.warn('[ChatStorageService] Failed to persist single file chat cache:', e);
    } finally {
      this.isSaving = false;
      if (this.pendingSave) {
        this.pendingSave = false;
        // Schedule pending save
        setTimeout(() => {
          this.persistToDisk();
        }, 100);
      }
    }
  }

  /**
   * Helper: Sort messages chronologically by createdAt timestamp (or sequence).
   */
  public sortMessages(messages: Message[]): Message[] {
    return [...messages].sort((a, b) => {
      const timeA = new Date(a.createdAt).getTime();
      const timeB = new Date(b.createdAt).getTime();
      if (timeA !== timeB) return timeA - timeB;
      return (a.sequence || 0) - (b.sequence || 0);
    });
  }

  /**
   * Helper: Merge and deduplicate messages by ID.
   * Newer messages overwrite older records (preserving edits/deletions).
   */
  public mergeMessages(existing: Message[], incoming: Message[]): Message[] {
    const map = new Map<string, Message>();
    for (const msg of existing) {
      if (msg && msg.id) map.set(msg.id, msg);
    }
    for (const msg of incoming) {
      if (msg && msg.id) map.set(msg.id, msg);
    }
    const combined = Array.from(map.values());
    const sorted = this.sortMessages(combined);
    // Cap at MAX_MESSAGES_PER_CHAT to reduce file size
    if (sorted.length > MAX_MESSAGES_PER_CHAT) {
      return sorted.slice(sorted.length - MAX_MESSAGES_PER_CHAT);
    }
    return sorted;
  }

  /**
   * Get cached messages for a conversation immediately (0ms delay).
   */
  public async getMessages(conversationId: string): Promise<Message[]> {
    const cache = await this.ensureLoaded();
    const entry = cache.conversations[conversationId];
    if (!entry || !Array.isArray(entry.messages)) {
      return [];
    }
    return this.sortMessages(entry.messages);
  }

  /**
   * Get the timestamp of the latest message stored for a conversation.
   */
  public async getLatestMessageTime(conversationId: string): Promise<string | null> {
    const cache = await this.ensureLoaded();
    const entry = cache.conversations[conversationId];
    if (entry && entry.lastMessageTime) {
      return entry.lastMessageTime;
    }
    if (entry && entry.messages && entry.messages.length > 0) {
      const sorted = this.sortMessages(entry.messages);
      const latest = sorted[sorted.length - 1];
      return latest?.createdAt || null;
    }
    return null;
  }

  /**
   * Save or replace messages for a conversation in the single storage file.
   */
  public async saveMessages(conversationId: string, messages: Message[]): Promise<void> {
    const cache = await this.ensureLoaded();
    const sorted = this.sortMessages(messages);
    const capped =
      sorted.length > MAX_MESSAGES_PER_CHAT
        ? sorted.slice(sorted.length - MAX_MESSAGES_PER_CHAT)
        : sorted;

    const latest = capped[capped.length - 1];
    cache.conversations[conversationId] = {
      lastUpdated: new Date().toISOString(),
      lastMessageTime: latest?.createdAt || undefined,
      messages: capped,
    };

    await this.persistToDisk();
  }

  /**
   * Append a single message (sent or received) into local storage.
   */
  public async appendMessage(conversationId: string, message: Message): Promise<void> {
    if (!conversationId || !message || !message.id) return;
    const cache = await this.ensureLoaded();
    const currentEntry = cache.conversations[conversationId] || {
      lastUpdated: new Date().toISOString(),
      messages: [],
    };

    const updatedMessages = this.mergeMessages(currentEntry.messages, [message]);
    const latest = updatedMessages[updatedMessages.length - 1];

    cache.conversations[conversationId] = {
      lastUpdated: new Date().toISOString(),
      lastMessageTime: latest?.createdAt || undefined,
      messages: updatedMessages,
    };

    await this.persistToDisk();
  }

  /**
   * Update fields of an existing message (e.g. edit text or mark deleted).
   */
  public async updateMessage(
    conversationId: string,
    messageId: string,
    patch: Partial<Message>
  ): Promise<void> {
    const cache = await this.ensureLoaded();
    const entry = cache.conversations[conversationId];
    if (!entry || !Array.isArray(entry.messages)) return;

    let modified = false;
    entry.messages = entry.messages.map((m) => {
      if (m.id === messageId) {
        modified = true;
        return { ...m, ...patch };
      }
      return m;
    });

    if (modified) {
      entry.lastUpdated = new Date().toISOString();
      await this.persistToDisk();
    }
  }

  /**
   * Sync a conversation's messages incrementally based on the last message time.
   * If cached messages exist: fetches only messages created >= lastMessageTime.
   * If no cache exists: fetches initial batch (50).
   * Merges and saves back to the single file.
   */
  public async syncConversation(
    apiUrl: string,
    token: string,
    conversationId: string
  ): Promise<Message[]> {
    const cached = await this.getMessages(conversationId);
    const lastTime = await this.getLatestMessageTime(conversationId);

    try {
      let incoming: Message[] = [];
      if (lastTime && cached.length > 0) {
        // Incremental sync between last message time and now
        incoming = await chatService.getHistory(
          apiUrl,
          token,
          conversationId,
          50,
          undefined,
          lastTime
        );
      } else {
        // Initial fetch
        incoming = await chatService.getHistory(
          apiUrl,
          token,
          conversationId,
          50
        );
      }

      if (Array.isArray(incoming) && incoming.length > 0) {
        const merged = this.mergeMessages(cached, incoming);
        await this.saveMessages(conversationId, merged);
        return merged;
      }
    } catch (e: any) {
      // If offline or network error, quietly return cached messages
      if (!e?.message?.includes('429')) {
        console.warn(`[ChatStorageService] Incremental sync error for ${conversationId}:`, e);
      }
    }

    return cached;
  }

  /**
   * Pre-cache / sync all user conversations one by one in the background.
   * Called when opening the chat page to ensure every conversation has its latest
   * messages saved locally in the single file, preventing reloads.
   */
  public async syncAllConversationsOneByOne(
    apiUrl: string,
    token: string,
    conversations: Conversation[]
  ): Promise<void> {
    if (this.isSyncingAll || !conversations || conversations.length === 0) return;
    this.isSyncingAll = true;

    try {
      // Process one by one sequentially with small pause to keep UI completely buttery smooth
      for (const conv of conversations) {
        if (!conv || !conv.id) continue;
        await this.syncConversation(apiUrl, token, conv.id);
        // Small pause between each sync
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
    } catch (e) {
      console.warn('[ChatStorageService] Error during background conversation sync:', e);
    } finally {
      this.isSyncingAll = false;
    }
  }

  /**
   * Reset / clear chat cache (e.g. on logout).
   */
  public async clearCache(): Promise<void> {
    this.inMemoryCache = {
      version: CACHE_VERSION,
      updatedAt: new Date().toISOString(),
      conversations: {},
    };

    const filePath = this.getFilePath();
    try {
      if (filePath) {
        const info = await FileSystem.getInfoAsync(filePath);
        if (info.exists) {
          await FileSystem.deleteAsync(filePath, { idempotent: true });
        }
      } else {
        const key = this.currentUserId
          ? `${ASYNC_STORAGE_FALLBACK_KEY}_${this.currentUserId}`
          : ASYNC_STORAGE_FALLBACK_KEY;
        await AsyncStorage.removeItem(key);
      }
    } catch (e) {
      console.warn('[ChatStorageService] Failed to clear chat cache:', e);
    }
  }
}

export const chatStorageService = new ChatStorageService();

