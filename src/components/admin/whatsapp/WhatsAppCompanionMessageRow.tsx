// Breadcrumb: bas_mobile/src/components/admin/whatsapp/WhatsAppCompanionMessageRow.tsx

import React, { useMemo } from 'react';
import {
  ActivityIndicator,
  Image,
  Linking,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { downloadFileToDevice } from '../../../utils/fileDownloadHelper';
import { WhatsAppFormattedText } from './WhatsAppFormattedText';
import {
  GroupedCompanionMessage,
  QUICK_REACTION_EMOJIS,
  WA_COLORS,
  WhatsAppLiveChatMessageItem,
  getMediaFullUrl,
} from './whatsappTypes';

const formatFileSize = (bytes?: number): string => {
  if (!bytes || Number.isNaN(bytes)) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const getDocColor = (filename?: string, mimetype?: string) => {
  const ext = filename ? filename.split('.').pop()?.toLowerCase() : '';
  if (ext === 'pdf' || mimetype?.includes('pdf')) return { bg: '#ef4444', label: 'PDF' };
  if (['xls', 'xlsx', 'csv'].includes(ext || '') || mimetype?.includes('sheet') || mimetype?.includes('csv')) {
    return { bg: '#059669', label: 'XLS' };
  }
  if (['doc', 'docx'].includes(ext || '') || mimetype?.includes('word')) return { bg: '#2563eb', label: 'DOC' };
  if (['ppt', 'pptx'].includes(ext || '') || mimetype?.includes('presentation')) return { bg: '#ea580c', label: 'PPT' };
  if (['zip', 'rar', '7z'].includes(ext || '') || mimetype?.includes('zip')) return { bg: '#d97706', label: 'ZIP' };
  return { bg: '#475569', label: 'FILE' };
};

const isPlaceholderMediaText = (text?: string | null): boolean => {
  if (!text) return true;
  const trimmed = text.trim();
  return (
    trimmed === '' ||
    ['📷 Photo', 'Photo', '📷 photo', '🎥 Video', 'Video', '🎵 Audio Message'].includes(trimmed) ||
    trimmed.startsWith('📄 ')
  );
};

export const renderWhatsAppStatusTick = (status?: string, lightSurface = false, mutedColor = '#64748b') => {
  const color = lightSurface ? 'rgba(255,255,255,0.9)' : mutedColor;
  switch (status) {
    case 'PENDING':
      return <Feather name="clock" size={11} color={color} />;
    case 'SENT':
      return <MaterialCommunityIcons name="check" size={14} color={color} />;
    case 'DELIVERED':
      return <MaterialCommunityIcons name="check-all" size={14} color={color} />;
    case 'READ':
      return <MaterialCommunityIcons name="check-all" size={14} color={WA_COLORS.readTick} />;
    case 'FAILED':
      return <Feather name="alert-circle" size={12} color="#ef4444" />;
    default:
      return <MaterialCommunityIcons name="check" size={14} color={color} />;
  }
};

export interface WhatsAppCompanionMessageRowProps {
  group: GroupedCompanionMessage;
  apiUrl: string;
  isGroupChat: boolean;
  isHighlighted: boolean;
  brokenMediaIds: Set<string>;
  retryingMediaIds: Set<string>;
  searchQuery?: string;
  canSendMessages: boolean;
  isActionOpen: boolean;
  onToggleActions: (msg: WhatsAppLiveChatMessageItem) => void;
  onMediaError: (msgId: string) => void;
  onRetryMedia: (msgId: string) => void;
  onOpenLightbox: (images: WhatsAppLiveChatMessageItem[], index: number) => void;
  onReply: (msg: WhatsAppLiveChatMessageItem) => void;
  onReact: (msg: WhatsAppLiveChatMessageItem, emoji: string) => void;
  onCopy: (msg: WhatsAppLiveChatMessageItem) => void;
  onForward: (msg: WhatsAppLiveChatMessageItem) => void;
  onToggleStar: (msg: WhatsAppLiveChatMessageItem) => void;
  onShowInfo: (msg: WhatsAppLiveChatMessageItem) => void;
  onRequestDelete: (msg: WhatsAppLiveChatMessageItem) => void;
  onJumpToMessage: (messageId: string) => void;
}

export const WhatsAppCompanionMessageRow: React.FC<WhatsAppCompanionMessageRowProps> = ({
  group,
  apiUrl,
  isGroupChat,
  isHighlighted,
  brokenMediaIds,
  retryingMediaIds,
  searchQuery,
  canSendMessages,
  isActionOpen,
  onToggleActions,
  onMediaError,
  onRetryMedia,
  onOpenLightbox,
  onReply,
  onReact,
  onCopy,
  onForward,
  onToggleStar,
  onShowInfo,
  onRequestDelete,
  onJumpToMessage,
}) => {
  const { isDark } = useTheme();
  const primaryMsg = group.messages[0];
  const isDeleted = Boolean(primaryMsg.isDeleted);
  const isFromMe = group.fromMe;

  const groupedReactions = useMemo(() => {
    const map = new Map<string, { emoji: string; count: number; byMe: boolean }>();
    (primaryMsg.reactions || []).forEach((r) => {
      const cur = map.get(r.emoji) || { emoji: r.emoji, count: 0, byMe: false };
      cur.count += 1;
      if (r.fromMe) cur.byMe = true;
      map.set(r.emoji, cur);
    });
    return Array.from(map.values());
  }, [primaryMsg.reactions]);

  const bubbleBg = isFromMe
    ? isDark
      ? WA_COLORS.outgoingBubbleDark
      : WA_COLORS.outgoingBubbleLight
    : isDark
      ? WA_COLORS.incomingBubbleDark
      : WA_COLORS.incomingBubbleLight;

  const textColor = isDark ? '#e9edef' : '#111b21';
  const metaColor = isDark ? 'rgba(233,237,239,0.65)' : '#667781';

  const senderBadgeName =
    group.participantName ||
    primaryMsg.participantName ||
    primaryMsg.senderName ||
    primaryMsg.participantPhone ||
    primaryMsg.senderPhone;

  const renderAlbumGrid = () => {
    const photos = group.messages;
    const shown = photos.slice(0, 4);
    const extraCount = photos.length - 4;
    const tileStyle = photos.length === 2 ? styles.albumTileHalf : styles.albumTileQuad;

    return (
      <View style={styles.albumGrid}>
        {shown.map((photo, idx) => {
          const uri = getMediaFullUrl(apiUrl, photo.mediaUrl);
          const isBroken = brokenMediaIds.has(photo.id);
          const isRetrying = retryingMediaIds.has(photo.id);
          const showExtraOverlay = idx === 3 && extraCount > 0;
          return (
            <TouchableOpacity
              key={photo.id}
              activeOpacity={0.85}
              onPress={() => onOpenLightbox(photos, idx)}
              style={[tileStyle, styles.albumTile]}
            >
              {uri && !isBroken ? (
                <Image
                  source={{ uri }}
                  style={styles.albumImg}
                  resizeMode="cover"
                  onError={() => onMediaError(photo.id)}
                />
              ) : (
                <TouchableOpacity
                  onPress={() => onRetryMedia(photo.id)}
                  style={[styles.mediaFallback, { backgroundColor: isDark ? '#111b21' : '#f1f5f9' }]}
                >
                  {isRetrying ? (
                    <ActivityIndicator size="small" color={WA_COLORS.emerald} />
                  ) : (
                    <>
                      <Feather name="refresh-cw" size={16} color={metaColor} />
                      <Text style={[styles.mediaRetryText, { color: metaColor }]}>Reload</Text>
                    </>
                  )}
                </TouchableOpacity>
              )}
              {showExtraOverlay && (
                <View style={styles.albumMoreOverlay}>
                  <Text style={styles.albumMoreText}>+{extraCount}</Text>
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </View>
    );
  };

  const renderSingleMedia = (msg: WhatsAppLiveChatMessageItem) => {
    if (!msg.mediaType || isDeleted) return null;
    const fullUrl = getMediaFullUrl(apiUrl, msg.mediaUrl);
    const isBroken = brokenMediaIds.has(msg.id);
    const isRetrying = retryingMediaIds.has(msg.id);

    if (msg.mediaType === 'image') {
      return (
        <TouchableOpacity
          activeOpacity={0.88}
          onPress={() => onOpenLightbox([msg], 0)}
          style={styles.singleImageWrap}
        >
          {fullUrl && !isBroken ? (
            <Image
              source={{ uri: fullUrl }}
              style={styles.singleImage}
              resizeMode="cover"
              onError={() => onMediaError(msg.id)}
            />
          ) : (
            <TouchableOpacity
              onPress={() => onRetryMedia(msg.id)}
              style={[
                styles.mediaFallbackBox,
                { backgroundColor: isDark ? '#111b21' : '#f1f5f9' },
              ]}
            >
              {isRetrying ? (
                <ActivityIndicator size="small" color={WA_COLORS.emerald} />
              ) : (
                <>
                  <Feather name="image" size={22} color={metaColor} />
                  <Text style={[styles.mediaRetryText, { color: metaColor }]}>
                    Tap to reload image
                  </Text>
                </>
              )}
            </TouchableOpacity>
          )}
        </TouchableOpacity>
      );
    }

    if (msg.mediaType === 'video') {
      return (
        <TouchableOpacity
          onPress={() => {
            if (fullUrl) Linking.openURL(fullUrl).catch(() => {});
            else onRetryMedia(msg.id);
          }}
          style={[
            styles.docCard,
            { backgroundColor: isDark ? 'rgba(0,0,0,0.22)' : 'rgba(0,0,0,0.05)' },
          ]}
        >
          <View style={[styles.docIconBadge, { backgroundColor: '#7c3aed' }]}>
            <Feather name="video" size={16} color="#ffffff" />
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={[styles.docTitle, { color: textColor }]} numberOfLines={1}>
              {msg.fileName || 'WhatsApp Video'}
            </Text>
            <Text style={[styles.docSub, { color: metaColor }]}>
              {fullUrl ? 'Tap to play / download video' : 'Tap to load from phone'}
            </Text>
          </View>
          <Feather name="external-link" size={14} color={metaColor} />
        </TouchableOpacity>
      );
    }

    if (msg.mediaType === 'audio') {
      return (
        <TouchableOpacity
          onPress={() => {
            if (fullUrl) Linking.openURL(fullUrl).catch(() => {});
            else onRetryMedia(msg.id);
          }}
          style={[
            styles.docCard,
            { backgroundColor: isDark ? 'rgba(0,0,0,0.22)' : 'rgba(0,0,0,0.05)' },
          ]}
        >
          <View style={[styles.docIconBadge, { backgroundColor: WA_COLORS.emerald }]}>
            <Feather name="mic" size={16} color="#ffffff" />
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={[styles.docTitle, { color: textColor }]}>Voice / Audio Message</Text>
            <Text style={[styles.docSub, { color: metaColor }]}>
              {fullUrl ? 'Tap to open audio' : 'Tap to load audio'}
            </Text>
          </View>
          <Feather name="play" size={14} color={WA_COLORS.emerald} />
        </TouchableOpacity>
      );
    }

    // Document card
    const docMeta = getDocColor(msg.fileName, msg.mimeType);
    return (
      <TouchableOpacity
        onPress={() => {
          if (fullUrl) {
            downloadFileToDevice({
              urlOrPath: fullUrl,
              fileName: msg.fileName || 'document',
              apiUrl,
              mimeType: msg.mimeType,
            }).catch(() => {
              Linking.openURL(fullUrl).catch(() => {});
            });
          } else {
            onRetryMedia(msg.id);
          }
        }}
        style={[
          styles.docCard,
          { backgroundColor: isDark ? 'rgba(0,0,0,0.22)' : 'rgba(0,0,0,0.05)' },
        ]}
      >
        <View style={[styles.docIconBadge, { backgroundColor: docMeta.bg }]}>
          <Text style={styles.docBadgeText}>{docMeta.label}</Text>
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={[styles.docTitle, { color: textColor }]} numberOfLines={1}>
            {msg.fileName || 'Document'}
          </Text>
          <Text style={[styles.docSub, { color: metaColor }]}>
            {[formatFileSize(msg.fileSize), docMeta.label].filter(Boolean).join(' · ') || 'Tap to download'}
          </Text>
        </View>
        {isRetrying ? (
          <ActivityIndicator size="small" color={WA_COLORS.emerald} />
        ) : (
          <Feather name={fullUrl ? 'download' : 'refresh-cw'} size={15} color={metaColor} />
        )}
      </TouchableOpacity>
    );
  };

  const displayCaption = (() => {
    if (isDeleted) return null;
    if (group.type === 'album') {
      const cap = group.messages.find((m) => !isPlaceholderMediaText(m.text))?.text;
      return cap || null;
    }
    if (primaryMsg.mediaType && isPlaceholderMediaText(primaryMsg.text)) return null;
    return primaryMsg.text || null;
  })();

  return (
    <View
      style={[
        styles.rowOuter,
        { alignItems: isFromMe ? 'flex-end' : 'flex-start' },
        isHighlighted && styles.highlightedRow,
      ]}
    >
      <TouchableOpacity
        activeOpacity={0.92}
        onLongPress={() => onToggleActions(primaryMsg)}
        onPress={() => {
          if (isActionOpen) onToggleActions(primaryMsg);
        }}
        style={[
          styles.bubble,
          { backgroundColor: bubbleBg },
          isFromMe ? styles.bubbleOut : styles.bubbleIn,
        ]}
      >
        {/* Top Row: Group Participant / Forwarded / Action Chevron */}
        <View style={styles.topMetaRow}>
          <View style={styles.topMetaLeft}>
            {isGroupChat && !isFromMe && senderBadgeName ? (
              <Text style={styles.senderTag} numberOfLines={1}>
                ~ {senderBadgeName}
              </Text>
            ) : null}
            {primaryMsg.isForwarded && !isDeleted ? (
              <View style={styles.forwardedRow}>
                <Feather name="corner-up-right" size={10} color={metaColor} />
                <Text style={[styles.forwardedText, { color: metaColor }]}>Forwarded</Text>
              </View>
            ) : null}
          </View>
          <TouchableOpacity
            onPress={() => onToggleActions(primaryMsg)}
            hitSlop={{ top: 8, bottom: 8, left: 10, right: 6 }}
            style={styles.menuBtn}
          >
            <Feather name="chevron-down" size={13} color={metaColor} />
          </TouchableOpacity>
        </View>

        {/* Quoted Reply Preview */}
        {primaryMsg.quotedMessage && !isDeleted && (
          <TouchableOpacity
            onPress={() => onJumpToMessage(primaryMsg.quotedMessage!.id)}
            style={[
              styles.quoteBox,
              {
                backgroundColor: isDark ? 'rgba(0,0,0,0.28)' : 'rgba(0,0,0,0.06)',
                borderLeftColor: WA_COLORS.emerald,
              },
            ]}
          >
            <Text style={styles.quoteSender} numberOfLines={1}>
              {primaryMsg.quotedMessage.fromMe
                ? 'You'
                : primaryMsg.quotedMessage.participantName ||
                  primaryMsg.quotedMessage.senderName ||
                  primaryMsg.quotedMessage.senderPhone ||
                  'Contact'}
            </Text>
            <Text style={[styles.quoteBody, { color: metaColor }]} numberOfLines={2}>
              {primaryMsg.quotedMessage.text ||
                `[${primaryMsg.quotedMessage.mediaType || 'Media'}]`}
            </Text>
          </TouchableOpacity>
        )}

        {/* Message Body or Deleted Tombstone */}
        {isDeleted ? (
          <View style={styles.deletedRow}>
            <Feather name="slash" size={12} color={metaColor} />
            <Text style={[styles.deletedText, { color: metaColor }]}>
              This message was deleted
            </Text>
          </View>
        ) : (
          <>
            {group.type === 'album' ? renderAlbumGrid() : renderSingleMedia(primaryMsg)}
            {displayCaption ? (
              <WhatsAppFormattedText
                text={displayCaption}
                highlightQuery={searchQuery}
                style={[styles.bodyText, { color: textColor }]}
                linkColor={isDark ? '#38bdf8' : '#0284c7'}
              />
            ) : null}
          </>
        )}

        {/* Footer: Edited + Star + Timestamp + Status Ticks */}
        <View style={styles.footerRow}>
          {primaryMsg.isEdited && !isDeleted ? (
            <Text style={[styles.editedText, { color: metaColor }]}>edited</Text>
          ) : null}
          {primaryMsg.isStarred && !isDeleted ? (
            <Feather name="star" size={10} color="#eab308" />
          ) : null}
          <Text style={[styles.timeText, { color: metaColor }]}>
            {new Date(group.timestamp).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </Text>
          {isFromMe && !isDeleted
            ? renderWhatsAppStatusTick(primaryMsg.status || 'SENT', false, metaColor)
            : null}
        </View>
      </TouchableOpacity>

      {/* Reactions Bar */}
      {groupedReactions.length > 0 && !isDeleted && (
        <View
          style={[
            styles.reactionsStrip,
            {
              backgroundColor: isDark ? '#202c33' : '#ffffff',
              borderColor: isDark ? '#334155' : '#e2e8f0',
            },
          ]}
        >
          {groupedReactions.map((r) => (
            <TouchableOpacity
              key={r.emoji}
              disabled={!canSendMessages}
              onPress={() => onReact(primaryMsg, r.byMe ? '' : r.emoji)}
              style={[
                styles.reactionPill,
                r.byMe && {
                  backgroundColor: isDark ? 'rgba(16,185,129,0.22)' : '#ecfdf5',
                },
              ]}
            >
              <Text style={styles.reactionEmoji}>{r.emoji}</Text>
              {r.count > 1 && (
                <Text style={[styles.reactionCount, { color: metaColor }]}>{r.count}</Text>
              )}
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* Inline Expandable Quick Action & Reaction Tray */}
      {isActionOpen && (
        <View
          style={[
            styles.actionTray,
            {
              backgroundColor: isDark ? '#233138' : '#ffffff',
              borderColor: isDark ? '#334155' : '#e2e8f0',
              alignSelf: isFromMe ? 'flex-end' : 'flex-start',
            },
          ]}
        >
          {canSendMessages && !isDeleted && (
            <View style={[styles.quickEmojiRow, { borderBottomColor: isDark ? '#334155' : '#f1f5f9' }]}>
              {QUICK_REACTION_EMOJIS.map((em) => (
                <TouchableOpacity
                  key={em}
                  onPress={() => onReact(primaryMsg, em)}
                  style={styles.quickEmojiBtn}
                >
                  <Text style={styles.quickEmojiText}>{em}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
          <View style={styles.actionBtnsGrid}>
            {canSendMessages && !isDeleted && (
              <TouchableOpacity onPress={() => onReply(primaryMsg)} style={styles.actionChip}>
                <Feather name="corner-up-left" size={13} color={textColor} />
                <Text style={[styles.actionChipText, { color: textColor }]}>Reply</Text>
              </TouchableOpacity>
            )}
            {Boolean(primaryMsg.text) && !isDeleted && (
              <TouchableOpacity onPress={() => onCopy(primaryMsg)} style={styles.actionChip}>
                <Feather name="copy" size={13} color={textColor} />
                <Text style={[styles.actionChipText, { color: textColor }]}>Copy</Text>
              </TouchableOpacity>
            )}
            {canSendMessages && !isDeleted && (
              <TouchableOpacity onPress={() => onForward(primaryMsg)} style={styles.actionChip}>
                <Feather name="corner-up-right" size={13} color={textColor} />
                <Text style={[styles.actionChipText, { color: textColor }]}>Forward</Text>
              </TouchableOpacity>
            )}
            {!isDeleted && (
              <TouchableOpacity onPress={() => onToggleStar(primaryMsg)} style={styles.actionChip}>
                <Feather
                  name="star"
                  size={13}
                  color={primaryMsg.isStarred ? '#eab308' : textColor}
                />
                <Text style={[styles.actionChipText, { color: textColor }]}>
                  {primaryMsg.isStarred ? 'Unstar' : 'Star'}
                </Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity onPress={() => onShowInfo(primaryMsg)} style={styles.actionChip}>
              <Feather name="info" size={13} color={textColor} />
              <Text style={[styles.actionChipText, { color: textColor }]}>Info</Text>
            </TouchableOpacity>
            {canSendMessages && (
              <TouchableOpacity onPress={() => onRequestDelete(primaryMsg)} style={styles.actionChip}>
                <Feather name="trash-2" size={13} color="#ef4444" />
                <Text style={[styles.actionChipText, { color: '#ef4444' }]}>Delete</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  rowOuter: {
    marginVertical: 3,
    paddingHorizontal: 2,
  },
  highlightedRow: {
    backgroundColor: 'rgba(16,185,129,0.16)',
    borderRadius: 12,
    paddingVertical: 2,
  },
  bubble: {
    maxWidth: '84%',
    minWidth: 100,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingTop: 6,
    paddingBottom: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 2,
    elevation: 1,
  },
  bubbleOut: {
    borderTopRightRadius: 3,
  },
  bubbleIn: {
    borderTopLeftRadius: 3,
  },
  topMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  topMetaLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
  },
  senderTag: {
    fontSize: 10.5,
    fontWeight: '700',
    color: WA_COLORS.emerald,
  },
  forwardedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  forwardedText: {
    fontSize: 10,
    fontStyle: 'italic',
  },
  menuBtn: {
    paddingLeft: 4,
    paddingVertical: 1,
  },
  quoteBox: {
    borderLeftWidth: 3,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 5,
    marginTop: 3,
    marginBottom: 4,
  },
  quoteSender: {
    fontSize: 10.5,
    fontWeight: '700',
    color: WA_COLORS.emerald,
  },
  quoteBody: {
    fontSize: 11,
    marginTop: 1,
  },
  deletedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 3,
  },
  deletedText: {
    fontSize: 12.5,
    fontStyle: 'italic',
  },
  albumGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 3,
    width: 224,
    marginTop: 4,
    marginBottom: 4,
  },
  albumTile: {
    borderRadius: 8,
    overflow: 'hidden',
    position: 'relative',
  },
  albumTileHalf: {
    width: 110,
    height: 115,
  },
  albumTileQuad: {
    width: 110,
    height: 100,
  },
  albumImg: {
    width: '100%',
    height: '100%',
  },
  albumMoreOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(0,0,0,0.52)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  albumMoreText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '800',
  },
  singleImageWrap: {
    marginTop: 4,
    marginBottom: 4,
    borderRadius: 9,
    overflow: 'hidden',
  },
  singleImage: {
    width: 220,
    height: 180,
    borderRadius: 9,
  },
  mediaFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  mediaFallbackBox: {
    width: 220,
    height: 130,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  mediaRetryText: {
    fontSize: 11,
    fontWeight: '600',
  },
  docCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 9,
    borderRadius: 9,
    marginTop: 4,
    marginBottom: 4,
    minWidth: 205,
  },
  docIconBadge: {
    width: 34,
    height: 34,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  docBadgeText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '800',
  },
  docTitle: {
    fontSize: 12,
    fontWeight: '700',
  },
  docSub: {
    fontSize: 10.5,
    marginTop: 1,
  },
  bodyText: {
    fontSize: 13.5,
    lineHeight: 19,
    marginTop: 2,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
    marginTop: 3,
  },
  editedText: {
    fontSize: 9.5,
    fontStyle: 'italic',
  },
  timeText: {
    fontSize: 10,
  },
  reactionsStrip: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 99,
    borderWidth: 1,
    marginTop: -6,
    marginBottom: 4,
    elevation: 2,
  },
  reactionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 99,
  },
  reactionEmoji: {
    fontSize: 12,
  },
  reactionCount: {
    fontSize: 10,
    fontWeight: '700',
  },
  actionTray: {
    marginTop: 4,
    marginBottom: 4,
    borderRadius: 14,
    borderWidth: 1,
    padding: 8,
    maxWidth: '94%',
    elevation: 3,
  },
  quickEmojiRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingBottom: 6,
    marginBottom: 6,
    borderBottomWidth: 1,
  },
  quickEmojiBtn: {
    paddingHorizontal: 5,
    paddingVertical: 2,
  },
  quickEmojiText: {
    fontSize: 18,
  },
  actionBtnsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  actionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: 'rgba(100,116,139,0.08)',
  },
  actionChipText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
});
