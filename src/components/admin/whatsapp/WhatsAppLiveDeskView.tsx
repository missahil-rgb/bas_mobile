// Breadcrumb: bas_mobile/src/components/admin/whatsapp/WhatsAppLiveDeskView.tsx

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { useTheme } from '../../../hooks/useTheme';
import { copyTextToClipboard } from '../../../utils/clipboardHelper';
import { hapticFeedback } from '../../../utils/haptics';
import { whatsappChatService, whatsappCompanionService } from './whatsappService';
import { WhatsAppFormattedText } from './WhatsAppFormattedText';
import {
  PendingWhatsAppAttachment,
  WhatsAppAttachmentMenuModal,
  WhatsAppAttachmentPreviewModal,
  WhatsAppDeleteModal,
  WhatsAppEmojiPickerModal,
  WhatsAppForwardModal,
  WhatsAppLightboxModal,
  WhatsAppMessageInfoModal,
} from './WhatsAppChatModals';
import {
  WhatsAppCompanionMessageRow,
  renderWhatsAppStatusTick,
} from './WhatsAppCompanionMessageRow';
import { WhatsAppNewChatModal } from './WhatsAppNewChatModal';
import {
  QUICK_REPLIES,
  WA_COLORS,
  WhatsAppConversationItem,
  WhatsAppLinkedChannelItem,
  WhatsAppLiveChatConversationItem,
  WhatsAppLiveChatMessageItem,
  WhatsAppMessageItem,
  WhatsAppNotificationTemplate,
  formatChatSidebarTimestamp,
  getMessageDateGroup,
  groupCompanionMessages,
} from './whatsappTypes';

export interface WhatsAppLiveDeskViewProps {
  apiUrl: string;
  token: string | null;
  canListConversations: boolean;
  canViewMessages: boolean;
  canSendMessages: boolean;
  canManageDevices: boolean;
  canManageTemplates: boolean;
  linkedChannels: WhatsAppLinkedChannelItem[];
  onRefreshChannels: () => Promise<void>;
  onOpenDevicePairing: () => void;
  onOpenDeliveryLogs: () => void;
  // Shared live state driven by parent Socket.IO listeners
  selectedChannel: string;
  onSelectChannel: (channelId: string) => void;
  conversations: WhatsAppConversationItem[];
  setConversations: React.Dispatch<React.SetStateAction<WhatsAppConversationItem[]>>;
  selectedConv: WhatsAppConversationItem | null;
  setSelectedConv: React.Dispatch<React.SetStateAction<WhatsAppConversationItem | null>>;
  messages: WhatsAppMessageItem[];
  setMessages: React.Dispatch<React.SetStateAction<WhatsAppMessageItem[]>>;
  companionChats: WhatsAppLiveChatConversationItem[];
  setCompanionChats: React.Dispatch<React.SetStateAction<WhatsAppLiveChatConversationItem[]>>;
  selectedCompanionChat: WhatsAppLiveChatConversationItem | null;
  setSelectedCompanionChat: React.Dispatch<React.SetStateAction<WhatsAppLiveChatConversationItem | null>>;
  companionMessages: WhatsAppLiveChatMessageItem[];
  setCompanionMessages: React.Dispatch<React.SetStateAction<WhatsAppLiveChatMessageItem[]>>;
  brokenMediaIds: Set<string>;
  setBrokenMediaIds: React.Dispatch<React.SetStateAction<Set<string>>>;
  onShowToast: (msg: string) => void;
}

const formatFileSize = (bytes?: number) => {
  if (!bytes || Number.isNaN(bytes)) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

export const WhatsAppLiveDeskView: React.FC<WhatsAppLiveDeskViewProps> = ({
  apiUrl,
  token,
  canListConversations,
  canViewMessages,
  canSendMessages,
  canManageDevices,
  canManageTemplates,
  linkedChannels,
  onRefreshChannels,
  onOpenDevicePairing,
  onOpenDeliveryLogs,
  selectedChannel,
  onSelectChannel,
  conversations,
  setConversations,
  selectedConv,
  setSelectedConv,
  messages,
  setMessages,
  companionChats,
  setCompanionChats,
  selectedCompanionChat,
  setSelectedCompanionChat,
  companionMessages,
  setCompanionMessages,
  brokenMediaIds,
  setBrokenMediaIds,
  onShowToast,
}) => {
  const { theme, isDark } = useTheme();
  const [searchTerm, setSearchTerm] = useState('');
  const [loadingList, setLoadingList] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  // Channel selector dropdown modal
  const [showChannelPicker, setShowChannelPicker] = useState(false);

  // New chat / template modal
  const [templates, setTemplates] = useState<WhatsAppNotificationTemplate[]>([]);
  const [showNewChatModal, setShowNewChatModal] = useState(false);
  const [newChatInitialPhone, setNewChatInitialPhone] = useState('');
  const [newChatInitialType, setNewChatInitialType] = useState<'TEMPLATE' | 'TEXT'>('TEMPLATE');

  // Companion in-chat UI state
  const [replyingTo, setReplyingTo] = useState<WhatsAppLiveChatMessageItem | null>(null);
  const [openActionMsgId, setOpenActionMsgId] = useState<string | null>(null);
  const [showStarredOnly, setShowStarredOnly] = useState(false);
  const [showInChatSearch, setShowInChatSearch] = useState(false);
  const [inChatSearchTerm, setInChatSearchTerm] = useState('');
  const [highlightedMsgId, setHighlightedMsgId] = useState<string | null>(null);
  const [retryingMediaIds, setRetryingMediaIds] = useState<Set<string>>(() => new Set());

  // Rich Modals
  const [showEmojiModal, setShowEmojiModal] = useState(false);
  const [showAttachMenu, setShowAttachMenu] = useState(false);
  const [pendingAttachment, setPendingAttachment] = useState<PendingWhatsAppAttachment | null>(null);
  const [attachmentCaption, setAttachmentCaption] = useState('');
  const [sendingAttachment, setSendingAttachment] = useState(false);
  const [lightboxAlbum, setLightboxAlbum] = useState<{
    images: WhatsAppLiveChatMessageItem[];
    currentIndex: number;
  } | null>(null);
  const [forwardingMsg, setForwardingMsg] = useState<WhatsAppLiveChatMessageItem | null>(null);
  const [forwardingBusy, setForwardingBusy] = useState(false);
  const [infoMsg, setInfoMsg] = useState<WhatsAppLiveChatMessageItem | null>(null);
  const [deletingMsg, setDeletingMsg] = useState<WhatsAppLiveChatMessageItem | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  const flatListRef = useRef<FlatList<any>>(null);

  const loadConversations = useCallback(async () => {
    if (!apiUrl || !token || !canListConversations) return;
    try {
      setLoadingList(true);
      const list = await whatsappChatService.getConversations(apiUrl, token, {
        search: searchTerm.trim(),
      });
      setConversations(list);
    } catch {
      // handled gracefully
    } finally {
      setLoadingList(false);
    }
  }, [apiUrl, token, canListConversations, searchTerm]);

  const loadTemplates = useCallback(async () => {
    if (!apiUrl || !token || !canViewMessages) return;
    try {
      const list = await whatsappChatService.getTemplates(apiUrl, token);
      setTemplates(list);
    } catch {
      // optional
    }
  }, [apiUrl, token, canViewMessages]);

  const loadCompanionChats = useCallback(
    async (instanceId: string) => {
      if (!apiUrl || !token || instanceId === 'official') return;
      try {
        setLoadingList(true);
        const list = await whatsappCompanionService.getRecentChats(apiUrl, token, instanceId);
        setCompanionChats(list);
      } catch {
        // silent
      } finally {
        setLoadingList(false);
      }
    },
    [apiUrl, token]
  );

  useEffect(() => {
    loadTemplates();
  }, [loadTemplates]);

  useEffect(() => {
    if (selectedChannel === 'official') {
      const t = setTimeout(() => {
        loadConversations();
      }, 220);
      return () => clearTimeout(t);
    } else {
      loadCompanionChats(selectedChannel);
    }
  }, [selectedChannel, searchTerm, loadConversations, loadCompanionChats]);

  // Android Hardware Back button exits active thread cleanly
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (selectedConv) {
        setSelectedConv(null);
        return true;
      }
      if (selectedCompanionChat) {
        setSelectedCompanionChat(null);
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [selectedConv, selectedCompanionChat]);

  const handleRefreshList = async () => {
    setRefreshing(true);
    try {
      await onRefreshChannels();
      if (selectedChannel === 'official') {
        await loadConversations();
      } else {
        await loadCompanionChats(selectedChannel);
      }
    } finally {
      setRefreshing(false);
    }
  };

  // Select Official Conversation
  const handleSelectOfficialConv = async (conv: WhatsAppConversationItem) => {
    if (!canViewMessages) {
      setErrorBanner('Missing view_whatsapp_messages permission to open thread history.');
      return;
    }
    hapticFeedback.selection();
    setSelectedConv(conv);
    setSelectedCompanionChat(null);
    setErrorBanner(null);
    setNextCursor(null);
    setLoadingMessages(true);
    try {
      const res = await whatsappChatService.getMessages(apiUrl, token, conv.id, { limit: 35 });
      setMessages(res.messages);
      setNextCursor(res.nextCursor);
      if (conv.unreadCount > 0) {
        setConversations((prev) =>
          prev.map((c) => (c.id === conv.id ? { ...c, unreadCount: 0 } : c))
        );
        whatsappChatService.markAsRead(apiUrl, token, conv.id).catch(() => {});
      }
    } catch (err: any) {
      setErrorBanner(err?.message || 'Failed to load message history');
    } finally {
      setLoadingMessages(false);
    }
  };

  const handleLoadOlderOfficial = async () => {
    if (!selectedConv || !nextCursor || loadingOlder) return;
    setLoadingOlder(true);
    try {
      const res = await whatsappChatService.getMessages(apiUrl, token, selectedConv.id, {
        cursor: nextCursor,
        limit: 35,
      });
      setMessages((prev) => [...res.messages, ...prev]);
      setNextCursor(res.nextCursor);
    } catch {
      onShowToast('Failed to load older messages');
    } finally {
      setLoadingOlder(false);
    }
  };

  // Select Companion Chat
  const handleSelectCompanionChat = async (chat: WhatsAppLiveChatConversationItem) => {
    hapticFeedback.selection();
    setSelectedCompanionChat(chat);
    setSelectedConv(null);
    setErrorBanner(null);
    setReplyingTo(null);
    setOpenActionMsgId(null);
    setShowStarredOnly(false);
    setShowInChatSearch(false);
    setInChatSearchTerm('');

    if (chat.unreadCount > 0) {
      setCompanionChats((prev) =>
        prev.map((c) => (c.remoteJid === chat.remoteJid ? { ...c, unreadCount: 0 } : c))
      );
      whatsappCompanionService.markAsRead(apiUrl, token, selectedChannel, chat.remoteJid).catch(() => {});
    }

    setLoadingMessages(true);
    try {
      const msgs = await whatsappCompanionService.getChatMessages(
        apiUrl,
        token,
        selectedChannel,
        chat.remoteJid
      );
      setCompanionMessages(msgs);
    } catch (err: any) {
      setErrorBanner(err?.message || 'Failed to load companion messages');
    } finally {
      setLoadingMessages(false);
    }
  };

  // Send Text Message (Official or Companion)
  const handleSendMessage = async (overrideText?: string) => {
    const text = (overrideText !== undefined ? overrideText : inputText).trim();
    if (!text || sending) return;

    if (selectedChannel !== 'official') {
      if (!selectedCompanionChat) return;
      setSending(true);
      setErrorBanner(null);
      try {
        const sent = await whatsappCompanionService.sendLiveMessage(apiUrl, token, {
          instanceId: selectedChannel,
          remoteJid: selectedCompanionChat.remoteJid,
          text,
          quotedMessageId: replyingTo?.id,
        });
        if (overrideText === undefined) setInputText('');
        setReplyingTo(null);
        setCompanionMessages((prev) =>
          prev.some((m) => m.id === sent.id) ? prev : [...prev, sent]
        );
        hapticFeedback.selection();
        setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 80);
      } catch (err: any) {
        setErrorBanner(err?.message || 'Failed to dispatch companion message.');
      } finally {
        setSending(false);
      }
      return;
    }

    if (!selectedConv) return;
    setSending(true);
    setErrorBanner(null);
    try {
      const newMsg = await whatsappChatService.sendMessage(apiUrl, token, selectedConv.id, text);
      if (overrideText === undefined) setInputText('');
      setMessages((prev) =>
        prev.some((m) => m.id === newMsg.id) ? prev : [...prev, newMsg]
      );
      hapticFeedback.selection();
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 80);
    } catch (err: any) {
      setErrorBanner(err?.message || 'Failed to send WhatsApp message.');
    } finally {
      setSending(false);
    }
  };

  // Pickers & Attachment Sending
  const handlePickMedia = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      onShowToast('Photo library permission required');
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images', 'videos'],
      quality: 0.85,
    });
    if (res.canceled || !res.assets?.length) return;
    const asset = res.assets[0];
    const isImage = asset.type !== 'video';
    setPendingAttachment({
      uri: asset.uri,
      name: asset.fileName || `media_${Date.now()}.${isImage ? 'jpg' : 'mp4'}`,
      type: asset.mimeType || (isImage ? 'image/jpeg' : 'video/mp4'),
      sizeStr: formatFileSize(asset.fileSize),
      isImage,
    });
    setAttachmentCaption('');
  };

  const handlePickDocument = async () => {
    const res = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true });
    if (res.canceled || !res.assets?.length) return;
    const asset = res.assets[0];
    const mime = asset.mimeType || 'application/octet-stream';
    setPendingAttachment({
      uri: asset.uri,
      name: asset.name || 'document',
      type: mime,
      sizeStr: formatFileSize(asset.size),
      isImage: mime.startsWith('image/'),
    });
    setAttachmentCaption('');
  };

  const handleSendAttachment = async () => {
    if (!pendingAttachment || !selectedCompanionChat || selectedChannel === 'official') return;
    try {
      setSendingAttachment(true);
      const sent = await whatsappCompanionService.sendLiveMedia(apiUrl, token, {
        instanceId: selectedChannel,
        remoteJid: selectedCompanionChat.remoteJid,
        file: {
          uri: pendingAttachment.uri,
          name: pendingAttachment.name,
          type: pendingAttachment.type,
        },
        caption: attachmentCaption.trim(),
        quotedMessageId: replyingTo?.id,
      });
      setCompanionMessages((prev) =>
        prev.some((m) => m.id === sent.id) ? prev : [...prev, sent]
      );
      setPendingAttachment(null);
      setAttachmentCaption('');
      setReplyingTo(null);
      hapticFeedback.success();
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
    } catch (err: any) {
      setErrorBanner(err?.message || 'Failed to upload attachment.');
    } finally {
      setSendingAttachment(false);
    }
  };

  // Message actions
  const handleReactMessage = async (msg: WhatsAppLiveChatMessageItem, emoji: string) => {
    setOpenActionMsgId(null);
    if (!canSendMessages || selectedChannel === 'official') return;
    try {
      const updated = await whatsappCompanionService.reactMessage(apiUrl, token, {
        instanceId: selectedChannel,
        remoteJid: msg.remoteJid,
        messageId: msg.id,
        emoji,
      });
      if (updated) {
        setCompanionMessages((prev) =>
          prev.map((m) => (m.id === updated.id ? { ...m, reactions: updated.reactions } : m))
        );
      }
    } catch (err: any) {
      setErrorBanner(err?.message || 'Failed to react');
    }
  };

  const handleCopyMessage = async (msg: WhatsAppLiveChatMessageItem) => {
    setOpenActionMsgId(null);
    if (!msg.text) return;
    await copyTextToClipboard(msg.text);
    onShowToast('Message copied to clipboard');
  };

  const handleConfirmForward = async (targetRemoteJid: string) => {
    if (!forwardingMsg || forwardingBusy || selectedChannel === 'official') return;
    setForwardingBusy(true);
    try {
      await whatsappCompanionService.forwardMessage(apiUrl, token, {
        instanceId: selectedChannel,
        fromRemoteJid: forwardingMsg.remoteJid,
        messageId: forwardingMsg.id,
        targetRemoteJid,
      });
      setForwardingMsg(null);
      onShowToast('Message forwarded');
      hapticFeedback.success();
    } catch (err: any) {
      setErrorBanner(err?.message || 'Failed to forward message');
    } finally {
      setForwardingBusy(false);
    }
  };

  const handleToggleStar = async (msg: WhatsAppLiveChatMessageItem) => {
    setOpenActionMsgId(null);
    if (selectedChannel === 'official') return;
    try {
      const nextStar = !msg.isStarred;
      await whatsappCompanionService.starMessage(apiUrl, token, {
        instanceId: selectedChannel,
        remoteJid: msg.remoteJid,
        messageId: msg.id,
        starred: nextStar,
      });
      setCompanionMessages((prev) =>
        prev.map((m) => (m.id === msg.id ? { ...m, isStarred: nextStar } : m))
      );
      onShowToast(nextStar ? 'Message starred' : 'Removed from starred');
    } catch (err: any) {
      setErrorBanner(err?.message || 'Failed to update star');
    }
  };

  const handleConfirmDelete = async (forEveryone: boolean) => {
    if (!deletingMsg || deletingBusy || selectedChannel === 'official') return;
    setDeletingBusy(true);
    try {
      await whatsappCompanionService.deleteMessage(apiUrl, token, {
        instanceId: selectedChannel,
        remoteJid: deletingMsg.remoteJid,
        messageId: deletingMsg.id,
        forEveryone,
      });
      if (!forEveryone) {
        setCompanionMessages((prev) => prev.filter((m) => m.id !== deletingMsg.id));
      }
      setDeletingMsg(null);
      onShowToast(forEveryone ? 'Message deleted for everyone' : 'Message removed');
    } catch (err: any) {
      setErrorBanner(err?.message || 'Failed to delete message');
    } finally {
      setDeletingBusy(false);
    }
  };

  const handleRetryMedia = async (msgId: string) => {
    if (selectedChannel === 'official' || retryingMediaIds.has(msgId)) return;
    setRetryingMediaIds((prev) => new Set(prev).add(msgId));
    try {
      const res = await whatsappCompanionService.retryMediaDownload(
        apiUrl,
        token,
        selectedChannel,
        msgId
      );
      if (res?.downloaded && res.mediaUrl) {
        const freshUrl = `${res.mediaUrl}?t=${Date.now()}`;
        setBrokenMediaIds((prev) => {
          const next = new Set(prev);
          next.delete(msgId);
          return next;
        });
        setCompanionMessages((prev) =>
          prev.map((m) => (m.id === msgId ? { ...m, mediaUrl: freshUrl } : m))
        );
        setLightboxAlbum((prev) =>
          prev
            ? {
                ...prev,
                images: prev.images.map((im) =>
                  im.id === msgId ? { ...im, mediaUrl: freshUrl } : im
                ),
              }
            : null
        );
      } else {
        onShowToast('Media unavailable on WhatsApp CDN');
      }
    } catch {
      onShowToast('Failed to load media from phone');
    } finally {
      setRetryingMediaIds((prev) => {
        const next = new Set(prev);
        next.delete(msgId);
        return next;
      });
    }
  };

  // Derived Official 24h Window
  const windowStatus = useMemo(() => {
    if (!selectedConv?.windowExpiresAt) return { active: false, remaining: 'Closed' };
    const diff = new Date(selectedConv.windowExpiresAt).getTime() - Date.now();
    if (diff <= 0) return { active: false, remaining: 'Session Closed' };
    const hrs = Math.floor(diff / (1000 * 60 * 60));
    const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    return { active: true, remaining: `${hrs}h ${mins}m` };
  }, [selectedConv, messages.length]);

  const filteredCompanionChats = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return companionChats;
    return companionChats.filter(
      (c) =>
        (c.name || '').toLowerCase().includes(q) ||
        (c.phoneNumber || '').toLowerCase().includes(q) ||
        (c.lastMessage?.text || '').toLowerCase().includes(q)
    );
  }, [companionChats, searchTerm]);

  const companionFeedItems = useMemo(() => {
    let raw = companionMessages;
    if (showStarredOnly) {
      raw = raw.filter((m) => m.isStarred && !m.isDeleted);
    }
    if (inChatSearchTerm.trim()) {
      const q = inChatSearchTerm.trim().toLowerCase();
      raw = raw.filter((m) =>
        (m.text || m.fileName || '').toLowerCase().includes(q)
      );
    }
    return groupCompanionMessages(raw);
  }, [companionMessages, showStarredOnly, inChatSearchTerm]);

  const activeChannelObj = useMemo(
    () => linkedChannels.find((c) => c.instanceId === selectedChannel) || null,
    [linkedChannels, selectedChannel]
  );

  // =================================================================
  // ACTIVE CHAT THREAD SCREEN (Official OR Companion)
  // =================================================================
  if (selectedChannel === 'official' && selectedConv) {
    return (
      <KeyboardAvoidingView
        style={{ flex: 1, backgroundColor: isDark ? WA_COLORS.canvasDark : WA_COLORS.canvasLight }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        {/* Chat Header */}
        <View
          style={[
            styles.chatHeader,
            {
              backgroundColor: isDark ? WA_COLORS.chromeDark : WA_COLORS.chromeLight,
              borderBottomColor: theme.border,
            },
          ]}
        >
          <TouchableOpacity onPress={() => setSelectedConv(null)} style={styles.backBtn}>
            <Feather name="chevron-left" size={22} color={theme.text} />
          </TouchableOpacity>
          <View style={[styles.chatAvatar, { backgroundColor: WA_COLORS.emerald }]}>
            <Text style={styles.chatAvatarText}>
              {(selectedConv.profileName || selectedConv.waId).slice(0, 2).toUpperCase()}
            </Text>
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={[styles.chatName, { color: theme.text }]} numberOfLines={1}>
              {selectedConv.profileName || `+${selectedConv.waId}`}
            </Text>
            <Text style={[styles.chatSub, { color: theme.textSecondary }]} numberOfLines={1}>
              +{selectedConv.waId}
              {selectedConv.client?.companyName ? ` • ${selectedConv.client.companyName}` : ''}
            </Text>
          </View>

          {windowStatus.active ? (
            <View style={styles.windowActivePill}>
              <Feather name="clock" size={11} color="#065f46" />
              <Text style={styles.windowActiveText}>24h: {windowStatus.remaining}</Text>
            </View>
          ) : (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <View style={styles.windowClosedPill}>
                <Text style={styles.windowClosedText}>Closed</Text>
              </View>
              {canSendMessages && (
                <TouchableOpacity
                  onPress={() => {
                    setNewChatInitialPhone(selectedConv.waId);
                    setNewChatInitialType('TEMPLATE');
                    setShowNewChatModal(true);
                  }}
                  style={styles.sendTplPill}
                >
                  <Text style={styles.sendTplText}>Template</Text>
                </TouchableOpacity>
              )}
            </View>
          )}
        </View>

        {errorBanner && (
          <View style={styles.errorBanner}>
            <Text style={styles.errorBannerText}>{errorBanner}</Text>
            <TouchableOpacity onPress={() => setErrorBanner(null)}>
              <Feather name="x" size={15} color="#b91c1c" />
            </TouchableOpacity>
          </View>
        )}

        {/* Messages */}
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.msgListContent}
          ListHeaderComponent={
            nextCursor ? (
              <TouchableOpacity
                onPress={handleLoadOlderOfficial}
                disabled={loadingOlder}
                style={styles.loadOlderBtn}
              >
                {loadingOlder ? (
                  <ActivityIndicator size="small" color={WA_COLORS.emerald} />
                ) : (
                  <Text style={styles.loadOlderText}>Load older messages</Text>
                )}
              </TouchableOpacity>
            ) : undefined
          }
          ListEmptyComponent={
            loadingMessages ? (
              <ActivityIndicator style={{ marginTop: 40 }} color={WA_COLORS.emerald} />
            ) : (
              <Text style={[styles.emptyMsgText, { color: theme.textMuted }]}>
                No messages yet. Send a message below.
              </Text>
            )
          }
          renderItem={({ item, index }) => {
            const dateLabel = getMessageDateGroup(item.createdAt);
            const showDate =
              index === 0 ||
              dateLabel !== getMessageDateGroup(messages[index - 1].createdAt);
            const isOut = item.direction === 'OUTBOUND';
            const bubbleBg = isOut
              ? isDark
                ? WA_COLORS.outgoingBubbleDark
                : WA_COLORS.outgoingBubbleLight
              : isDark
                ? WA_COLORS.incomingBubbleDark
                : WA_COLORS.incomingBubbleLight;
            const textColor = isDark ? '#e9edef' : '#111b21';
            const metaColor = isDark ? 'rgba(233,237,239,0.65)' : '#667781';

            return (
              <View>
                {showDate && (
                  <View style={styles.datePillWrap}>
                    <View
                      style={[
                        styles.datePill,
                        { backgroundColor: isDark ? '#182229' : '#ffffff' },
                      ]}
                    >
                      <Text style={[styles.datePillText, { color: metaColor }]}>{dateLabel}</Text>
                    </View>
                  </View>
                )}
                <View style={{ alignItems: isOut ? 'flex-end' : 'flex-start', marginVertical: 2.5 }}>
                  <View style={[styles.officialBubble, { backgroundColor: bubbleBg }]}>
                    {item.messageType === 'TEMPLATE' && (
                      <View style={styles.templateTagRow}>
                        <Feather name="zap" size={11} color={WA_COLORS.emerald} />
                        <Text style={styles.templateTagText}>Template Notification</Text>
                      </View>
                    )}
                    <WhatsAppFormattedText
                      text={item.body}
                      style={[styles.officialBody, { color: textColor }]}
                      linkColor={isDark ? '#38bdf8' : '#0284c7'}
                    />
                    <View style={styles.officialFooter}>
                      {isOut && item.senderUser?.username ? (
                        <Text style={styles.senderByText}>by {item.senderUser.username}</Text>
                      ) : null}
                      <Text style={[styles.officialTime, { color: metaColor }]}>
                        {new Date(item.createdAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </Text>
                      {isOut && renderWhatsAppStatusTick(item.status, false, metaColor)}
                    </View>
                  </View>
                </View>
              </View>
            );
          }}
        />

        {/* Quick Replies + Composer */}
        {canSendMessages ? (
          <>
            <View
              style={[
                styles.quickRepliesBar,
                {
                  backgroundColor: isDark ? '#182229' : 'rgba(255,255,255,0.9)',
                  borderTopColor: theme.border,
                },
              ]}
            >
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 6, alignItems: 'center', paddingHorizontal: 10 }}
              >
                <Text style={[styles.quickRepliesLabel, { color: theme.textMuted }]}>Quick:</Text>
                {QUICK_REPLIES.map((qr, idx) => (
                  <TouchableOpacity
                    key={idx}
                    disabled={!windowStatus.active}
                    onPress={() => handleSendMessage(qr)}
                    style={[
                      styles.quickReplyChip,
                      {
                        backgroundColor: theme.surface,
                        borderColor: theme.border,
                        opacity: windowStatus.active ? 1 : 0.45,
                      },
                    ]}
                  >
                    <Text style={[styles.quickReplyText, { color: theme.text }]} numberOfLines={1}>
                      {qr.length > 34 ? `${qr.slice(0, 34)}...` : qr}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            <View
              style={[
                styles.composerBar,
                {
                  backgroundColor: isDark ? WA_COLORS.chromeDark : WA_COLORS.chromeLight,
                  borderTopColor: theme.border,
                },
              ]}
            >
              <TextInput
                style={[
                  styles.composerInput,
                  {
                    backgroundColor: theme.surface,
                    borderColor: theme.border,
                    color: theme.text,
                    opacity: windowStatus.active ? 1 : 0.6,
                  },
                ]}
                placeholder={
                  windowStatus.active
                    ? 'Type a message...'
                    : '24h window closed. Send an approved template.'
                }
                placeholderTextColor={theme.textMuted}
                value={inputText}
                onChangeText={setInputText}
                editable={windowStatus.active && !sending}
                multiline
              />
              <TouchableOpacity
                disabled={!inputText.trim() || !windowStatus.active || sending}
                onPress={() => handleSendMessage()}
                style={[
                  styles.sendBtn,
                  {
                    backgroundColor: WA_COLORS.emerald,
                    opacity: !inputText.trim() || !windowStatus.active || sending ? 0.45 : 1,
                  },
                ]}
              >
                {sending ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Feather name="send" size={16} color="#ffffff" />
                )}
              </TouchableOpacity>
            </View>
          </>
        ) : (
          <View
            style={[
              styles.readOnlyBar,
              { backgroundColor: isDark ? WA_COLORS.chromeDark : WA_COLORS.chromeLight },
            ]}
          >
            <Text style={[styles.readOnlyText, { color: theme.textSecondary }]}>
              Read-only access (missing send_whatsapp_message permission)
            </Text>
          </View>
        )}

        <WhatsAppNewChatModal
          visible={showNewChatModal}
          apiUrl={apiUrl}
          token={token}
          templates={templates}
          canManageTemplates={canManageTemplates}
          initialPhone={newChatInitialPhone}
          initialType={newChatInitialType}
          onClose={() => setShowNewChatModal(false)}
          onTemplatesReloaded={loadTemplates}
          onConversationStarted={({ conversation, message }) => {
            setConversations((prev) => {
              const rest = prev.filter((c) => c.id !== conversation.id);
              return [{ ...conversation, unreadCount: 0 }, ...rest];
            });
            if (selectedConv?.id === conversation.id) {
              setMessages((prev) => [...prev, message]);
            } else {
              handleSelectOfficialConv(conversation);
            }
          }}
        />
      </KeyboardAvoidingView>
    );
  }

  if (selectedChannel !== 'official' && selectedCompanionChat) {
    const isSelf = Boolean(
      selectedCompanionChat.isSelf ||
        selectedCompanionChat.name?.includes('You (Message Yourself)')
    );
    const isGroup = Boolean(
      selectedCompanionChat.isGroup ||
        selectedCompanionChat.phoneNumber === 'Group Chat'
    );
    const headerTitle = isSelf
      ? 'You (Message Yourself)'
      : isGroup
        ? selectedCompanionChat.name || 'WhatsApp Group'
        : selectedCompanionChat.name || selectedCompanionChat.phoneNumber;
    const starredCount = companionMessages.filter((m) => m.isStarred && !m.isDeleted).length;

    return (
      <KeyboardAvoidingView
        style={{ flex: 1, backgroundColor: isDark ? WA_COLORS.canvasDark : WA_COLORS.canvasLight }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        {/* Companion Header */}
        <View
          style={[
            styles.chatHeader,
            {
              backgroundColor: isDark ? WA_COLORS.chromeDark : WA_COLORS.chromeLight,
              borderBottomColor: theme.border,
            },
          ]}
        >
          <TouchableOpacity onPress={() => setSelectedCompanionChat(null)} style={styles.backBtn}>
            <Feather name="chevron-left" size={22} color={theme.text} />
          </TouchableOpacity>
          <View
            style={[
              styles.chatAvatar,
              { backgroundColor: isSelf ? '#f59e0b' : isGroup ? '#6366f1' : WA_COLORS.emerald },
            ]}
          >
            <Text style={styles.chatAvatarText}>
              {isSelf ? '⭐' : isGroup ? '👥' : headerTitle.charAt(0).toUpperCase()}
            </Text>
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={[styles.chatName, { color: theme.text }]} numberOfLines={1}>
              {headerTitle}
            </Text>
            <Text style={[styles.chatSub, { color: theme.textSecondary }]} numberOfLines={1}>
              {isSelf ? 'Staff Personal Notes' : isGroup ? 'Group Conversation' : selectedCompanionChat.phoneNumber} • Live
            </Text>
          </View>

          <TouchableOpacity
            onPress={() => setShowStarredOnly((p) => !p)}
            style={[
              styles.headerIconBtn,
              showStarredOnly && { backgroundColor: '#fef3c7' },
            ]}
          >
            <Feather
              name="star"
              size={16}
              color={showStarredOnly || starredCount > 0 ? '#eab308' : theme.textSecondary}
            />
            {starredCount > 0 && (
              <Text style={[styles.starredCountText, { color: theme.text }]}>{starredCount}</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => {
              setShowInChatSearch((p) => {
                if (p) setInChatSearchTerm('');
                return !p;
              });
            }}
            style={[
              styles.headerIconBtn,
              showInChatSearch && { backgroundColor: 'rgba(16,185,129,0.18)' },
            ]}
          >
            <Feather
              name="search"
              size={16}
              color={showInChatSearch ? WA_COLORS.emerald : theme.textSecondary}
            />
          </TouchableOpacity>
        </View>

        {/* In-chat Search / Starred Bar */}
        {(showInChatSearch || showStarredOnly) && (
          <View
            style={[
              styles.inChatSearchBar,
              { backgroundColor: theme.surface, borderBottomColor: theme.border },
            ]}
          >
            {showStarredOnly && (
              <TouchableOpacity
                onPress={() => setShowStarredOnly(false)}
                style={styles.starredFilterPill}
              >
                <Feather name="star" size={11} color="#d97706" />
                <Text style={styles.starredFilterText}>Starred</Text>
                <Feather name="x" size={12} color="#d97706" />
              </TouchableOpacity>
            )}
            {showInChatSearch && (
              <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <TextInput
                  style={[styles.inChatSearchInput, { color: theme.text }]}
                  placeholder="Search inside chat..."
                  placeholderTextColor={theme.textMuted}
                  value={inChatSearchTerm}
                  onChangeText={setInChatSearchTerm}
                  autoFocus
                />
                {inChatSearchTerm ? (
                  <TouchableOpacity onPress={() => setInChatSearchTerm('')}>
                    <Feather name="x" size={14} color={theme.textMuted} />
                  </TouchableOpacity>
                ) : null}
              </View>
            )}
          </View>
        )}

        {errorBanner && (
          <View style={styles.errorBanner}>
            <Text style={styles.errorBannerText}>{errorBanner}</Text>
            <TouchableOpacity onPress={() => setErrorBanner(null)}>
              <Feather name="x" size={15} color="#b91c1c" />
            </TouchableOpacity>
          </View>
        )}

        {/* Companion Message List */}
        <FlatList
          ref={flatListRef}
          data={companionFeedItems}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.msgListContent}
          ListEmptyComponent={
            loadingMessages ? (
              <ActivityIndicator style={{ marginTop: 40 }} color={WA_COLORS.emerald} />
            ) : (
              <Text style={[styles.emptyMsgText, { color: theme.textMuted }]}>
                {showStarredOnly
                  ? 'No starred messages in this chat.'
                  : inChatSearchTerm
                    ? 'No matching messages.'
                    : 'No live messages cached yet.'}
              </Text>
            )
          }
          renderItem={({ item, index }) => {
            const dateLabel = getMessageDateGroup(item.timestamp);
            const showDate =
              index === 0 ||
              dateLabel !== getMessageDateGroup(companionFeedItems[index - 1].timestamp);
            const primaryMsg = item.messages[0];
            return (
              <View>
                {showDate && (
                  <View style={styles.datePillWrap}>
                    <View
                      style={[
                        styles.datePill,
                        { backgroundColor: isDark ? '#182229' : '#ffffff' },
                      ]}
                    >
                      <Text style={[styles.datePillText, { color: theme.textSecondary }]}>
                        {dateLabel}
                      </Text>
                    </View>
                  </View>
                )}
                <WhatsAppCompanionMessageRow
                  group={item}
                  apiUrl={apiUrl}
                  isGroupChat={isGroup}
                  isHighlighted={highlightedMsgId === primaryMsg.id}
                  brokenMediaIds={brokenMediaIds}
                  retryingMediaIds={retryingMediaIds}
                  searchQuery={inChatSearchTerm}
                  canSendMessages={canSendMessages}
                  isActionOpen={openActionMsgId === primaryMsg.id}
                  onToggleActions={(msg) =>
                    setOpenActionMsgId((cur) => (cur === msg.id ? null : msg.id))
                  }
                  onMediaError={(id) => setBrokenMediaIds((p) => new Set(p).add(id))}
                  onRetryMedia={handleRetryMedia}
                  onOpenLightbox={(imgs, startIndex) =>
                    setLightboxAlbum({ images: imgs, currentIndex: startIndex })
                  }
                  onReply={(msg) => {
                    setOpenActionMsgId(null);
                    setReplyingTo(msg);
                  }}
                  onReact={handleReactMessage}
                  onCopy={handleCopyMessage}
                  onForward={(msg) => {
                    setOpenActionMsgId(null);
                    setForwardingMsg(msg);
                  }}
                  onToggleStar={handleToggleStar}
                  onShowInfo={(msg) => {
                    setOpenActionMsgId(null);
                    setInfoMsg(msg);
                  }}
                  onRequestDelete={(msg) => {
                    setOpenActionMsgId(null);
                    setDeletingMsg(msg);
                  }}
                  onJumpToMessage={(targetId) => {
                    const idx = companionFeedItems.findIndex((g) =>
                      g.messages.some((m) => m.id === targetId)
                    );
                    if (idx >= 0) {
                      flatListRef.current?.scrollToIndex({ index: idx, animated: true });
                      setHighlightedMsgId(companionFeedItems[idx].messages[0].id);
                      setTimeout(() => setHighlightedMsgId(null), 1500);
                    } else {
                      onShowToast('Original message not in current view');
                    }
                  }}
                />
              </View>
            );
          }}
        />

        {/* Reply Preview Bar */}
        {replyingTo && (
          <View
            style={[
              styles.replyPreviewBar,
              {
                backgroundColor: isDark ? WA_COLORS.chromeDark : WA_COLORS.chromeLight,
                borderTopColor: theme.border,
              },
            ]}
          >
            <View
              style={[
                styles.replyInner,
                { backgroundColor: theme.surface, borderLeftColor: WA_COLORS.emerald },
              ]}
            >
              <Text style={styles.replyToAuthor}>
                Replying to{' '}
                {replyingTo.fromMe
                  ? 'yourself'
                  : replyingTo.participantName || replyingTo.senderName || replyingTo.senderPhone}
              </Text>
              <Text style={[styles.replyToText, { color: theme.textSecondary }]} numberOfLines={1}>
                {replyingTo.text || `[${replyingTo.mediaType || 'Media'}]`}
              </Text>
            </View>
            <TouchableOpacity onPress={() => setReplyingTo(null)} style={{ padding: 6 }}>
              <Feather name="x" size={16} color={theme.textSecondary} />
            </TouchableOpacity>
          </View>
        )}

        {/* Composer */}
        {canSendMessages ? (
          <View
            style={[
              styles.composerBar,
              {
                backgroundColor: isDark ? WA_COLORS.chromeDark : WA_COLORS.chromeLight,
                borderTopColor: theme.border,
              },
            ]}
          >
            <TouchableOpacity onPress={() => setShowEmojiModal(true)} style={styles.composerIconBtn}>
              <Feather name="smile" size={20} color={theme.textSecondary} />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setShowAttachMenu(true)} style={styles.composerIconBtn}>
              <Feather name="paperclip" size={19} color={theme.textSecondary} />
            </TouchableOpacity>
            <TextInput
              style={[
                styles.composerInput,
                { backgroundColor: theme.surface, borderColor: theme.border, color: theme.text },
              ]}
              placeholder="Message via staff WhatsApp..."
              placeholderTextColor={theme.textMuted}
              value={inputText}
              onChangeText={setInputText}
              editable={!sending}
              multiline
            />
            <TouchableOpacity
              disabled={!inputText.trim() || sending}
              onPress={() => handleSendMessage()}
              style={[
                styles.sendBtn,
                {
                  backgroundColor: WA_COLORS.emerald,
                  opacity: !inputText.trim() || sending ? 0.45 : 1,
                },
              ]}
            >
              {sending ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Feather name="send" size={16} color="#ffffff" />
              )}
            </TouchableOpacity>
          </View>
        ) : (
          <View style={[styles.readOnlyBar, { backgroundColor: theme.card }]}>
            <Text style={[styles.readOnlyText, { color: theme.textSecondary }]}>
              Read-only live mirror (missing send_whatsapp_message permission)
            </Text>
          </View>
        )}

        {/* Rich Companion Modals */}
        <WhatsAppEmojiPickerModal
          visible={showEmojiModal}
          onSelect={(em) => setInputText((prev) => prev + em)}
          onClose={() => setShowEmojiModal(false)}
        />
        <WhatsAppAttachmentMenuModal
          visible={showAttachMenu}
          onPickMedia={handlePickMedia}
          onPickDocument={handlePickDocument}
          onClose={() => setShowAttachMenu(false)}
        />
        <WhatsAppAttachmentPreviewModal
          attachment={pendingAttachment}
          caption={attachmentCaption}
          sending={sendingAttachment}
          onChangeCaption={setAttachmentCaption}
          onSend={handleSendAttachment}
          onClose={() => setPendingAttachment(null)}
        />
        <WhatsAppLightboxModal
          album={lightboxAlbum}
          apiUrl={apiUrl}
          retryingIds={retryingMediaIds}
          onChangeIndex={(idx) =>
            setLightboxAlbum((prev) => (prev ? { ...prev, currentIndex: idx } : null))
          }
          onRetryMedia={handleRetryMedia}
          onClose={() => setLightboxAlbum(null)}
        />
        <WhatsAppForwardModal
          message={forwardingMsg}
          chats={companionChats}
          forwarding={forwardingBusy}
          onForward={handleConfirmForward}
          onClose={() => setForwardingMsg(null)}
        />
        <WhatsAppMessageInfoModal
          message={infoMsg}
          chatTitle={headerTitle}
          onClose={() => setInfoMsg(null)}
        />
        <WhatsAppDeleteModal
          message={deletingMsg}
          deleting={deletingBusy}
          onDelete={handleConfirmDelete}
          onClose={() => setDeletingMsg(null)}
        />
      </KeyboardAvoidingView>
    );
  }

  // =================================================================
  // SIDEBAR / CONVERSATION INBOX LIST SCREEN
  // =================================================================
  const activeChannelLabel =
    selectedChannel === 'official'
      ? 'Official Meta Cloud API (Default)'
      : `${activeChannelObj?.label || 'Linked Device'} (${activeChannelObj?.status || 'SYNC'})`;

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      {/* Top Toolbar & Actions */}
      <View
        style={[
          styles.inboxTopBar,
          { backgroundColor: theme.surface, borderBottomColor: theme.border },
        ]}
      >
        <View style={styles.inboxTitleRow}>
          <View style={styles.inboxBrand}>
            <View style={[styles.waCircle, { backgroundColor: WA_COLORS.emerald }]}>
              <Feather name="message-circle" size={16} color="#ffffff" />
            </View>
            <View>
              <Text style={[styles.inboxTitle, { color: theme.text }]}>WhatsApp Live</Text>
              <Text style={[styles.inboxSub, { color: theme.textSecondary }]}>
                {selectedChannel === 'official' ? 'Meta Official API' : 'Staff Linked Phone'}
              </Text>
            </View>
          </View>

          <View style={styles.inboxActions}>
            <TouchableOpacity
              onPress={onOpenDeliveryLogs}
              style={[
                styles.iconActionBtn,
                { backgroundColor: theme.inputBg, borderColor: theme.border },
              ]}
            >
              <Feather name="activity" size={15} color={theme.textSecondary} />
            </TouchableOpacity>
            {canManageDevices && (
              <TouchableOpacity
                onPress={onOpenDevicePairing}
                style={[
                  styles.devicesBtn,
                  { backgroundColor: theme.inputBg, borderColor: theme.border },
                ]}
              >
                <Feather name="smartphone" size={14} color={WA_COLORS.emerald} />
                <Text style={[styles.devicesBtnText, { color: theme.text }]}>
                  ({linkedChannels.length})
                </Text>
              </TouchableOpacity>
            )}
            {selectedChannel === 'official' && canSendMessages && (
              <TouchableOpacity
                onPress={() => {
                  setNewChatInitialPhone('');
                  setNewChatInitialType('TEMPLATE');
                  setShowNewChatModal(true);
                }}
                style={[styles.newChatBtn, { backgroundColor: WA_COLORS.emerald }]}
              >
                <Feather name="plus" size={14} color="#ffffff" />
                <Text style={styles.newChatBtnText}>New</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Channel Switcher Button */}
        <TouchableOpacity
          onPress={() => setShowChannelPicker(true)}
          style={[
            styles.channelDropdownBtn,
            { backgroundColor: theme.inputBg, borderColor: theme.border },
          ]}
        >
          <Feather
            name={selectedChannel === 'official' ? 'globe' : 'smartphone'}
            size={14}
            color={WA_COLORS.emerald}
          />
          <Text style={[styles.channelDropdownText, { color: theme.text }]} numberOfLines={1}>
            {activeChannelLabel}
          </Text>
          <Feather name="chevron-down" size={16} color={theme.textSecondary} />
        </TouchableOpacity>

        {/* Search Input */}
        <View
          style={[
            styles.inboxSearchBox,
            { backgroundColor: theme.inputBg, borderColor: theme.border },
          ]}
        >
          <Feather name="search" size={15} color={theme.textMuted} />
          <TextInput
            style={[styles.inboxSearchInput, { color: theme.text }]}
            placeholder="Search or start chat..."
            placeholderTextColor={theme.textMuted}
            value={searchTerm}
            onChangeText={setSearchTerm}
          />
          {searchTerm ? (
            <TouchableOpacity onPress={() => setSearchTerm('')}>
              <Feather name="x" size={15} color={theme.textMuted} />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {/* Conversation List */}
      {selectedChannel === 'official' ? (
        <FlatList
          data={conversations}
          keyExtractor={(item) => item.id}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefreshList}
              tintColor={WA_COLORS.emerald}
              colors={[WA_COLORS.emerald]}
            />
          }
          ListEmptyComponent={
            loadingList ? (
              <ActivityIndicator style={{ marginTop: 40 }} color={WA_COLORS.emerald} />
            ) : (
              <View style={styles.emptyInbox}>
                <Feather name="message-square" size={32} color={theme.textMuted} />
                <Text style={[styles.emptyInboxTitle, { color: theme.text }]}>
                  No conversations found
                </Text>
                <Text style={[styles.emptyInboxSub, { color: theme.textSecondary }]}>
                  Tap + New above to start an Official WhatsApp conversation.
                </Text>
              </View>
            )
          }
          renderItem={({ item }) => {
            const displayName =
              item.profileName ||
              (item.client
                ? `${item.client.firstName} ${item.client.lastName || ''}`.trim()
                : `+${item.waId}`);
            const initials = displayName.slice(0, 2).toUpperCase();
            return (
              <TouchableOpacity
                onPress={() => handleSelectOfficialConv(item)}
                style={[
                  styles.convRow,
                  { backgroundColor: theme.surface, borderBottomColor: theme.border },
                ]}
              >
                <View style={[styles.convAvatar, { backgroundColor: WA_COLORS.emerald }]}>
                  <Text style={styles.convAvatarText}>{initials}</Text>
                </View>

                <View style={{ flex: 1, minWidth: 0 }}>
                  <View style={styles.convTopRow}>
                    <View style={styles.convNameBadges}>
                      <Text style={[styles.convName, { color: theme.text }]} numberOfLines={1}>
                        {displayName}
                      </Text>
                      {item.client && (
                        <View style={styles.clientBadge}>
                          <Text style={styles.clientBadgeText}>Client</Text>
                        </View>
                      )}
                      {item.employee && (
                        <View style={styles.staffBadge}>
                          <Text style={styles.staffBadgeText}>Staff</Text>
                        </View>
                      )}
                    </View>
                    <Text
                      style={[
                        styles.convTime,
                        { color: item.unreadCount > 0 ? WA_COLORS.emerald : theme.textMuted },
                      ]}
                    >
                      {item.lastMessageAt
                        ? formatChatSidebarTimestamp(new Date(item.lastMessageAt).getTime())
                        : ''}
                    </Text>
                  </View>

                  <View style={styles.convBottomRow}>
                    <View style={styles.convPreviewRow}>
                      {item.lastMessage?.direction === 'OUTBOUND' &&
                        renderWhatsAppStatusTick(item.lastMessage.status, false, theme.textMuted)}
                      <WhatsAppFormattedText
                        text={item.lastMessage?.body || `+${item.waId}`}
                        inlinePreview
                        style={[styles.convPreviewText, { color: theme.textSecondary }]}
                      />
                    </View>
                    {item.unreadCount > 0 && (
                      <View style={[styles.unreadBadge, { backgroundColor: WA_COLORS.emerald }]}>
                        <Text style={styles.unreadBadgeText}>{item.unreadCount}</Text>
                      </View>
                    )}
                  </View>
                </View>
              </TouchableOpacity>
            );
          }}
        />
      ) : (
        <FlatList
          data={filteredCompanionChats}
          keyExtractor={(item) => item.remoteJid}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefreshList}
              tintColor={WA_COLORS.emerald}
              colors={[WA_COLORS.emerald]}
            />
          }
          ListEmptyComponent={
            loadingList ? (
              <ActivityIndicator style={{ marginTop: 40 }} color={WA_COLORS.emerald} />
            ) : (
              <View style={styles.emptyInbox}>
                <Feather name="smartphone" size={32} color={theme.textMuted} />
                <Text style={[styles.emptyInboxTitle, { color: theme.text }]}>
                  No companion chats yet
                </Text>
                <Text style={[styles.emptyInboxSub, { color: theme.textSecondary }]}>
                  Send or receive messages on the paired phone to mirror chats live here.
                </Text>
              </View>
            )
          }
          renderItem={({ item }) => {
            const isSelf = Boolean(item.isSelf || item.name?.includes('You (Message Yourself)'));
            const isGroup = Boolean(item.isGroup || item.phoneNumber === 'Group Chat');
            const displayName = isSelf
              ? 'You (Message Yourself)'
              : isGroup
                ? item.name || 'WhatsApp Group'
                : item.name || item.phoneNumber;
            return (
              <TouchableOpacity
                onPress={() => handleSelectCompanionChat(item)}
                style={[
                  styles.convRow,
                  { backgroundColor: theme.surface, borderBottomColor: theme.border },
                ]}
              >
                <View
                  style={[
                    styles.convAvatar,
                    { backgroundColor: isSelf ? '#f59e0b' : isGroup ? '#6366f1' : WA_COLORS.emerald },
                  ]}
                >
                  <Text style={styles.convAvatarText}>
                    {isSelf ? '⭐' : isGroup ? '👥' : displayName.charAt(0).toUpperCase()}
                  </Text>
                </View>

                <View style={{ flex: 1, minWidth: 0 }}>
                  <View style={styles.convTopRow}>
                    <View style={styles.convNameBadges}>
                      <Text style={[styles.convName, { color: theme.text }]} numberOfLines={1}>
                        {displayName}
                      </Text>
                      {isSelf && (
                        <View style={styles.selfBadge}>
                          <Text style={styles.selfBadgeText}>Self</Text>
                        </View>
                      )}
                      {isGroup && (
                        <View style={styles.groupBadge}>
                          <Text style={styles.groupBadgeText}>Group</Text>
                        </View>
                      )}
                    </View>
                    {item.lastMessageTimestamp > 0 && (
                      <Text
                        style={[
                          styles.convTime,
                          { color: item.unreadCount > 0 ? WA_COLORS.emerald : theme.textMuted },
                        ]}
                      >
                        {formatChatSidebarTimestamp(item.lastMessageTimestamp)}
                      </Text>
                    )}
                  </View>

                  <View style={styles.convBottomRow}>
                    <View style={styles.convPreviewRow}>
                      {item.lastMessage?.fromMe &&
                        renderWhatsAppStatusTick(
                          item.lastMessage.status || 'SENT',
                          false,
                          theme.textMuted
                        )}
                      <WhatsAppFormattedText
                        text={
                          item.lastMessage?.text ||
                          (item.lastMessage?.mediaType ? `[${item.lastMessage.mediaType}]` : item.phoneNumber || 'Tap to open chat')
                        }
                        inlinePreview
                        style={[styles.convPreviewText, { color: theme.textSecondary }]}
                      />
                    </View>
                    {item.unreadCount > 0 && (
                      <View style={[styles.unreadBadge, { backgroundColor: WA_COLORS.emerald }]}>
                        <Text style={styles.unreadBadgeText}>{item.unreadCount}</Text>
                      </View>
                    )}
                  </View>
                </View>
              </TouchableOpacity>
            );
          }}
        />
      )}

      {/* Channel Picker Sheet */}
      <Modal
        visible={showChannelPicker}
        transparent
        animationType="fade"
        onRequestClose={() => setShowChannelPicker(false)}
      >
        <View style={styles.modalBackdrop}>
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={() => setShowChannelPicker(false)}
          />
          <View style={[styles.channelSheet, { backgroundColor: theme.surface }]}>
            <Text style={[styles.channelSheetTitle, { color: theme.text }]}>Select WhatsApp Channel</Text>
            <TouchableOpacity
              onPress={() => {
                setShowChannelPicker(false);
                onSelectChannel('official');
              }}
              style={[
                styles.channelPickRow,
                { borderBottomColor: theme.border },
                selectedChannel === 'official' && { backgroundColor: 'rgba(16,185,129,0.1)' },
              ]}
            >
              <Feather name="globe" size={16} color={WA_COLORS.emerald} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.channelPickName, { color: theme.text }]}>
                  Official Meta Cloud API (Default)
                </Text>
                <Text style={[styles.channelPickSub, { color: theme.textSecondary }]}>
                  24h session window & approved templates
                </Text>
              </View>
              {selectedChannel === 'official' && (
                <Feather name="check" size={17} color={WA_COLORS.emerald} />
              )}
            </TouchableOpacity>

            {linkedChannels.map((ch) => (
              <TouchableOpacity
                key={ch.instanceId}
                onPress={() => {
                  setShowChannelPicker(false);
                  onSelectChannel(ch.instanceId);
                }}
                style={[
                  styles.channelPickRow,
                  { borderBottomColor: theme.border },
                  selectedChannel === ch.instanceId && {
                    backgroundColor: 'rgba(16,185,129,0.1)',
                  },
                ]}
              >
                <Feather
                  name="smartphone"
                  size={16}
                  color={ch.status === 'CONNECTED' ? WA_COLORS.emerald : '#d97706'}
                />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.channelPickName, { color: theme.text }]}>{ch.label}</Text>
                  <Text style={[styles.channelPickSub, { color: theme.textSecondary }]}>
                    {ch.phoneNumber || ch.instanceId} • {ch.status}
                  </Text>
                </View>
                {selectedChannel === ch.instanceId && (
                  <Feather name="check" size={17} color={WA_COLORS.emerald} />
                )}
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </Modal>

      <WhatsAppNewChatModal
        visible={showNewChatModal}
        apiUrl={apiUrl}
        token={token}
        templates={templates}
        canManageTemplates={canManageTemplates}
        initialPhone={newChatInitialPhone}
        initialType={newChatInitialType}
        onClose={() => setShowNewChatModal(false)}
        onTemplatesReloaded={loadTemplates}
        onConversationStarted={({ conversation, message }) => {
          setConversations((prev) => {
            const rest = prev.filter((c) => c.id !== conversation.id);
            return [{ ...conversation, unreadCount: 0 }, ...rest];
          });
          setMessages([message]);
          setSelectedConv(conversation);
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  inboxTopBar: {
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 12,
    borderBottomWidth: 1,
    gap: 10,
  },
  inboxTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  inboxBrand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  waCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inboxTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  inboxSub: {
    fontSize: 11,
  },
  inboxActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconActionBtn: {
    width: 34,
    height: 32,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  devicesBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 32,
    paddingHorizontal: 9,
    borderRadius: 9,
    borderWidth: 1,
  },
  devicesBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  newChatBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 32,
    paddingHorizontal: 11,
    borderRadius: 9,
  },
  newChatBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  channelDropdownBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 38,
    paddingHorizontal: 11,
    borderRadius: 10,
    borderWidth: 1,
  },
  channelDropdownText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '700',
  },
  inboxSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 38,
    paddingHorizontal: 11,
    borderRadius: 10,
    borderWidth: 1,
  },
  inboxSearchInput: {
    flex: 1,
    fontSize: 13,
  },
  convRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  convAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  convAvatarText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '800',
  },
  convTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  convNameBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flex: 1,
    minWidth: 0,
  },
  convName: {
    fontSize: 14,
    fontWeight: '700',
    flexShrink: 1,
  },
  clientBadge: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 5,
    backgroundColor: '#eff6ff',
  },
  clientBadgeText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#1d4ed8',
  },
  staffBadge: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 5,
    backgroundColor: '#f5f3ff',
  },
  staffBadgeText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#6d28d9',
  },
  selfBadge: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 5,
    backgroundColor: '#fef3c7',
  },
  selfBadgeText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#92400e',
  },
  groupBadge: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 5,
    backgroundColor: '#e0e7ff',
  },
  groupBadgeText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#3730a3',
  },
  convTime: {
    fontSize: 11,
    fontWeight: '600',
  },
  convBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 3,
  },
  convPreviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flex: 1,
    minWidth: 0,
  },
  convPreviewText: {
    fontSize: 12.5,
    flex: 1,
  },
  unreadBadge: {
    minWidth: 20,
    height: 20,
    paddingHorizontal: 6,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadBadgeText: {
    color: '#ffffff',
    fontSize: 10.5,
    fontWeight: '800',
  },
  emptyInbox: {
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 60,
    gap: 8,
  },
  emptyInboxTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  emptyInboxSub: {
    fontSize: 12.5,
    textAlign: 'center',
    lineHeight: 18,
  },
  chatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderBottomWidth: 1,
  },
  backBtn: {
    padding: 4,
  },
  chatAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chatAvatarText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
  },
  chatName: {
    fontSize: 14,
    fontWeight: '700',
  },
  chatSub: {
    fontSize: 11,
  },
  windowActivePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 99,
    backgroundColor: '#d1fae5',
  },
  windowActiveText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#065f46',
  },
  windowClosedPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 99,
    backgroundColor: '#fef3c7',
  },
  windowClosedText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#92400e',
  },
  sendTplPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 99,
    backgroundColor: WA_COLORS.emerald,
  },
  sendTplText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#ffffff',
  },
  headerIconBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 8,
  },
  starredCountText: {
    fontSize: 11,
    fontWeight: '700',
  },
  inChatSearchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  starredFilterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 99,
    backgroundColor: '#fef3c7',
  },
  starredFilterText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#92400e',
  },
  inChatSearchInput: {
    flex: 1,
    fontSize: 13,
    paddingVertical: 2,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    margin: 10,
    padding: 10,
    borderRadius: 10,
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fecaca',
  },
  errorBannerText: {
    flex: 1,
    fontSize: 12,
    color: '#b91c1c',
    marginRight: 8,
  },
  msgListContent: {
    paddingHorizontal: 10,
    paddingVertical: 10,
    gap: 3,
  },
  loadOlderBtn: {
    alignSelf: 'center',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 99,
    backgroundColor: 'rgba(255,255,255,0.9)',
    marginBottom: 8,
  },
  loadOlderText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: WA_COLORS.emerald,
  },
  emptyMsgText: {
    textAlign: 'center',
    marginTop: 50,
    fontSize: 12.5,
  },
  datePillWrap: {
    alignItems: 'center',
    marginVertical: 8,
  },
  datePill: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 8,
    elevation: 1,
  },
  datePillText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  officialBubble: {
    maxWidth: '82%',
    borderRadius: 12,
    paddingHorizontal: 11,
    paddingVertical: 7,
    elevation: 1,
  },
  templateTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 3,
  },
  templateTagText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: WA_COLORS.emeraldDark,
  },
  officialBody: {
    fontSize: 13.5,
    lineHeight: 19,
  },
  officialFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 5,
    marginTop: 3,
  },
  senderByText: {
    fontSize: 9.5,
    fontWeight: '600',
    color: WA_COLORS.emeraldDark,
  },
  officialTime: {
    fontSize: 10,
  },
  quickRepliesBar: {
    paddingVertical: 7,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  quickRepliesLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  quickReplyChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 99,
    borderWidth: 1,
  },
  quickReplyText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  replyPreviewBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingTop: 8,
    paddingBottom: 4,
    borderTopWidth: 1,
  },
  replyInner: {
    flex: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderLeftWidth: 3,
  },
  replyToAuthor: {
    fontSize: 11,
    fontWeight: '700',
    color: WA_COLORS.emerald,
  },
  replyToText: {
    fontSize: 11.5,
    marginTop: 1,
  },
  composerBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderTopWidth: 1,
  },
  composerIconBtn: {
    padding: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  composerInput: {
    flex: 1,
    minHeight: 40,
    maxHeight: 100,
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 8,
    fontSize: 13.5,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  readOnlyBar: {
    padding: 12,
    alignItems: 'center',
  },
  readOnlyText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  channelSheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: Platform.OS === 'ios' ? 32 : 18,
    overflow: 'hidden',
  },
  channelSheetTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  channelPickRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  channelPickName: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  channelPickSub: {
    fontSize: 11.5,
    marginTop: 1,
  },
});
