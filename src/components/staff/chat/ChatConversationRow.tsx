import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Brand } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import { Conversation } from '../../../services/chatService';
import { buildFileUrl, getProductionFileUrl } from '../../../utils/fileHelper';
import { classifyChatAttachment } from './ChatMediaModals';
import { ProfilePhotoPreviewData } from './ProfilePhotoPreviewModal';

interface ChatConversationRowProps {
  conversation: Conversation;
  currentUserId?: string;
  isOnline?: boolean;
  onPress: () => void;
  onAvatarPress?: (data: ProfilePhotoPreviewData) => void;
  apiUrl: string;
}

export const ChatConversationRow: React.FC<ChatConversationRowProps> = ({
  conversation,
  currentUserId,
  isOnline = false,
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
      const initial = (other.firstName?.[0] || other.username?.[0] || 'U').toUpperCase();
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

  const getLastMessageText = () => {
    const msg = conversation.lastMessage;
    if (!msg) return 'No messages yet';
    const isMe = msg.senderId === currentUserId;
    const prefix = isMe ? 'You: ' : isGroup && msg.sender?.employee?.firstName ? `${msg.sender.employee.firstName}: ` : '';

    if (msg.deletedAt) return `${prefix}Message deleted`;
    if (msg.filePath && !msg.content) {
      const kind = classifyChatAttachment(msg.filePath, msg.fileType, msg.fileName);
      if (kind === 'audio') return `${prefix}🎤 Voice message`;
      if (kind === 'image') return `${prefix}📷 Photo`;
      if (kind === 'video') return `${prefix}🎬 Video`;
      return `${prefix}📎 ${msg.fileName || 'Attachment'}`;
    }
    return `${prefix}${msg.content || 'Attachment'}`;
  };

  const hasUnread = (conversation.unreadCount || 0) > 0;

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
        styles.row,
        {
          backgroundColor: theme.card,
          borderBottomColor: theme.cardBorder,
        },
      ]}
      activeOpacity={0.7}
      onPress={onPress}
    >
      {/* Avatar column (Tap triggers WhatsApp-style profile preview modal) */}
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
                    : '#e2e8f0'
                  : Brand.orange,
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
              <Text style={styles.avatarInitial}>{initial}</Text>
            )}
          </View>
        )}

        {/* Online Status Dot (for DMs) */}
        {!isGroup && isOnline && (
          <View
            style={[
              styles.onlineDot,
              { borderColor: theme.card, backgroundColor: '#10b981' },
            ]}
          />
        )}
      </TouchableOpacity>

      {/* Main Info */}
      <View style={styles.contentWrap}>
        <View style={styles.topRow}>
          <Text
            style={[
              styles.name,
              {
                color: theme.text,
                fontWeight: hasUnread ? '800' : '700',
              },
            ]}
            numberOfLines={1}
          >
            {name}
          </Text>
          <Text
            style={[
              styles.time,
              {
                color: hasUnread ? Brand.orange : theme.textMuted,
                fontWeight: hasUnread ? '700' : '500',
              },
            ]}
          >
            {formatTime(conversation.lastMessage?.createdAt || conversation.updatedAt)}
          </Text>
        </View>

        <View style={styles.bottomRow}>
          <Text
            style={[
              styles.lastMessage,
              {
                color: hasUnread ? theme.text : theme.textSecondary,
                fontWeight: hasUnread ? '600' : '400',
              },
            ]}
            numberOfLines={1}
          >
            {getLastMessageText()}
          </Text>

          {hasUnread && (
            <View style={styles.unreadBadge}>
              <Text style={styles.unreadBadgeText}>
                {conversation.unreadCount > 99 ? '99+' : conversation.unreadCount}
              </Text>
            </View>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  avatarWrap: {
    position: 'relative',
    marginRight: 14,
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
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '800',
  },
  onlineDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    position: 'absolute',
    bottom: 0,
    right: 0,
  },
  contentWrap: {
    flex: 1,
    justifyContent: 'center',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  name: {
    fontSize: 15,
    letterSpacing: -0.2,
    flex: 1,
    marginRight: 8,
  },
  time: {
    fontSize: 11,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  lastMessage: {
    fontSize: 13,
    flex: 1,
    marginRight: 8,
  },
  unreadBadge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: Brand.orange,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadBadgeText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '800',
  },
});
