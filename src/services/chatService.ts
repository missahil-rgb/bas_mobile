import { Platform } from 'react-native';
import { uploadMultipart } from '../utils/uploadHelper';
import { authFetch } from '../utils/authFetch';

export interface ChatUser {
  id: string;
  username: string;
  employee?: {
    firstName: string;
    lastName: string;
    profilePicture?: string;
  };
}

export interface Participant {
  userId: string;
  employeeId?: string;
  username: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  profilePicture?: string;
  phone?: string;
  phoneNumber?: string;
  mobile?: string;
  contactNumber?: string;
  employee?: {
    id?: string;
    firstName?: string;
    lastName?: string;
    email?: string;
    phone?: string;
    phoneNumber?: string;
    mobile?: string;
    contactNumber?: string;
  };
  client?: {
    id?: string;
    firstName?: string;
    lastName?: string;
    email?: string;
    phone?: string;
    phoneNumber?: string;
    mobile?: string;
    contactNumber?: string;
  };
  isAdmin?: boolean;
  lastSeen?: string | Date;
  lastReadSequence?: number;
}

export interface Message {
  id: string;
  content: string;
  senderId: string;
  sender: ChatUser;
  conversationId: string;
  filePath?: string;
  fileName?: string;
  fileType?: string;
  fileSize?: number;
  createdAt: string;
  deletedAt?: string;
  isEdited?: boolean;
  sequence: number;
  isSystem?: boolean;
  parentMessage?: {
    id: string;
    content: string;
    sender?: ChatUser;
  };
}

export interface Conversation {
  id: string;
  name?: string;
  type: 'DIRECT' | 'GROUP';
  unreadCount: number;
  lastMessage?: Message;
  isExternal?: boolean;
  updatedAt: string;
  hasLeft?: boolean;
  participants: Participant[];
}

export interface GroupDetails {
  id: string;
  name: string;
  description?: string;
  type: string;
  participants: Participant[];
  createdAt: string;
}

export interface SelectedFile {
  uri: string;
  name: string;
  type?: string;
  size?: number;
  sendAsDocument?: boolean;
}

const getHeaders = (token: string, contentType = 'application/json') => {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
  };
  if (contentType) {
    headers['Content-Type'] = contentType;
  }
  return headers;
};

export const chatService = {
  getConversations: async (apiUrl: string, token: string): Promise<Conversation[]> => {
    const res = await fetch(`${apiUrl}/chat/conversations`, {
      headers: getHeaders(token),
    });
    if (!res.ok) {
      if (res.status === 429) {
        return [];
      }
      throw new Error(`Failed to fetch conversations: ${res.status}`);
    }
    const data = await res.json();
    return Array.isArray(data) ? data : data.data || [];
  },

  getHistory: async (
    apiUrl: string,
    token: string,
    conversationId: string,
    limit = 50,
    cursor?: string,
    startDate?: string
  ): Promise<Message[]> => {
    let query = `?limit=${limit}`;
    if (cursor) query += `&cursor=${encodeURIComponent(cursor)}`;
    if (startDate) query += `&startDate=${encodeURIComponent(startDate)}`;

    const res = await fetch(`${apiUrl}/chat/history/${conversationId}${query}`, {
      headers: getHeaders(token),
    });
    if (!res.ok) {
      if (res.status === 429) {
        return [];
      }
      throw new Error(`Failed to fetch history: ${res.status}`);
    }
    const data = await res.json();
    return Array.isArray(data) ? data : data.data || [];
  },

  sendMessage: async (
    apiUrl: string,
    token: string,
    data: {
      conversationId: string;
      content?: string;
      file?: SelectedFile | null;
      parentMessageId?: string;
    }
  ): Promise<Message> => {
    return uploadMultipart<Message>({
      url: `${apiUrl}/chat/message`,
      token,
      fileFieldName: 'file',
      file: data.file,
      fields: {
        conversationId: data.conversationId,
        content: data.content,
        parentMessageId: data.parentMessageId,
      },
    });
  },

  startDM: async (apiUrl: string, token: string, targetUserId: string): Promise<Conversation> => {
    const res = await fetch(`${apiUrl}/chat/dm`, {
      method: 'POST',
      headers: getHeaders(token),
      body: JSON.stringify({ targetUserId }),
    });

    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      throw new Error(errJson.error || errJson.message || 'Failed to start direct message');
    }

    return res.json();
  },

  createGroup: async (
    apiUrl: string,
    token: string,
    name: string,
    description: string,
    participants: string[]
  ): Promise<Conversation> => {
    const res = await fetch(`${apiUrl}/chat/group`, {
      method: 'POST',
      headers: getHeaders(token),
      body: JSON.stringify({ name, description, participants }),
    });

    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      throw new Error(errJson.error || errJson.message || 'Failed to create group');
    }

    return res.json();
  },

  markRead: async (apiUrl: string, token: string, conversationId: string): Promise<void> => {
    try {
      await fetch(`${apiUrl}/chat/read`, {
        method: 'POST',
        headers: getHeaders(token),
        body: JSON.stringify({ conversationId }),
      });
    } catch { }
  },

  deleteMessage: async (apiUrl: string, token: string, messageId: string): Promise<void> => {
    const res = await fetch(`${apiUrl}/chat/message/${messageId}`, {
      method: 'DELETE',
      headers: getHeaders(token),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to delete message');
    }
  },

  editMessage: async (
    apiUrl: string,
    token: string,
    messageId: string,
    content: string
  ): Promise<void> => {
    const res = await fetch(`${apiUrl}/chat/message/${messageId}`, {
      method: 'PATCH',
      headers: getHeaders(token),
      body: JSON.stringify({ content }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to edit message');
    }
  },

  getDirectory: async (apiUrl: string, token: string): Promise<any[]> => {
    const res = await fetch(`${apiUrl}/users/chat-directory`, {
      headers: getHeaders(token),
    });
    if (!res.ok) {
      throw new Error(`Failed to fetch chat directory: ${res.status}`);
    }
    const data = await res.json();
    return Array.isArray(data) ? data : data.data || [];
  },

  getGroupDetails: async (
    apiUrl: string,
    token: string,
    conversationId: string
  ): Promise<GroupDetails> => {
    const res = await fetch(`${apiUrl}/chat/group/${conversationId}`, {
      headers: getHeaders(token),
    });
    if (!res.ok) {
      throw new Error(`Failed to fetch group details: ${res.status}`);
    }
    return res.json();
  },

  leaveGroup: async (apiUrl: string, token: string, conversationId: string): Promise<void> => {
    const res = await fetch(`${apiUrl}/chat/group/leave`, {
      method: 'POST',
      headers: getHeaders(token),
      body: JSON.stringify({ conversationId }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to leave group');
    }
  },

  addMember: async (
    apiUrl: string,
    token: string,
    conversationId: string,
    userId: string
  ): Promise<void> => {
    const res = await fetch(`${apiUrl}/chat/group/member`, {
      method: 'POST',
      headers: getHeaders(token),
      body: JSON.stringify({ conversationId, userId }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to add member');
    }
  },

  removeMember: async (
    apiUrl: string,
    token: string,
    conversationId: string,
    userId: string
  ): Promise<void> => {
    const res = await fetch(`${apiUrl}/chat/group/member`, {
      method: 'DELETE',
      headers: getHeaders(token),
      body: JSON.stringify({ conversationId, userId }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to remove member');
    }
  },

  registerPushToken: async (
    apiUrl: string,
    token: string,
    pushToken: string
  ): Promise<boolean> => {
    try {
      const res = await authFetch(`${apiUrl}/chat/push-token`, {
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
