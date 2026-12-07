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
  LayoutAnimation,
  Dimensions,
  Platform,
  Alert,
  StatusBar,
  Keyboard,
  BackHandler,
  useWindowDimensions,
  type KeyboardEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Reanimated, {
  type AnimatedRef,
  type SharedValue,
  scrollTo,
  useAnimatedKeyboard,
  useAnimatedReaction,
  useAnimatedRef,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { Feather, Ionicons } from '@expo/vector-icons';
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
import { hapticFeedback } from '../../../utils/haptics';
import {
  classifyChatAttachment,
  resolveAttachmentDisplayName,
  formatChatFileSize,
  getDocumentBadgeMeta,
  ChatImagePreviewModal,
  ChatImagePreviewData,
  ChatVideoPlayerModal,
  ChatVideoPlayerData,
  ChatVideoThumbnail,
  ChatAttachmentSheetModal,
} from './ChatMediaModals';
import { TypingIndicatorBubble } from './TypingIndicatorBubble';
import { VoiceMessagePlayer } from './VoiceMessagePlayer';
import {
  getExpoAudioModule,
  buildVoiceRecordingOptions,
  getVoiceUploadMeta,
  formatAudioDuration,
} from './voiceAudioHelper';
import { ChatTechWallpaper } from './ChatTechWallpaper';
import {
  CHAT_ACCENT_TANGERINE,
  CHAT_CANVAS_BG_LIGHT,
  OUTGOING_BUBBLE_TAIL_COLOR,
  OUTGOING_BUBBLE_BORDER,
  OUTGOING_TEXT_COLOR,
  OUTGOING_TIMESTAMP_COLOR,
  INCOMING_TEXT_COLOR_LIGHT,
  INCOMING_TIMESTAMP_COLOR_LIGHT,
  GradientBubbleSurface,
  FrostedHeaderSurface,
  AdaptiveChatImage,
  ElasticJellyPopBubble,
  AnimatedSendButton,
  DeliveryStatusIcon,
  type DeliveryIconStatus,
} from './ChatVisualPrimitives';
import type { AudioRecorder } from 'expo-audio';

function getDateKey(dateStr: string): string {
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

function formatDatePillLabel(dateStr: string): string {
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return '';
  const now = new Date();
  const todayKey = getDateKey(now.toISOString());
  const yest = new Date(now);
  yest.setDate(now.getDate() - 1);
  const yestKey = getDateKey(yest.toISOString());
  const key = getDateKey(dateStr);
  if (key === todayKey) return 'Today';
  if (key === yestKey) return 'Yesterday';
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: d.getFullYear() === now.getFullYear() ? undefined : 'numeric',
  });
}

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

interface ChatKeyboardSpacerProps {
  closedHeight: number;
  backgroundColor: string;
  containerRef: React.RefObject<React.ComponentRef<typeof View> | null>;
  containerBottomRef: React.MutableRefObject<number>;
  bottomInsetGapSV: SharedValue<number>;
  isKeyboardOpenRef: React.MutableRefObject<boolean>;
  flatListRef: AnimatedRef<FlatList<Message>>;
  contentHeightSV: SharedValue<number>;
  closedListHeightSV: SharedValue<number>;
  shouldStickToBottomSV: SharedValue<boolean>;
  onKeyboardDidShowSettled: () => void;
}

const IOSKeyboardSpacer: React.FC<{
  closedHeight: number;
  backgroundColor: string;
  bottomInsetGapSV: SharedValue<number>;
  isKeyboardOpenRef: React.MutableRefObject<boolean>;
  flatListRef: AnimatedRef<FlatList<Message>>;
  contentHeightSV: SharedValue<number>;
  closedListHeightSV: SharedValue<number>;
  shouldStickToBottomSV: SharedValue<boolean>;
  onKeyboardDidShowSettled: () => void;
}> = React.memo(
  ({
    closedHeight,
    backgroundColor,
    bottomInsetGapSV,
    isKeyboardOpenRef,
    flatListRef,
    contentHeightSV,
    closedListHeightSV,
    shouldStickToBottomSV,
    onKeyboardDidShowSettled,
  }) => {
    const keyboard = useAnimatedKeyboard();
    const closedHeightSV = useSharedValue(closedHeight);

    useEffect(() => {
      closedHeightSV.value = closedHeight;
    }, [closedHeight, closedHeightSV]);

    useEffect(() => {
      const subWillShow = Keyboard.addListener('keyboardWillShow', () => {
        isKeyboardOpenRef.current = true;
      });
      const subDidShow = Keyboard.addListener('keyboardDidShow', () => {
        isKeyboardOpenRef.current = true;
        onKeyboardDidShowSettled();
      });
      const subDidHide = Keyboard.addListener('keyboardDidHide', () => {
        isKeyboardOpenRef.current = false;
      });
      return () => {
        subWillShow.remove();
        subDidShow.remove();
        subDidHide.remove();
      };
    }, [isKeyboardOpenRef, onKeyboardDidShowSettled]);

    // Keep the last message pinned pixel-for-pixel on the UI thread while the iOS keyboard opens/closes
    useAnimatedReaction(
      () => keyboard.height.value,
      (kbH, prevKbH) => {
        if (prevKbH === null || kbH === prevKbH) {
          return;
        }
        if (!shouldStickToBottomSV.value) {
          return;
        }
        const contentH = contentHeightSV.value;
        const baseListH = closedListHeightSV.value;
        if (contentH <= 0 || baseListH <= 0) {
          return;
        }
        const effectiveKbH = Math.max(0, kbH - bottomInsetGapSV.value);
        const currentSpacer = Math.max(closedHeightSV.value, effectiveKbH);
        const pushedUp = currentSpacer - closedHeightSV.value;
        const targetListH = Math.max(80, baseListH - pushedUp);
        const targetOffset = Math.max(0, contentH - targetListH);
        scrollTo(flatListRef, 0, targetOffset, false);
      }
    );

    const animatedSpacerStyle = useAnimatedStyle(() => {
      const effectiveKbH = Math.max(
        0,
        keyboard.height.value - bottomInsetGapSV.value
      );
      return {
        height: Math.max(closedHeightSV.value, effectiveKbH),
      };
    });

    return (
      <Reanimated.View style={[{ backgroundColor }, animatedSpacerStyle]} />
    );
  }
);

const AndroidKeyboardSpacer: React.FC<{
  closedHeight: number;
  backgroundColor: string;
  containerRef: React.RefObject<React.ComponentRef<typeof View> | null>;
  containerBottomRef: React.MutableRefObject<number>;
  isKeyboardOpenRef: React.MutableRefObject<boolean>;
  onKeyboardDidShowSettled: () => void;
}> = React.memo(
  ({
    closedHeight,
    backgroundColor,
    containerRef,
    containerBottomRef,
    isKeyboardOpenRef,
    onKeyboardDidShowSettled,
  }) => {
    const [openHeight, setOpenHeight] = useState<number | null>(null);
    const closedHeightRef = useRef(closedHeight);
    closedHeightRef.current = closedHeight;
    const openHeightRef = useRef<number | null>(null);

    useEffect(() => {
      const onDidShow = (e: KeyboardEvent) => {
        if (!e?.endCoordinates || e.endCoordinates.screenY <= 0) {
          return;
        }
        requestAnimationFrame(() => {
          const applyOverlap = (containerBottom: number) => {
            const overlap = Math.max(
              0,
              containerBottom - e.endCoordinates.screenY
            );
            isKeyboardOpenRef.current = true;
            if (overlap > 4) {
              const target = Math.max(closedHeightRef.current, overlap);
              if (openHeightRef.current !== target) {
                openHeightRef.current = target;
                LayoutAnimation.configureNext(
                  LayoutAnimation.Presets.easeInEaseOut
                );
                setOpenHeight(target);
              }
            }
            onKeyboardDidShowSettled();
          };

          const node = containerRef.current;
          if (node && typeof node.measureInWindow === 'function') {
            node.measureInWindow(
              (_x: number, y: number, _w: number, h: number) => {
                const bottom =
                  h > 0
                    ? y + h
                    : containerBottomRef.current ||
                      Dimensions.get('window').height;
                applyOverlap(bottom);
              }
            );
          } else {
            applyOverlap(
              containerBottomRef.current || Dimensions.get('window').height
            );
          }
        });
      };

      const onDidHide = () => {
        isKeyboardOpenRef.current = false;
        if (openHeightRef.current === null) {
          return;
        }
        openHeightRef.current = null;
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setOpenHeight(null);
      };

      const subShow = Keyboard.addListener('keyboardDidShow', onDidShow);
      const subHide = Keyboard.addListener('keyboardDidHide', onDidHide);
      return () => {
        subShow.remove();
        subHide.remove();
      };
    }, [
      containerBottomRef,
      containerRef,
      isKeyboardOpenRef,
      onKeyboardDidShowSettled,
    ]);

    return (
      <View
        style={{
          height: openHeight ?? closedHeight,
          backgroundColor,
        }}
      />
    );
  }
);

const ChatKeyboardSpacer: React.FC<ChatKeyboardSpacerProps> = React.memo(
  (props) => {
    if (Platform.OS === 'ios') {
      return (
        <IOSKeyboardSpacer
          closedHeight={props.closedHeight}
          backgroundColor={props.backgroundColor}
          bottomInsetGapSV={props.bottomInsetGapSV}
          isKeyboardOpenRef={props.isKeyboardOpenRef}
          flatListRef={props.flatListRef}
          contentHeightSV={props.contentHeightSV}
          closedListHeightSV={props.closedListHeightSV}
          shouldStickToBottomSV={props.shouldStickToBottomSV}
          onKeyboardDidShowSettled={props.onKeyboardDidShowSettled}
        />
      );
    }
    return (
      <AndroidKeyboardSpacer
        closedHeight={props.closedHeight}
        backgroundColor={props.backgroundColor}
        containerRef={props.containerRef}
        containerBottomRef={props.containerBottomRef}
        isKeyboardOpenRef={props.isKeyboardOpenRef}
        onKeyboardDidShowSettled={props.onKeyboardDidShowSettled}
      />
    );
  }
);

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
  const { width: windowWidth } = useWindowDimensions();
  const isCompactScreen = windowWidth < 370;
  const photoMaxWidth = Math.round(Math.min(windowWidth * 0.68, 285));
  const videoMaxWidth = Math.round(Math.min(windowWidth * 0.68, 285));
  const topInset = Math.max(
    insets.top,
    Platform.OS === 'android' ? StatusBar.currentHeight || 0 : 0
  );

  const [messages, setMessages] = useState<Message[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  const [selectedFile, setSelectedFile] = useState<SelectedFile | null>(null);
  const [replyingTo, setReplyingTo] = useState<Message | null>(null);
  const closedComposerBottomSpacer = Math.max(insets.bottom, 10) - 8;

  // Media preview & attachment sheet state
  const [previewImageData, setPreviewImageData] =
    useState<ChatImagePreviewData | null>(null);
  const [previewVideoData, setPreviewVideoData] =
    useState<ChatVideoPlayerData | null>(null);
  const [isAttachmentSheetOpen, setIsAttachmentSheetOpen] = useState(false);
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

  // Delivery / read receipt sequence for ticks
  const [otherReadSequence, setOtherReadSequence] = useState<number>(() => {
    const others = (conversation.participants || []).filter(
      (p) => String(p.userId) !== String(currentUserId)
    );
    return others.reduce(
      (maxSeq, p) => Math.max(maxSeq, p.lastReadSequence || 0),
      0
    );
  });

  // Real-time typing indicator state & emitter refs
  const [typingUsersMap, setTypingUsersMap] = useState<
    Record<string, { name: string; expiresAt: number }>
  >({});
  const isTypingEmittedRef = useRef(false);
  const typingStopTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Voice recording & playback coordination state
  const [activeAudioId, setActiveAudioId] = useState<string | null>(null);
  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [recordingMeter, setRecordingMeter] = useState(0);
  const recorderRef = useRef<AudioRecorder | null>(null);
  const recordingPollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const recordingStartMsRef = useRef<number>(0);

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

  const flatListRef = useAnimatedRef<FlatList<Message>>();
  const keyboardContainerRef = useRef<React.ComponentRef<typeof View> | null>(null);
  const containerBottomRef = useRef(0);
  const bottomInsetGapSV = useSharedValue(0);
  const isKeyboardOpenRef = useRef(false);
  const isUserScrolling = useRef(false);
  const isNearBottomRef = useRef(true);
  const shouldStickToBottomSV = useSharedValue(true);
  const prevListHeightRef = useRef(0);
  const listHeightRef = useRef(0);
  const contentHeightRef = useRef(0);
  const contentHeightSV = useSharedValue(0);
  const closedListHeightSV = useSharedValue(0);
  const clientKeyByMsgIdRef = useRef<Record<string, string>>({});
  const popBubbleKeysRef = useRef<Set<string>>(new Set());
  const poppedDoneKeysRef = useRef<Set<string>>(new Set());
  const pendingOutboxRef = useRef<
    Array<{ tempId: string; content: string; fileName?: string }>
  >([]);

  const scrollToBottom = useCallback((animated = false) => {
    const contentH = contentHeightRef.current;
    const listH = listHeightRef.current;
    if (contentH > 0 && listH > 0) {
      try {
        flatListRef.current?.scrollToOffset({
          offset: Math.max(0, contentH - listH),
          animated,
        });
        return;
      } catch {
        // fallback below
      }
    }
    try {
      if (typeof flatListRef.current?.scrollToEnd === 'function') {
        flatListRef.current.scrollToEnd({ animated });
        return;
      }
    } catch {
      // ignore
    }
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
      // ignore
    }
  }, [flatListRef]);

  const handleKeyboardDidShowSettled = useCallback(() => {
    if (!isUserScrolling.current || isNearBottomRef.current) {
      isUserScrolling.current = false;
      shouldStickToBottomSV.value = true;
      requestAnimationFrame(() => scrollToBottom(false));
    }
  }, [scrollToBottom, shouldStickToBottomSV]);

  const isGroup = conversation.type === 'GROUP';

  // Smooth keyboard transitions and scroll anchoring are handled by ChatKeyboardSpacer + FlatList.onLayout

  // Handle hardware back press on Android to return to chat list smoothly
  useEffect(() => {
    const onBackPress = () => {
      onBack();
      return true;
    };
    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, [onBack]);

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

  // Sync initial read sequence when conversation changes
  useEffect(() => {
    const others = (conversation.participants || []).filter(
      (p) => String(p.userId) !== String(currentUserId)
    );
    const maxSeq = others.reduce(
      (acc, p) => Math.max(acc, p.lastReadSequence || 0),
      0
    );
    setOtherReadSequence(maxSeq);
  }, [conversation.id, conversation.participants, currentUserId]);

  // Listen for real-time messages, typing indicators, and read receipts
  useEffect(() => {
    setTypingUsersMap({});
    isTypingEmittedRef.current = false;
    if (typingStopTimerRef.current) {
      clearTimeout(typingStopTimerRef.current);
      typingStopTimerRef.current = null;
    }

    const socket = getSocket();
    if (!socket) return;

    const handleIncomingMessage = async (msg: Message) => {
      if (msg && msg.conversationId === conversation.id) {
        if (msg.senderId) {
          setTypingUsersMap((prev) => {
            if (!prev[msg.senderId]) return prev;
            const next = { ...prev };
            delete next[msg.senderId];
            return next;
          });
        }

        // Match against an in-flight optimistic message from current user so
        // the bubble stays mounted (no re-pop) and cross-fades clock -> tick.
        let matchedTempId: string | null = null;
        if (String(msg.senderId) === String(currentUserId)) {
          const matchIdx = pendingOutboxRef.current.findIndex(
            (p) =>
              (p.content || '') === (msg.content || '') &&
              (!p.fileName || p.fileName === msg.fileName)
          );
          if (matchIdx !== -1) {
            matchedTempId = pendingOutboxRef.current[matchIdx].tempId;
            pendingOutboxRef.current.splice(matchIdx, 1);
            clientKeyByMsgIdRef.current[msg.id] = matchedTempId;
          }
        }

        // Store incoming received message in local single-file storage
        await chatStorageService.appendMessage(conversation.id, msg);

        setMessages((prev) =>
          chatStorageService.mergeMessages(
            matchedTempId ? prev.filter((m) => m.id !== matchedTempId) : prev,
            [msg]
          )
        );

        // Mark as read immediately
        chatService.markRead(apiUrl, token, conversation.id).catch(() => { });

        setTimeout(() => {
          scrollToBottom(true);
        }, 80);
      }
    };

    const handleUserTyping = (data: {
      userId: string;
      conversationId?: string;
      isTyping: boolean;
      name?: string;
    }) => {
      if (!data) return;
      if (String(data.userId) === String(currentUserId)) return;
      if (data.conversationId && data.conversationId !== conversation.id) return;

      const uid = String(data.userId);
      setTypingUsersMap((prev) => {
        if (data.isTyping) {
          return {
            ...prev,
            [uid]: {
              name: data.name || 'Typing',
              expiresAt: Date.now() + 5000,
            },
          };
        }
        if (!prev[uid]) return prev;
        const next = { ...prev };
        delete next[uid];
        return next;
      });
    };

    const handleMessageRead = (data: {
      conversationId: string;
      userId: string;
      lastReadSequence: number;
    }) => {
      if (
        data &&
        data.conversationId === conversation.id &&
        String(data.userId) !== String(currentUserId)
      ) {
        setOtherReadSequence((prev) =>
          Math.max(prev, data.lastReadSequence || 0)
        );
      }
    };

    socket.on('new_message', handleIncomingMessage);
    socket.on('user_typing', handleUserTyping);
    socket.on('message_read', handleMessageRead);

    // Safety sweep for stale typing events if remote user disconnected mid-typing
    const expiryTimer = setInterval(() => {
      const now = Date.now();
      setTypingUsersMap((prev) => {
        const keys = Object.keys(prev);
        if (keys.length === 0) return prev;
        let changed = false;
        const next: Record<string, { name: string; expiresAt: number }> = {};
        for (const k of keys) {
          if (prev[k].expiresAt > now) {
            next[k] = prev[k];
          } else {
            changed = true;
          }
        }
        return changed ? next : prev;
      });
    }, 1500);

    return () => {
      clearInterval(expiryTimer);
      socket.off('new_message', handleIncomingMessage);
      socket.off('user_typing', handleUserTyping);
      socket.off('message_read', handleMessageRead);
      if (typingStopTimerRef.current) {
        clearTimeout(typingStopTimerRef.current);
        typingStopTimerRef.current = null;
      }
      if (isTypingEmittedRef.current) {
        socket.emit('typing:stop', { conversationId: conversation.id });
        isTypingEmittedRef.current = false;
      }
    };
  }, [conversation.id, currentUserId, apiUrl, token, scrollToBottom]);

  const activeTypingNames = useMemo(
    () => Object.values(typingUsersMap).map((entry) => entry.name),
    [typingUsersMap]
  );

  // Track latest outgoing message seen by the recipient for the subtle "Seen" + mini-avatar badge
  const lastSeenOutgoingId = useMemo(() => {
    if (!otherReadSequence || otherReadSequence <= 0) return null;
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      const m = messages[i];
      if (
        String(m.senderId) === String(currentUserId) &&
        !m.deletedAt &&
        m.sequence > 0 &&
        m.sequence <= otherReadSequence
      ) {
        return m.id;
      }
    }
    return null;
  }, [messages, currentUserId, otherReadSequence]);

  // Scroll smoothly when typing bubble appears near bottom
  useEffect(() => {
    if (activeTypingNames.length > 0 && (!isUserScrolling.current || isNearBottomRef.current)) {
      setTimeout(() => scrollToBottom(true), 60);
    }
  }, [activeTypingNames.length, scrollToBottom]);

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
        subtitle: isOnline ? 'Online' : 'Offline',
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
  const applyPickedMediaAsset = (asset: ImagePicker.ImagePickerAsset) => {
    const isVideo =
      asset.type === 'video' ||
      String(asset.mimeType || '').toLowerCase().startsWith('video/');
    const uriName = asset.uri.split('?')[0].split('/').pop();
    const fallbackName = isVideo
      ? `video_${Date.now()}.mp4`
      : `photo_${Date.now()}.jpg`;
    const filename = asset.fileName || uriName || fallbackName;
    setSelectedFile({
      uri: asset.uri,
      name: filename,
      type: asset.mimeType || (isVideo ? 'video/mp4' : 'image/jpeg'),
      size: asset.fileSize,
    });
  };

  const handleTakeCameraMedia = async () => {
    try {
      const currentPerm = await ImagePicker.getCameraPermissionsAsync();
      let granted = currentPerm.granted;
      if (!granted) {
        const requested = await ImagePicker.requestCameraPermissionsAsync();
        granted = requested.granted;
      }
      if (!granted) {
        Alert.alert(
          'Permission Required',
          'Camera permission is required to capture photos or videos.'
        );
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images', 'videos'],
        allowsEditing: false,
        quality: 0.85,
      });

      if (!result.canceled && result.assets && result.assets[0]) {
        applyPickedMediaAsset(result.assets[0]);
      }
    } catch {
      Alert.alert('Error', 'Unable to open camera.');
    }
  };

  const handlePickGalleryMedia = async (mediaKind: 'images' | 'videos') => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: [mediaKind],
        allowsEditing: false,
        quality: 0.85,
      });

      if (!result.canceled && result.assets && result.assets[0]) {
        applyPickedMediaAsset(result.assets[0]);
      }
    } catch {
      Alert.alert(
        'Error',
        mediaKind === 'videos'
          ? 'Unable to pick video.'
          : 'Unable to pick photo.'
      );
    }
  };

  const handlePickPhoto = () => handlePickGalleryMedia('images');
  const handlePickVideo = () => handlePickGalleryMedia('videos');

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
    } catch {
      Alert.alert('Error', 'Unable to pick document.');
    }
  };

  const showAttachmentOptions = () => {
    hapticFeedback.selection();
    Keyboard.dismiss();
    setIsAttachmentSheetOpen(true);
  };

  // Emit live typing socket events cleanly
  const stopTypingEmission = useCallback(() => {
    if (typingStopTimerRef.current) {
      clearTimeout(typingStopTimerRef.current);
      typingStopTimerRef.current = null;
    }
    if (isTypingEmittedRef.current) {
      const socket = getSocket();
      socket?.emit('typing:stop', { conversationId: conversation.id });
      isTypingEmittedRef.current = false;
    }
  }, [conversation.id]);

  const handleInputTextChange = useCallback(
    (nextText: string) => {
      setInputText(nextText);
      const socket = getSocket();
      if (!socket) return;

      if (!nextText.trim()) {
        stopTypingEmission();
        return;
      }

      if (!isTypingEmittedRef.current) {
        socket.emit('typing:start', { conversationId: conversation.id });
        isTypingEmittedRef.current = true;
      }

      if (typingStopTimerRef.current) {
        clearTimeout(typingStopTimerRef.current);
      }
      typingStopTimerRef.current = setTimeout(() => {
        socket.emit('typing:stop', { conversationId: conversation.id });
        isTypingEmittedRef.current = false;
      }, 2000);
    },
    [conversation.id, stopTypingEmission]
  );

  // Voice recording helpers (expo-audio)
  const stopAndDiscardRecording = useCallback(async () => {
    if (recordingPollRef.current) {
      clearInterval(recordingPollRef.current);
      recordingPollRef.current = null;
    }
    const rec = recorderRef.current;
    recorderRef.current = null;
    setIsRecordingVoice(false);
    setRecordingSeconds(0);
    setRecordingMeter(0);

    if (rec) {
      try {
        await rec.stop();
      } catch {
        // ignore
      }
    }
    const audioMod = getExpoAudioModule();
    if (audioMod) {
      audioMod
        .setAudioModeAsync({ playsInSilentMode: true, allowsRecording: false })
        .catch(() => { });
    }
  }, []);

  useEffect(() => {
    return () => {
      stopAndDiscardRecording();
    };
  }, [conversation.id, stopAndDiscardRecording]);

  const handleStartVoiceRecording = async () => {
    if (sending || isRecordingVoice) return;
    const audioMod = getExpoAudioModule();
    if (!audioMod) {
      Alert.alert(
        'Voice Messages Unavailable',
        'Voice recording requires the native audio module (Expo Go or a rebuilt app binary).'
      );
      return;
    }

    try {
      const currentPerm = await audioMod.getRecordingPermissionsAsync();
      let granted = currentPerm.granted;
      if (!granted) {
        const req = await audioMod.requestRecordingPermissionsAsync();
        granted = req.granted;
      }
      if (!granted) {
        Alert.alert(
          'Microphone Permission Required',
          'Please allow microphone access to record voice messages.'
        );
        return;
      }

      hapticFeedback.punchIn();
      Keyboard.dismiss();
      stopTypingEmission();
      setActiveAudioId(null);

      await audioMod.setAudioModeAsync({
        playsInSilentMode: true,
        allowsRecording: true,
      });

      const opts = buildVoiceRecordingOptions();
      const recorder = new audioMod.AudioModule.AudioRecorder(opts);
      await recorder.prepareToRecordAsync(opts);
      recorder.record();

      recorderRef.current = recorder;
      recordingStartMsRef.current = Date.now();
      setRecordingSeconds(0);
      setRecordingMeter(0.2);
      setIsRecordingVoice(true);

      recordingPollRef.current = setInterval(() => {
        try {
          const st = recorder.getStatus();
          const elapsed =
            st?.durationMillis && st.durationMillis > 0
              ? Math.floor(st.durationMillis / 1000)
              : Math.floor((Date.now() - recordingStartMsRef.current) / 1000);
          setRecordingSeconds(elapsed);

          if (typeof st?.metering === 'number' && Number.isFinite(st.metering)) {
            const normalized = Math.max(
              0.15,
              Math.min(1, (st.metering + 60) / 60)
            );
            setRecordingMeter(normalized);
          } else {
            setRecordingMeter((prev) => (prev > 0.6 ? 0.35 : 0.78));
          }
        } catch {
          const elapsed = Math.floor(
            (Date.now() - recordingStartMsRef.current) / 1000
          );
          setRecordingSeconds(elapsed);
        }
      }, 200);
    } catch (err: any) {
      await stopAndDiscardRecording();
      Alert.alert(
        'Recording Error',
        err?.message || 'Unable to start voice recording.'
      );
    }
  };

  const handleCancelVoiceRecording = async () => {
    hapticFeedback.selection();
    await stopAndDiscardRecording();
  };

  const handleSendVoiceRecording = async () => {
    const rec = recorderRef.current;
    if (!rec) return;

    if (recordingPollRef.current) {
      clearInterval(recordingPollRef.current);
      recordingPollRef.current = null;
    }

    const elapsedSeconds = Math.max(
      1,
      recordingSeconds ||
      Math.round((Date.now() - recordingStartMsRef.current) / 1000)
    );

    recorderRef.current = null;
    setIsRecordingVoice(false);
    setRecordingSeconds(0);
    setRecordingMeter(0);

    hapticFeedback.medium();

    let tempId: string | null = null;

    try {
      await rec.stop();
      const recordedUri = rec.uri || rec.getStatus()?.url;

      const audioMod = getExpoAudioModule();
      if (audioMod) {
        await audioMod
          .setAudioModeAsync({ playsInSilentMode: true, allowsRecording: false })
          .catch(() => { });
      }

      if (!recordedUri) {
        throw new Error('Recorded audio file could not be saved.');
      }

      const meta = getVoiceUploadMeta(elapsedSeconds);
      const parentId = replyingTo?.id;
      const parentSnapshot = replyingTo
        ? {
            id: replyingTo.id,
            content: replyingTo.content,
            sender: replyingTo.sender,
          }
        : undefined;
      setReplyingTo(null);

      // Optimistic voice bubble for immediate Elastic Jelly Pop + clock -> tick cross-fade
      const createdTempId = `temp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      tempId = createdTempId;
      clientKeyByMsgIdRef.current[createdTempId] = createdTempId;
      popBubbleKeysRef.current.add(createdTempId);
      pendingOutboxRef.current.push({
        tempId: createdTempId,
        content: '',
        fileName: meta.fileName,
      });

      const optimisticVoiceMsg: Message = {
        id: createdTempId,
        content: '',
        senderId: String(currentUserId),
        sender: { id: String(currentUserId), username: 'You' },
        conversationId: conversation.id,
        filePath: recordedUri,
        fileName: meta.fileName,
        fileType: meta.mimeType,
        createdAt: new Date().toISOString(),
        sequence: -1,
        parentMessage: parentSnapshot,
      };

      isUserScrolling.current = false;
      shouldStickToBottomSV.value = true;
      setMessages((prev) => [...prev, optimisticVoiceMsg]);
      requestAnimationFrame(() => scrollToBottom(true));

      const sentMsg = await chatService.sendMessage(apiUrl, token, {
        conversationId: conversation.id,
        file: {
          uri: recordedUri,
          name: meta.fileName,
          type: meta.mimeType,
        },
        parentMessageId: parentId || undefined,
      });

      pendingOutboxRef.current = pendingOutboxRef.current.filter(
        (p) => p.tempId !== createdTempId
      );

      if (sentMsg) {
        clientKeyByMsgIdRef.current[sentMsg.id] = createdTempId;
        await chatStorageService.appendMessage(conversation.id, sentMsg);
        setMessages((prev) =>
          chatStorageService.mergeMessages(
            prev.filter((m) => m.id !== createdTempId),
            [sentMsg]
          )
        );
      }
    } catch (err: any) {
      if (tempId) {
        const failedTempId = tempId;
        pendingOutboxRef.current = pendingOutboxRef.current.filter(
          (p) => p.tempId !== failedTempId
        );
        setMessages((prev) => prev.filter((m) => m.id !== failedTempId));
      }
      Alert.alert(
        'Voice Send Error',
        err?.message || 'Failed to send voice message.'
      );
    }
  };

  // Send message optimistically for 60fps jelly pop-in + clock -> tick cross-fade
  const handleSendMessage = async () => {
    const trimmed = inputText.trim();
    if (!trimmed && !selectedFile) return;
    if (sending) return;

    stopTypingEmission();
    const content = trimmed;
    const file = selectedFile;
    const parentId = replyingTo?.id;
    const parentSnapshot = replyingTo
      ? {
          id: replyingTo.id,
          content: replyingTo.content,
          sender: replyingTo.sender,
        }
      : undefined;

    if (file) {
      setSending(true);
    }

    // Reset local inputs immediately
    setInputText('');
    setSelectedFile(null);
    setReplyingTo(null);

    const tempId = `temp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    clientKeyByMsgIdRef.current[tempId] = tempId;
    popBubbleKeysRef.current.add(tempId);
    pendingOutboxRef.current.push({
      tempId,
      content,
      fileName: file?.name,
    });

    const optimisticMsg: Message = {
      id: tempId,
      content,
      senderId: String(currentUserId),
      sender: { id: String(currentUserId), username: 'You' },
      conversationId: conversation.id,
      filePath: file?.uri,
      fileName: file?.name,
      fileType: file?.type,
      fileSize: file?.size,
      createdAt: new Date().toISOString(),
      sequence: -1,
      parentMessage: parentSnapshot,
    };

    isUserScrolling.current = false;
    shouldStickToBottomSV.value = true;
    setMessages((prev) => [...prev, optimisticMsg]);
    requestAnimationFrame(() => scrollToBottom(true));

    try {
      const sentMsg = await chatService.sendMessage(apiUrl, token, {
        conversationId: conversation.id,
        content: content || undefined,
        file: file || undefined,
        parentMessageId: parentId || undefined,
      });

      pendingOutboxRef.current = pendingOutboxRef.current.filter(
        (p) => p.tempId !== tempId
      );

      if (sentMsg) {
        clientKeyByMsgIdRef.current[sentMsg.id] = tempId;
        // Store sent message in local single-file storage immediately
        await chatStorageService.appendMessage(conversation.id, sentMsg);
        setMessages((prev) =>
          chatStorageService.mergeMessages(
            prev.filter((m) => m.id !== tempId),
            [sentMsg]
          )
        );
      }
    } catch (err: any) {
      pendingOutboxRef.current = pendingOutboxRef.current.filter(
        (p) => p.tempId !== tempId
      );
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
      Alert.alert('Send Error', err.message || 'Failed to send message.');
    } finally {
      if (file) {
        setSending(false);
      }
    }
  };

  const handleMessageLongPress = useCallback((msg: Message) => {
    hapticFeedback.punchIn();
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
  const renderMessageItem = ({ item, index }: { item: Message; index: number }) => {
    const isMe = String(item.senderId) === String(currentUserId);
    const isDeleted = !!item.deletedAt;

    const prevMsg = index > 0 ? messages[index - 1] : null;
    const nextMsg = index < messages.length - 1 ? messages[index + 1] : null;
    const GROUP_GAP_MS = 3 * 60 * 1000;
    const itemMs = new Date(item.createdAt).getTime();
    const itemDateKey = getDateKey(item.createdAt);
    const prevDateKey = prevMsg ? getDateKey(prevMsg.createdAt) : '';
    const nextDateKey = nextMsg ? getDateKey(nextMsg.createdAt) : '';
    const showDateDivider = !prevMsg || itemDateKey !== prevDateKey;

    const isSameGroupWithPrev =
      !showDateDivider &&
      !!prevMsg &&
      !prevMsg.isSystem &&
      !item.isSystem &&
      String(prevMsg.senderId) === String(item.senderId) &&
      Math.abs(itemMs - new Date(prevMsg.createdAt).getTime()) < GROUP_GAP_MS;

    const isSameGroupWithNext =
      !!nextMsg &&
      nextDateKey === itemDateKey &&
      !nextMsg.isSystem &&
      !item.isSystem &&
      String(nextMsg.senderId) === String(item.senderId) &&
      Math.abs(new Date(nextMsg.createdAt).getTime() - itemMs) < GROUP_GAP_MS;

    const isLongMessage =
      !isDeleted &&
      !!item.content &&
      (item.content.length > 200 || item.content.split('\n').length > 5);
    const isExpanded = !!expandedMessages[item.id];
    const isSelectedForMenu =
      isOptionsModalOpen && selectedMessageForOptions?.id === item.id;

    const attachmentUrl = item.filePath
      ? buildFileUrl(item.filePath, apiUrl)
      : null;
    const attachmentKind =
      !isDeleted && attachmentUrl
        ? classifyChatAttachment(item.filePath, item.fileType, item.fileName)
        : null;
    const isMediaBubble =
      attachmentKind === 'image' || attachmentKind === 'video';
    const isDocumentBubble = attachmentKind === 'document';
    const isAudioBubble = attachmentKind === 'audio';
    const hasOverlayTimestamp = isMediaBubble && !item.content;
    const isInlineTextStamp =
      !isDeleted &&
      !isMediaBubble &&
      !isDocumentBubble &&
      !isAudioBubble &&
      !!item.content &&
      !isLongMessage;

    const stableClientKey = clientKeyByMsgIdRef.current[item.id] || item.id;
    const isPendingOutgoing = item.id.startsWith('temp-') || item.sequence < 0;
    const isRead =
      isMe && !isPendingOutgoing && item.sequence > 0 && item.sequence <= otherReadSequence;
    const deliveryStatus: DeliveryIconStatus = isPendingOutgoing
      ? 'pending'
      : isRead
        ? 'read'
        : 'sent';
    const showSeenBadge = isMe && item.id === lastSeenOutgoingId;
    const shouldMountPopWrapper = isMe && popBubbleKeysRef.current.has(stableClientKey);
    const shouldAnimatePop =
      shouldMountPopWrapper && !poppedDoneKeysRef.current.has(stableClientKey);

    const senderDisplayName = isMe
      ? 'You'
      : item.sender?.employee?.firstName
        ? `${item.sender.employee.firstName} ${item.sender.employee.lastName || ''}`.trim()
        : item.sender?.username || chatInfo.name;

    const docBadge =
      isDocumentBubble
        ? getDocumentBadgeMeta(item.fileName, item.filePath, item.fileType)
        : null;
    const docDisplayName =
      isDocumentBubble
        ? resolveAttachmentDisplayName(item.fileName, item.filePath)
        : '';
    const videoExt = item.fileName || item.filePath || '';
    const videoExtLabel = videoExt.includes('.')
      ? videoExt.split('?')[0].split('.').pop()?.toUpperCase() || 'VIDEO'
      : 'VIDEO';
    const sizeText = formatChatFileSize(item.fileSize);
    const timeLabel = formatMessageTime(item.createdAt);

    // Dynamic pill corners based on message group position
    const groupedRadiusStyle = isMediaBubble
      ? { borderRadius: 16 }
      : isMe
        ? {
          borderTopRightRadius: isSameGroupWithPrev ? 6 : 18,
          borderBottomRightRadius: isSameGroupWithNext ? 6 : 4,
        }
        : {
          borderTopLeftRadius: isSameGroupWithPrev ? 6 : 18,
          borderBottomLeftRadius: isSameGroupWithNext ? 6 : 4,
        };

    const renderMetaStamp = (overlay = false, inlineCorner = false) => (
      <View
        style={[
          overlay
            ? styles.mediaTimeOverlay
            : inlineCorner
              ? styles.inlineMetaCorner
              : styles.metaRow,
          isMediaBubble && !overlay && styles.mediaCaptionMetaRow,
        ]}
      >
        {item.isEdited && !isDeleted && (
          <Text
            style={[
              styles.editedIndicator,
              {
                color: overlay
                  ? 'rgba(255,255,255,0.9)'
                  : isMe
                    ? 'rgba(255, 252, 248, 0.80)'
                    : isDark
                      ? '#94a3b8'
                      : INCOMING_TIMESTAMP_COLOR_LIGHT,
              },
            ]}
          >
            edited
          </Text>
        )}
        <Text
          style={[
            styles.timeText,
            {
              color: overlay
                ? '#ffffff'
                : isMe
                  ? OUTGOING_TIMESTAMP_COLOR
                  : isDark
                    ? '#94a3b8'
                    : INCOMING_TIMESTAMP_COLOR_LIGHT,
            },
          ]}
        >
          {timeLabel}
        </Text>
        {isMe && (
          <DeliveryStatusIcon
            status={deliveryStatus}
            pendingColor={
              overlay ? 'rgba(255,255,255,0.88)' : 'rgba(255, 252, 248, 0.85)'
            }
            sentColor={
              overlay ? 'rgba(255,255,255,0.92)' : 'rgba(255, 255, 255, 0.88)'
            }
            readColor="#FFFFFF"
            size={12}
          />
        )}
      </View>
    );

    const inlineReserveString = `${item.isEdited && !isDeleted ? '  edited ' : '  '
      }${timeLabel}${isMe ? '  ✓✓' : ' '}`;

    const bubbleInnerContent = (
      <>
        {/* Sender Name in group (only on first message of consecutive group) */}
        {!isMe && isGroup && !isSameGroupWithPrev && (
          <Text
            style={[
              styles.groupSenderName,
              isMediaBubble && styles.mediaInnerHeader,
            ]}
          >
            {senderDisplayName}
          </Text>
        )}

        {/* Quoted parent message preview */}
        {item.parentMessage && !isDeleted && (
          <View
            style={[
              styles.replyQuoteBox,
              isMediaBubble && styles.mediaQuoteBox,
              {
                backgroundColor: isMe
                  ? 'rgba(0,0,0,0.14)'
                  : isDark
                    ? '#111827'
                    : '#f1f5f9',
                borderLeftColor: isMe ? OUTGOING_TEXT_COLOR : CHAT_ACCENT_TANGERINE,
              },
            ]}
          >
            <Text
              style={[
                styles.replyQuoteSender,
                { color: isMe ? OUTGOING_TEXT_COLOR : CHAT_ACCENT_TANGERINE },
              ]}
            >
              {item.parentMessage.sender?.employee?.firstName ||
                item.parentMessage.sender?.username ||
                'Replied message'}
            </Text>
            <Text
              style={[
                styles.replyQuoteContent,
                {
                  color: isMe ? OUTGOING_TIMESTAMP_COLOR : theme.textSecondary,
                },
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
              { color: isMe ? OUTGOING_TIMESTAMP_COLOR : theme.textMuted },
            ]}
          >
            🚫 This message was deleted
          </Text>
        ) : (
          <>
            {/* 1. Borderless Adaptive Photo Message Card */}
            {attachmentKind === 'image' && attachmentUrl && (
              <TouchableOpacity
                onPress={() =>
                  setPreviewImageData({
                    url: attachmentUrl,
                    filePath: item.filePath,
                    fileName: item.fileName,
                    senderName: senderDisplayName,
                  })
                }
                onLongPress={() => handleMessageLongPress(item)}
                activeOpacity={0.92}
                style={styles.mediaEdgeWrap}
              >
                <AdaptiveChatImage
                  uri={attachmentUrl}
                  maxWidth={photoMaxWidth}
                  style={styles.mediaEdgeImg}
                />
                {hasOverlayTimestamp && renderMetaStamp(true)}
              </TouchableOpacity>
            )}

            {/* 2. Borderless Video Thumbnail Preview */}
            {attachmentKind === 'video' && attachmentUrl && (
              <TouchableOpacity
                onPress={() =>
                  setPreviewVideoData({
                    url: attachmentUrl,
                    filePath: item.filePath,
                    fileName: resolveAttachmentDisplayName(
                      item.fileName,
                      item.filePath,
                      'Video'
                    ),
                    senderName: senderDisplayName,
                  })
                }
                onLongPress={() => handleMessageLongPress(item)}
                activeOpacity={0.9}
                style={[
                  styles.videoThumbWrap,
                  {
                    width: videoMaxWidth,
                    height: Math.round(videoMaxWidth * 1.05),
                  },
                ]}
              >
                <ChatVideoThumbnail
                  url={attachmentUrl}
                  filePath={item.filePath}
                />

                <View style={styles.videoPlayCircle}>
                  <Ionicons
                    name="play"
                    size={24}
                    color="#1f2937"
                    style={{ marginLeft: 3 }}
                  />
                </View>

                <View style={styles.videoBottomScrim}>
                  <View style={styles.videoBottomLeftMeta}>
                    <Ionicons name="videocam" size={14} color="#ffffff" />
                    <Text style={styles.videoBottomMetaText} numberOfLines={1}>
                      {sizeText || videoExtLabel}
                    </Text>
                  </View>
                </View>
                {hasOverlayTimestamp && renderMetaStamp(true)}
              </TouchableOpacity>
            )}

            {/* 3. Document Attachment Card */}
            {isDocumentBubble && attachmentUrl && docBadge && (
              <TouchableOpacity
                style={[
                  styles.fileAttachmentCard,
                  {
                    backgroundColor: isMe
                      ? 'rgba(0,0,0,0.14)'
                      : isDark
                        ? '#141414'
                        : '#f8fafc',
                    borderColor: isMe
                      ? 'rgba(255,255,255,0.22)'
                      : isDark
                        ? '#262626'
                        : '#eef2f6',
                  },
                ]}
                activeOpacity={0.75}
                onLongPress={() => handleMessageLongPress(item)}
                onPress={() => {
                  downloadFileToDevice({
                    urlOrPath: item.filePath!,
                    fileName: item.fileName,
                    apiUrl,
                    token,
                    mimeType: item.fileType,
                  });
                }}
              >
                <View
                  style={[
                    styles.docTypeBadge,
                    { backgroundColor: docBadge.bgColor },
                  ]}
                >
                  <Text style={styles.docTypeBadgeText} numberOfLines={1}>
                    {docBadge.ext}
                  </Text>
                </View>

                <View style={styles.fileAttachmentInfo}>
                  <Text
                    style={[
                      styles.fileAttachmentName,
                      {
                        color: isMe
                          ? OUTGOING_TEXT_COLOR
                          : isDark
                            ? theme.text
                            : INCOMING_TEXT_COLOR_LIGHT,
                      },
                    ]}
                    numberOfLines={2}
                  >
                    {docDisplayName}
                  </Text>
                  <Text
                    style={[
                      styles.fileAttachmentSize,
                      {
                        color: isMe
                          ? OUTGOING_TIMESTAMP_COLOR
                          : isDark
                            ? theme.textSecondary
                            : INCOMING_TIMESTAMP_COLOR_LIGHT,
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {[sizeText, `${docBadge.ext} Document`]
                      .filter(Boolean)
                      .join(' • ')}
                  </Text>
                </View>

                <View
                  style={[
                    styles.docDownloadCircle,
                    {
                      backgroundColor: isMe
                        ? 'rgba(255,255,255,0.22)'
                        : isDark
                          ? '#262626'
                          : '#eef2f6',
                    },
                  ]}
                >
                  <Feather
                    name="download"
                    size={15}
                    color={isMe ? OUTGOING_TEXT_COLOR : CHAT_ACCENT_TANGERINE}
                  />
                </View>
              </TouchableOpacity>
            )}

            {/* 4. In-Chat Voice Message Player */}
            {attachmentKind === 'audio' && attachmentUrl && (
              <VoiceMessagePlayer
                messageId={item.id}
                url={attachmentUrl}
                filePath={item.filePath}
                fileName={item.fileName}
                isMe={isMe}
                isActiveAudio={activeAudioId === item.id}
                onRequestPlay={(id) => setActiveAudioId(id)}
                onPlaybackEnd={(id) =>
                  setActiveAudioId((curr) => (curr === id ? null : curr))
                }
                onLongPress={() => handleMessageLongPress(item)}
              />
            )}

            {/* Message text content */}
            {item.content ? (
              <View
                style={[
                  styles.textContentWrap,
                  isMediaBubble && styles.mediaCaptionWrap,
                ]}
              >
                <Text
                  style={[
                    styles.messageText,
                    {
                      color: isMe
                        ? OUTGOING_TEXT_COLOR
                        : isDark
                          ? theme.text
                          : INCOMING_TEXT_COLOR_LIGHT,
                    },
                  ]}
                  numberOfLines={
                    isLongMessage && !isExpanded ? 5 : undefined
                  }
                >
                  {item.content}
                  {isInlineTextStamp && (
                    <Text style={styles.inlineMetaReserve}>
                      {inlineReserveString}
                    </Text>
                  )}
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
                        { color: isMe ? OUTGOING_TEXT_COLOR : CHAT_ACCENT_TANGERINE },
                      ]}
                    >
                      {isExpanded ? 'View less' : 'View more'}
                    </Text>
                    <Feather
                      name={isExpanded ? 'chevron-up' : 'chevron-down'}
                      size={12}
                      color={isMe ? OUTGOING_TEXT_COLOR : CHAT_ACCENT_TANGERINE}
                    />
                  </TouchableOpacity>
                )}
              </View>
            ) : null}
          </>
        )}

        {/* Inline tucked bottom-right stamp for text bubbles, or bottom row otherwise */}
        {!hasOverlayTimestamp && renderMetaStamp(false, isInlineTextStamp)}
      </>
    );

    const bubbleWidthConstraint = isMediaBubble
      ? styles.bubbleMediaWrapper
      : isDocumentBubble
        ? styles.bubbleDocumentWrapper
        : styles.bubbleStandardWrapper;

    const bubbleTouchElement = (
      <TouchableOpacity
        activeOpacity={0.88}
        onLongPress={() => handleMessageLongPress(item)}
        style={[
          styles.bubbleTouchWrap,
          isMe && !isMediaBubble && !isDark && styles.outgoingBubbleShadow,
          !isMe && !isMediaBubble && !isDark && styles.incomingBubbleShadow,
          isSelectedForMenu && styles.bubbleHighlighted,
        ]}
      >
        {isMe ? (
          isMediaBubble && !item.content ? (
            <View style={[styles.bubbleMedia, groupedRadiusStyle]}>
              {bubbleInnerContent}
            </View>
          ) : (
            <GradientBubbleSurface
              style={[
                styles.bubble,
                styles.bubbleMe,
                styles.outgoingBubbleBorder,
                groupedRadiusStyle,
                isMediaBubble && styles.bubbleMediaCaptionSurface,
                isAudioBubble && styles.bubbleAudio,
                isDocumentBubble && styles.bubbleDocPadding,
              ]}
            >
              {bubbleInnerContent}
            </GradientBubbleSurface>
          )
        ) : (
          <View
            style={[
              styles.bubble,
              styles.bubbleOther,
              {
                backgroundColor: isDark ? '#1a1a1a' : '#FFFFFF',
                borderColor: isDark
                  ? '#262626'
                  : 'rgba(15, 23, 42, 0.04)',
              },
              groupedRadiusStyle,
              isMediaBubble && !item.content && styles.bubbleMedia,
              isMediaBubble && !!item.content && styles.bubbleMediaCaptionSurface,
              isAudioBubble && styles.bubbleAudio,
              isDocumentBubble && styles.bubbleDocPadding,
            ]}
          >
            {bubbleInnerContent}
          </View>
        )}

        {/* Subtle bottom chat tail on last bubble of a non-media group */}
        {!isSameGroupWithNext && !isMediaBubble && !isDeleted && (
          <View
            pointerEvents="none"
            style={[
              styles.bubbleTail,
              isMe
                ? [
                    styles.bubbleTailRight,
                    { backgroundColor: OUTGOING_BUBBLE_TAIL_COLOR },
                  ]
                : [
                    styles.bubbleTailLeft,
                    { backgroundColor: isDark ? '#1a1a1a' : '#FFFFFF' },
                  ],
            ]}
          />
        )}
      </TouchableOpacity>
    );

    return (
      <View key={stableClientKey}>
        {/* Centered floating translucent Date Pill Divider */}
        {showDateDivider && (
          <View style={styles.dateDividerWrap}>
            <View
              style={[
                styles.dateDividerPill,
                {
                  backgroundColor: isDark
                    ? 'rgba(28, 28, 28, 0.82)'
                    : 'rgba(255, 255, 255, 0.78)',
                  borderColor: isDark
                    ? 'rgba(255, 255, 255, 0.08)'
                    : 'rgba(15, 23, 42, 0.06)',
                },
              ]}
            >
              <Text
                style={[
                  styles.dateDividerText,
                  { color: isDark ? '#cbd5e1' : '#64748b' },
                ]}
              >
                {formatDatePillLabel(item.createdAt)}
              </Text>
            </View>
          </View>
        )}

        <SwipeableMessageRow
          onReply={() => setReplyingTo(item)}
          disabled={isDeleted}
        >
          <View
            style={[
              styles.messageRow,
              isMe ? styles.messageRowMe : styles.messageRowOther,
              isSameGroupWithNext && !showSeenBadge
                ? styles.messageRowGrouped
                : styles.messageRowGroupEnd,
            ]}
          >
            {/* Incoming sender avatar for group (only on last message of consecutive group) */}
            {!isMe &&
              isGroup &&
              (!isSameGroupWithNext ? (
                <View style={styles.senderAvatarBox}>
                  <Text style={styles.senderAvatarText}>
                    {(item.sender?.employee?.firstName?.[0] ||
                      item.sender?.username?.[0] ||
                      'U'
                    ).toUpperCase()}
                  </Text>
                </View>
              ) : (
                <View style={styles.senderAvatarSpacer} />
              ))}

            <View style={[bubbleWidthConstraint, isMe ? styles.alignEnd : styles.alignStart]}>
              {shouldMountPopWrapper ? (
                <ElasticJellyPopBubble
                  animateOnMount={shouldAnimatePop}
                  onAnimationTriggered={() => {
                    poppedDoneKeysRef.current.add(stableClientKey);
                  }}
                >
                  {bubbleTouchElement}
                </ElasticJellyPopBubble>
              ) : (
                bubbleTouchElement
              )}

              {/* Tiny circular mini-avatar + "Seen" label right below latest seen outgoing bubble */}
              {showSeenBadge && (
                <View style={styles.seenBadgeRow}>
                  {effectiveHeaderAvatar ? (
                    <Image
                      source={{ uri: effectiveHeaderAvatar }}
                      style={styles.seenMiniAvatar}
                    />
                  ) : (
                    <View
                      style={[
                        styles.seenMiniAvatarFallback,
                        { backgroundColor: CHAT_ACCENT_TANGERINE },
                      ]}
                    >
                      <Text style={styles.seenMiniAvatarInitial}>
                        {chatInfo.initial}
                      </Text>
                    </View>
                  )}
                  <Text
                    style={[
                      styles.seenLabelText,
                      { color: isDark ? '#94a3b8' : '#64748b' },
                    ]}
                  >
                    Seen
                  </Text>
                </View>
              )}
            </View>
          </View>
        </SwipeableMessageRow>
      </View>
    );
  };

  return (
    <View
      style={[
        styles.rootContainer,
        { backgroundColor: isDark ? '#0e0e0e' : CHAT_CANVAS_BG_LIGHT },
      ]}
    >
      {/* Compact Frosted / Translucent Top Header */}
      <FrostedHeaderSurface
        isDark={isDark}
        style={[
          styles.headerBar,
          {
            borderBottomColor: isDark
              ? 'rgba(255,255,255,0.08)'
              : 'rgba(15,23,42,0.08)',
            paddingTop: topInset > 0 ? topInset + 4 : 10,
          },
        ]}
      >
        <TouchableOpacity
          style={styles.headerBackBtn}
          onPress={onBack}
          activeOpacity={0.65}
          accessibilityLabel="Back"
        >
          <Feather name="chevron-left" size={24} color={theme.text} />
        </TouchableOpacity>

        {/* Centered User Block */}
        <View style={styles.headerCenterContainer}>
          <TouchableOpacity
            style={styles.headerCenterBlock}
            onPress={() => setIsProfilePreviewOpen(true)}
            activeOpacity={0.75}
            hitSlop={{ top: 6, bottom: 6, left: 10, right: 10 }}
          >
            <View style={styles.headerAvatarWrap}>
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
                        : CHAT_ACCENT_TANGERINE,
                    },
                  ]}
                >
                  {isGroup ? (
                    <Feather
                      name="users"
                      size={15}
                      color={isDark ? '#94a3b8' : '#475569'}
                    />
                  ) : (
                    <Text style={styles.headerAvatarInitial}>
                      {chatInfo.initial}
                    </Text>
                  )}
                </View>
              )}

              {!isGroup && (
                <View
                  style={[
                    styles.headerStatusDot,
                    {
                      backgroundColor: isOnline ? '#22c55e' : '#94a3b8',
                      borderColor: isDark ? '#121212' : CHAT_CANVAS_BG_LIGHT,
                    },
                  ]}
                />
              )}
            </View>

            <View style={styles.headerTextWrap}>
              <Text
                style={[
                  styles.headerTitle,
                  { color: theme.text, fontSize: isCompactScreen ? 14 : 15 },
                ]}
                numberOfLines={1}
              >
                {chatInfo.name}
              </Text>
              <Text
                style={[
                  styles.headerSubtitle,
                  {
                    color: isOnline
                      ? '#16a34a'
                      : isDark
                        ? '#94a3b8'
                        : '#64748b',
                  },
                ]}
                numberOfLines={1}
              >
                {chatInfo.subtitle}
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Right side kept completely empty with matching 44x44dp spacer */}
        <View style={styles.headerRightSpacer} />
      </FrostedHeaderSurface>

      {/* Message Feed & Input */}
      <View
        ref={keyboardContainerRef}
        onLayout={() => {
          if (!isKeyboardOpenRef.current) {
            keyboardContainerRef.current?.measureInWindow(
              (_x: number, y: number, _w: number, h: number) => {
                if (h > 0) {
                  const bottom = y + h;
                  containerBottomRef.current = bottom;
                  bottomInsetGapSV.value = Math.max(
                    0,
                    Dimensions.get('window').height - bottom
                  );
                }
              }
            );
          }
        }}
        style={styles.keyboardContainer}
      >
        {/* Message Feed with Warm Off-White Canvas & Tech Vector Wallpaper */}
        <View style={styles.feedContainer}>
          <ChatTechWallpaper isDark={isDark} />
          {loadingHistory ? (
            <SkeletonLoader type="chat-messages" />
          ) : messages.length === 0 ? (
            <View style={{ flex: 1 }}>
              <View style={styles.emptyFeed}>
                <View
                  style={[
                    styles.emptyIconCircle,
                    { backgroundColor: isDark ? '#141414' : '#fff7ed' },
                  ]}
                >
                  <Feather
                    name="message-square"
                    size={32}
                    color={CHAT_ACCENT_TANGERINE}
                  />
                </View>
                <Text style={[styles.emptyFeedTitle, { color: theme.text }]}>
                  No messages yet
                </Text>
                <Text style={[styles.emptyFeedSubtitle, { color: theme.textSecondary }]}>
                  Say hello to start the conversation!
                </Text>
              </View>
              {activeTypingNames.length > 0 && (
                <View style={styles.emptyTypingWrap}>
                  <TypingIndicatorBubble
                    typingNames={activeTypingNames}
                    isGroup={isGroup}
                  />
                </View>
              )}
            </View>
          ) : (
            <FlatList
              ref={flatListRef}
              data={messages}
              extraData={{
                isOptionsModalOpen,
                selectedMsgId: selectedMessageForOptions?.id,
                expandedMessages,
                otherReadSequence,
                lastSeenOutgoingId,
                activeAudioId,
                typingCount: activeTypingNames.length,
                windowWidth,
              }}
              keyExtractor={(item) => clientKeyByMsgIdRef.current[item.id] || item.id}
              renderItem={renderMessageItem}
              ListFooterComponent={
                activeTypingNames.length > 0 ? (
                  <TypingIndicatorBubble
                    typingNames={activeTypingNames}
                    isGroup={isGroup}
                  />
                ) : undefined
              }
              contentContainerStyle={[
                styles.flatListContent,
                { paddingHorizontal: isCompactScreen ? 10 : 14 },
              ]}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
              initialNumToRender={50}
              maxToRenderPerBatch={50}
              windowSize={21}
              onScrollBeginDrag={() => {
                isUserScrolling.current = true;
              }}
              onScroll={(ev) => {
                const { contentOffset, layoutMeasurement, contentSize } = ev.nativeEvent;
                contentHeightRef.current = contentSize.height;
                contentHeightSV.value = contentSize.height;
                const distanceFromBottom =
                  contentSize.height - (contentOffset.y + layoutMeasurement.height);
                const nearBottom = distanceFromBottom <= 280;
                if (nearBottom) {
                  isNearBottomRef.current = true;
                  isUserScrolling.current = false;
                  shouldStickToBottomSV.value = true;
                } else if (isUserScrolling.current) {
                  isNearBottomRef.current = false;
                  shouldStickToBottomSV.value = false;
                }
              }}
              scrollEventThrottle={16}
              onLayout={(ev) => {
                const nextHeight = ev.nativeEvent.layout.height;
                const prevHeight = prevListHeightRef.current;
                prevListHeightRef.current = nextHeight;
                listHeightRef.current = nextHeight;
                if (!isKeyboardOpenRef.current && nextHeight > 0) {
                  closedListHeightSV.value = nextHeight;
                }
                if (
                  prevHeight > 0 &&
                  prevHeight - nextHeight > 4 &&
                  (!isUserScrolling.current || isNearBottomRef.current)
                ) {
                  isUserScrolling.current = false;
                  shouldStickToBottomSV.value = true;
                  scrollToBottom(false);
                }
              }}
              onContentSizeChange={(w, h) => {
                if (h > 0) {
                  contentHeightRef.current = h;
                  contentHeightSV.value = h;
                  if (!isUserScrolling.current) {
                    scrollToBottom(false);
                  }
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
        {selectedFile && (() => {
          const pendingKind = classifyChatAttachment(
            selectedFile.uri,
            selectedFile.type,
            selectedFile.name
          );
          return (
            <View
              style={[
                styles.selectedFileBanner,
                {
                  backgroundColor: isDark ? '#1e293b' : '#fff7ed',
                  borderTopColor: theme.border,
                },
              ]}
            >
              {pendingKind === 'image' ? (
                <Image
                  source={{ uri: selectedFile.uri }}
                  style={styles.selectedFileThumb}
                  resizeMode="cover"
                />
              ) : (
                <Feather
                  name={pendingKind === 'video' ? 'video' : 'file'}
                  size={18}
                  color={Brand.orange}
                />
              )}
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
          );
        })()}

        {/* Bottom Composer Bar */}
        <View
          style={[
            styles.inputBar,
            {
              backgroundColor: isDark ? '#121212' : '#ffffff',
              borderTopColor: isDark
                ? 'rgba(255,255,255,0.08)'
                : 'rgba(15,23,42,0.08)',
            },
          ]}
        >
          {isRecordingVoice ? (
            <>
              {/* Cancel Voice Recording */}
              <TouchableOpacity
                style={[
                  styles.cancelVoiceBtn,
                  {
                    backgroundColor: isDark ? theme.cardAlt : '#fef2f2',
                    borderColor: isDark ? '#3f1d1d' : '#fecaca',
                  },
                ]}
                onPress={handleCancelVoiceRecording}
                activeOpacity={0.75}
                accessibilityLabel="Cancel recording"
              >
                <Feather name="trash-2" size={16} color="#ef4444" />
              </TouchableOpacity>

              {/* Live Recording Status & Timer */}
              <View
                style={[
                  styles.recordingPill,
                  {
                    backgroundColor: isDark ? '#1e1e1e' : '#EFEFEF',
                  },
                ]}
              >
                <View style={styles.recordingDot} />
                <Text style={[styles.recordingTimerText, { color: theme.text }]}>
                  {formatAudioDuration(recordingSeconds)}
                </Text>
                <View style={styles.recordingMeterTrack}>
                  {[0.45, 0.85, 0.65, 1.0, 0.72, 0.9, 0.55, 0.8, 0.5].map(
                    (mult, i) => (
                      <View
                        key={i}
                        style={[
                          styles.recordingMeterBar,
                          {
                            height: Math.max(
                              5,
                              Math.round(6 + recordingMeter * 14 * mult)
                            ),
                            backgroundColor: CHAT_ACCENT_TANGERINE,
                          },
                        ]}
                      />
                    )
                  )}
                </View>
                <Text
                  style={[styles.recordingHintText, { color: theme.textMuted }]}
                  numberOfLines={1}
                >
                  Recording...
                </Text>
              </View>

              {/* Circular Coral Send Voice Button (#E5703C) */}
              <AnimatedSendButton
                disabled={false}
                onPress={handleSendVoiceRecording}
                style={[
                  styles.sendBtn,
                  { backgroundColor: CHAT_ACCENT_TANGERINE },
                ]}
                accessibilityLabel="Send voice message"
              />
            </>
          ) : (
            <>
              {/* Minimal Orange Paperclip Attachment Icon */}
              <TouchableOpacity
                style={styles.attachBtn}
                onPress={showAttachmentOptions}
                activeOpacity={0.65}
                accessibilityLabel="Attach file"
              >
                <Feather
                  name="paperclip"
                  size={20}
                  color={CHAT_ACCENT_TANGERINE}
                />
              </TouchableOpacity>

              {/* Auto-growing Light-Gray Pill Input with Mic Inside on Right */}
              <View
                style={[
                  styles.composerPill,
                  {
                    backgroundColor: isDark ? '#1e1e1e' : '#EFEFEF',
                  },
                ]}
              >
                <TextInput
                  style={[
                    styles.textInput,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                  placeholder="Type a message..."
                  placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                  value={inputText}
                  onChangeText={handleInputTextChange}
                  onFocus={() => {
                    if (isNearBottomRef.current) {
                      isUserScrolling.current = false;
                      shouldStickToBottomSV.value = true;
                      if (isKeyboardOpenRef.current) {
                        scrollToBottom(true);
                      }
                    }
                  }}
                  multiline
                  maxLength={2000}
                />
                <TouchableOpacity
                  style={styles.insideMicBtn}
                  disabled={sending}
                  onPress={handleStartVoiceRecording}
                  activeOpacity={0.65}
                  hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                  accessibilityLabel="Record voice message"
                >
                  <Feather
                    name="mic"
                    size={18}
                    color={isDark ? '#a3a3a3' : '#64748b'}
                  />
                </TouchableOpacity>
              </View>

              {/* Circular Soft Sunset Coral Send Button (#E5703C) */}
              <AnimatedSendButton
                disabled={(!inputText.trim() && !selectedFile) || sending}
                onPress={handleSendMessage}
                style={[
                  styles.sendBtn,
                  {
                    backgroundColor: CHAT_ACCENT_TANGERINE,
                    opacity:
                      inputText.trim() || selectedFile || sending ? 1 : 0.72,
                  },
                ]}
                accessibilityLabel="Send message"
              />
            </>
          )}
        </View>

        <ChatKeyboardSpacer
          closedHeight={closedComposerBottomSpacer}
          backgroundColor={isDark ? '#121212' : '#ffffff'}
          containerRef={keyboardContainerRef}
          containerBottomRef={containerBottomRef}
          bottomInsetGapSV={bottomInsetGapSV}
          isKeyboardOpenRef={isKeyboardOpenRef}
          flatListRef={flatListRef}
          contentHeightSV={contentHeightSV}
          closedListHeightSV={closedListHeightSV}
          shouldStickToBottomSV={shouldStickToBottomSV}
          onKeyboardDidShowSettled={handleKeyboardDidShowSettled}
        />

        {/* Fullscreen Zoomable Image Preview Modal */}
        <ChatImagePreviewModal
          visible={!!previewImageData}
          data={previewImageData}
          apiUrl={apiUrl}
          token={token}
          onClose={() => setPreviewImageData(null)}
        />

        {/* In-App Fullscreen Video Player Modal */}
        <ChatVideoPlayerModal
          visible={!!previewVideoData}
          data={previewVideoData}
          apiUrl={apiUrl}
          token={token}
          onClose={() => setPreviewVideoData(null)}
        />

        {/* WhatsApp-Style Attachment Picker Bottom Sheet */}
        <ChatAttachmentSheetModal
          visible={isAttachmentSheetOpen}
          onClose={() => setIsAttachmentSheetOpen(false)}
          onSelectCamera={handleTakeCameraMedia}
          onSelectPhotos={handlePickPhoto}
          onSelectVideos={handlePickVideo}
          onSelectDocuments={handlePickDocument}
        />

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
      </View>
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
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingBottom: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    minHeight: 52,
    overflow: 'hidden',
  },
  headerBackBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenterContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    minWidth: 0,
  },
  headerCenterBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    maxWidth: '100%',
  },
  headerAvatarWrap: {
    position: 'relative',
  },
  headerAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
  },
  headerAvatarBox: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerAvatarInitial: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '800',
  },
  headerStatusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 1.8,
    position: 'absolute',
    bottom: -1,
    right: -1,
  },
  headerTextWrap: {
    flexShrink: 1,
    minWidth: 0,
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  headerSubtitle: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 0.5,
  },
  headerRightSpacer: {
    width: 44,
    height: 44,
  },
  feedContainer: {
    flex: 1,
    minHeight: 0,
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
    paddingVertical: 12,
  },
  dateDividerWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
    marginBottom: 12,
  },
  dateDividerPill: {
    paddingHorizontal: 13,
    paddingVertical: 4.5,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    ...Platform.select({
      ios: {
        shadowColor: '#0f172a',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 3,
      },
      android: {
        elevation: 1,
      },
    }),
  },
  dateDividerText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  emptyTypingWrap: {
    paddingHorizontal: 14,
    paddingBottom: 10,
  },
  messageRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  messageRowGrouped: {
    marginBottom: 3,
  },
  messageRowGroupEnd: {
    marginBottom: 10,
  },
  messageRowMe: {
    justifyContent: 'flex-end',
  },
  messageRowOther: {
    justifyContent: 'flex-start',
  },
  alignEnd: {
    alignItems: 'flex-end',
  },
  alignStart: {
    alignItems: 'flex-start',
  },
  senderAvatarBox: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: CHAT_ACCENT_TANGERINE,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 6,
    marginBottom: 2,
  },
  senderAvatarSpacer: {
    width: 34,
  },
  senderAvatarText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '800',
  },
  bubbleStandardWrapper: {
    maxWidth: '75%',
  },
  bubbleDocumentWrapper: {
    maxWidth: '78%',
  },
  bubbleMediaWrapper: {
    maxWidth: '68%',
  },
  bubbleTouchWrap: {
    position: 'relative',
    maxWidth: '100%',
  },
  incomingBubbleShadow: {
    ...Platform.select({
      ios: {
        shadowColor: '#0f172a',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.06,
        shadowRadius: 4,
      },
      android: {
        elevation: 2,
      },
      web: {
        boxShadow: '0 1px 4px rgba(15,23,42,0.06)',
      },
    }),
  },
  outgoingBubbleShadow: {
    ...Platform.select({
      ios: {
        shadowColor: '#E5703C',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.28,
        shadowRadius: 12,
      },
      android: {
        elevation: 4,
      },
      web: {
        boxShadow: '0 4px 12px -2px rgba(229, 112, 60, 0.28)',
      },
    }),
  },
  outgoingBubbleBorder: {
    borderWidth: 1,
    borderColor: OUTGOING_BUBBLE_BORDER,
  },
  bubble: {
    position: 'relative',
    borderRadius: 18,
    paddingHorizontal: 13,
    paddingVertical: 9,
  },
  bubbleDocPadding: {
    paddingHorizontal: 10,
    paddingTop: 10,
    paddingBottom: 7,
  },
  bubbleAudio: {
    paddingHorizontal: 11,
    paddingTop: 9,
    paddingBottom: 7,
  },
  bubbleMedia: {
    padding: 0,
    borderWidth: 0,
    borderRadius: 16,
    overflow: 'hidden',
  },
  bubbleMediaCaptionSurface: {
    padding: 0,
    paddingHorizontal: 0,
    paddingVertical: 0,
    borderRadius: 16,
    overflow: 'hidden',
  },
  bubbleHighlighted: {
    opacity: 0.94,
    transform: [{ scale: 0.985 }],
  },
  bubbleMe: {
    borderBottomRightRadius: 4,
  },
  bubbleOther: {
    borderWidth: StyleSheet.hairlineWidth,
    borderBottomLeftRadius: 4,
  },
  bubbleTail: {
    position: 'absolute',
    bottom: 0,
    width: 9,
    height: 10,
  },
  bubbleTailRight: {
    right: -3,
    borderBottomLeftRadius: 10,
    transform: [{ skewX: '18deg' }],
  },
  bubbleTailLeft: {
    left: -3,
    borderBottomRightRadius: 10,
    transform: [{ skewX: '-18deg' }],
  },
  seenBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
    marginTop: 4,
    paddingRight: 2,
  },
  seenMiniAvatar: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  seenMiniAvatarFallback: {
    width: 14,
    height: 14,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  seenMiniAvatarInitial: {
    color: '#ffffff',
    fontSize: 8,
    fontWeight: '800',
  },
  seenLabelText: {
    fontSize: 10,
    fontWeight: '600',
  },
  groupSenderName: {
    fontSize: 11,
    fontWeight: '800',
    color: Brand.orange,
    marginBottom: 4,
  },
  mediaInnerHeader: {
    paddingHorizontal: 10,
    paddingTop: 6,
    paddingBottom: 2,
    marginBottom: 2,
  },
  replyQuoteBox: {
    borderLeftWidth: 3,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginBottom: 6,
  },
  mediaQuoteBox: {
    marginHorizontal: 6,
    marginTop: 4,
    marginBottom: 4,
  },
  replyQuoteSender: {
    fontSize: 10,
    fontWeight: '800',
    marginBottom: 1,
  },
  replyQuoteContent: {
    fontSize: 11,
  },
  mediaEdgeWrap: {
    position: 'relative',
    borderRadius: 16,
    overflow: 'hidden',
  },
  mediaEdgeImg: {
    borderRadius: 16,
  },
  mediaTimeOverlay: {
    position: 'absolute',
    right: 8,
    bottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: 'rgba(0,0,0,0.48)',
  },
  mediaCaptionWrap: {
    paddingHorizontal: 12,
    paddingTop: 7,
    paddingBottom: 2,
  },
  mediaCaptionMetaRow: {
    paddingHorizontal: 12,
    paddingBottom: 7,
    marginTop: 2,
  },
  videoThumbWrap: {
    position: 'relative',
    borderRadius: 16,
    backgroundColor: '#0f172a',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  videoPlayCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: 'rgba(255,255,255,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  videoBottomScrim: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingTop: 18,
    paddingBottom: 8,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(0,0,0,0.28)',
    zIndex: 2,
  },
  videoBottomLeftMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    backgroundColor: 'rgba(0,0,0,0.34)',
  },
  videoBottomMetaText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '600',
  },
  fileAttachmentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    minWidth: 196,
    maxWidth: '100%',
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 2,
    gap: 10,
  },
  docTypeBadge: {
    width: 38,
    height: 44,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  docTypeBadgeText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.3,
  },
  fileAttachmentInfo: {
    flex: 1,
    minWidth: 0,
  },
  fileAttachmentName: {
    fontSize: 13,
    fontWeight: '700',
    lineHeight: 17,
  },
  fileAttachmentSize: {
    fontSize: 10.5,
    fontWeight: '500',
    marginTop: 2,
  },
  docDownloadCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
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
  inlineMetaCorner: {
    position: 'absolute',
    right: 12,
    bottom: 7,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  inlineMetaReserve: {
    opacity: 0,
    fontSize: 10.5,
    letterSpacing: 0.2,
  },
  timeText: {
    fontSize: 9.5,
    fontWeight: '500',
  },
  checkIcon: {
    marginLeft: 1,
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
    gap: 10,
  },
  selectedFileThumb: {
    width: 34,
    height: 34,
    borderRadius: 8,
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
    alignItems: 'flex-end',
    paddingHorizontal: 10,
    paddingTop: 7,
    paddingBottom: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  attachBtn: {
    width: 38,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  composerPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-end',
    borderRadius: 20,
    minHeight: 40,
    maxHeight: 100,
    paddingLeft: 14,
    paddingRight: 8,
    paddingVertical: Platform.OS === 'ios' ? 7 : 4,
  },
  textInput: {
    flex: 1,
    fontSize: 14.5,
    lineHeight: 19,
    paddingTop: Platform.OS === 'ios' ? 2 : 4,
    paddingBottom: Platform.OS === 'ios' ? 2 : 4,
    maxHeight: 88,
  },
  insideMicBtn: {
    width: 30,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 4,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelVoiceBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recordingPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    paddingHorizontal: 12,
    height: 40,
    gap: 8,
  },
  recordingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#ef4444',
  },
  recordingTimerText: {
    fontSize: 13,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  recordingMeterTrack: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    height: 22,
  },
  recordingMeterBar: {
    width: 3,
    borderRadius: 1.5,
  },
  recordingHintText: {
    fontSize: 11,
    fontWeight: '500',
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
