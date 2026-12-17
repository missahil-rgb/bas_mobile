// Breadcrumb: bas_mobile/src/components/admin/whatsapp/WhatsAppChatModals.tsx

import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { downloadFileToDevice } from '../../../utils/fileDownloadHelper';
import { WhatsAppFormattedText } from './WhatsAppFormattedText';
import {
  COMPOSER_EMOJI_GROUPS,
  WA_COLORS,
  WhatsAppLiveChatConversationItem,
  WhatsAppLiveChatMessageItem,
  getMediaFullUrl,
} from './whatsappTypes';

// ------------------------------------------------------------------
// 1. Composer Emoji Picker Modal
// ------------------------------------------------------------------
export const WhatsAppEmojiPickerModal: React.FC<{
  visible: boolean;
  onSelect: (emoji: string) => void;
  onClose: () => void;
}> = ({ visible, onSelect, onClose }) => {
  const { theme } = useTheme();
  const {
    translateY,
    panResponder,
    closeWithAnimation,
    handleBackdropPress,
  } = useBottomSheetDismiss({ visible, onClose });

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={closeWithAnimation}>
      <View style={styles.backdrop}>
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={handleBackdropPress}
        />
        <Animated.View
          style={[
            styles.emojiSheet,
            { backgroundColor: theme.surface, transform: [{ translateY }] },
          ]}
        >
          <View {...panResponder.panHandlers} style={styles.sheetTopBar}>
            <View style={styles.grabber} />
            <View style={styles.sheetTitleRow}>
              <Text style={[styles.sheetTitle, { color: theme.text }]}>Insert Emoji</Text>
              <TouchableOpacity onPress={closeWithAnimation}>
                <Feather name="x" size={18} color={theme.textSecondary} />
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView contentContainerStyle={styles.emojiScroll}>
            {COMPOSER_EMOJI_GROUPS.map((group) => (
              <View key={group.label} style={styles.emojiGroup}>
                <Text style={[styles.emojiGroupLabel, { color: theme.textMuted }]}>
                  {group.label}
                </Text>
                <View style={styles.emojiGrid}>
                  {group.emojis.map((emoji) => (
                    <TouchableOpacity
                      key={emoji}
                      onPress={() => onSelect(emoji)}
                      style={styles.emojiCell}
                    >
                      <Text style={styles.emojiChar}>{emoji}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            ))}
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
};

// ------------------------------------------------------------------
// 2. Attachment Choice Sheet + Preview & Caption Send Modal
// ------------------------------------------------------------------
export const WhatsAppAttachmentMenuModal: React.FC<{
  visible: boolean;
  onPickMedia: () => void;
  onPickDocument: () => void;
  onClose: () => void;
}> = ({ visible, onPickMedia, onPickDocument, onClose }) => {
  const { theme, isDark } = useTheme();
  const {
    translateY,
    panResponder,
    closeWithAnimation,
    handleBackdropPress,
  } = useBottomSheetDismiss({ visible, onClose });

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={closeWithAnimation}>
      <View style={styles.backdrop}>
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={handleBackdropPress}
        />
        <Animated.View
          style={[
            styles.attachMenuSheet,
            { backgroundColor: theme.surface, transform: [{ translateY }] },
          ]}
        >
          <View {...panResponder.panHandlers} style={styles.sheetTopBar}>
            <View style={styles.grabber} />
            <View style={styles.sheetTitleRow}>
              <Text style={[styles.sheetTitle, { color: theme.text }]}>Attach to Message</Text>
              <TouchableOpacity onPress={closeWithAnimation}>
                <Feather name="x" size={18} color={theme.textSecondary} />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.attachOptions}>
            <TouchableOpacity
              onPress={() => {
                onClose();
                onPickMedia();
              }}
              style={[
                styles.attachOptionBtn,
                {
                  backgroundColor: isDark ? 'rgba(16,185,129,0.12)' : '#ecfdf5',
                  borderColor: isDark ? 'rgba(16,185,129,0.3)' : '#a7f3d0',
                },
              ]}
            >
              <View style={[styles.attachIconCircle, { backgroundColor: WA_COLORS.emerald }]}>
                <Feather name="image" size={18} color="#ffffff" />
              </View>
              <View>
                <Text style={[styles.attachTitle, { color: theme.text }]}>Photos & Videos</Text>
                <Text style={[styles.attachSub, { color: theme.textSecondary }]}>
                  Pick image or video from gallery
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                onClose();
                onPickDocument();
              }}
              style={[
                styles.attachOptionBtn,
                {
                  backgroundColor: isDark ? 'rgba(59,130,246,0.12)' : '#eff6ff',
                  borderColor: isDark ? 'rgba(59,130,246,0.3)' : '#bfdbfe',
                },
              ]}
            >
              <View style={[styles.attachIconCircle, { backgroundColor: '#2563eb' }]}>
                <Feather name="file-text" size={18} color="#ffffff" />
              </View>
              <View>
                <Text style={[styles.attachTitle, { color: theme.text }]}>Document</Text>
                <Text style={[styles.attachSub, { color: theme.textSecondary }]}>
                  PDF, Excel, Word, ZIP or CSV
                </Text>
              </View>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

export interface PendingWhatsAppAttachment {
  uri: string;
  name: string;
  type: string;
  sizeStr: string;
  isImage: boolean;
}

export const WhatsAppAttachmentPreviewModal: React.FC<{
  attachment: PendingWhatsAppAttachment | null;
  caption: string;
  sending: boolean;
  onChangeCaption: (val: string) => void;
  onSend: () => void;
  onClose: () => void;
}> = ({ attachment, caption, sending, onChangeCaption, onSend, onClose }) => {
  const { theme } = useTheme();
  return (
    <Modal
      visible={Boolean(attachment)}
      transparent
      animationType="fade"
      onRequestClose={() => {
        if (!sending) onClose();
      }}
    >
      <KeyboardAvoidingView
        style={styles.fullscreenOverlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.previewHeader}>
          <Text style={styles.previewHeaderTitle} numberOfLines={1}>
            {attachment?.name || 'Attachment Preview'}
          </Text>
          <TouchableOpacity disabled={sending} onPress={onClose} style={styles.previewCloseBtn}>
            <Feather name="x" size={20} color="#ffffff" />
          </TouchableOpacity>
        </View>

        <View style={styles.previewCenter}>
          {attachment?.isImage ? (
            <Image
              source={{ uri: attachment.uri }}
              style={styles.previewImage}
              resizeMode="contain"
            />
          ) : (
            <View style={[styles.docPreviewCard, { backgroundColor: theme.surface }]}>
              <View style={styles.docPreviewIcon}>
                <Feather name="file-text" size={32} color="#ffffff" />
              </View>
              <Text style={[styles.docPreviewName, { color: theme.text }]} numberOfLines={2}>
                {attachment?.name}
              </Text>
              <Text style={[styles.docPreviewSize, { color: theme.textSecondary }]}>
                {attachment?.sizeStr}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.previewComposerBar}>
          <TextInput
            style={styles.previewCaptionInput}
            placeholder="Add a caption..."
            placeholderTextColor="#94a3b8"
            value={caption}
            onChangeText={onChangeCaption}
            editable={!sending}
          />
          <TouchableOpacity
            disabled={sending}
            onPress={onSend}
            style={[styles.previewSendBtn, { backgroundColor: WA_COLORS.emerald }]}
          >
            {sending ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <Feather name="send" size={18} color="#ffffff" />
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

// ------------------------------------------------------------------
// 3. Fullscreen Image Lightbox Modal (Album Nav + Download + Retry HD)
// ------------------------------------------------------------------
export const WhatsAppLightboxModal: React.FC<{
  album: { images: WhatsAppLiveChatMessageItem[]; currentIndex: number } | null;
  apiUrl: string;
  retryingIds: Set<string>;
  onChangeIndex: (index: number) => void;
  onRetryMedia: (msgId: string) => void;
  onClose: () => void;
}> = ({ album, apiUrl, retryingIds, onChangeIndex, onRetryMedia, onClose }) => {
  const [loadFailed, setLoadFailed] = useState(false);

  const currentMsg = album ? album.images[album.currentIndex] : null;
  const fullUrl = currentMsg ? getMediaFullUrl(apiUrl, currentMsg.mediaUrl) : null;
  const isRetrying = currentMsg ? retryingIds.has(currentMsg.id) : false;

  useEffect(() => {
    setLoadFailed(false);
  }, [album?.currentIndex, currentMsg?.mediaUrl]);

  if (!album || !currentMsg) return null;

  const hasPrev = album.currentIndex > 0;
  const hasNext = album.currentIndex < album.images.length - 1;

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.fullscreenOverlay}>
        <View style={styles.previewHeader}>
          <View style={{ flex: 1 }}>
            <Text style={styles.previewHeaderTitle}>
              {album.images.length > 1
                ? `Photo ${album.currentIndex + 1} of ${album.images.length}`
                : currentMsg.fromMe
                  ? 'You'
                  : currentMsg.senderName || currentMsg.senderPhone}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {fullUrl && (
              <TouchableOpacity
                onPress={() =>
                  downloadFileToDevice({
                    urlOrPath: fullUrl,
                    fileName: currentMsg.fileName || `whatsapp_${currentMsg.id}.jpg`,
                    apiUrl,
                  }).catch(() => {})
                }
                style={styles.previewCloseBtn}
              >
                <Feather name="download" size={18} color="#ffffff" />
              </TouchableOpacity>
            )}
            <TouchableOpacity onPress={onClose} style={styles.previewCloseBtn}>
              <Feather name="x" size={20} color="#ffffff" />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.previewCenter}>
          {fullUrl && !loadFailed ? (
            <Image
              source={{ uri: fullUrl }}
              style={styles.lightboxImg}
              resizeMode="contain"
              onError={() => setLoadFailed(true)}
            />
          ) : (
            <View style={styles.lightboxErrorBox}>
              <Feather name="image" size={40} color="#94a3b8" />
              <Text style={styles.lightboxErrorText}>
                Unable to load full-resolution image.
              </Text>
              <TouchableOpacity
                disabled={isRetrying}
                onPress={() => onRetryMedia(currentMsg.id)}
                style={[styles.retryBtn, { backgroundColor: WA_COLORS.emerald }]}
              >
                {isRetrying ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <>
                    <Feather name="refresh-cw" size={14} color="#ffffff" />
                    <Text style={styles.retryBtnText}>Reload from Phone</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          )}

          {hasPrev && (
            <TouchableOpacity
              onPress={() => onChangeIndex(album.currentIndex - 1)}
              style={[styles.navArrow, { left: 12 }]}
            >
              <Feather name="chevron-left" size={24} color="#ffffff" />
            </TouchableOpacity>
          )}
          {hasNext && (
            <TouchableOpacity
              onPress={() => onChangeIndex(album.currentIndex + 1)}
              style={[styles.navArrow, { right: 12 }]}
            >
              <Feather name="chevron-right" size={24} color="#ffffff" />
            </TouchableOpacity>
          )}
        </View>

        {currentMsg.text &&
        !['📷 Photo', 'Photo', '📷 photo'].includes(currentMsg.text.trim()) ? (
          <View style={styles.lightboxCaptionBar}>
            <WhatsAppFormattedText
              text={currentMsg.text}
              style={styles.lightboxCaptionText}
              linkColor="#38bdf8"
            />
          </View>
        ) : null}
      </View>
    </Modal>
  );
};

// ------------------------------------------------------------------
// 4. Forward Message Picker Modal
// ------------------------------------------------------------------
export const WhatsAppForwardModal: React.FC<{
  message: WhatsAppLiveChatMessageItem | null;
  chats: WhatsAppLiveChatConversationItem[];
  forwarding: boolean;
  onForward: (targetRemoteJid: string) => void;
  onClose: () => void;
}> = ({ message, chats, forwarding, onForward, onClose }) => {
  const { theme, isDark } = useTheme();
  const [query, setQuery] = useState('');

  const {
    translateY,
    panResponder,
    closeWithAnimation,
    handleBackdropPress,
  } = useBottomSheetDismiss({ visible: Boolean(message), onClose });

  const filteredChats = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return chats;
    return chats.filter(
      (c) =>
        (c.name || '').toLowerCase().includes(q) ||
        (c.phoneNumber || '').toLowerCase().includes(q)
    );
  }, [chats, query]);

  if (!message) return null;

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      onRequestClose={() => {
        if (!forwarding) closeWithAnimation();
      }}
    >
      <View style={styles.backdrop}>
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={() => !forwarding && handleBackdropPress()}
        />
        <Animated.View
          style={[
            styles.forwardSheet,
            { backgroundColor: theme.surface, transform: [{ translateY }] },
          ]}
        >
          <View
            {...panResponder.panHandlers}
            style={[styles.headerEmerald, { backgroundColor: WA_COLORS.emeraldDark }]}
          >
            <View style={styles.grabberLight} />
            <View style={styles.sheetTitleRow}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Feather name="corner-up-right" size={16} color="#ffffff" />
                <Text style={styles.headerWhiteTitle}>Forward message to...</Text>
              </View>
              <TouchableOpacity disabled={forwarding} onPress={closeWithAnimation}>
                <Feather name="x" size={18} color="#ffffff" />
              </TouchableOpacity>
            </View>
          </View>

          <View style={[styles.searchBoxWrap, { borderBottomColor: theme.border }]}>
            <View
              style={[
                styles.searchInner,
                { backgroundColor: theme.inputBg, borderColor: theme.border },
              ]}
            >
              <Feather name="search" size={14} color={theme.textMuted} />
              <TextInput
                style={[styles.searchInput, { color: theme.text }]}
                placeholder="Search contact or group..."
                placeholderTextColor={theme.textMuted}
                value={query}
                onChangeText={setQuery}
              />
            </View>
          </View>

          <FlatList
            data={filteredChats}
            keyExtractor={(item) => item.remoteJid}
            style={{ maxHeight: 380 }}
            ListEmptyComponent={
              <Text style={[styles.emptySearchText, { color: theme.textMuted }]}>
                No matching chats found
              </Text>
            }
            renderItem={({ item }) => {
              const displayName = item.isSelf
                ? 'You (Message Yourself)'
                : item.name || item.phoneNumber || item.remoteJid;
              return (
                <TouchableOpacity
                  disabled={forwarding}
                  onPress={() => onForward(item.remoteJid)}
                  style={[
                    styles.forwardRow,
                    { borderBottomColor: theme.border },
                  ]}
                >
                  <View style={[styles.forwardAvatar, { backgroundColor: WA_COLORS.emerald }]}>
                    <Text style={styles.forwardAvatarText}>
                      {item.isSelf ? '⭐' : item.isGroup ? '👥' : displayName.charAt(0).toUpperCase()}
                    </Text>
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={[styles.forwardName, { color: theme.text }]} numberOfLines={1}>
                      {displayName}
                    </Text>
                    <Text style={[styles.forwardSub, { color: theme.textSecondary }]} numberOfLines={1}>
                      {item.isGroup ? 'Group Chat' : item.phoneNumber}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.forwardSendPill,
                      {
                        backgroundColor: isDark ? 'rgba(5,150,105,0.2)' : '#ecfdf5',
                      },
                    ]}
                  >
                    <Text style={[styles.forwardSendText, { color: WA_COLORS.emerald }]}>
                      Send
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            }}
          />
        </Animated.View>
      </View>
    </Modal>
  );
};

// ------------------------------------------------------------------
// 5. Message Info Modal
// ------------------------------------------------------------------
export const WhatsAppMessageInfoModal: React.FC<{
  message: WhatsAppLiveChatMessageItem | null;
  chatTitle: string;
  onClose: () => void;
}> = ({ message, chatTitle, onClose }) => {
  const { theme } = useTheme();
  const {
    translateY,
    panResponder,
    closeWithAnimation,
    handleBackdropPress,
  } = useBottomSheetDismiss({ visible: Boolean(message), onClose });

  if (!message) return null;

  const statusLabel = (() => {
    switch (message.status) {
      case 'READ':
        return { title: 'Read', desc: 'Recipient has opened and read this message', color: WA_COLORS.readTick };
      case 'DELIVERED':
        return { title: 'Delivered', desc: 'Message reached recipient device', color: theme.textSecondary };
      case 'PENDING':
        return { title: 'Pending', desc: 'Waiting for WhatsApp server acknowledgement', color: theme.textMuted };
      case 'FAILED':
        return { title: 'Failed', desc: 'Message failed to send', color: '#ef4444' };
      default:
        return { title: 'Sent', desc: 'Dispatched from WhatsApp', color: theme.textSecondary };
    }
  })();

  return (
    <Modal visible transparent animationType="fade" onRequestClose={closeWithAnimation}>
      <View style={styles.backdrop}>
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={handleBackdropPress}
        />
        <Animated.View
          style={[
            styles.infoSheet,
            { backgroundColor: theme.surface, transform: [{ translateY }] },
          ]}
        >
          <View
            {...panResponder.panHandlers}
            style={[styles.headerEmerald, { backgroundColor: WA_COLORS.emeraldDark }]}
          >
            <View style={styles.grabberLight} />
            <View style={styles.sheetTitleRow}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Feather name="info" size={16} color="#ffffff" />
                <Text style={styles.headerWhiteTitle}>Message Info</Text>
              </View>
              <TouchableOpacity onPress={closeWithAnimation}>
                <Feather name="x" size={18} color="#ffffff" />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.infoBody}>
            <View
              style={[
                styles.infoPreviewBox,
                { backgroundColor: theme.inputBg, borderColor: theme.border },
              ]}
            >
              <Text style={[styles.infoPreviewText, { color: theme.text }]} numberOfLines={4}>
                {message.isDeleted
                  ? 'Deleted message'
                  : message.text || `[${message.mediaType || 'Media'}]`}
              </Text>
            </View>

            <View
              style={[
                styles.infoCard,
                { backgroundColor: theme.card, borderColor: theme.border },
              ]}
            >
              <Text style={[styles.infoLabel, { color: statusLabel.color }]}>
                Status: {statusLabel.title}
              </Text>
              <Text style={[styles.infoSub, { color: theme.textSecondary }]}>
                {statusLabel.desc}
              </Text>
            </View>

            <View style={styles.infoGrid}>
              <View style={[styles.infoCell, { backgroundColor: theme.inputBg }]}>
                <Text style={[styles.infoCellLabel, { color: theme.textMuted }]}>Conversation</Text>
                <Text style={[styles.infoCellVal, { color: theme.text }]} numberOfLines={1}>
                  {chatTitle}
                </Text>
              </View>
              <View style={[styles.infoCell, { backgroundColor: theme.inputBg }]}>
                <Text style={[styles.infoCellLabel, { color: theme.textMuted }]}>Timestamp</Text>
                <Text style={[styles.infoCellVal, { color: theme.text }]} numberOfLines={1}>
                  {new Date(message.timestamp).toLocaleString()}
                </Text>
              </View>
              <View style={[styles.infoCell, { backgroundColor: theme.inputBg }]}>
                <Text style={[styles.infoCellLabel, { color: theme.textMuted }]}>Channel</Text>
                <Text style={[styles.infoCellVal, { color: theme.text }]} numberOfLines={1}>
                  {message.instanceId}
                </Text>
              </View>
              <View style={[styles.infoCell, { backgroundColor: theme.inputBg }]}>
                <Text style={[styles.infoCellLabel, { color: theme.textMuted }]}>Flags</Text>
                <Text style={[styles.infoCellVal, { color: theme.text }]} numberOfLines={1}>
                  {[
                    message.isStarred ? 'Starred' : '',
                    message.isForwarded ? 'Forwarded' : message.isEdited ? 'Edited' : 'Standard',
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </Text>
              </View>
            </View>
            <Text style={[styles.infoIdText, { color: theme.textMuted }]} numberOfLines={1}>
              ID: {message.id}
            </Text>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

// ------------------------------------------------------------------
// 6. Delete Message Confirmation Modal
// ------------------------------------------------------------------
export const WhatsAppDeleteModal: React.FC<{
  message: WhatsAppLiveChatMessageItem | null;
  deleting: boolean;
  onDelete: (forEveryone: boolean) => void;
  onClose: () => void;
}> = ({ message, deleting, onDelete, onClose }) => {
  const { theme } = useTheme();
  if (!message) return null;

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      onRequestClose={() => {
        if (!deleting) onClose();
      }}
    >
      <View style={styles.centerBackdrop}>
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={() => !deleting && onClose()}
        />
        <View
          style={[
            styles.deleteDialog,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <View style={styles.deleteTitleRow}>
            <Feather name="trash-2" size={16} color="#ef4444" />
            <Text style={[styles.deleteTitle, { color: theme.text }]}>Delete message?</Text>
          </View>
          <Text style={[styles.deleteDesc, { color: theme.textSecondary }]}>
            {message.fromMe
              ? 'You can delete this message for everyone on WhatsApp or only remove it from BAS Live Desk.'
              : 'This will remove the message from BAS Live Desk view.'}
          </Text>

          <View style={styles.deleteActions}>
            {message.fromMe && !message.isDeleted && (
              <TouchableOpacity
                disabled={deleting}
                onPress={() => onDelete(true)}
                style={[styles.deleteBtnPrimary, { backgroundColor: '#dc2626' }]}
              >
                <Text style={styles.deleteBtnPrimaryText}>
                  {deleting ? 'Deleting...' : 'Delete for everyone'}
                </Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              disabled={deleting}
              onPress={() => onDelete(false)}
              style={[styles.deleteBtnSecondary, { backgroundColor: theme.inputBg }]}
            >
              <Text style={[styles.deleteBtnSecondaryText, { color: theme.text }]}>
                Delete for me
              </Text>
            </TouchableOpacity>
            <TouchableOpacity disabled={deleting} onPress={onClose} style={styles.deleteCancelBtn}>
              <Text style={[styles.deleteCancelText, { color: theme.textSecondary }]}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const { width: SCREEN_W } = Dimensions.get('window');

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'flex-end',
  },
  centerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  sheetTopBar: {
    paddingTop: 8,
    paddingBottom: 10,
    paddingHorizontal: 16,
  },
  grabber: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#cbd5e1',
    alignSelf: 'center',
    marginBottom: 10,
  },
  grabberLight: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.45)',
    alignSelf: 'center',
    marginBottom: 8,
  },
  sheetTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sheetTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  emojiSheet: {
    maxHeight: '55%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: Platform.OS === 'ios' ? 30 : 18,
  },
  emojiScroll: {
    paddingHorizontal: 16,
    gap: 12,
  },
  emojiGroup: {
    gap: 6,
  },
  emojiGroupLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  emojiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
  },
  emojiCell: {
    width: Math.floor((SCREEN_W - 60) / 8),
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emojiChar: {
    fontSize: 22,
  },
  attachMenuSheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: Platform.OS === 'ios' ? 34 : 22,
  },
  attachOptions: {
    padding: 16,
    gap: 10,
  },
  attachOptionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  attachIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  attachTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  attachSub: {
    fontSize: 11.5,
    marginTop: 1,
  },
  fullscreenOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.95)',
    justifyContent: 'space-between',
  },
  previewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Platform.OS === 'ios' ? 54 : 20,
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  previewHeaderTitle: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
    flex: 1,
    marginRight: 10,
  },
  previewCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  previewImage: {
    width: '100%',
    height: '85%',
  },
  lightboxImg: {
    width: '100%',
    height: '85%',
  },
  docPreviewCard: {
    width: '86%',
    maxWidth: 320,
    borderRadius: 18,
    padding: 24,
    alignItems: 'center',
    gap: 8,
  },
  docPreviewIcon: {
    width: 60,
    height: 60,
    borderRadius: 16,
    backgroundColor: '#2563eb',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  docPreviewName: {
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
  },
  docPreviewSize: {
    fontSize: 12,
  },
  previewComposerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    paddingBottom: Platform.OS === 'ios' ? 32 : 16,
  },
  previewCaptionInput: {
    flex: 1,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#1f2937',
    color: '#ffffff',
    paddingHorizontal: 16,
    fontSize: 14,
  },
  previewSendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lightboxErrorBox: {
    alignItems: 'center',
    gap: 12,
    padding: 24,
  },
  lightboxErrorText: {
    color: '#cbd5e1',
    fontSize: 13,
    textAlign: 'center',
  },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 10,
  },
  retryBtnText: {
    color: '#ffffff',
    fontSize: 12.5,
    fontWeight: '700',
  },
  navArrow: {
    position: 'absolute',
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lightboxCaptionBar: {
    paddingHorizontal: 20,
    paddingVertical: 14,
    paddingBottom: Platform.OS === 'ios' ? 34 : 18,
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  lightboxCaptionText: {
    color: '#ffffff',
    fontSize: 13.5,
    textAlign: 'center',
  },
  forwardSheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    overflow: 'hidden',
    paddingBottom: Platform.OS === 'ios' ? 28 : 14,
  },
  infoSheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    overflow: 'hidden',
    paddingBottom: Platform.OS === 'ios' ? 32 : 18,
  },
  headerEmerald: {
    paddingTop: 8,
    paddingBottom: 12,
    paddingHorizontal: 16,
  },
  headerWhiteTitle: {
    color: '#ffffff',
    fontSize: 14.5,
    fontWeight: '700',
  },
  searchBoxWrap: {
    padding: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  searchInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
  },
  emptySearchText: {
    padding: 28,
    textAlign: 'center',
    fontSize: 12.5,
  },
  forwardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  forwardAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  forwardAvatarText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  forwardName: {
    fontSize: 13,
    fontWeight: '700',
  },
  forwardSub: {
    fontSize: 11,
  },
  forwardSendPill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 99,
  },
  forwardSendText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  infoBody: {
    padding: 16,
    gap: 12,
  },
  infoPreviewBox: {
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  infoPreviewText: {
    fontSize: 12.5,
    lineHeight: 17,
  },
  infoCard: {
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    gap: 2,
  },
  infoLabel: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  infoSub: {
    fontSize: 11.5,
  },
  infoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  infoCell: {
    width: '48.5%',
    padding: 10,
    borderRadius: 10,
    gap: 2,
  },
  infoCellLabel: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  infoCellVal: {
    fontSize: 12,
    fontWeight: '600',
  },
  infoIdText: {
    fontSize: 10,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  deleteDialog: {
    width: '100%',
    maxWidth: 320,
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    gap: 10,
  },
  deleteTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  deleteTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  deleteDesc: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  deleteActions: {
    gap: 8,
    marginTop: 4,
  },
  deleteBtnPrimary: {
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  deleteBtnPrimaryText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  deleteBtnSecondary: {
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  deleteBtnSecondaryText: {
    fontSize: 13,
    fontWeight: '700',
  },
  deleteCancelBtn: {
    paddingVertical: 8,
    alignItems: 'center',
  },
  deleteCancelText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
});
