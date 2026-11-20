import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  FlatList,
  Image,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Modal,
  StatusBar,
  Keyboard,
  BackHandler,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { Brand } from '../../../constants/theme';
import { SkeletonLoader } from '../../common';
import { useTheme } from '../../../hooks/useTheme';
import {
  chatService,
  Conversation,
  Message,
  SelectedFile,
} from '../../../services/chatService';
import { chatStorageService } from '../../../services/chatStorageService';
import { buildFileUrl, getProductionFileUrl } from '../../../utils/fileHelper';
import { downloadFileToDevice } from '../../../utils/fileDownloadHelper';
import { getSocket } from '../../../utils/socketClient';
import { SwipeableMessageRow } from './SwipeableMessageRow';
import { MessageOptionsMenuModal } from './MessageOptionsMenuModal';
import { EditMessageModal } from './EditMessageModal';
import { ProfilePhotoPreviewModal } from './ProfilePhotoPreviewModal';
import { copyTextToClipboard } from '../../../utils/clipboardHelper';
import { triggerVibration } from './chatNotificationHelper';

interface ActiveChatScreenProps {
  conversation: Conversation;
  currentUserId?: string;
  apiUrl: string;
  token: string;
  isOnline?: boolean;
  onBack: () => void;
  onOpenDetails?: () => void;
  onRefreshConversations?: () => void;
}

export const ActiveChatScreen: React.FC<ActiveChatScreenProps> = ({
  conversation,
  currentUserId,
  apiUrl,
  token,
  isOnline = false,
  onBack,
  onOpenDetails,
  onRefreshConversations,
}) => {
  const { theme, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const topInset = Math.max(
    insets.top,
    Platform.OS === 'android' ? StatusBar.currentHeight || 24 : 0
  );

  const [messages, setMessages] = useState<Message[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  const [selectedFile, setSelectedFile] = useState<SelectedFile | null>(null);
  const [replyingTo, setReplyingTo] = useState<Message | null>(null);

  // Dynamic header height to calibrate KeyboardAvoidingView offset precisely
  const [headerHeight, setHeaderHeight] = useState(
    (topInset > 0 ? topInset + 6 : 14) + 48
  );
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);

  // Fullscreen Image preview
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);
  const [isProfilePreviewOpen, setIsProfilePreviewOpen] = useState(false);
  const [headerAvatarError, setHeaderAvatarError] = useState(false);
  const [headerTriedProd, setHeaderTriedProd] = useState(false);

  // Custom Message Options & Edit states (non-default UI)
  const [selectedMessageForOptions, setSelectedMessageForOptions] =
    useState<Message | null>(null);
  const [isOptionsModalOpen, setIsOptionsModalOpen] = useState(false);
  const [editingMessage, setEditingMessage] = useState<Message | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Track expanded message IDs for long messages (View more / View less)
  const [expandedMessages, setExpandedMessages] = useState<Record<string, boolean>>({});

  const toggleExpandMessage = useCallback((messageId: string) => {
    setExpandedMessages((prev) => ({
      ...prev,
      [messageId]: !prev[messageId],
    }));
  }, []);

  const showToast = useCallback((msg: string) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToastMessage(msg);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 2200);
  }, []);

  const flatListRef = useRef<FlatList>(null);
  const isUserScrolling = useRef(false);

  const scrollToBottom = useCallback((animated = false) => {
    try {
      const responder = flatListRef.current?.getScrollResponder?.();
      if (responder && typeof responder.scrollToEnd === 'function') {
        responder.scrollToEnd({ animated });
        return;
      }
    } catch {
      // ignore
    }
    try {
      flatListRef.current?.scrollToOffset({ offset: 999999, animated });
    } catch {
      flatListRef.current?.scrollToEnd({ animated });
    }
  }, []);

  const isGroup = conversation.type === 'GROUP';

  // Listen for keyboard show/hide events to control padding and scroll
  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, () => {
      setIsKeyboardVisible(true);
      setTimeout(() => {
        scrollToBottom(true);
      }, 50);
    });

    const hideSub = Keyboard.addListener(hideEvent, () => {
      setIsKeyboardVisible(false);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [scrollToBottom]);

  // Handle hardware back press on Android to return to chat list smoothly
  useEffect(() => {
    const onBackPress = () => {
      onBack();
      return true;
    };
    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, [onBack]);

  // Manual sync for the header button
  const handleManualSync = useCallback(async () => {
    try {
      const synced = await chatStorageService.syncConversation(
        apiUrl,
        token,
        conversation.id
      );
      if (synced && synced.length > 0) {
        setMessages(synced);
      }
      showToast('Synced with server ✓');
    } catch {
      // quiet ignore
    }
  }, [apiUrl, token, conversation.id, showToast]);

  // Load history from local single-file storage instantly, then incrementally sync delta from server
  useEffect(() => {
    let isMounted = true;
    isUserScrolling.current = false;

    const loadAndSync = async () => {
      // Step 1: Load old chats from local storage IMMEDIATELY (no blank screen, no reload delay!)
      const cached = await chatStorageService.getMessages(conversation.id);
      if (isMounted && cached.length > 0) {
        setMessages(cached);
        setLoadingHistory(false);
      }

      // Step 2: Incrementally fetch new chats from server (between lastMessageTime and now)
      try {
        const synced = await chatStorageService.syncConversation(
          apiUrl,
          token,
          conversation.id
        );
        if (isMounted) {
          if (synced && synced.length > 0) {
            setMessages(synced);
          }
          setLoadingHistory(false);
        }
        // Mark as read in background without blocking
        chatService.markRead(apiUrl, token, conversation.id).catch(() => { });
      } catch (err) {
        if (isMounted) {
          setLoadingHistory(false);
        }
      }
    };

    loadAndSync();

    // Step 3: Periodic incremental delta sync (every 15s)
    const pollInterval = setInterval(async () => {
      try {
        const synced = await chatStorageService.syncConversation(
          apiUrl,
          token,
          conversation.id
        );
        if (isMounted && synced && synced.length > 0) {
          setMessages(synced);
        }
      } catch {
        // quiet ignore on background poll
      }
    }, 15000);

    return () => {
      isMounted = false;
      clearInterval(pollInterval);
    };
  }, [conversation.id, apiUrl, token]);

  // Ensure window opens directly at the last message on initial load
  useEffect(() => {
    if (!loadingHistory && messages.length > 0) {
      requestAnimationFrame(() => {
        scrollToBottom(false);
      });
      const timer1 = setTimeout(() => {
        scrollToBottom(false);
      }, 60);
      const timer2 = setTimeout(() => {
        scrollToBottom(false);
      }, 180);
      return () => {
        clearTimeout(timer1);
        clearTimeout(timer2);
      };
    }
  }, [loadingHistory, messages.length, scrollToBottom]);

  // Listen for real-time messages for this active conversation
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const handleIncomingMessage = async (msg: Message) => {
      if (msg && msg.conversationId === conversation.id) {
        // Store incoming received message in local single-file storage
        await chatStorageService.appendMessage(conversation.id, msg);

        setMessages((prev) => chatStorageService.mergeMessages(prev, [msg]));

        // Mark as read immediately
        chatService.markRead(apiUrl, token, conversation.id).catch(() => { });

        setTimeout(() => {
          scrollToBottom(true);
        }, 80);
      }
    };

    socket.on('new_message', handleIncomingMessage);

    return () => {
      socket.off('new_message', handleIncomingMessage);
    };
  }, [conversation.id, apiUrl, token, scrollToBottom]);

  // Determine chat display info
  const chatInfo = useMemo(() => {
    if (isGroup) {
      return {
        name: conversation.name || 'Group Chat',
        subtitle: `${conversation.participants?.length || 0} members`,
        avatarUrl: null,
        initial: (conversation.name?.[0] || 'G').toUpperCase(),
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
        subtitle: isOnline ? 'Active now' : 'Offline',
        avatarUrl,
        initial,
      };
    }

    return {
      name: conversation.name || 'Direct Message',
      subtitle: 'Direct Message',
      avatarUrl: null,
      initial: 'U',
    };
  }, [conversation, currentUserId, isGroup, isOnline, apiUrl]);

  const otherParticipant = conversation.participants?.find((p) => p.userId !== currentUserId);
  const effectiveHeaderAvatar = useMemo(() => {
    if (!chatInfo.avatarUrl || headerAvatarError) return null;
    if (headerTriedProd && otherParticipant?.profilePicture) {
      return getProductionFileUrl(otherParticipant.profilePicture);
    }
    return chatInfo.avatarUrl;
  }, [chatInfo.avatarUrl, headerAvatarError, headerTriedProd, otherParticipant?.profilePicture]);

  // File pickers
  const handlePickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: false,
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets[0]) {
        const asset = result.assets[0];
        const filename = asset.fileName || asset.uri.split('/').pop() || 'photo.jpg';
        setSelectedFile({
          uri: asset.uri,
          name: filename,
          type: asset.mimeType || 'image/jpeg',
          size: asset.fileSize,
        });
      }
    } catch (e: any) {
      Alert.alert('Error', 'Unable to pick image.');
    }
  };

  const handlePickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: '*/*',
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets && result.assets[0]) {
        const asset = result.assets[0];
        setSelectedFile({
          uri: asset.uri,
          name: asset.name,
          type: asset.mimeType || 'application/octet-stream',
          size: asset.size,
        });
      }
    } catch (e: any) {
      Alert.alert('Error', 'Unable to pick document.');
    }
  };

  const showAttachmentOptions = () => {
    Alert.alert('Send Attachment', 'Choose the attachment type to upload:', [
      { text: 'Photo / Gallery', onPress: handlePickImage },
      { text: 'Document / File', onPress: handlePickDocument },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  // Send message
  const handleSendMessage = async () => {
    const trimmed = inputText.trim();
    if (!trimmed && !selectedFile) return;

    setSending(true);
    const content = trimmed;
    const file = selectedFile;
    const parentId = replyingTo?.id;

    // Reset local inputs immediately
    setInputText('');
    setSelectedFile(null);
    setReplyingTo(null);

    try {
      const sentMsg = await chatService.sendMessage(apiUrl, token, {
        conversationId: conversation.id,
        content: content || undefined,
        file: file || undefined,
        parentMessageId: parentId || undefined,
      });

      if (sentMsg) {
        // Store sent message in local single-file storage immediately
        await chatStorageService.appendMessage(conversation.id, sentMsg);
        setMessages((prev) => chatStorageService.mergeMessages(prev, [sentMsg]));
        isUserScrolling.current = false;
        setTimeout(() => {
          scrollToBottom(true);
        }, 60);
      }
    } catch (err: any) {
      Alert.alert('Send Error', err.message || 'Failed to send message.');
    } finally {
      setSending(false);
    }
  };

  const handleMessageLongPress = useCallback((msg: Message) => {
    triggerVibration();
    setSelectedMessageForOptions(msg);
    setIsOptionsModalOpen(true);
  }, []);

  const handleCopyText = useCallback(
    async (text: string) => {
      const ok = await copyTextToClipboard(text);
      if (ok) {
        showToast('Copied to clipboard ✓');
      }
    },
    [showToast]
  );

  const handleStartEdit = useCallback((msg: Message) => {
    setEditingMessage(msg);
    setIsEditModalOpen(true);
  }, []);

  const handleSaveEdit = useCallback(
    async (messageId: string, newContent: string) => {
      await chatService.editMessage(apiUrl, token, messageId, newContent);
      await chatStorageService.updateMessage(conversation.id, messageId, {
        content: newContent,
        isEdited: true,
      });
      setMessages((prev) =>
        prev.map((m) =>
          m.id === messageId ? { ...m, content: newContent, isEdited: true } : m
        )
      );
      showToast('Message updated ✓');
    },
    [apiUrl, token, conversation.id, showToast]
  );

  const handleConfirmDelete = useCallback(
    async (messageId: string) => {
      await chatService.deleteMessage(apiUrl, token, messageId);
      const deletedAt = new Date().toISOString();
      await chatStorageService.updateMessage(conversation.id, messageId, {
        deletedAt,
      });
      setMessages((prev) =>
        prev.map((m) =>
          m.id === messageId
            ? { ...m, deletedAt }
            : m
        )
      );
      showToast('Message deleted ✓');
    },
    [apiUrl, token, conversation.id, showToast]
  );

  const formatMessageTime = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  // Render individual message bubble
  const renderMessageItem = ({ item }: { item: Message }) => {
    const isMe = item.senderId === currentUserId;
    const isDeleted = !!item.deletedAt;
    const isLongMessage =
      !isDeleted &&
      !!item.content &&
      (item.content.length > 200 || item.content.split('\n').length > 5);
    const isExpanded = !!expandedMessages[item.id];

    const attachmentUrl = item.filePath ? buildFileUrl(item.filePath, apiUrl) : null;
    const isImageAttachment =
      attachmentUrl &&
      (/\.(jpg|jpeg|png|gif|webp)$/i.test(item.filePath || '') ||
        item.fileType?.startsWith('image/'));

    return (
      <SwipeableMessageRow
        key={item.id}
        onReply={() => setReplyingTo(item)}
        disabled={isDeleted}
      >
        <View
          style={[
            styles.messageRow,
            isMe ? styles.messageRowMe : styles.messageRowOther,
          ]}
        >
          {/* Incoming sender avatar for group */}
          {!isMe && isGroup && (
            <View style={styles.senderAvatarBox}>
              <Text style={styles.senderAvatarText}>
                {(item.sender?.employee?.firstName?.[0] ||
                  item.sender?.username?.[0] ||
                  'U'
                ).toUpperCase()}
              </Text>
            </View>
          )}

          <TouchableOpacity
            style={[
              styles.bubble,
              isMe
                ? [
                  styles.bubbleMe,
                  { backgroundColor: Brand.orange, borderColor: Brand.orange },
                ]
                : [
                  styles.bubbleOther,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ],
            ]}
            activeOpacity={0.8}
            onLongPress={() => handleMessageLongPress(item)}
          >
            {/* Sender Name in group */}
            {!isMe && isGroup && (
              <Text style={styles.groupSenderName}>
                {item.sender?.employee?.firstName
                  ? `${item.sender.employee.firstName} ${item.sender.employee.lastName || ''}`.trim()
                  : item.sender?.username || 'Member'}
              </Text>
            )}

            {/* Quoted parent message preview */}
            {item.parentMessage && !isDeleted && (
              <View
                style={[
                  styles.replyQuoteBox,
                  {
                    backgroundColor: isMe
                      ? 'rgba(0,0,0,0.15)'
                      : isDark
                        ? '#111827'
                        : '#f1f5f9',
                    borderLeftColor: isMe ? '#ffffff' : Brand.orange,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.replyQuoteSender,
                    { color: isMe ? '#ffffff' : Brand.orange },
                  ]}
                >
                  {item.parentMessage.sender?.employee?.firstName ||
                    item.parentMessage.sender?.username ||
                    'Replied message'}
                </Text>
                <Text
                  style={[
                    styles.replyQuoteContent,
                    { color: isMe ? 'rgba(255,255,255,0.85)' : theme.textSecondary },
                  ]}
                  numberOfLines={2}
                >
                  {item.parentMessage.content || 'Attachment'}
                </Text>
              </View>
            )}

            {/* Deleted state */}
            {isDeleted ? (
              <Text
                style={[
                  styles.deletedText,
                  { color: isMe ? 'rgba(255,255,255,0.7)' : theme.textMuted },
                ]}
              >
                🚫 This message was deleted
              </Text>
            ) : (
              <>
                {/* Image Attachment */}
                {isImageAttachment && attachmentUrl && (
                  <TouchableOpacity
                    onPress={() => setPreviewImageUrl(attachmentUrl)}
                    activeOpacity={0.9}
                    style={styles.attachmentImgWrap}
                  >
                    <Image source={{ uri: attachmentUrl }} style={styles.attachmentImg} />
                  </TouchableOpacity>
                )}

                {/* Document / File Attachment */}
                {attachmentUrl && !isImageAttachment && (
                  <TouchableOpacity
                    style={[
                      styles.fileAttachmentCard,
                      {
                        backgroundColor: isMe
                          ? 'rgba(0,0,0,0.15)'
                          : isDark
                            ? '#141414'
                            : '#f8fafc',
                        borderColor: isMe ? 'rgba(255,255,255,0.2)' : theme.border,
                      },
                    ]}
                    activeOpacity={0.7}
                    onPress={() => {
                      downloadFileToDevice({
                        urlOrPath: item.filePath!,
                        fileName: item.fileName,
                        apiUrl,
                        token,
                      });
                    }}
                  >
                    <Feather
                      name="file-text"
                      size={22}
                      color={isMe ? '#ffffff' : Brand.orange}
                    />
                    <View style={styles.fileAttachmentInfo}>
                      <Text
                        style={[
                          styles.fileAttachmentName,
                          { color: isMe ? '#ffffff' : theme.text },
                        ]}
                        numberOfLines={1}
                      >
                        {item.fileName || 'Attachment Document'}
                      </Text>
                      {item.fileSize ? (
                        <Text
                          style={[
                            styles.fileAttachmentSize,
                            {
                              color: isMe
                                ? 'rgba(255,255,255,0.7)'
                                : theme.textSecondary,
                            },
                          ]}
                        >
                          {(item.fileSize / 1024).toFixed(1)} KB
                        </Text>
                      ) : null}
                    </View>
                    <Feather
                      name="download"
                      size={18}
                      color={isMe ? '#ffffff' : Brand.orange}
                      style={{ marginLeft: 8 }}
                    />
                  </TouchableOpacity>
                )}

                {/* Message text content */}
                {item.content ? (
                  <View style={styles.textContentWrap}>
                    <Text
                      style={[
                        styles.messageText,
                        { color: isMe ? '#ffffff' : theme.text },
                      ]}
                      numberOfLines={isLongMessage && !isExpanded ? 5 : undefined}
                    >
                      {item.content}
                    </Text>

                    {isLongMessage && (
                      <TouchableOpacity
                        onPress={() => toggleExpandMessage(item.id)}
                        hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                        style={[
                          styles.viewMoreBtn,
                          isMe ? styles.viewMoreBtnMe : styles.viewMoreBtnOther,
                        ]}
                        activeOpacity={0.7}
                      >
                        <Text
                          style={[
                            styles.viewMoreText,
                            { color: isMe ? '#ffffff' : Brand.orange },
                          ]}
                        >
                          {isExpanded ? 'View less' : 'View more'}
                        </Text>
                        <Feather
                          name={isExpanded ? 'chevron-up' : 'chevron-down'}
                          size={12}
                          color={isMe ? '#ffffff' : Brand.orange}
                        />
                      </TouchableOpacity>
                    )}
                  </View>
                ) : null}
              </>
            )}

            {/* Timestamp and Double Checkmark */}
            <View style={styles.metaRow}>
              {item.isEdited && !isDeleted && (
                <Text
                  style={[
                    styles.editedIndicator,
                    {
                      color: isMe
                        ? 'rgba(255,255,255,0.7)'
                        : theme.textMuted,
                    },
                  ]}
                >
                  edited
                </Text>
              )}
              <Text
                style={[
                  styles.timeText,
                  { color: isMe ? 'rgba(255,255,255,0.75)' : theme.textMuted },
                ]}
              >
                {formatMessageTime(item.createdAt)}
              </Text>
              {isMe && (
                <Feather
                  name="check"
                  size={12}
                  color="rgba(255,255,255,0.85)"
                  style={styles.checkIcon}
                />
              )}
            </View>
          </TouchableOpacity>
        </View>
      </SwipeableMessageRow>
    );
  };

  return (
    <View style={[styles.rootContainer, { backgroundColor: theme.headerBg }]}>
      {/* Pinned Top Header App Bar (Outside KeyboardAvoidingView so it never collapses or moves) */}
      <View
        style={[
          styles.headerBar,
          {
            backgroundColor: theme.headerBg,
            borderBottomColor: theme.headerBorder,
            paddingTop: topInset > 0 ? topInset + 6 : 14,
          },
        ]}
        onLayout={(e) => {
          const h = e.nativeEvent.layout.height;
          if (h > 0 && Math.abs(h - headerHeight) > 1) {
            setHeaderHeight(h);
          }
        }}
      >
        <TouchableOpacity
          style={styles.headerBackBtn}
          onPress={onBack}
          activeOpacity={0.7}
        >
          <Feather name="arrow-left" size={22} color={theme.text} />
        </TouchableOpacity>

        {/* Profile / Group Avatar (Tap opens WhatsApp-style profile preview modal) */}
        <TouchableOpacity
          style={styles.headerAvatarWrap}
          onPress={() => setIsProfilePreviewOpen(true)}
          activeOpacity={0.75}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          {effectiveHeaderAvatar ? (
            <Image
              key={effectiveHeaderAvatar}
              source={{ uri: effectiveHeaderAvatar }}
              style={styles.headerAvatar}
              onError={() => {
                if (!headerTriedProd) {
                  setHeaderTriedProd(true);
                } else {
                  setHeaderAvatarError(true);
                }
              }}
            />
          ) : (
            <View
              style={[
                styles.headerAvatarBox,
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
                  size={16}
                  color={isDark ? '#94a3b8' : '#475569'}
                />
              ) : (
                <Text style={styles.headerAvatarInitial}>{chatInfo.initial}</Text>
              )}
            </View>
          )}

          {!isGroup && isOnline && <View style={styles.headerOnlineDot} />}
        </TouchableOpacity>

        {/* Titles */}
        <View style={styles.headerTextWrap}>
          <Text style={[styles.headerTitle, { color: theme.text }]} numberOfLines={1}>
            {chatInfo.name}
          </Text>
          <Text
            style={[
              styles.headerSubtitle,
              { color: isOnline ? '#10b981' : theme.textSecondary },
            ]}
            numberOfLines={1}
          >
            {chatInfo.subtitle}
          </Text>
        </View>

        {/* Right Action (Group Info or Options) */}
        {isGroup ? (
          <TouchableOpacity
            style={styles.headerActionBtn}
            onPress={onOpenDetails}
            activeOpacity={0.7}
          >
            <Feather name="info" size={20} color={Brand.orange} />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={styles.headerActionBtn}
            onPress={handleManualSync}
            activeOpacity={0.7}
          >
            <Feather name="rotate-cw" size={18} color={theme.textMuted} />
          </TouchableOpacity>
        )}
      </View>

      {/* Message Feed & Input (Inside KeyboardAvoidingView) */}
      <KeyboardAvoidingView
        style={[styles.keyboardContainer, { backgroundColor: theme.background }]}
        behavior={
          Platform.OS === 'ios'
            ? 'padding'
            : Platform.OS === 'android'
              ? 'height'
              : undefined
        }
        keyboardVerticalOffset={Platform.OS === 'ios' ? headerHeight : 0}
      >
        {/* Message Feed */}
        <View style={[styles.feedContainer, { backgroundColor: theme.background }]}>
          {loadingHistory ? (
            <SkeletonLoader type="chat-messages" />
          ) : messages.length === 0 ? (
            <View style={styles.emptyFeed}>
              <View
                style={[
                  styles.emptyIconCircle,
                  { backgroundColor: isDark ? '#141414' : '#fff7ed' },
                ]}
              >
                <Feather name="message-square" size={32} color={Brand.orange} />
              </View>
              <Text style={[styles.emptyFeedTitle, { color: theme.text }]}>
                No messages yet
              </Text>
              <Text style={[styles.emptyFeedSubtitle, { color: theme.textSecondary }]}>
                Say hello to start the conversation!
              </Text>
            </View>
          ) : (
            <FlatList
              ref={flatListRef}
              data={messages}
              keyExtractor={(item) => item.id}
              renderItem={renderMessageItem}
              contentContainerStyle={styles.flatListContent}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
              initialNumToRender={50}
              maxToRenderPerBatch={50}
              windowSize={21}
              onScrollBeginDrag={() => {
                isUserScrolling.current = true;
              }}
              onContentSizeChange={(w, h) => {
                if (!isUserScrolling.current && h > 0) {
                  scrollToBottom(false);
                }
              }}
            />
          )}
        </View>

        {/* Replying-to Banner */}
        {replyingTo && (
          <View
            style={[
              styles.replyBanner,
              {
                backgroundColor: isDark ? '#1e293b' : '#f1f5f9',
                borderTopColor: theme.border,
              },
            ]}
          >
            <View style={styles.replyBannerContent}>
              <Text style={[styles.replyBannerTitle, { color: Brand.orange }]}>
                Replying to{' '}
                {replyingTo.sender?.employee?.firstName ||
                  replyingTo.sender?.username ||
                  'message'}
              </Text>
              <Text
                style={[styles.replyBannerText, { color: theme.textSecondary }]}
                numberOfLines={1}
              >
                {replyingTo.content || 'Attachment'}
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => setReplyingTo(null)}
              style={styles.replyBannerClose}
            >
              <Feather name="x" size={16} color={theme.textMuted} />
            </TouchableOpacity>
          </View>
        )}

        {/* Selected File Banner */}
        {selectedFile && (
          <View
            style={[
              styles.selectedFileBanner,
              {
                backgroundColor: isDark ? '#1e293b' : '#fff7ed',
                borderTopColor: theme.border,
              },
            ]}
          >
            <Feather name="file" size={18} color={Brand.orange} />
            <Text
              style={[styles.selectedFileName, { color: theme.text }]}
              numberOfLines={1}
            >
              {selectedFile.name}
            </Text>
            <TouchableOpacity
              onPress={() => setSelectedFile(null)}
              style={styles.selectedFileRemove}
            >
              <Feather name="x-circle" size={18} color="#ef4444" />
            </TouchableOpacity>
          </View>
        )}

        {/* Bottom Input Bar */}
        <View
          style={[
            styles.inputBar,
            {
              backgroundColor: theme.card,
              borderTopColor: theme.cardBorder,
              paddingBottom: isKeyboardVisible ? 8 : Math.max(insets.bottom, 10),
            },
          ]}
        >
          {/* Attachment Button */}
          <TouchableOpacity
            style={[
              styles.attachBtn,
              {
                backgroundColor: isDark ? theme.cardAlt : '#f8fafc',
                borderColor: theme.border,
              },
            ]}
            onPress={showAttachmentOptions}
            activeOpacity={0.7}
          >
            <Feather name="paperclip" size={18} color={Brand.orange} />
          </TouchableOpacity>

          {/* Text Input */}
          <TextInput
            style={[
              styles.textInput,
              {
                backgroundColor: theme.inputBg,
                color: theme.text,
                borderColor: theme.border,
              },
            ]}
            placeholder="Type a message..."
            placeholderTextColor={theme.textMuted}
            value={inputText}
            onChangeText={setInputText}
            multiline
            maxLength={2000}
          />

          {/* Send Button */}
          <TouchableOpacity
            style={[
              styles.sendBtn,
              {
                backgroundColor:
                  inputText.trim() || selectedFile
                    ? Brand.orange
                    : isDark
                      ? '#262626'
                      : '#cbd5e1',
              },
            ]}
            disabled={(!inputText.trim() && !selectedFile) || sending}
            onPress={handleSendMessage}
            activeOpacity={0.7}
          >
            {sending ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <Feather name="send" size={16} color="#ffffff" />
            )}
          </TouchableOpacity>
        </View>

        {/* Fullscreen Image Preview Modal */}
        <Modal
          visible={!!previewImageUrl}
          transparent
          animationType="fade"
          onRequestClose={() => setPreviewImageUrl(null)}
        >
          <View style={styles.modalBackdrop}>
            <View style={styles.modalHeaderActions}>
              <TouchableOpacity
                style={styles.modalActionBtn}
                onPress={() => {
                  if (previewImageUrl) {
                    downloadFileToDevice({
                      urlOrPath: previewImageUrl,
                      apiUrl,
                      token,
                    });
                  }
                }}
                accessibilityLabel="Download Image"
              >
                <Feather name="download" size={22} color="#ffffff" />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalActionBtn}
                onPress={() => setPreviewImageUrl(null)}
                accessibilityLabel="Close"
              >
                <Feather name="x" size={24} color="#ffffff" />
              </TouchableOpacity>
            </View>
            {previewImageUrl && (
              <Image
                source={{ uri: previewImageUrl }}
                style={styles.fullscreenImage}
                resizeMode="contain"
              />
            )}
          </View>
        </Modal>

        {/* Custom Message Options Bottom Sheet / Modal (non-default UI) */}
        <MessageOptionsMenuModal
          visible={isOptionsModalOpen}
          message={selectedMessageForOptions}
          currentUserId={currentUserId}
          onClose={() => {
            setIsOptionsModalOpen(false);
            setSelectedMessageForOptions(null);
          }}
          onReply={(msg) => {
            setReplyingTo(msg);
          }}
          onCopy={handleCopyText}
          onEdit={handleStartEdit}
          onDelete={handleConfirmDelete}
        />

        {/* Custom Edit Message Modal (non-default UI) */}
        <EditMessageModal
          visible={isEditModalOpen}
          message={editingMessage}
          onClose={() => {
            setIsEditModalOpen(false);
            setEditingMessage(null);
          }}
          onSave={handleSaveEdit}
        />

        {/* WhatsApp-Style Profile Photo Preview Modal */}
        <ProfilePhotoPreviewModal
          visible={isProfilePreviewOpen}
          data={{
            conversationId: conversation.id,
            name: chatInfo.name,
            avatarUrl: effectiveHeaderAvatar,
            initial: chatInfo.initial,
            isGroup,
            statusText: chatInfo.subtitle,
            userId: otherParticipant?.userId,
          }}
          onClose={() => setIsProfilePreviewOpen(false)}
          onOpenChat={() => setIsProfilePreviewOpen(false)}
          onOpenInfo={() => {
            setIsProfilePreviewOpen(false);
            if (isGroup && onOpenDetails) {
              onOpenDetails();
            }
          }}
        />

        {/* Floating Custom Toast Banner */}
        {toastMessage && (
          <View style={styles.toastContainer} pointerEvents="none">
            <View
              style={[
                styles.toastBox,
                {
                  backgroundColor: isDark ? '#18181b' : '#0f172a',
                  borderColor: isDark
                    ? 'rgba(255,255,255,0.15)'
                    : 'rgba(255,255,255,0.2)',
                },
              ]}
            >
              <Feather name="check-circle" size={14} color="#10b981" />
              <Text style={styles.toastText}>{toastMessage}</Text>
            </View>
          </View>
        )}
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  rootContainer: {
    flex: 1,
  },
  keyboardContainer: {
    flex: 1,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingBottom: 12,
    borderBottomWidth: 1,
    minHeight: 58,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 3,
      },
      android: {
        elevation: 2,
      },
      web: {
        boxShadow: '0 1px 4px rgba(0,0,0,0.05)',
      },
    }),
  },
  headerBackBtn: {
    padding: 8,
    marginRight: 6,
  },
  headerAvatarWrap: {
    position: 'relative',
    marginRight: 10,
  },
  headerAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
  },
  headerAvatarBox: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerAvatarInitial: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '800',
  },
  headerOnlineDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#10b981',
    borderWidth: 1.5,
    borderColor: '#ffffff',
    position: 'absolute',
    bottom: 0,
    right: 0,
  },
  headerTextWrap: {
    flex: 1,
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  headerSubtitle: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 1,
  },
  headerActionBtn: {
    padding: 8,
  },
  feedContainer: {
    flex: 1,
  },
  centerLoading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  loadingText: {
    fontSize: 12,
  },
  emptyFeed: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  emptyIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyFeedTitle: {
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 4,
  },
  emptyFeedSubtitle: {
    fontSize: 13,
    textAlign: 'center',
  },
  flatListContent: {
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 10,
  },
  messageRow: {
    flexDirection: 'row',
    marginBottom: 8,
    alignItems: 'flex-end',
  },
  messageRowMe: {
    justifyContent: 'flex-end',
  },
  messageRowOther: {
    justifyContent: 'flex-start',
  },
  senderAvatarBox: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Brand.orange,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 6,
    marginBottom: 2,
  },
  senderAvatarText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '800',
  },
  bubble: {
    maxWidth: '78%',
    borderRadius: 16,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderWidth: 1,
  },
  bubbleMe: {
    borderBottomRightRadius: 4,
  },
  bubbleOther: {
    borderBottomLeftRadius: 4,
  },
  groupSenderName: {
    fontSize: 11,
    fontWeight: '800',
    color: Brand.orange,
    marginBottom: 4,
  },
  replyQuoteBox: {
    borderLeftWidth: 3,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginBottom: 6,
  },
  replyQuoteSender: {
    fontSize: 10,
    fontWeight: '800',
    marginBottom: 1,
  },
  replyQuoteContent: {
    fontSize: 11,
  },
  attachmentImgWrap: {
    borderRadius: 10,
    overflow: 'hidden',
    marginBottom: 6,
  },
  attachmentImg: {
    width: 210,
    height: 150,
    borderRadius: 10,
  },
  fileAttachmentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 6,
    gap: 10,
  },
  fileAttachmentInfo: {
    flex: 1,
  },
  fileAttachmentName: {
    fontSize: 12,
    fontWeight: '700',
  },
  fileAttachmentSize: {
    fontSize: 10,
    marginTop: 2,
  },
  messageText: {
    fontSize: 14,
    lineHeight: 19,
  },
  textContentWrap: {
    width: '100%',
  },
  viewMoreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    marginTop: 6,
    marginBottom: 2,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  viewMoreBtnMe: {
    backgroundColor: 'rgba(0, 0, 0, 0.16)',
  },
  viewMoreBtnOther: {
    backgroundColor: 'rgba(249, 115, 22, 0.1)',
  },
  viewMoreText: {
    fontSize: 11.5,
    fontWeight: '700',
    letterSpacing: 0.1,
  },
  deletedText: {
    fontSize: 13,
    fontStyle: 'italic',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: 4,
    gap: 3,
  },
  timeText: {
    fontSize: 9,
    fontWeight: '500',
  },
  checkIcon: {
    marginLeft: 2,
  },
  replyBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderTopWidth: 1,
  },
  replyBannerContent: {
    flex: 1,
  },
  replyBannerTitle: {
    fontSize: 11,
    fontWeight: '800',
  },
  replyBannerText: {
    fontSize: 11,
    marginTop: 2,
  },
  replyBannerClose: {
    padding: 6,
  },
  selectedFileBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderTopWidth: 1,
    gap: 8,
  },
  selectedFileName: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
  },
  selectedFileRemove: {
    padding: 4,
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingTop: 8,
    paddingBottom: 8,
    borderTopWidth: 1,
    gap: 8,
  },
  attachBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textInput: {
    flex: 1,
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 8,
    fontSize: 14,
    maxHeight: 100,
  },
  sendBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCloseBtn: {
    position: 'absolute',
    top: 50,
    right: 20,
    padding: 10,
    zIndex: 10,
  },
  modalHeaderActions: {
    position: 'absolute',
    top: 50,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    zIndex: 10,
  },
  modalActionBtn: {
    padding: 8,
  },
  fullscreenImage: {
    width: '95%',
    height: '80%',
  },
  editedIndicator: {
    fontSize: 10,
    fontStyle: 'italic',
    marginRight: 4,
  },
  toastContainer: {
    position: 'absolute',
    top: 75,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 999999,
    elevation: 999999,
  },
  toastBox: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 9,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1,
    gap: 8,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
      },
      android: {
        elevation: 8,
      },
      web: {
        boxShadow: '0 4px 16px rgba(0,0,0,0.25)',
      },
    }),
  },
  toastText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
});
