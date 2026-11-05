// Breadcrumb: bas_mobile/src/staff/chat/ChatShutterBanner.tsx

import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Platform,
  Image,
  PanResponder,
  StatusBar,
  TextInput,
  ActivityIndicator,
  Keyboard,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { Brand } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';

export interface ChatNotificationData {
  conversationId: string;
  senderName: string;
  senderInitial: string;
  senderAvatarUrl?: string | null;
  messageText: string;
  isGroup?: boolean;
  groupName?: string;
}

interface ChatShutterBannerProps {
  notification: ChatNotificationData | null;
  visible: boolean;
  onPress: () => void;
  onDismiss: () => void;
  onMarkAsRead?: (conversationId: string) => void | Promise<void>;
  onSendReply?: (
    conversationId: string,
    replyText: string
  ) => Promise<boolean | void>;
}

export const ChatShutterBanner: React.FC<ChatShutterBannerProps> = ({
  notification,
  visible,
  onPress,
  onDismiss,
  onMarkAsRead,
  onSendReply,
}) => {
  const { theme, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const topInset = Math.max(
    insets.top,
    Platform.OS === 'android' ? StatusBar.currentHeight || 24 : 0
  );

  const translateY = useRef(new Animated.Value(-240)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inputRef = useRef<any>(null);

  // Quick Reply & Action states
  const [isReplying, setIsReplying] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isSentSuccess, setIsSentSuccess] = useState(false);

  const dismissBanner = useCallback(() => {
    Keyboard.dismiss();
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    Animated.parallel([
      Animated.timing(translateY, {
        toValue: -240,
        duration: 250,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setIsReplying(false);
      setReplyText('');
      setIsSending(false);
      setIsSentSuccess(false);
      onDismiss();
    });
  }, [translateY, opacity, onDismiss]);

  // Handle banner visibility & auto-dismiss
  useEffect(() => {
    if (visible && notification) {
      setIsReplying(false);
      setReplyText('');
      setIsSending(false);
      setIsSentSuccess(false);

      // Slide down from top mobile shutter
      Animated.parallel([
        Animated.spring(translateY, {
          toValue: 0,
          friction: 8,
          tension: 45,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();

      // Auto dismiss after 5 seconds if not currently replying
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        dismissBanner();
      }, 5500);

      return () => {
        if (timerRef.current) clearTimeout(timerRef.current);
      };
    } else {
      translateY.setValue(-240);
      opacity.setValue(0);
      setIsReplying(false);
      setReplyText('');
      setIsSending(false);
      setIsSentSuccess(false);
    }
  }, [visible, notification, translateY, opacity, dismissBanner]);

  // Swipe up to dismiss gesture (active only when not typing)
  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gestureState) => {
        return Math.abs(gestureState.dy) > 10;
      },
      onPanResponderRelease: (_, gestureState) => {
        if (gestureState.dy < -15) {
          dismissBanner();
        }
      },
    })
  ).current;

  // Mark as read action handler
  const handleMarkAsRead = async () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (notification && onMarkAsRead) {
      await onMarkAsRead(notification.conversationId);
    }
    dismissBanner();
  };

  // Reply button click handler: pauses auto-dismiss and opens inline reply input
  const handleStartReply = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setIsReplying(true);
    setTimeout(() => {
      inputRef.current?.focus();
    }, 100);
  };

  // Cancel reply mode
  const handleCancelReply = () => {
    Keyboard.dismiss();
    setIsReplying(false);
    setReplyText('');
    // Restart auto-dismiss timer
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      dismissBanner();
    }, 4000);
  };

  // Send quick reply handler
  const handleSendReply = async () => {
    const trimmed = replyText.trim();
    if (!trimmed || isSending || !notification) return;

    Keyboard.dismiss();
    setIsSending(true);

    try {
      if (onSendReply) {
        await onSendReply(notification.conversationId, trimmed);
      }
      setIsSending(false);
      setIsSentSuccess(true);

      // Brief delay to display success check, then smoothly dismiss
      setTimeout(() => {
        dismissBanner();
      }, 800);
    } catch (e) {
      console.warn('Failed to send quick reply:', e);
      setIsSending(false);
    }
  };

  if (!visible || !notification) {
    return null;
  }

  const isGroup = notification.isGroup;
  const displayTitle =
    isGroup && notification.groupName
      ? `${notification.groupName} • ${notification.senderName}`
      : notification.senderName;

  return (
    <View
      style={[
        styles.absoluteContainer,
        { paddingTop: topInset > 0 ? topInset + 6 : 14 },
      ]}
      pointerEvents="box-none"
    >
      <Animated.View
        style={[
          styles.animatedCard,
          {
            transform: [{ translateY }],
            opacity,
          },
        ]}
        {...(!isReplying ? panResponder.panHandlers : {})}
      >
        <View
          style={[
            styles.bannerCard,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#e2e8f0',
            },
          ]}
        >
          {/* Main Notification Header Area (Tap to open full chat) */}
          <TouchableOpacity
            style={styles.cardHeaderArea}
            activeOpacity={0.88}
            onPress={() => {
              dismissBanner();
              onPress();
            }}
          >
            {/* Sender Avatar Section */}
            <View style={styles.avatarWrap}>
              {notification.senderAvatarUrl ? (
                <Image
                  source={{ uri: notification.senderAvatarUrl }}
                  style={styles.avatarImg}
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
                      size={18}
                      color={isDark ? '#94a3b8' : '#475569'}
                    />
                  ) : (
                    <Text style={styles.avatarInitial}>
                      {notification.senderInitial || 'U'}
                    </Text>
                  )}
                </View>
              )}

              <View style={styles.onlineDot} />
            </View>

            {/* Sender & Message Content */}
            <View style={styles.contentWrap}>
              <View style={styles.headerRow}>
                <View style={styles.badgeRow}>
                  <View
                    style={[
                      styles.tagBadge,
                      { backgroundColor: 'rgba(249,115,22,0.15)' },
                    ]}
                  >
                    <Text style={[styles.tagBadgeText, { color: Brand.orange }]}>
                      CHAT
                    </Text>
                  </View>
                  <Text
                    style={[styles.senderName, { color: theme.text }]}
                    numberOfLines={1}
                  >
                    {displayTitle}
                  </Text>
                </View>
                <Text style={[styles.timeText, { color: theme.textMuted }]}>
                  Now
                </Text>
              </View>

              <Text
                style={[
                  styles.messagePreview,
                  { color: isDark ? '#cbd5e1' : '#334155' },
                ]}
                numberOfLines={isReplying ? 1 : 2}
              >
                {notification.messageText}
              </Text>
            </View>

            {/* Dismiss Close Button */}
            <TouchableOpacity
              style={styles.closeBtn}
              onPress={dismissBanner}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Feather
                name="x"
                size={16}
                color={isDark ? '#94a3b8' : '#64748b'}
              />
            </TouchableOpacity>
          </TouchableOpacity>

          {/* Quick Reply Form or Action Buttons */}
          {isReplying ? (
            <View style={styles.replyAreaContainer}>
              {isSentSuccess ? (
                <View style={styles.successRow}>
                  <Feather name="check-circle" size={16} color="#10b981" />
                  <Text style={styles.successText}>
                    Reply sent to {notification.senderName}!
                  </Text>
                </View>
              ) : (
                <>
                  <View style={styles.replyHeaderRow}>
                    <View style={styles.replyHeaderLeft}>
                      <Feather
                        name="corner-up-left"
                        size={12}
                        color={Brand.orange}
                      />
                      <Text
                        style={[
                          styles.replyHeaderTitle,
                          { color: theme.textSecondary },
                        ]}
                      >
                        Replying to{' '}
                        <Text style={{ fontWeight: '800', color: theme.text }}>
                          {notification.senderName}
                        </Text>
                      </Text>
                    </View>

                    <TouchableOpacity
                      onPress={handleCancelReply}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      <Text
                        style={[styles.cancelBtnText, { color: theme.textMuted }]}
                      >
                        Cancel
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <View style={styles.replyInputRow}>
                    <TextInput
                      ref={inputRef}
                      style={[
                        styles.replyTextInput,
                        {
                          backgroundColor: isDark ? '#1f1f1f' : '#f8fafc',
                          color: theme.text,
                          borderColor: isDark
                            ? 'rgba(255,255,255,0.1)'
                            : '#e2e8f0',
                        },
                      ]}
                      placeholder={`Reply to ${notification.senderName}...`}
                      placeholderTextColor={theme.textMuted}
                      value={replyText}
                      onChangeText={setReplyText}
                      returnKeyType="send"
                      onSubmitEditing={handleSendReply}
                      autoFocus
                      editable={!isSending}
                    />

                    <TouchableOpacity
                      style={[
                        styles.sendReplyBtn,
                        {
                          backgroundColor: replyText.trim()
                            ? Brand.orange
                            : isDark
                            ? '#2a2a2a'
                            : '#e2e8f0',
                        },
                      ]}
                      disabled={!replyText.trim() || isSending}
                      onPress={handleSendReply}
                      activeOpacity={0.8}
                    >
                      {isSending ? (
                        <ActivityIndicator size="small" color="#ffffff" />
                      ) : (
                        <Feather
                          name="send"
                          size={13}
                          color={
                            replyText.trim()
                              ? '#ffffff'
                              : isDark
                              ? '#64748b'
                              : '#94a3b8'
                          }
                        />
                      )}
                    </TouchableOpacity>
                  </View>
                </>
              )}
            </View>
          ) : (
            <View
              style={[
                styles.actionsBar,
                {
                  borderTopColor: isDark
                    ? 'rgba(255,255,255,0.06)'
                    : 'rgba(0,0,0,0.05)',
                },
              ]}
            >
              {/* Button 1: Mark As Read */}
              <TouchableOpacity
                style={[
                  styles.actionButton,
                  styles.markReadBtn,
                  {
                    backgroundColor: isDark
                      ? 'rgba(255,255,255,0.05)'
                      : '#f1f5f9',
                    borderColor: isDark
                      ? 'rgba(255,255,255,0.08)'
                      : '#e2e8f0',
                  },
                ]}
                onPress={handleMarkAsRead}
                activeOpacity={0.75}
              >
                <Feather
                  name="check"
                  size={12}
                  color={isDark ? '#94a3b8' : '#64748b'}
                />
                <Text
                  style={[
                    styles.actionButtonText,
                    { color: isDark ? '#cbd5e1' : '#475569' },
                  ]}
                >
                  Mark as read
                </Text>
              </TouchableOpacity>

              {/* Button 2: Reply */}
              <TouchableOpacity
                style={[
                  styles.actionButton,
                  styles.replyBtn,
                  {
                    backgroundColor: 'rgba(249,115,22,0.12)',
                    borderColor: 'rgba(249,115,22,0.25)',
                  },
                ]}
                onPress={handleStartReply}
                activeOpacity={0.75}
              >
                <Feather name="corner-up-left" size={12} color={Brand.orange} />
                <Text
                  style={[
                    styles.actionButtonText,
                    { color: Brand.orange, fontWeight: '800' },
                  ]}
                >
                  Reply
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  absoluteContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 99999,
    elevation: 99999,
    paddingHorizontal: 12,
  },
  animatedCard: {
    width: '100%',
  },
  bannerCard: {
    flexDirection: 'column',
    borderRadius: 20,
    borderWidth: 1,
    paddingVertical: 12,
    paddingHorizontal: 14,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.28,
        shadowRadius: 14,
      },
      android: {
        elevation: 10,
      },
      web: {
        boxShadow: '0 8px 26px rgba(0,0,0,0.2)',
      },
    }),
  },
  cardHeaderArea: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatarWrap: {
    position: 'relative',
  },
  avatarImg: {
    width: 44,
    height: 44,
    borderRadius: 22,
  },
  avatarBox: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '800',
  },
  onlineDot: {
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
  contentWrap: {
    flex: 1,
    justifyContent: 'center',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 3,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 6,
    gap: 6,
  },
  tagBadge: {
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 4,
  },
  tagBadgeText: {
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  senderName: {
    fontSize: 13,
    fontWeight: '800',
    flex: 1,
    letterSpacing: -0.2,
  },
  timeText: {
    fontSize: 10,
    fontWeight: '500',
  },
  messagePreview: {
    fontSize: 12,
    lineHeight: 16,
  },
  closeBtn: {
    padding: 6,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    gap: 8,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 6,
  },
  markReadBtn: {},
  replyBtn: {},
  actionButtonText: {
    fontSize: 12,
    fontWeight: '700',
  },
  replyAreaContainer: {
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(249,115,22,0.18)',
  },
  replyHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  replyHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  replyHeaderTitle: {
    fontSize: 11,
  },
  cancelBtnText: {
    fontSize: 11,
    fontWeight: '600',
  },
  replyInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  replyTextInput: {
    flex: 1,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 12,
  },
  sendReplyBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  successRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    gap: 8,
  },
  successText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#10b981',
  },
});
