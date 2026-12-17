// Breadcrumb: bas_mobile/src/components/admin/whatsapp/whatsappService.ts

import { authFetch } from '../../../utils/authFetch';
import { FileAttachment, uploadMultipart } from '../../../utils/uploadHelper';
import {
  AiTriageFeedStats,
  DispatchedEntityType,
  WhatsAppAiTriageEventItem,
  WhatsAppConversationItem,
  WhatsAppLinkedChannelItem,
  WhatsAppLiveChatConversationItem,
  WhatsAppLiveChatMessageItem,
  WhatsAppMessageItem,
  WhatsAppNotificationTemplate,
} from './whatsappTypes';

const cleanUrl = (apiUrl: string): string => {
  const trimmed = (apiUrl || '').replace(/\/+$/, '');
  return trimmed.endsWith('/api') ? trimmed : `${trimmed}/api`;
};

const authHeaders = (token?: string | null, json = false): Record<string, string> => {
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (json) headers['Content-Type'] = 'application/json';
  return headers;
};

async function parseJsonOrThrow<T = any>(res: Response, fallbackMsg: string): Promise<T> {
  const text = await res.text();
  let json: any = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }
  if (!res.ok) {
    throw new Error(json?.message || json?.error || `${fallbackMsg} (${res.status})`);
  }
  return json as T;
}

export const whatsappChatService = {
  async getConversations(
    apiUrl: string,
    token: string | null,
    params?: {
      search?: string;
      filter?: 'ALL' | 'UNREAD' | 'CLIENTS' | 'STAFF';
      page?: number;
      limit?: number;
    }
  ): Promise<WhatsAppConversationItem[]> {
    const sp = new URLSearchParams();
    if (params?.search) sp.set('search', params.search);
    if (params?.filter) sp.set('filter', params.filter);
    if (params?.page) sp.set('page', String(params.page));
    if (params?.limit) sp.set('limit', String(params.limit));
    sp.set('_t', String(Date.now()));

    const res = await authFetch(
      `${cleanUrl(apiUrl)}/whatsapp/conversations?${sp.toString()}`,
      { method: 'GET', headers: authHeaders(token) }
    );
    const json = await parseJsonOrThrow<any>(res, 'Failed to load conversations');
    if (Array.isArray(json)) return json;
    if (Array.isArray(json?.data)) return json.data;
    if (Array.isArray(json?.data?.data)) return json.data.data;
    return [];
  },

  async getMessages(
    apiUrl: string,
    token: string | null,
    conversationId: string,
    params?: { cursor?: string | null; limit?: number }
  ): Promise<{ messages: WhatsAppMessageItem[]; nextCursor: string | null }> {
    const sp = new URLSearchParams();
    if (params?.cursor) sp.set('cursor', params.cursor);
    if (params?.limit) sp.set('limit', String(params.limit));
    sp.set('_t', String(Date.now()));

    const res = await authFetch(
      `${cleanUrl(apiUrl)}/whatsapp/conversations/${encodeURIComponent(conversationId)}/messages?${sp.toString()}`,
      { method: 'GET', headers: authHeaders(token) }
    );
    const json = await parseJsonOrThrow<any>(res, 'Failed to load messages');
    const msgs = Array.isArray(json?.messages)
      ? json.messages
      : Array.isArray(json?.data?.messages)
        ? json.data.messages
        : Array.isArray(json?.data)
          ? json.data
          : [];
    const nextCursor = json?.nextCursor ?? json?.data?.nextCursor ?? null;
    return { messages: msgs, nextCursor };
  },

  async sendMessage(
    apiUrl: string,
    token: string | null,
    conversationId: string,
    text: string
  ): Promise<WhatsAppMessageItem> {
    const res = await authFetch(
      `${cleanUrl(apiUrl)}/whatsapp/conversations/${encodeURIComponent(conversationId)}/messages`,
      {
        method: 'POST',
        headers: authHeaders(token, true),
        body: JSON.stringify({ text }),
      }
    );
    const json = await parseJsonOrThrow<any>(res, 'Failed to send message');
    return json?.data || json;
  },

  async startNewConversation(
    apiUrl: string,
    token: string | null,
    payload: {
      phone: string;
      text?: string;
      templateName?: string;
      templateLanguage?: string;
      templateParams?: string[];
      clientId?: string;
    }
  ): Promise<{ conversation: WhatsAppConversationItem; message: WhatsAppMessageItem }> {
    const res = await authFetch(`${cleanUrl(apiUrl)}/whatsapp/conversations/start`, {
      method: 'POST',
      headers: authHeaders(token, true),
      body: JSON.stringify(payload),
    });
    const json = await parseJsonOrThrow<any>(res, 'Failed to start conversation');
    return json?.data || json;
  },

  async getTemplates(
    apiUrl: string,
    token: string | null
  ): Promise<WhatsAppNotificationTemplate[]> {
    const res = await authFetch(
      `${cleanUrl(apiUrl)}/whatsapp/conversations/templates?_t=${Date.now()}`,
      { method: 'GET', headers: authHeaders(token) }
    );
    const json = await parseJsonOrThrow<any>(res, 'Failed to load templates');
    if (Array.isArray(json)) return json;
    if (Array.isArray(json?.data)) return json.data;
    return [];
  },

  async createTemplate(
    apiUrl: string,
    token: string | null,
    payload: {
      waTemplateName: string;
      category?: 'UTILITY' | 'MARKETING';
      body: string;
      exampleParams?: string[];
    }
  ) {
    const res = await authFetch(`${cleanUrl(apiUrl)}/whatsapp/conversations/templates`, {
      method: 'POST',
      headers: authHeaders(token, true),
      body: JSON.stringify(payload),
    });
    return await parseJsonOrThrow<any>(res, 'Failed to create Meta template');
  },

  async markAsRead(
    apiUrl: string,
    token: string | null,
    conversationId: string
  ): Promise<void> {
    await authFetch(
      `${cleanUrl(apiUrl)}/whatsapp/conversations/${encodeURIComponent(conversationId)}/read`,
      { method: 'PATCH', headers: authHeaders(token, true) }
    );
  },
};

export const whatsappCompanionService = {
  async getChannels(
    apiUrl: string,
    token: string | null
  ): Promise<WhatsAppLinkedChannelItem[]> {
    const res = await authFetch(
      `${cleanUrl(apiUrl)}/whatsapp/companion/channels?_t=${Date.now()}`,
      { method: 'GET', headers: authHeaders(token) }
    );
    const json = await parseJsonOrThrow<any>(res, 'Failed to load linked channels');
    if (Array.isArray(json)) return json;
    if (Array.isArray(json?.data)) return json.data;
    return [];
  },

  async pairChannel(
    apiUrl: string,
    token: string | null,
    payload: { instanceId: string; label?: string; employeeId?: string }
  ): Promise<WhatsAppLinkedChannelItem> {
    const res = await authFetch(`${cleanUrl(apiUrl)}/whatsapp/companion/pair`, {
      method: 'POST',
      headers: authHeaders(token, true),
      body: JSON.stringify(payload),
    });
    const json = await parseJsonOrThrow<any>(res, 'Failed to start pairing');
    return json?.data || json;
  },

  async disconnectChannel(
    apiUrl: string,
    token: string | null,
    instanceId: string
  ): Promise<void> {
    const res = await authFetch(`${cleanUrl(apiUrl)}/whatsapp/companion/disconnect`, {
      method: 'POST',
      headers: authHeaders(token, true),
      body: JSON.stringify({ instanceId }),
    });
    await parseJsonOrThrow(res, 'Failed to disconnect channel');
  },

  async deleteChannel(
    apiUrl: string,
    token: string | null,
    instanceId: string
  ): Promise<void> {
    const res = await authFetch(
      `${cleanUrl(apiUrl)}/whatsapp/companion/channels/${encodeURIComponent(instanceId)}`,
      { method: 'DELETE', headers: authHeaders(token) }
    );
    await parseJsonOrThrow(res, 'Failed to delete device');
  },

  async getRecentChats(
    apiUrl: string,
    token: string | null,
    instanceId: string
  ): Promise<WhatsAppLiveChatConversationItem[]> {
    const res = await authFetch(
      `${cleanUrl(apiUrl)}/whatsapp/companion/chats/${encodeURIComponent(instanceId)}?_t=${Date.now()}`,
      { method: 'GET', headers: authHeaders(token) }
    );
    const json = await parseJsonOrThrow<any>(res, 'Failed to load companion chats');
    if (Array.isArray(json)) return json;
    if (Array.isArray(json?.data)) return json.data;
    return [];
  },

  async getChatMessages(
    apiUrl: string,
    token: string | null,
    instanceId: string,
    remoteJid: string
  ): Promise<WhatsAppLiveChatMessageItem[]> {
    const res = await authFetch(
      `${cleanUrl(apiUrl)}/whatsapp/companion/messages/${encodeURIComponent(instanceId)}?remoteJid=${encodeURIComponent(remoteJid)}&_t=${Date.now()}`,
      { method: 'GET', headers: authHeaders(token) }
    );
    const json = await parseJsonOrThrow<any>(res, 'Failed to load companion messages');
    if (Array.isArray(json)) return json;
    if (Array.isArray(json?.data)) return json.data;
    return [];
  },

  async sendLiveMessage(
    apiUrl: string,
    token: string | null,
    payload: {
      instanceId: string;
      remoteJid: string;
      text: string;
      quotedMessageId?: string;
    }
  ): Promise<WhatsAppLiveChatMessageItem> {
    const res = await authFetch(`${cleanUrl(apiUrl)}/whatsapp/companion/send`, {
      method: 'POST',
      headers: authHeaders(token, true),
      body: JSON.stringify(payload),
    });
    const json = await parseJsonOrThrow<any>(res, 'Failed to send message');
    return json?.data || json;
  },

  async sendLiveMedia(
    apiUrl: string,
    token: string | null,
    payload: {
      instanceId: string;
      remoteJid: string;
      file: FileAttachment;
      caption?: string;
      quotedMessageId?: string;
    }
  ): Promise<WhatsAppLiveChatMessageItem> {
    const json = await uploadMultipart<any>({
      url: `${cleanUrl(apiUrl)}/whatsapp/companion/send-media`,
      method: 'POST',
      token,
      fileFieldName: 'file',
      file: payload.file,
      fields: {
        instanceId: payload.instanceId,
        remoteJid: payload.remoteJid,
        caption: payload.caption || undefined,
        quotedMessageId: payload.quotedMessageId || undefined,
      },
    });
    return json?.data || json;
  },

  async markAsRead(
    apiUrl: string,
    token: string | null,
    instanceId: string,
    remoteJid: string
  ): Promise<void> {
    await authFetch(`${cleanUrl(apiUrl)}/whatsapp/companion/mark-read`, {
      method: 'POST',
      headers: authHeaders(token, true),
      body: JSON.stringify({ instanceId, remoteJid }),
    });
  },

  async reactMessage(
    apiUrl: string,
    token: string | null,
    payload: {
      instanceId: string;
      remoteJid: string;
      messageId: string;
      emoji: string;
    }
  ): Promise<WhatsAppLiveChatMessageItem | null> {
    const res = await authFetch(`${cleanUrl(apiUrl)}/whatsapp/companion/react`, {
      method: 'POST',
      headers: authHeaders(token, true),
      body: JSON.stringify(payload),
    });
    const json = await parseJsonOrThrow<any>(res, 'Failed to send reaction');
    return json?.data || null;
  },

  async forwardMessage(
    apiUrl: string,
    token: string | null,
    payload: {
      instanceId: string;
      fromRemoteJid: string;
      messageId: string;
      targetRemoteJid: string;
    }
  ): Promise<WhatsAppLiveChatMessageItem> {
    const res = await authFetch(`${cleanUrl(apiUrl)}/whatsapp/companion/forward`, {
      method: 'POST',
      headers: authHeaders(token, true),
      body: JSON.stringify(payload),
    });
    const json = await parseJsonOrThrow<any>(res, 'Failed to forward message');
    return json?.data || json;
  },

  async deleteMessage(
    apiUrl: string,
    token: string | null,
    payload: {
      instanceId: string;
      remoteJid: string;
      messageId: string;
      forEveryone: boolean;
    }
  ): Promise<{ message?: WhatsAppLiveChatMessageItem | null; forEveryone: boolean }> {
    const res = await authFetch(`${cleanUrl(apiUrl)}/whatsapp/companion/delete`, {
      method: 'POST',
      headers: authHeaders(token, true),
      body: JSON.stringify(payload),
    });
    const json = await parseJsonOrThrow<any>(res, 'Failed to delete message');
    return json?.data || { forEveryone: payload.forEveryone };
  },

  async starMessage(
    apiUrl: string,
    token: string | null,
    payload: {
      instanceId: string;
      remoteJid: string;
      messageId: string;
      starred?: boolean;
    }
  ): Promise<WhatsAppLiveChatMessageItem | null> {
    const res = await authFetch(`${cleanUrl(apiUrl)}/whatsapp/companion/star`, {
      method: 'POST',
      headers: authHeaders(token, true),
      body: JSON.stringify(payload),
    });
    const json = await parseJsonOrThrow<any>(res, 'Failed to update star status');
    return json?.data || null;
  },

  async retryMediaDownload(
    apiUrl: string,
    token: string | null,
    instanceId: string,
    messageId: string
  ): Promise<{ downloaded: boolean; mediaUrl?: string }> {
    const res = await authFetch(
      `${cleanUrl(apiUrl)}/whatsapp/companion/media/${encodeURIComponent(instanceId)}/${encodeURIComponent(messageId)}/retry`,
      { method: 'POST', headers: authHeaders(token, true) }
    );
    const json = await parseJsonOrThrow<any>(res, 'Failed to reload media');
    return json?.data || { downloaded: false };
  },

  async getAiTriageFeed(
    apiUrl: string,
    token: string | null,
    status?: string,
    group?: string
  ): Promise<{ events: WhatsAppAiTriageEventItem[]; stats: AiTriageFeedStats }> {
    const sp = new URLSearchParams();
    if (status && status !== 'ALL') sp.set('status', status);
    if (group && group !== 'ALL') sp.set('group', group);
    sp.set('_t', String(Date.now()));

    const res = await authFetch(
      `${cleanUrl(apiUrl)}/whatsapp/companion/ai/feed?${sp.toString()}`,
      { method: 'GET', headers: authHeaders(token) }
    );
    const json = await parseJsonOrThrow<any>(res, 'Failed to load AI Triage feed');
    return (
      json?.data || {
        events: [],
        stats: { total: 0, autoDispatched: 0, needsReview: 0, processedManual: 0, dismissed: 0 },
      }
    );
  },

  async convertTriageToLead(
    apiUrl: string,
    token: string | null,
    triageId: string,
    overrides?: { clientName?: string; clientPhone?: string; notes?: string }
  ) {
    const res = await authFetch(
      `${cleanUrl(apiUrl)}/whatsapp/companion/ai/convert-lead/${encodeURIComponent(triageId)}`,
      {
        method: 'POST',
        headers: authHeaders(token, true),
        body: JSON.stringify(overrides || {}),
      }
    );
    return await parseJsonOrThrow<any>(res, 'Failed to convert to lead');
  },

  async convertTriageToMemo(
    apiUrl: string,
    token: string | null,
    triageId: string,
    overrides?: { description?: string; clientId?: string }
  ) {
    const res = await authFetch(
      `${cleanUrl(apiUrl)}/whatsapp/companion/ai/convert-memo/${encodeURIComponent(triageId)}`,
      {
        method: 'POST',
        headers: authHeaders(token, true),
        body: JSON.stringify(overrides || {}),
      }
    );
    return await parseJsonOrThrow<any>(res, 'Failed to convert to memo');
  },

  async markTriageConverted(
    apiUrl: string,
    token: string | null,
    triageId: string,
    payload: {
      entityType: DispatchedEntityType;
      entityId: string;
      displayId?: string;
      label: string;
    }
  ) {
    const res = await authFetch(
      `${cleanUrl(apiUrl)}/whatsapp/companion/ai/link/${encodeURIComponent(triageId)}`,
      {
        method: 'POST',
        headers: authHeaders(token, true),
        body: JSON.stringify(payload),
      }
    );
    return await parseJsonOrThrow<any>(res, 'Failed to link triage item');
  },

  async dismissTriage(
    apiUrl: string,
    token: string | null,
    triageId: string
  ) {
    const res = await authFetch(
      `${cleanUrl(apiUrl)}/whatsapp/companion/ai/dismiss/${encodeURIComponent(triageId)}`,
      {
        method: 'POST',
        headers: authHeaders(token, true),
        body: JSON.stringify({}),
      }
    );
    return await parseJsonOrThrow<any>(res, 'Failed to dismiss triage item');
  },

  async revertTriageDispatch(
    apiUrl: string,
    token: string | null,
    triageId: string,
    payload?: { targetStatus?: 'NEEDS_REVIEW' | 'DISMISSED'; reason?: string }
  ) {
    const res = await authFetch(
      `${cleanUrl(apiUrl)}/whatsapp/companion/ai/revert/${encodeURIComponent(triageId)}`,
      {
        method: 'POST',
        headers: authHeaders(token, true),
        body: JSON.stringify(payload || {}),
      }
    );
    return await parseJsonOrThrow<any>(res, 'Failed to revert dispatched item');
  },
};

export const triageSupportService = {
  async createCrmLead(apiUrl: string, token: string | null, payload: Record<string, any>) {
    const res = await authFetch(`${cleanUrl(apiUrl)}/crm/leads`, {
      method: 'POST',
      headers: authHeaders(token, true),
      body: JSON.stringify(payload),
    });
    const json = await parseJsonOrThrow<any>(res, 'Failed to create CRM Lead');
    return json?.data || json;
  },

  async createComplaint(apiUrl: string, token: string | null, payload: Record<string, any>) {
    const res = await authFetch(`${cleanUrl(apiUrl)}/complaints`, {
      method: 'POST',
      headers: authHeaders(token, true),
      body: JSON.stringify(payload),
    });
    const json = await parseJsonOrThrow<any>(res, 'Failed to log Client Complaint');
    return json?.data || json;
  },
};
