// Breadcrumb: bas_mobile/src/context/NotificationContext.tsx

import '../utils/nativePolyfills';
import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
  ReactNode,
} from 'react';
import { useAuth } from './AuthContext';
import {
  AppNotification,
  notificationService,
  stripHtml,
} from '../services/notificationService';
import { ShutterNotificationBanner } from '../common/ui/ShutterNotificationBanner';
import { NotificationModal } from '../common/ui/NotificationModal';
import {
  triggerSystemShutterNotification,
  registerForPushNotificationsAsync,
  setupNotificationChannels,
} from '../components/staff/chat/chatNotificationHelper';
import { connectSocket } from '../utils/socketClient';
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

export interface NotificationContextType {
  notifications: AppNotification[];
  unreadCount: number;
  isLoading: boolean;
  refreshing: boolean;
  fetchNotifications: (showLoader?: boolean) => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  // Shutter & Modal triggers
  isNotificationModalOpen: boolean;
  openNotificationModal: () => void;
  closeNotificationModal: () => void;
  activeShutterNotification: AppNotification | null;
  isShutterVisible: boolean;
  showShutterNotification: (notification: AppNotification) => void;
  dismissShutterNotification: () => void;
}

const NotificationContext = createContext<NotificationContextType | undefined>(
  undefined
);

export const NotificationProvider: React.FC<{ children: ReactNode }> = ({
  children,
}) => {
  const { token, apiUrl, isAuthenticated } = useAuth();

  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  // Global Modal & Shutter Notification state
  const [isNotificationModalOpen, setIsNotificationModalOpen] =
    useState<boolean>(false);
  const [activeShutterNotification, setActiveShutterNotification] =
    useState<AppNotification | null>(null);
  const [isShutterVisible, setIsShutterVisible] = useState<boolean>(false);

  const knownNotificationIdsRef = useRef<Set<string>>(new Set());
  const isInitialFetchRef = useRef<boolean>(true);

  const openNotificationModal = useCallback(() => {
    setIsNotificationModalOpen(true);
  }, []);

  const closeNotificationModal = useCallback(() => {
    setIsNotificationModalOpen(false);
  }, []);

  const showShutterNotification = useCallback(
    (notification: AppNotification) => {
      setActiveShutterNotification(notification);
      setIsShutterVisible(true);
      const cleanBody =
        stripHtml(notification.message) || 'You have a new update.';
      triggerSystemShutterNotification(
        notification.title || 'Bizzomation Notification',
        cleanBody,
        { isChat: false, type: 'announcement', id: notification.id },
        () => {
          openNotificationModal();
        }
      );
    },
    [openNotificationModal]
  );

  const dismissShutterNotification = useCallback(() => {
    setIsShutterVisible(false);
  }, []);

  const fetchNotifications = useCallback(
    async (showLoader = false) => {
      if (!token || !apiUrl || !isAuthenticated) {
        setNotifications([]);
        setUnreadCount(0);
        return;
      }

      if (showLoader) setIsLoading(true);

      try {
        const result = await notificationService.getMyNotifications(
          apiUrl,
          token
        );
        const fetchedList = result.notifications || [];
        setNotifications(fetchedList);
        setUnreadCount(result.unreadCount);

        // Detect newly arrived unread notifications to trigger the mobile shutter popup
        if (isInitialFetchRef.current) {
          fetchedList.forEach((n) => knownNotificationIdsRef.current.add(n.id));
          isInitialFetchRef.current = false;
        } else {
          const newUnreads = fetchedList.filter(
            (n) => !n.isRead && !knownNotificationIdsRef.current.has(n.id)
          );

          if (newUnreads.length > 0) {
            // Trigger mobile shutter heads-up popup for the newest incoming notification
            showShutterNotification(newUnreads[0]);
          }

          fetchedList.forEach((n) => knownNotificationIdsRef.current.add(n.id));
        }
      } catch (err) {
        console.warn('Failed to fetch notifications in context:', err);
      } finally {
        if (showLoader) setIsLoading(false);
        setRefreshing(false);
      }
    },
    [token, apiUrl, isAuthenticated, showShutterNotification]
  );

  // WebSocket real-time notification listener (instant in-app delivery matching desktop)
  useEffect(() => {
    if (!isAuthenticated || !token || !apiUrl) return;

    const socket = connectSocket(token, apiUrl);
    if (!socket) return;

    const handleIncomingNotification = (rawNote: any) => {
      if (!rawNote) return;

      const noteId = String(rawNote.id || `notif_${Date.now()}`);

      // Deduplicate so we never double trigger
      if (knownNotificationIdsRef.current.has(noteId)) {
        return;
      }
      knownNotificationIdsRef.current.add(noteId);

      const isRead = Boolean(rawNote.isRead);
      const note: AppNotification = {
        id: noteId,
        userId: String(rawNote.userId || ''),
        title: String(rawNote.title || 'BAS Notification'),
        message: String(
          rawNote.message || rawNote.body || 'You have a new update.'
        ),
        type: rawNote.type || 'INFO',
        isRead,
        link: rawNote.link || null,
        createdAt: rawNote.createdAt
          ? new Date(rawNote.createdAt).toISOString()
          : new Date().toISOString(),
        attachments: Array.isArray(rawNote.attachments)
          ? rawNote.attachments
          : [],
      };

      // Instantly inject into active notification state (< 50ms)
      setNotifications((prev) =>
        [note, ...prev.filter((n) => n.id !== noteId)].slice(0, 50)
      );

      if (!isRead) {
        setUnreadCount((prev) => prev + 1);
        // Instantly display top shutter banner, vibrate, and sound alert
        showShutterNotification(note);
      }
    };

    const handleNotificationRead = (data: any) => {
      if (!data) return;
      if (data.all) {
        setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
        setUnreadCount(0);
      } else if (data.id || data.notificationId) {
        const targetId = String(data.id || data.notificationId);
        setNotifications((prev) =>
          prev.map((n) => (n.id === targetId ? { ...n, isRead: true } : n))
        );
        setUnreadCount((prev) => Math.max(0, prev - 1));
      }
    };

    const handleSocketConnect = () => {
      // Re-fetch quietly to catch any notifications missed during reconnect
      fetchNotifications(false);
    };

    socket.on('notification', handleIncomingNotification);
    socket.on('notification:new', handleIncomingNotification);
    socket.on('notification_read', handleNotificationRead);
    socket.on('connect', handleSocketConnect);

    return () => {
      socket.off('notification', handleIncomingNotification);
      socket.off('notification:new', handleIncomingNotification);
      socket.off('notification_read', handleNotificationRead);
      socket.off('connect', handleSocketConnect);
    };
  }, [
    isAuthenticated,
    token,
    apiUrl,
    showShutterNotification,
    fetchNotifications,
  ]);

  // Register Remote Push Notification Token upon login/app launch
  // Enables delivery to phone lock screen and notification drawer when app is closed!
  useEffect(() => {
    if (!token || !apiUrl || !isAuthenticated) return;
    let isMounted = true;

    (async () => {
      try {
        const pushToken = await registerForPushNotificationsAsync();
        if (pushToken && isMounted) {
          console.log('[NotificationContext] Registering push token with backend:', pushToken);
          await notificationService.registerPushToken(apiUrl, token, pushToken);
        }
      } catch (e) {
        console.warn('[NotificationContext] Push token registration error:', e);
      }
    })();

    return () => {
      isMounted = false;
    };
  }, [token, apiUrl, isAuthenticated]);

  const markAsRead = useCallback(
    async (id: string) => {
      // Optimistic update
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));

      if (apiUrl && token) {
        await notificationService.markAsRead(apiUrl, token, id);
      }
    },
    [apiUrl, token]
  );

  const markAllAsRead = useCallback(async () => {
    // Optimistic update
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);

    if (apiUrl && token) {
      await notificationService.markAllAsRead(apiUrl, token);
    }
  }, [apiUrl, token]);

  // Listen for native notification tap responses (from lock screen / notification tray when app was closed)
  useEffect(() => {
    if (Platform.OS === 'web') return;

    let responseSub: any = null;
    let receivedSub: any = null;

    try {
      setupNotificationChannels();

      // 1. When user taps a notification from lock screen / notification tray
      responseSub = Notifications.addNotificationResponseReceivedListener(
        (response) => {
          try {
            const data = response?.notification?.request?.content?.data;
            // Ignore chat messages here (handled exclusively by ChatContext)
            if (data?.isChat || data?.conversationId) {
              return;
            }
            if (data?.id) {
              markAsRead(String(data.id));
            }
            openNotificationModal();
          } catch (err) {
            console.warn('[NotificationContext] Error handling notification tap:', err);
          }
        }
      );

      // 2. When a notification is received while the app is foregrounded
      receivedSub = Notifications.addNotificationReceivedListener(() => {
        try {
          fetchNotifications(false);
        } catch (err) {
          console.warn('[NotificationContext] Error handling incoming notification:', err);
        }
      });
    } catch (e) {
      console.warn('[NotificationContext] Error setting up notification listeners:', e);
    }

    return () => {
      if (responseSub && typeof responseSub.remove === 'function') {
        responseSub.remove();
      }
      if (receivedSub && typeof receivedSub.remove === 'function') {
        receivedSub.remove();
      }
    };
  }, [markAsRead, openNotificationModal, fetchNotifications]);

  // Initial fetch and auto-refresh fallback interval
  useEffect(() => {
    if (isAuthenticated && token) {
      fetchNotifications(true);

      // Periodic safety check every 30s to catch any missed updates
      const timer = setInterval(() => {
        fetchNotifications(false);
      }, 30000);

      return () => clearInterval(timer);
    } else {
      setNotifications([]);
      setUnreadCount(0);
      knownNotificationIdsRef.current.clear();
      isInitialFetchRef.current = true;
      setIsShutterVisible(false);
      setIsNotificationModalOpen(false);
    }
  }, [isAuthenticated, token, fetchNotifications]);

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        isLoading,
        refreshing,
        fetchNotifications,
        markAsRead,
        markAllAsRead,
        isNotificationModalOpen,
        openNotificationModal,
        closeNotificationModal,
        activeShutterNotification,
        isShutterVisible,
        showShutterNotification,
        dismissShutterNotification,
      }}
    >
      {children}

      {/* Global Mobile Shutter Heads-up Dropdown Banner */}
      <ShutterNotificationBanner
        notification={activeShutterNotification}
        visible={isShutterVisible}
        onPress={() => {
          if (activeShutterNotification) {
            markAsRead(activeShutterNotification.id);
          }
          dismissShutterNotification();
          openNotificationModal();
        }}
        onDismiss={dismissShutterNotification}
      />

      {/* Global Notification Full-view Modal */}
      <NotificationModal
        visible={isNotificationModalOpen}
        onClose={closeNotificationModal}
        notifications={notifications}
        unreadCount={unreadCount}
        isLoading={isLoading}
        markAsRead={markAsRead}
        markAllAsRead={markAllAsRead}
      />
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error(
      'useNotifications must be used within a NotificationProvider'
    );
  }
  return context;
};
