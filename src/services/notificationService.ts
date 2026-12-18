// Breadcrumb: bas_mobile/src/services/notificationService.ts

import { authFetch } from '../utils/authFetch';

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'INFO' | 'WARNING' | 'SUCCESS' | 'ERROR' | string;
  isRead: boolean;
  link?: string | null;
  createdAt: string;
  attachments?: Array<{
    name?: string;
    url?: string;
    type?: string;
  }>;
}

const getHeaders = (token: string | null) => ({
  'Content-Type': 'application/json',
  ...(token ? { Authorization: `Bearer ${token}` } : {}),
});

/**
 * Strips basic HTML tags from notification messages for clean text display
 */
export const stripHtml = (html?: string): string => {
  if (!html) return '';
  return html
    .replace(/<br\s*[\/]?>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .trim();
};

/**
 * Relative time formatter for mobile (e.g. Just now, 5m ago, 2h ago, 3d ago)
 */
export const formatTimeAgo = (dateStr?: string): string => {
  if (!dateStr) return 'Just now';
  try {
    const date = new Date(dateStr);
    const now = new Date();
    const diffSec = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (diffSec < 60) return 'Just now';
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h ago`;
    const diffDay = Math.floor(diffHr / 24);
    if (diffDay < 7) return `${diffDay}d ago`;

    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return 'Just now';
  }
};

export const notificationService = {
  /**
   * Fetches all user notifications
   */
  getMyNotifications: async (
    apiUrl: string,
    token: string | null
  ): Promise<{ notifications: AppNotification[]; unreadCount: number; rateLimited?: boolean }> => {
    try {
      const res = await fetch(`${apiUrl}/notifications/my?limit=50`, {
        headers: getHeaders(token),
      });

      if (res.status === 429) {
        return { notifications: [], unreadCount: 0, rateLimited: true };
      }

      if (!res.ok) {
        console.warn(`Notifications request failed: ${res.status}`);
        return { notifications: [], unreadCount: 0 };
      }

      const json = await res.json();
      let rawList: any[] = [];
      let unread = 0;

      if (Array.isArray(json.notifications)) {
        rawList = json.notifications;
        unread = typeof json.unreadCount === 'number' ? json.unreadCount : 0;
      } else if (json.data && Array.isArray(json.data.notifications)) {
        rawList = json.data.notifications;
        unread = typeof json.data.unreadCount === 'number' ? json.data.unreadCount : 0;
      } else if (Array.isArray(json.data)) {
        rawList = json.data;
      } else if (Array.isArray(json)) {
        rawList = json;
      }

      const notifications: AppNotification[] = rawList.map((item: any) => ({
        id: item.id || `notif-${Math.random()}`,
        userId: item.userId || '',
        title: item.title || 'Notification',
        message: item.message || '',
        type: (item.type || 'INFO').toUpperCase(),
        isRead: !!item.isRead,
        link: item.link || null,
        createdAt: item.createdAt || new Date().toISOString(),
        attachments: Array.isArray(item.attachments) ? item.attachments : undefined,
      }));

      const finalUnread = unread || notifications.filter((n) => !n.isRead).length;

      return {
        notifications,
        unreadCount: finalUnread,
      };
    } catch (e) {
      console.warn('API getMyNotifications error:', e);
      return { notifications: [], unreadCount: 0 };
    }
  },

  /**
   * Mark a single notification as read
   */
  markAsRead: async (
    apiUrl: string,
    token: string | null,
    id: string
  ): Promise<boolean> => {
    try {
      const res = await fetch(`${apiUrl}/notifications/${id}/read`, {
        method: 'PATCH',
        headers: getHeaders(token),
        body: JSON.stringify({}),
      });
      return res.ok;
    } catch (e) {
      console.warn('API markAsRead error:', e);
      return false;
    }
  },

  /**
   * Mark all notifications as read
   */
  markAllAsRead: async (
    apiUrl: string,
    token: string | null
  ): Promise<boolean> => {
    try {
      const res = await fetch(`${apiUrl}/notifications/read-all`, {
        method: 'PATCH',
        headers: getHeaders(token),
        body: JSON.stringify({}),
      });
      return res.ok;
    } catch (e) {
      console.warn('API markAllAsRead error:', e);
      return false;
    }
  },

  /**
   * Register device Expo Push Token with backend
   * Enables receiving notifications on lock screen & notification bar when app is closed!
   */
  registerPushToken: async (
    apiUrl: string,
    token: string | null,
    pushToken: string
  ): Promise<boolean> => {
    if (!token || !apiUrl || !pushToken) return false;
    try {
      const res = await authFetch(`${apiUrl}/notifications/push-token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ pushToken }),
      });
      return res.ok;
    } catch (e) {
      console.warn('Failed to register push token with backend:', e);
      return false;
    }
  },
};

