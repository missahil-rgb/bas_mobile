// Breadcrumb: bas_mobile/src/components/admin/whatsapp/whatsappTypes.ts

export interface WhatsAppNotificationTemplate {
  id: string;
  code: string;
  name: string;
  waTemplateName: string;
  waTemplateLanguage: string;
  body: string;
  variables?: Record<string, any> | null;
}

export interface WhatsAppMessageItem {
  id: string;
  conversationId: string;
  waMessageId?: string | null;
  direction: 'INBOUND' | 'OUTBOUND';
  messageType: 'TEXT' | 'TEMPLATE' | 'IMAGE' | 'DOCUMENT' | 'AUDIO' | 'VIDEO' | 'INTERACTIVE';
  body: string;
  mediaUrl?: string | null;
  mediaMime?: string | null;
  templateName?: string | null;
  status: 'SENT' | 'DELIVERED' | 'READ' | 'FAILED';
  errorMessage?: string | null;
  createdAt: string;
  senderUser?: {
    id: string;
    username: string;
  } | null;
}

export interface WhatsAppConversationItem {
  id: string;
  waId: string;
  profileName?: string | null;
  phoneNumberId: string;
  lastMessageAt: string;
  windowExpiresAt?: string | null;
  unreadCount: number;
  client?: {
    id: string;
    firstName: string;
    lastName?: string | null;
    companyName?: string | null;
    phoneNumber?: string | null;
  } | null;
  employee?: {
    id: string;
    firstName: string;
    lastName?: string | null;
    designation?: string | null;
  } | null;
  lastMessage?: WhatsAppMessageItem | null;
}

export interface WhatsAppLinkedChannelItem {
  instanceId: string;
  label: string;
  status: 'DISCONNECTED' | 'QR_READY' | 'CONNECTING' | 'CONNECTED';
  qrCode?: string | null;
  phoneNumber?: string | null;
  employeeId?: string | null;
  employeeName?: string | null;
  lastConnectedAt?: string | null;
}

export interface WhatsAppQuotedMessagePreviewItem {
  id: string;
  senderName?: string;
  senderPhone?: string;
  participantName?: string;
  fromMe?: boolean;
  text: string;
  mediaType?: 'image' | 'video' | 'audio' | 'document';
}

export interface WhatsAppMessageReactionItem {
  emoji: string;
  senderJid: string;
  senderName?: string;
  fromMe: boolean;
  timestamp: number;
}

export interface WhatsAppLiveChatMessageItem {
  id: string;
  instanceId: string;
  remoteJid: string;
  fromMe: boolean;
  senderPhone: string;
  senderName: string;
  isGroup?: boolean;
  isSelf?: boolean;
  participantPhone?: string;
  participantName?: string;
  text: string;
  mediaType?: 'image' | 'video' | 'audio' | 'document';
  mediaUrl?: string;
  fileName?: string;
  fileSize?: number;
  mimeType?: string;
  quotedMessage?: WhatsAppQuotedMessagePreviewItem;
  reactions?: WhatsAppMessageReactionItem[];
  isStarred?: boolean;
  isForwarded?: boolean;
  isEdited?: boolean;
  isDeleted?: boolean;
  status?: 'PENDING' | 'SENT' | 'DELIVERED' | 'READ' | 'FAILED';
  timestamp: number;
}

export interface WhatsAppLiveChatConversationItem {
  instanceId: string;
  remoteJid: string;
  phoneNumber: string;
  name: string;
  unreadCount: number;
  isGroup?: boolean;
  isSelf?: boolean;
  lastMessage?: WhatsAppLiveChatMessageItem;
  lastMessageTimestamp: number;
}

export type AiTriageFunctionalGroup =
  | 'OPERATIONS'
  | 'FINANCE'
  | 'SALES'
  | 'MANAGEMENT'
  | 'SUPPORT';

export type AiTriageIntent =
  | 'INBOUND_LEAD'
  | 'DELEGATION_TASK'
  | 'WORK_MEMO'
  | 'QUOTATION_INQUIRY'
  | 'PAYMENT_FOLLOWUP'
  | 'APPOINTMENT_REQUEST'
  | 'MEETING_SCHEDULE'
  | 'CLIENT_COMPLAINT'
  | 'HELP_REQUEST'
  | 'VISITOR_ENTRY'
  | 'PARCEL_DISPATCH'
  | 'OFFICE_DOC'
  | 'INTERNAL_REFERRAL'
  | 'IMS_SALES_ORDER'
  | 'IMS_PROCUREMENT'
  | 'STATUS_CHECK'
  | 'GENERAL_CHAT'
  | 'SPAM_NOISE'
  | 'ERROR_FALLBACK';

export type DispatchedEntityType =
  | 'CRM_LEAD'
  | 'WORK_MEMO'
  | 'DELEGATION_TASK'
  | 'APPOINTMENT'
  | 'VIDEO_MEETING'
  | 'CALENDAR_EVENT'
  | 'CLIENT_COMPLAINT'
  | 'HELP_REQUEST'
  | 'VISITOR_ENTRY'
  | 'PARCEL'
  | 'OFFICE_DOC'
  | 'IMS_SALES_ORDER'
  | 'IMS_RFP'
  | 'IMS_PURCHASE_ORDER';

export interface WhatsAppAiTriageEventItem {
  id: string;
  instanceId: string;
  instanceLabel?: string;
  messageId: string;
  remoteJid: string;
  isGroup?: boolean;
  groupSubject?: string;
  senderPhone: string;
  senderName: string;
  rawText: string;
  cleanText: string;
  timestamp: number;
  status: 'AUTO_DISPATCHED' | 'NEEDS_REVIEW' | 'PROCESSED_MANUAL' | 'DISMISSED';
  dispatchedEntity?: {
    type: DispatchedEntityType;
    entityId: string;
    displayId?: string;
    label: string;
  };
  aiOutput: {
    intent: AiTriageIntent;
    functional_group?: AiTriageFunctionalGroup;
    confidence_score: number;
    client_name: string | null;
    client_phone: string | null;
    work_or_inquiry_details: string | null;
    urgency: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
    deadline: string | null;
    delegated_to_name: string | null;
    appointment_date?: string | null;
    complaint_target?: string | null;
    courier_name?: string | null;
    tracking_number?: string | null;
    document_title?: string | null;
    location_or_address?: string | null;
    ims_item_name?: string | null;
    ims_quantity?: number | null;
    ims_vendor_name?: string | null;
    suggested_reply: string | null;
    summary: string;
  };
  reviewNotes?: string;
  reviewedBy?: string;
  reviewedAt?: number;
}

export interface AiTriageFeedStats {
  total: number;
  autoDispatched: number;
  needsReview: number;
  processedManual: number;
  dismissed: number;
}

export interface GroupedCompanionMessage {
  id: string;
  type: 'album' | 'single';
  messages: WhatsAppLiveChatMessageItem[];
  fromMe: boolean;
  timestamp: number;
  isSelf?: boolean;
  participantName?: string;
  participantPhone?: string;
}

/**
 * WhatsApp Emerald Palette (matching bas_frontend AdminWhatsAppPage)
 */
export const WA_COLORS = {
  emerald: '#059669',
  emeraldDark: '#047857',
  emeraldLight: '#10b981',
  emeraldSoftBg: '#ecfdf5',
  emeraldSoftBorder: '#a7f3d0',
  outgoingBubbleLight: '#d9fdd3',
  outgoingBubbleDark: '#005c4b',
  incomingBubbleLight: '#ffffff',
  incomingBubbleDark: '#202c33',
  canvasLight: '#efeae2',
  canvasDark: '#0b141a',
  chromeLight: '#f0f2f5',
  chromeDark: '#1f2c33',
  readTick: '#53bdeb',
} as const;

export const QUICK_REPLIES = [
  'Hello! Thank you for contacting us. How may we help you today?',
  'We have received your request and our team is reviewing it now.',
  'Could you please share your GSTIN or Client File Number so we can check?',
  'Your filing is completed! Please find confirmation in your BAS portal.',
  'Thank you! Let us know if you need anything else.',
];

export const QUICK_REACTION_EMOJIS = ['👍', '❤️', '😂', '😮', '😢', '🙏', '🎉', '✅'];

export const COMPOSER_EMOJI_GROUPS: Array<{ label: string; emojis: string[] }> = [
  {
    label: 'Frequently Used',
    emojis: ['🙏', '👍', '❤️', '😊', '😂', '🎉', '✅', '👌', '🔥', '👏', '🤝', '💯', '😍', '🥳', '🙌', '✨'],
  },
  {
    label: 'Business & Docs',
    emojis: ['📄', '📊', '📈', '💼', '📅', '⏰', '📞', '📩', '📍', '💳', '🧾', '⚖️', '🏢', '🔒', '⚡', '🚀'],
  },
  {
    label: 'Expressions',
    emojis: ['😃', '😉', '😌', '🤔', '😅', '😢', '😮', '🤗', '😇', '😎', '🤩', '😔', '😤', '👋', '🤞', '💪'],
  },
];

export const FUNCTIONAL_GROUP_META: Record<
  AiTriageFunctionalGroup,
  {
    label: string;
    shortLabel: string;
    description: string;
    color: string;
    bgLight: string;
    borderLight: string;
  }
> = {
  OPERATIONS: {
    label: 'Operations & Compliance',
    shortLabel: 'Operations',
    description: 'Tasks, memos, client returns & status checks',
    color: '#2563eb',
    bgLight: '#eff6ff',
    borderLight: '#bfdbfe',
  },
  FINANCE: {
    label: 'Finance & Billing',
    shortLabel: 'Finance',
    description: 'Payments, challans, invoices & receivables',
    color: '#059669',
    bgLight: '#ecfdf5',
    borderLight: '#a7f3d0',
  },
  SALES: {
    label: 'Sales & New Inquiries',
    shortLabel: 'Sales',
    description: 'Inbound leads, proposals & pricing inquiries',
    color: '#d97706',
    bgLight: '#fffbeb',
    borderLight: '#fde68a',
  },
  MANAGEMENT: {
    label: 'Management & Admin',
    shortLabel: 'Management',
    description: 'Appointments, meetings, couriers & visitor desk',
    color: '#7c3aed',
    bgLight: '#f5f3ff',
    borderLight: '#ddd6fe',
  },
  SUPPORT: {
    label: 'Support & Escalations',
    shortLabel: 'Support',
    description: 'Complaints, IT help slips & staff grievances',
    color: '#e11d48',
    bgLight: '#fff1f2',
    borderLight: '#fecdd3',
  },
};

export function formatChatSidebarTimestamp(ts: number): string {
  if (!ts || Number.isNaN(ts)) return '';
  const date = new Date(ts);
  if (Number.isNaN(date.getTime())) return '';

  const now = new Date();
  const isToday =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();
  if (isToday) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday =
    date.getDate() === yesterday.getDate() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getFullYear() === yesterday.getFullYear();
  if (isYesterday) return 'Yesterday';

  const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays >= 0 && diffDays < 7) {
    return date.toLocaleDateString([], { weekday: 'short' });
  }

  return date.toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: '2-digit' });
}

export function getMessageDateGroup(ts: number | string): string {
  const date = typeof ts === 'number' ? new Date(ts) : new Date(ts);
  if (Number.isNaN(date.getTime())) return 'Recent';
  const now = new Date();
  const isToday =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();
  if (isToday) return 'Today';

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday =
    date.getDate() === yesterday.getDate() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getFullYear() === yesterday.getFullYear();
  if (isYesterday) return 'Yesterday';

  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function groupCompanionMessages(
  messages: WhatsAppLiveChatMessageItem[]
): GroupedCompanionMessage[] {
  const result: GroupedCompanionMessage[] = [];
  let i = 0;

  while (i < messages.length) {
    const current = messages[i];
    const isPhoto =
      current.mediaType === 'image' && Boolean(current.mediaUrl) && !current.isDeleted;

    if (isPhoto) {
      const albumMsgs = [current];
      let j = i + 1;
      while (j < messages.length) {
        const next = messages[j];
        const nextIsPhoto =
          next.mediaType === 'image' && Boolean(next.mediaUrl) && !next.isDeleted;
        const sameSender =
          next.fromMe === current.fromMe &&
          (next.participantPhone || '') === (current.participantPhone || '');
        const closeInTime =
          Math.abs((next.timestamp || 0) - (albumMsgs[albumMsgs.length - 1].timestamp || 0)) <=
          60000;

        if (nextIsPhoto && sameSender && closeInTime && albumMsgs.length < 10) {
          albumMsgs.push(next);
          j++;
        } else {
          break;
        }
      }

      if (albumMsgs.length >= 2) {
        result.push({
          id: `album_${current.id}`,
          type: 'album',
          messages: albumMsgs,
          fromMe: current.fromMe,
          timestamp: current.timestamp,
          isSelf: current.isSelf,
          participantName: current.participantName,
          participantPhone: current.participantPhone,
        });
        i = j;
        continue;
      }
    }

    result.push({
      id: current.id,
      type: 'single',
      messages: [current],
      fromMe: current.fromMe,
      timestamp: current.timestamp,
      isSelf: current.isSelf,
      participantName: current.participantName,
      participantPhone: current.participantPhone,
    });
    i++;
  }

  return result;
}

export function formatDisplayPhone(raw?: string | null): string {
  if (!raw) return '';
  const digits = String(raw).replace(/\D/g, '');
  if (!digits) return '';
  // Filter 14+ digit internal WhatsApp LID identifiers
  if (digits.length >= 14 && !digits.startsWith('91')) return '';
  if (digits.length === 10) return `+91 ${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) {
    return `+91 ${digits.slice(2)}`;
  }
  if (digits.length >= 11 && digits.length <= 13) return `+${digits}`;
  return digits;
}

export function extract10Digits(phone?: string | null): string {
  const digits = (phone || '').replace(/\D/g, '');
  return digits.length >= 10 ? digits.slice(-10) : '';
}

export function getMediaFullUrl(apiUrl: string, mediaPath?: string | null): string | null {
  if (!mediaPath) return null;
  if (/^https?:\/\//i.test(mediaPath) || mediaPath.startsWith('data:') || mediaPath.startsWith('file:')) {
    return mediaPath;
  }
  const host = (apiUrl || '').replace(/\/api\/?$/i, '').replace(/\/+$/, '');
  if (!host) return mediaPath;
  if (mediaPath.startsWith('/api/')) return `${host}${mediaPath}`;
  if (mediaPath.startsWith('/')) return `${host}${mediaPath}`;
  return `${host}/${mediaPath}`;
}
