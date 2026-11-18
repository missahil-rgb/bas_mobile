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
import { triggerSystemShutterNotification } from '../components/staff/chat/chatNotificationHelper';
import { connectSocket } from '../utils/socketClient';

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
        notification.title || 'BAS Notification',
        cleanBody,
        { type: 'announcement', id: notification.id },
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
