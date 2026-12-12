import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
} from 'react-native';
import { Feather, Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Conversation } from '../../../services/chatService';
import { buildFileUrl, getProductionFileUrl } from '../../../utils/fileHelper';
import {
  classifyChatAttachment,
  resolveAttachmentDisplayName,
} from './ChatMediaModals';
import { ProfilePhotoPreviewData } from './ProfilePhotoPreviewModal';
import { Brand, primaryAlpha } from '@/constants/theme';

const AVATAR_PASTEL_PALETTES = [
  { bg: '#E0E7FF', fg: '#3730A3', darkBg: '#1E1B4B', darkFg: '#C7D2FE' }, // Lavender
  { bg: '#D1FAE5', fg: '#065F46', darkBg: '#064E3B', darkFg: '#6EE7B7' }, // Mint
  { bg: '#FEF3C7', fg: '#92400E', darkBg: '#451A03', darkFg: '#FDE68A' }, // Cream / Amber
  { bg: '#E0F2FE', fg: '#075985', darkBg: '#082F49', darkFg: '#BAE6FD' }, // Sky Blue
];

export type ConversationRoleLabel = 'Admin' | 'Client' | 'Employee';

const ROLE_PILL_STYLES: Record<
  ConversationRoleLabel,
  {
    bg: string;
    border: string;
    text: string;
    darkBg: string;
    darkBorder: string;
    darkText: string;
  }
> = {
  Admin: {
    bg: Brand.orangeBg,
    border: '#FED7AA',
    text: Brand.darkOrange,
    darkBg: primaryAlpha(0.18),
    darkBorder: 'rgba(251, 146, 60, 0.45)',
    darkText: Brand.lightOrange,
  },
  Client: {
    bg: '#EFF6FF',
    border: '#BFDBFE',
    text: '#2563EB',
    darkBg: 'rgba(37, 99, 235, 0.2)',
    darkBorder: 'rgba(96, 165, 250, 0.45)',
    darkText: '#93C5FD',
  },
  Employee: {
    bg: '#F1F5F9',
    border: '#CBD5E1',
    text: '#475569',
    darkBg: '#1E293B',
    darkBorder: '#334155',
    darkText: '#CBD5E1',
  },
};

function getAvatarPalette(
  nameSeed: string,
  isDark: boolean,
  rowIndex?: number
) {
  let paletteIndex: number;
  if (typeof rowIndex === 'number' && rowIndex >= 0) {
    paletteIndex = rowIndex % AVATAR_PASTEL_PALETTES.length;
  } else {
    let hash = 0;
    for (let i = 0; i < nameSeed.length; i += 1) {
      hash = (hash * 31 + nameSeed.charCodeAt(i)) >>> 0;
    }
    paletteIndex = hash % AVATAR_PASTEL_PALETTES.length;
  }
  const palette = AVATAR_PASTEL_PALETTES[paletteIndex];
  return isDark
    ? { bg: palette.darkBg, fg: palette.darkFg }
    : { bg: palette.bg, fg: palette.fg };
}

interface ChatConversationRowProps {
  conversation: Conversation;
  currentUserId?: string;
  isOnline?: boolean;
  roleLabel?: ConversationRoleLabel;
  rowIndex?: number;
  onPress: () => void;
  onAvatarPress?: (data: ProfilePhotoPreviewData) => void;
  apiUrl: string;
}

export const ChatConversationRow: React.FC<ChatConversationRowProps> = ({
  conversation,
  currentUserId,
  isOnline = false,
  roleLabel,
  rowIndex,
  onPress,
  onAvatarPress,
  apiUrl,
}) => {
  const { theme, isDark } = useTheme();

  const isGroup = conversation.type === 'GROUP';

  // Determine display name and avatar
  const getDisplayDetails = () => {
    if (isGroup) {
      return {
        name: conversation.name || 'Group Conversation',
        avatarUrl: null,
        initial: (conversation.name?.[0] || 'G').toUpperCase(),
        isGroup: true,
      };
    }

    const other = conversation.participants?.find((p) => p.userId !== currentUserId);
    if (other) {
      const name = other.firstName
        ? `${other.firstName} ${other.lastName || ''}`.trim()
        : other.username || 'Direct Message';
      const firstChar = other.firstName?.[0] || other.username?.[0] || 'U';
      const lastChar = other.lastName?.[0] || '';
      const initial = `${firstChar}${lastChar}`.toUpperCase();
      const avatarUrl = other.profilePicture
        ? buildFileUrl(other.profilePicture, apiUrl)
        : null;

      return {
        name,
        avatarUrl,
        initial,
        isGroup: false,
        other,
      };
    }

    return {
      name: conversation.name || 'Direct Message',
      avatarUrl: null,
      initial: 'U',
      isGroup: false,
      other: undefined,
    };
  };

  const { name, avatarUrl, initial, other } = getDisplayDetails();
  const [imgError, setImgError] = useState(false);
  const [triedProd, setTriedProd] = useState(false);

  const avatarPalette = useMemo(
    () => getAvatarPalette(name, isDark, rowIndex),
    [name, isDark, rowIndex]
  );

  const resolvedRole: ConversationRoleLabel | undefined = useMemo(() => {
    if (roleLabel) return roleLabel;
    const rawRole = (other as any)?.role;
    if (typeof rawRole === 'string' && rawRole.trim()) {
      const upper = rawRole.toUpperCase();
      if (upper.includes('ADMIN')) return 'Admin';
      if (upper.includes('CLIENT')) return 'Client';
      return 'Employee';
    }
    if (conversation.isExternal) return 'Client';
    return undefined;
  }, [roleLabel, other, conversation.isExternal]);

  const roleStyle = resolvedRole ? ROLE_PILL_STYLES[resolvedRole] : null;
  const isPinned = Boolean(
    (conversation as any)?.isPinned || (conversation as any)?.pinned
  );

  const effectiveAvatarUrl = useMemo(() => {
    if (!avatarUrl || imgError) return null;
    if (triedProd && other?.profilePicture) {
      return getProductionFileUrl(other.profilePicture);
    }
    return avatarUrl;
  }, [avatarUrl, imgError, triedProd, other?.profilePicture]);

  const formatTime = (dateString?: string) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    const now = new Date();
    if (date.toDateString() === now.toDateString()) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) {
      return date.toLocaleDateString([], { weekday: 'short' });
    }
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  const lastMsg = conversation.lastMessage;
  const isLastMsgFromMe =
    Boolean(lastMsg) && String(lastMsg?.senderId) === String(currentUserId);

  const isLastMsgRead = useMemo(() => {
    if (!isLastMsgFromMe || !lastMsg || (lastMsg.sequence || 0) <= 0) {
      return false;
    }
    const maxOtherReadSeq = (conversation.participants || [])
      .filter((p) => String(p.userId) !== String(currentUserId))
      .reduce((acc, p) => Math.max(acc, p.lastReadSequence || 0), 0);
    return lastMsg.sequence <= maxOtherReadSeq;
  }, [isLastMsgFromMe, lastMsg, conversation.participants, currentUserId]);

  const getLastMessageText = () => {
    const msg = lastMsg;
    if (!msg) return 'No messages yet';
    const prefix = isLastMsgFromMe
      ? 'You: '
      : isGroup && msg.sender?.employee?.firstName
        ? `${msg.sender.employee.firstName}: `
        : '';

    if (msg.deletedAt) return `${prefix}Message deleted`;
    if (msg.filePath && !msg.content) {
      const kind = classifyChatAttachment(msg.filePath, msg.fileType, msg.fileName);
      if (kind === 'audio') return `${prefix}Voice message`;
      if (kind === 'image') return `${prefix}Photo`;
      if (kind === 'video') return `${prefix}Video`;
      const readableDocName = resolveAttachmentDisplayName(
        msg.fileName,
        msg.filePath,
        'Attachment',
        msg.fileType
      );
      return `${prefix}${readableDocName}`;
    }
    return `${prefix}${msg.content || 'Attachment'}`;
  };

  const hasUnread = (conversation.unreadCount || 0) > 0;
  const rowBg = isDark ? theme.card : '#FFFFFF';

  const handleAvatarTap = () => {
    if (onAvatarPress) {
      onAvatarPress({
        conversationId: conversation.id,
        name,
        avatarUrl: effectiveAvatarUrl,
        initial,
        isGroup,
        userId: other?.userId,
        statusText: isGroup
          ? `${conversation.participants?.length || 0} members`
          : isOnline
            ? 'Online'
            : undefined,
      });
    } else {
      onPress();
    }
  };

  return (
    <TouchableOpacity
      style={[
        styles.rowItem,
        {
          backgroundColor: rowBg,
        },
      ]}
      activeOpacity={0.7}
      onPress={onPress}
    >
      {/* Avatar column (48x48px circle; tap triggers profile preview modal) */}
      <TouchableOpacity
        style={styles.avatarWrap}
        onPress={handleAvatarTap}
        activeOpacity={0.75}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      >
        {effectiveAvatarUrl ? (
          <Image
            key={effectiveAvatarUrl}
            source={{ uri: effectiveAvatarUrl }}
            style={styles.avatarImg}
            onError={() => {
              if (!triedProd) {
                setTriedProd(true);
              } else {
                setImgError(true);
              }
            }}
          />
        ) : (
          <View
            style={[
              styles.avatarBox,
              {
                backgroundColor: isGroup
                  ? isDark
                    ? '#1e293b'
                    : '#F1F5F9'
                  : avatarPalette.bg,
              },
            ]}
          >
            {isGroup ? (
              <Feather
                name="users"
                size={20}
                color={isDark ? '#94a3b8' : '#475569'}
              />
            ) : (
              <Text
                style={[styles.avatarInitial, { color: avatarPalette.fg }]}
                maxFontSizeMultiplier={1.2}
              >
                {initial}
              </Text>
            )}
          </View>
        )}

        {/* Online Indicator: 11x11px emerald green dot with 2px white border */}
        {!isGroup && isOnline && (
          <View
            style={[
              styles.onlineDot,
              { borderColor: rowBg, backgroundColor: '#10B981' },
            ]}
          />
        )}
      </TouchableOpacity>

      {/* Main Info */}
      <View style={styles.contentWrap}>
        <View style={styles.topRow}>
          <View style={styles.nameAndRoleWrap}>
            <Text
              style={[
                styles.name,
                {
                  color: isDark ? theme.text : '#0F172A',
                },
              ]}
              numberOfLines={1}
              ellipsizeMode="tail"
            >
              {name}
            </Text>
            {resolvedRole && roleStyle && (
              <View
                style={[
                  styles.rolePill,
                  {
                    backgroundColor: isDark ? roleStyle.darkBg : roleStyle.bg,
                    borderColor: isDark ? roleStyle.darkBorder : roleStyle.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.rolePillText,
                    { color: isDark ? roleStyle.darkText : roleStyle.text },
                  ]}
                  maxFontSizeMultiplier={1.2}
                >
                  {resolvedRole[0].toUpperCase()}
                </Text>
              </View>
            )}
          </View>

          <Text
            style={[
              styles.time,
              {
                color: hasUnread
                  ? Brand.orange
                  : isDark
                    ? theme.textMuted
                    : '#94A3B8',
                fontWeight: hasUnread ? '700' : '500',
              },
            ]}
            maxFontSizeMultiplier={1.2}
          >
            {formatTime(conversation.lastMessage?.createdAt || conversation.updatedAt)}
          </Text>
        </View>

        <View style={styles.bottomRow}>
          <View style={styles.previewWrap}>
            {isLastMsgFromMe && !lastMsg?.deletedAt && (
              <Ionicons
                name="checkmark-done"
                size={14}
                color={isLastMsgRead ? '#0EA5E9' : '#94A3B8'}
                style={styles.previewTick}
              />
            )}
            <Text
              style={[
                styles.lastMessage,
                {
                  color: hasUnread
                    ? isDark
                      ? theme.text
                      : '#0F172A'
                    : isDark
                      ? theme.textSecondary
                      : '#64748B',
                  fontWeight: hasUnread ? '500' : '400',
                },
              ]}
              numberOfLines={1}
              ellipsizeMode="tail"
            >
              {getLastMessageText()}
            </Text>
          </View>

          <View style={styles.rightMetaWrap}>
            {hasUnread ? (
              <View style={styles.unreadBadge}>
                <Text
                  style={styles.unreadBadgeText}
                  maxFontSizeMultiplier={1.2}
                >
                  {conversation.unreadCount > 99 ? '99+' : conversation.unreadCount}
                </Text>
              </View>
            ) : isPinned ? (
              <Ionicons
                name="pin"
                size={13}
                color="#94A3B8"
                style={{ transform: [{ rotate: '45deg' }] }}
              />
            ) : null}
          </View>
        </View>
      </View>

      {/* Thin bottom divider aligned with contact name text (16 + 48 + 12 = 76) */}
      <View
        pointerEvents="none"
        style={[
          styles.insetDivider,
          { backgroundColor: isDark ? theme.cardBorder : '#F1F5F9' },
        ]}
      />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  rowItem: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 72,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  insetDivider: {
    position: 'absolute',
    left: 76,
    right: 0,
    bottom: 0,
    height: StyleSheet.hairlineWidth || 1,
  },
  avatarWrap: {
    width: 48,
    height: 48,
    position: 'relative',
    marginRight: 12,
    flexShrink: 0,
  },
  avatarImg: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  avatarBox: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.2,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  onlineDot: {
    width: 11,
    height: 11,
    borderRadius: 5.5,
    borderWidth: 2,
    position: 'absolute',
    bottom: 0,
    right: 0,
  },
  contentWrap: {
    flex: 1,
    flexDirection: 'column',
    minWidth: 0,
    justifyContent: 'center',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  nameAndRoleWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 8,
    minWidth: 0,
  },
  name: {
    fontSize: 15.5,
    fontWeight: '700',
    letterSpacing: -0.2,
    flexShrink: 1,
    includeFontPadding: false,
  },
  rolePill: {
    flexShrink: 0,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 5,
    borderWidth: 1,
    marginLeft: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rolePillText: {
    fontSize: 10.5,
    fontWeight: '700',
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  time: {
    fontSize: 12,
    flexShrink: 0,
    includeFontPadding: false,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  previewWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 8,
    minWidth: 0,
  },
  previewTick: {
    flexShrink: 0,
    marginRight: 4,
  },
  lastMessage: {
    fontSize: 14,
    flex: 1,
    flexShrink: 1,
    includeFontPadding: false,
  },
  rightMetaWrap: {
    flexShrink: 0,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  unreadBadge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: Brand.orange,
    paddingHorizontal: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
});
