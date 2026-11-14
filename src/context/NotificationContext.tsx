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
} from '../services/notificationService';
import { ShutterNotificationBanner } from '../common/ui/ShutterNotificationBanner';
import { NotificationModal } from '../common/ui/NotificationModal';
import { triggerSystemShutterNotification } from '../components/staff/chat/chatNotificationHelper';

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
      triggerSystemShutterNotification(
        notification.title || 'BAS Notification',
        notification.message || 'You have a new update.',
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

  // Initial fetch and auto-refresh interval
  useEffect(() => {
    if (isAuthenticated && token) {
      fetchNotifications(true);

      // Periodic check every 30s to catch new incoming notifications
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
