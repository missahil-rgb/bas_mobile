// Breadcrumb: bas_mobile/src/context/ChatContext.tsx

import '../utils/nativePolyfills';
import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
  useMemo,
  ReactNode,
} from 'react';
import { useRouter, usePathname } from 'expo-router';
import { AppState, Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { useAuth } from './AuthContext';
import { chatService, Conversation } from '../services/chatService';
import { chatStorageService } from '../services/chatStorageService';
import { connectSocket } from '../utils/socketClient';
import { buildFileUrl } from '../utils/fileHelper';
import { classifyChatAttachment } from '../components/staff/chat/ChatMediaModals';
import {
  ChatShutterBanner,
  ChatNotificationData,
} from '../components/staff/chat/ChatShutterBanner';
import {
  playNotificationChime,
  triggerVibration,
  requestNotificationPermission,
  triggerSystemShutterNotification,
  registerForPushNotificationsAsync,
  subscribeToPushTokenUpdates,
  setActiveChatScreen,
  markForegroundNotificationHandled,
  claimNotificationResponse,
} from '../components/staff/chat/chatNotificationHelper';

export interface ChatContextType {
  conversations: Conversation[];
  loading: boolean;
  refreshing: boolean;
  totalUnreadCount: number;
  onlineUserIds: Set<string>;
  activeChatId: string | null;
  setActiveChatId: (id: string | null) => void;
  fetchConversations: (isManualRefresh?: boolean) => Promise<void>;
  openChat: (conversationId: string) => void;
  startDM: (targetUserId: string) => Promise<Conversation | null>;
  createGroup: (
    name: string,
    description: string,
    participants: string[]
  ) => Promise<Conversation | null>;
  isOtherUserOnline: (c: Conversation) => boolean;
  markConversationAsRead: (conversationId: string) => Promise<void>;
  sendQuickReply: (conversationId: string, replyText: string) => Promise<void>;
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

export const ChatProvider: React.FC<{ children: ReactNode }> = ({
  children,
}) => {
  const router = useRouter();
  const pathname = usePathname();
  const { token, user, apiUrl, isAuthenticated, isLoading: isAuthLoading, portal } = useAuth();

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [onlineUserIds, setOnlineUserIds] = useState<Set<string>>(new Set());

  // Shutter notification banner state & refs
  const [chatNotification, setChatNotification] =
    useState<ChatNotificationData | null>(null);
  const [isShutterVisible, setIsShutterVisible] = useState(false);

  const conversationsRef = useRef<Conversation[]>([]);
  conversationsRef.current = conversations;

  const activeChatIdRef = useRef<string | null>(null);
  activeChatIdRef.current = activeChatId;

  const processedMessageIdsRef = useRef<Set<string>>(new Set());
  const initialLoadDoneRef = useRef(false);
  const hasSyncedAllOnceRef = useRef(false);
  const chatBackoffUntilRef = useRef(0);

  // Request system notification permission on mount
  useEffect(() => {
    requestNotificationPermission();
  }, []);

  // Initialize single-file chat storage for the active user
  useEffect(() => {
    const uid = user?.id || user?.userId;
    if (uid) {
      chatStorageService.init(String(uid));
    }
  }, [user?.id, user?.userId]);

  // Register push notification token with backend & sync rotated tokens
  useEffect(() => {
    if (!token || !apiUrl || !isAuthenticated) return;
    let isMounted = true;
    (async () => {
      try {
        const pushToken = await registerForPushNotificationsAsync();
        if (pushToken && isMounted) {
          await chatService.registerPushToken(apiUrl, token, pushToken);
        }
      } catch (e) {
        console.warn('Could not register push token with backend:', e);
      }
    })();

    const unsubscribeTokenUpdates = subscribeToPushTokenUpdates((rotatedToken) => {
      chatService.registerPushToken(apiUrl, token, rotatedToken).catch(() => {});
    });

    return () => {
      isMounted = false;
      unsubscribeTokenUpdates();
    };
  }, [token, apiUrl, isAuthenticated]);

  // Keep foreground notification handler informed of active chat conversation
  useEffect(() => {
    const onChatScreen = pathname ? pathname.includes('/chat') : false;
    setActiveChatScreen(onChatScreen && activeChatId ? activeChatId : null);
  }, [pathname, activeChatId]);

  // Determine if the user is currently viewing this exact conversation
  const isUserViewingChat = useCallback(
    (conversationId: string): boolean => {
      const onChatScreen = pathname ? pathname.includes('/chat') : false;
      return Boolean(onChatScreen && activeChatIdRef.current === conversationId);
    },
    [pathname]
  );

  // Format message & sender information for shutter drop-down banner
  const getNotificationDetails = useCallback(
    (msg: any, conv?: Conversation): ChatNotificationData => {
      const targetConv =
        conv ||
        conversationsRef.current.find((c) => c.id === msg.conversationId);

      const p = targetConv?.participants?.find(
        (part) => String(part.userId) === String(msg.senderId)
      );

      let senderName = '';
      let avatarUrl: string | null = null;

      if (p) {
        if (p.firstName || p.lastName) {
          senderName = `${p.firstName || ''} ${p.lastName || ''}`.trim();
        } else {
          senderName = p.username || 'Someone';
        }
        if (p.profilePicture) {
          avatarUrl = buildFileUrl(p.profilePicture, apiUrl);
        }
      } else if (msg.sender) {
        if (msg.sender.employee?.firstName || msg.sender.employee?.lastName) {
          senderName = `${msg.sender.employee.firstName || ''} ${msg.sender.employee.lastName || ''}`.trim();
        } else {
          senderName = msg.sender.username || 'Someone';
        }
        if (msg.sender.employee?.profilePicture) {
          avatarUrl = buildFileUrl(msg.sender.employee.profilePicture, apiUrl);
        }
      } else {
        senderName = 'Someone';
      }

      const senderInitial = (senderName?.[0] || 'U').toUpperCase();

      let messageText = msg.content || '';
      if (!messageText && (msg.filePath || msg.fileName)) {
        const kind = classifyChatAttachment(msg.filePath, msg.fileType, msg.fileName);
        if (kind === 'audio') {
          messageText = '🎤 Voice message';
        } else if (kind === 'image') {
          messageText = '📷 Sent an image';
        } else if (kind === 'video') {
          messageText = '🎬 Sent a video';
        } else {
          messageText = `📎 ${msg.fileName || 'Attachment'}`;
        }
      }

      const isGroup = targetConv?.type === 'GROUP';
      const groupName = isGroup ? targetConv?.name || 'Group Chat' : undefined;

      return {
        conversationId: msg.conversationId,
        senderName,
        senderInitial,
        senderAvatarUrl: avatarUrl,
        messageText,
        isGroup,
        groupName,
      };
    },
    [apiUrl]
  );

  // Navigate to conversation on tap
  const openChat = useCallback(
    (conversationId: string) => {
      setActiveChatId(conversationId);
      setIsShutterVisible(false);
      const chatPath =
        portal === 'admin'
          ? '/admin/chat'
          : portal === 'client'
            ? '/client/chat'
            : '/staff/chat';
      router.push({
        pathname: chatPath as any,
        params: { chatId: conversationId },
      });
    },
    [router, portal]
  );

  // Trigger shutter drop-down notification banner with sound chime, haptic vibration, and system shutter alert
  const triggerChatShutter = useCallback(
    (msg: any, conv?: Conversation) => {
      if (!msg || !msg.id) return;
      const myId = user?.id || user?.userId;

      // Do not notify for messages sent by the current user
      if (myId && String(msg.senderId) === String(myId)) return;

      // Do not notify if user is currently inside this active conversation
      if (isUserViewingChat(msg.conversationId)) return;

      // Avoid duplicate alerts for the same message
      if (processedMessageIdsRef.current.has(msg.id)) return;
      processedMessageIdsRef.current.add(msg.id);

      // Keep processed IDs memory bounded
      if (processedMessageIdsRef.current.size > 200) {
        const arr = Array.from(processedMessageIdsRef.current);
        processedMessageIdsRef.current = new Set(arr.slice(arr.length - 100));
      }

      const details = getNotificationDetails(msg, conv);

      setChatNotification(details);
      setIsShutterVisible(true);

      // Play audio chime
      playNotificationChime();

      // Trigger mobile vibration
      triggerVibration();

      // Trigger system shutter notification (also prevents duplicate remote push alert)
      markForegroundNotificationHandled(msg.id);
      const title =
        details.isGroup && details.groupName
          ? `${details.groupName} • ${details.senderName}`
          : details.senderName;
      triggerSystemShutterNotification(
        title,
        details.messageText,
        {
          isChat: true,
          messageId: msg.id,
          conversationId: msg.conversationId,
          senderName: details.senderName,
          senderAvatarUrl: details.senderAvatarUrl,
        },
        () => {
          openChat(msg.conversationId);
        }
      );
    },
    [user, isUserViewingChat, getNotificationDetails, openChat]
  );

  // Fetch Conversations from server
  const fetchConversations = useCallback(
    async (isManualRefresh = false) => {
      if (!token || !apiUrl || !isAuthenticated) return;
      if (isManualRefresh) setRefreshing(true);
      try {
        const list = await chatService.getConversations(apiUrl, token);

        // Check for incoming unread messages if initial load has finished
        if (initialLoadDoneRef.current) {
          list.forEach((c) => {
            if (c.lastMessage && (c.unreadCount || 0) > 0) {
              triggerChatShutter(c.lastMessage, c);
            }
          });
        } else {
          list.forEach((c) => {
            if (c.lastMessage?.id) {
              processedMessageIdsRef.current.add(c.lastMessage.id);
            }
          });
          initialLoadDoneRef.current = true;
        }

        // Pre-cache last messages from conversation list into the single storage file
        list.forEach((c) => {
          if (c.lastMessage) {
            chatStorageService.appendMessage(c.id, c.lastMessage).catch(() => {});
          }
        });

        setConversations(list);

        // Background delta-sync conversations one by one only on initial load or manual refresh
        if (!hasSyncedAllOnceRef.current || isManualRefresh) {
          hasSyncedAllOnceRef.current = true;
          chatStorageService.syncAllConversationsOneByOne(apiUrl, token, list).catch(() => {});
        }
      } catch (e: any) {
        if (e?.message?.includes('429')) {
          chatBackoffUntilRef.current = Date.now() + 120000;
        } else {
          console.warn('Error fetching conversations in ChatContext:', e);
        }
      } finally {
        setLoading(false);
        if (isManualRefresh) setRefreshing(false);
      }
    },
    [apiUrl, token, isAuthenticated, triggerChatShutter]
  );

  // Global socket setup and presence listener
  useEffect(() => {
    if (!token || !apiUrl || !isAuthenticated) {
      setConversations([]);
      setOnlineUserIds(new Set());
      setActiveChatId(null);
      setIsShutterVisible(false);
      processedMessageIdsRef.current.clear();
      initialLoadDoneRef.current = false;
      return;
    }

    fetchConversations();

    const socket = connectSocket(token, apiUrl);

    const setupPresence = () => {
      socket.emit('update_presence', 'ONLINE');
      socket.emit('get_online_users');
    };

    if (socket.connected) {
      setupPresence();
    } else {
      socket.on('connect', setupPresence);
    }

    const handleOnlineList = (ids: string[]) => {
      setOnlineUserIds(new Set(ids.map((id) => String(id))));
    };

    const handleUserStatus = (data: { userId: string; status: string }) => {
      setOnlineUserIds((prev) => {
        const next = new Set(prev);
        if (data.status === 'ONLINE') {
          next.add(String(data.userId));
        } else {
          next.delete(String(data.userId));
        }
        return next;
      });
    };

    const handleNewMessage = (msg: any) => {
      // Store incoming message in local single file storage immediately
      if (msg && msg.conversationId) {
        chatStorageService.appendMessage(msg.conversationId, msg).catch(() => {});
      }

      // Trigger shutter drop-down notification banner immediately
      triggerChatShutter(msg);

      setConversations((prev) => {
        const exists = prev.find((c) => c.id === msg.conversationId);
        if (!exists) {
          fetchConversations();
          return prev;
        }
        return prev.map((c) => {
          if (c.id === msg.conversationId) {
            return {
              ...c,
              lastMessage: msg,
              unreadCount: isUserViewingChat(c.id)
                ? 0
                : (c.unreadCount || 0) + 1,
            };
          }
          return c;
        });
      });
    };

    socket.on('online_users_list', handleOnlineList);
    socket.on('user_status', handleUserStatus);
    socket.on('new_message', handleNewMessage);

    // Periodic fallback sync interval (60s; socket handles real-time messages)
    const interval = setInterval(() => {
      if (Date.now() < chatBackoffUntilRef.current) return;
      fetchConversations();
    }, 60000);

    return () => {
      clearInterval(interval);
      socket.emit('update_presence', 'OFFLINE');
      socket.off('connect', setupPresence);
      socket.off('online_users_list', handleOnlineList);
      socket.off('user_status', handleUserStatus);
      socket.off('new_message', handleNewMessage);
    };
  }, [
    token,
    apiUrl,
    isAuthenticated,
    fetchConversations,
    triggerChatShutter,
    isUserViewingChat,
  ]);

  const startDM = useCallback(
    async (targetUserId: string): Promise<Conversation | null> => {
      if (!token || !apiUrl) return null;
      try {
        const chat = await chatService.startDM(apiUrl, token, targetUserId);
        setConversations((prev) => {
          const exists = prev.find((c) => c.id === chat.id);
          return exists ? prev : [chat, ...prev];
        });
        setActiveChatId(chat.id);
        return chat;
      } catch (e) {
        console.warn('Error in ChatContext.startDM:', e);
        return null;
      }
    },
    [apiUrl, token]
  );

  const createGroup = useCallback(
    async (
      name: string,
      description: string,
      participants: string[]
    ): Promise<Conversation | null> => {
      if (!token || !apiUrl) return null;
      try {
        const group = await chatService.createGroup(
          apiUrl,
          token,
          name,
          description,
          participants
        );
        setConversations((prev) => [group, ...prev]);
        setActiveChatId(group.id);
        return group;
      } catch (e) {
        console.warn('Error in ChatContext.createGroup:', e);
        return null;
      }
    },
    [apiUrl, token]
  );

  const isOtherUserOnline = useCallback(
    (c: Conversation): boolean => {
      if (c.type === 'GROUP') return false;
      const myId = user?.id || user?.userId;
      const other = c.participants?.find(
        (p) => String(p.userId) !== String(myId)
      );
      return other ? onlineUserIds.has(String(other.userId)) : false;
    },
    [user, onlineUserIds]
  );

  const markConversationAsRead = useCallback(
    async (conversationId: string) => {
      // Optimistic local state update
      setConversations((prev) =>
        prev.map((c) =>
          c.id === conversationId ? { ...c, unreadCount: 0 } : c
        )
      );
      if (apiUrl && token) {
        try {
          await chatService.markRead(apiUrl, token, conversationId);
        } catch (e) {
          console.warn('Failed to mark chat as read in context:', e);
        }
      }
    },
    [apiUrl, token]
  );

  const sendQuickReply = useCallback(
    async (conversationId: string, replyText: string) => {
      const trimmed = replyText.trim();
      if (!token || !apiUrl || !trimmed) return;
      try {
        const sent = await chatService.sendMessage(apiUrl, token, {
          conversationId,
          content: trimmed,
        });

        if (sent) {
          await chatStorageService.appendMessage(conversationId, sent);
        }

        // Mark as read immediately
        await chatService.markRead(apiUrl, token, conversationId);

        // Update local conversation lastMessage and reset unread count
        setConversations((prev) =>
          prev.map((c) => {
            if (c.id === conversationId) {
              return {
                ...c,
                lastMessage: sent || c.lastMessage,
                unreadCount: 0,
              };
            }
            return c;
          })
        );
      } catch (e) {
        console.warn('Failed to send quick reply in ChatContext:', e);
        throw e;
      }
    },
    [apiUrl, token]
  );

  const handleChatNotificationResponse = useCallback(
    async (response: Notifications.NotificationResponse | null | undefined) => {
      try {
        if (!response) return;
        const { actionIdentifier, notification } = response;
        const userText = (response as any).userText;
        const data = notification?.request?.content?.data as
          | Record<string, any>
          | undefined;
        const conversationId = data?.conversationId
          ? String(data.conversationId)
          : null;

        if (!conversationId) return;
        if (!claimNotificationResponse(response)) return;

        if (
          actionIdentifier === 'REPLY_ACTION' &&
          userText &&
          String(userText).trim()
        ) {
          // User typed inline quick reply from notification
          await sendQuickReply(conversationId, String(userText).trim());
        } else if (actionIdentifier === 'MARK_READ_ACTION') {
          // User pressed "Mark as read" button
          await markConversationAsRead(conversationId);
        } else {
          // User tapped the notification itself
          openChat(conversationId);
        }
      } catch (err) {
        console.warn('Error handling notification action response:', err);
      }
    },
    [openChat, sendQuickReply, markConversationAsRead]
  );

  // Interactive system notification handler: Reply, Mark as Read, or Tap-to-Open
  useEffect(() => {
    if (Platform.OS === 'web') return;

    let subscription: any = null;
    try {
      subscription = Notifications.addNotificationResponseReceivedListener(
        (response) => {
          handleChatNotificationResponse(response);
        }
      );
    } catch (e) {
      console.warn('Failed to add notification response listener:', e);
    }

    return () => {
      if (subscription && typeof subscription.remove === 'function') {
        subscription.remove();
      }
    };
  }, [handleChatNotificationResponse]);

  // Handle cold-start notification tap when app was killed/closed
  useEffect(() => {
    if (Platform.OS === 'web') return;
    if (!isAuthenticated || isAuthLoading || !portal) return;

    let isMounted = true;
    let timer: ReturnType<typeof setTimeout> | null = null;

    (async () => {
      try {
        if (typeof Notifications.getLastNotificationResponseAsync !== 'function') {
          return;
        }
        const lastResponse = await Notifications.getLastNotificationResponseAsync();
        if (!lastResponse || !isMounted) return;
        const data = lastResponse?.notification?.request?.content?.data as
          | Record<string, any>
          | undefined;
        if (!data?.conversationId) return;

        // Wait briefly so initial portal redirect settles before pushing to chat screen
        timer = setTimeout(() => {
          if (isMounted) {
            handleChatNotificationResponse(lastResponse);
          }
        }, 450);
      } catch (e) {
        console.warn('[ChatContext] Cold-start notification check failed:', e);
      }
    })();

    return () => {
      isMounted = false;
      if (timer) clearTimeout(timer);
    };
  }, [isAuthenticated, isAuthLoading, portal, handleChatNotificationResponse]);

  // Refresh conversations cleanly whenever app comes back to foreground
  useEffect(() => {
    if (Platform.OS === 'web' || !isAuthenticated || !token) return;
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        fetchConversations(false);
      }
    });
    return () => {
      sub?.remove?.();
    };
  }, [isAuthenticated, token, fetchConversations]);

  const totalUnreadCount = useMemo(() => {
    return conversations.reduce((sum, c) => sum + (c.unreadCount || 0), 0);
  }, [conversations]);

  return (
    <ChatContext.Provider
      value={{
        conversations,
        loading,
        refreshing,
        totalUnreadCount,
        onlineUserIds,
        activeChatId,
        setActiveChatId,
        fetchConversations,
        openChat,
        startDM,
        createGroup,
        isOtherUserOnline,
        markConversationAsRead,
        sendQuickReply,
      }}
    >
      {children}

      {/* Global Shutter Drop-down Notification Banner - Appears on any tab or screen */}
      <ChatShutterBanner
        notification={chatNotification}
        visible={isShutterVisible}
        onPress={() => {
          if (chatNotification?.conversationId) {
            openChat(chatNotification.conversationId);
          } else {
            setIsShutterVisible(false);
          }
        }}
        onDismiss={() => {
          setIsShutterVisible(false);
        }}
        onMarkAsRead={markConversationAsRead}
        onSendReply={sendQuickReply}
      />
    </ChatContext.Provider>
  );
};

export const useChat = () => {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error('useChat must be used within a ChatProvider');
  }
  return context;
};

