// Breadcrumb: bas_mobile/src/components/common/NotificationModal.tsx

import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Platform,
  ActivityIndicator,
  Linking,
  Animated,
  PanResponder,
  Dimensions,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Brand } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import { useNotifications } from '../../context/NotificationContext';
import {
  AppNotification,
  stripHtml,
  formatTimeAgo,
} from '../../services/notificationService';

interface NotificationModalProps {
  visible: boolean;
  onClose: () => void;
}

type FilterTab = 'ALL' | 'UNREAD';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const SHEET_OFFSET = Math.max(SCREEN_HEIGHT, 700);

export const NotificationModal: React.FC<NotificationModalProps> = ({
  visible,
  onClose,
}) => {
  const { theme, isDark } = useTheme();
  const {
    notifications,
    unreadCount,
    isLoading,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
  } = useNotifications();

  const [activeTab, setActiveTab] = useState<FilterTab>('ALL');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Synchronized animation refs
  const slideAnim = useRef(new Animated.Value(SHEET_OFFSET)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const isClosingRef = useRef(false);
  const modalOpenedAtRef = useRef(0);

  const closeWithAnimation = useCallback(() => {
    if (isClosingRef.current) return;
    isClosingRef.current = true;
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: SHEET_OFFSET,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => {
      onClose();
      isClosingRef.current = false;
    });
  }, [onClose, fadeAnim, slideAnim]);

  const handleBackdropPress = useCallback(() => {
    if (Date.now() - modalOpenedAtRef.current < 450) {
      return;
    }
    closeWithAnimation();
  }, [closeWithAnimation]);

  const scrollOffsetRef = useRef(0);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onStartShouldSetPanResponderCapture: () => false,
        onMoveShouldSetPanResponder: (_, gestureState) => {
          return (
            scrollOffsetRef.current <= 0 &&
            gestureState.dy > 8 &&
            gestureState.dy > Math.abs(gestureState.dx) * 1.5
          );
        },
        onMoveShouldSetPanResponderCapture: (_, gestureState) => {
          return (
            scrollOffsetRef.current <= 0 &&
            gestureState.dy > 8 &&
            gestureState.dy > Math.abs(gestureState.dx) * 1.5
          );
        },
        onPanResponderMove: (_, gestureState) => {
          if (gestureState.dy > 0) {
            slideAnim.setValue(gestureState.dy);
          }
        },
        onPanResponderRelease: (_, gestureState) => {
          if (gestureState.dy > 70 || gestureState.vy > 0.5) {
            closeWithAnimation();
          } else {
            Animated.spring(slideAnim, {
              toValue: 0,
              bounciness: 4,
              speed: 14,
              useNativeDriver: true,
            }).start();
          }
        },
        onPanResponderTerminate: () => {
          Animated.spring(slideAnim, {
            toValue: 0,
            bounciness: 4,
            speed: 14,
            useNativeDriver: true,
          }).start();
        },
      }),
    [closeWithAnimation, slideAnim]
  );

  // Animate open & mark read on mount
  useEffect(() => {
    if (visible) {
      modalOpenedAtRef.current = Date.now();
      isClosingRef.current = false;
      slideAnim.setValue(SHEET_OFFSET);
      fadeAnim.setValue(0);
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 220,
          useNativeDriver: true,
        }),
        Animated.spring(slideAnim, {
          toValue: 0,
          bounciness: 4,
          speed: 14,
          useNativeDriver: true,
        }),
      ]).start();

      if (unreadCount > 0) {
        markAllAsRead();
      }
    }
  }, [visible]);

  const filteredList = useMemo(() => {
    if (activeTab === 'UNREAD') {
      return notifications.filter((n) => !n.isRead);
    }
    return notifications;
  }, [notifications, activeTab]);

  const toggleExpand = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  const getIconConfig = (type: string) => {
    const t = (type || 'INFO').toUpperCase();
    switch (t) {
      case 'SUCCESS':
        return {
          icon: 'check-circle' as const,
          color: '#10b981',
          bg: isDark ? 'rgba(16,185,129,0.18)' : '#ecfdf5',
        };
      case 'WARNING':
        return {
          icon: 'alert-triangle' as const,
          color: '#f59e0b',
          bg: isDark ? 'rgba(245,158,11,0.18)' : '#fefce8',
        };
      case 'ERROR':
        return {
          icon: 'alert-circle' as const,
          color: '#ef4444',
          bg: isDark ? 'rgba(239,68,68,0.18)' : '#fee2e2',
        };
      case 'INFO':
      default:
        return {
          icon: 'info' as const,
          color: Brand.orange,
          bg: isDark ? 'rgba(249,115,22,0.18)' : '#fff7ed',
        };
    }
  };

  const handleOpenLink = (url?: string | null) => {
    if (!url) return;
    const finalUrl = url.startsWith('http') ? url : `https://${url}`;
    Linking.openURL(finalUrl).catch(() => { });
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={closeWithAnimation}
      statusBarTranslucent
    >
      <View style={styles.modalRootContainer}>
        {/* Animated Backdrop */}
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor: 'rgba(0, 0, 0, 0.65)',
              opacity: fadeAnim,
            },
          ]}
        >
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={handleBackdropPress}
          />
        </Animated.View>

        <Animated.View
          style={[
            styles.modalSheet,
            {
              backgroundColor: theme.card,
              borderTopColor: theme.border,
              transform: [{ translateY: slideAnim }],
            },
          ]}
          {...panResponder.panHandlers}
        >
          {/* Drag Handle (Swiping/dragging down closes the sheet) */}
          <View style={styles.handleContainer}>
            <View
              style={[
                styles.dragHandle,
                { backgroundColor: isDark ? '#4b5563' : '#cbd5e1' },
              ]}
            />
          </View>

          {/* Modal Header */}
          <View
            style={[
              styles.modalHeader,
              { borderBottomColor: theme.border },
            ]}
          >
            <View style={styles.headerTitleRow}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>
                Notifications
              </Text>
              {unreadCount > 0 && (
                <View style={styles.unreadCountBadge}>
                  <Text style={styles.unreadCountBadgeText}>
                    {unreadCount} New
                  </Text>
                </View>
              )}
            </View>

            <View style={styles.headerActionsRow}>
              {unreadCount > 0 && (
                <TouchableOpacity
                  style={[
                    styles.markAllBtn,
                    {
                      backgroundColor: isDark
                        ? 'rgba(249,115,22,0.15)'
                        : '#fff7ed',
                    },
                  ]}
                  activeOpacity={0.7}
                  onPress={markAllAsRead}
                >
                  <Feather name="check" size={13} color={Brand.orange} />
                  <Text style={styles.markAllBtnText}>Read All</Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity
                onPress={closeWithAnimation}
                style={[
                  styles.closeBtn,
                  { backgroundColor: theme.headerBg },
                ]}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              >
                <Feather name="x" size={18} color={theme.textSecondary} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Filter Tabs */}
          <View
            style={[
              styles.filterBar,
              {
                backgroundColor: theme.headerBg,
                borderBottomColor: theme.border,
              },
            ]}
          >
            <TouchableOpacity
              style={[
                styles.tabBtn,
                activeTab === 'ALL' && [
                  styles.tabBtnActive,
                  {
                    backgroundColor: theme.card,
                    borderColor: theme.border,
                  },
                ],
              ]}
              activeOpacity={0.7}
              onPress={() => setActiveTab('ALL')}
            >
              <Text
                style={[
                  styles.tabBtnText,
                  {
                    color:
                      activeTab === 'ALL'
                        ? Brand.orange
                        : theme.textSecondary,
                    fontWeight: activeTab === 'ALL' ? '700' : '500',
                  },
                ]}
              >
                All ({notifications.length})
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.tabBtn,
                activeTab === 'UNREAD' && [
                  styles.tabBtnActive,
                  {
                    backgroundColor: theme.card,
                    borderColor: theme.border,
                  },
                ],
              ]}
              activeOpacity={0.7}
              onPress={() => setActiveTab('UNREAD')}
            >
              <Text
                style={[
                  styles.tabBtnText,
                  {
                    color:
                      activeTab === 'UNREAD'
                        ? Brand.orange
                        : theme.textSecondary,
                    fontWeight: activeTab === 'UNREAD' ? '700' : '500',
                  },
                ]}
              >
                Unread ({unreadCount})
              </Text>
            </TouchableOpacity>
          </View>

          {/* Notifications Scrollable List */}
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollList}
            bounces={true}
            scrollEventThrottle={16}
            onScroll={(e) => {
              scrollOffsetRef.current = e.nativeEvent.contentOffset.y;
            }}
            onScrollEndDrag={(e) => {
              if (Date.now() - modalOpenedAtRef.current < 500) return;
              if (e.nativeEvent.contentOffset.y < -30) {
                closeWithAnimation();
              }
            }}
          >
            {isLoading && notifications.length === 0 ? (
              <View style={styles.loadingBox}>
                <ActivityIndicator size="small" color={Brand.orange} />
                <Text style={[styles.loadingText, { color: theme.textSecondary }]}>
                  Loading notifications...
                </Text>
              </View>
            ) : filteredList.length === 0 ? (
              <View style={styles.emptyContainer}>
                <View
                  style={[
                    styles.emptyIconCircle,
                    { backgroundColor: theme.headerBg },
                  ]}
                >
                  <Feather name="bell" size={30} color={theme.textMuted} />
                </View>
                <Text style={[styles.emptyTitle, { color: theme.text }]}>
                  You're all caught up!
                </Text>
                <Text
                  style={[styles.emptySubtitle, { color: theme.textSecondary }]}
                >
                  {activeTab === 'UNREAD'
                    ? 'No unread notifications.'
                    : 'No notifications to show right now.'}
                </Text>
              </View>
            ) : (
              filteredList.map((item: AppNotification) => {
                const isExpanded = expandedId === item.id;
                const iconConfig = getIconConfig(item.type);
                const cleanMessage = stripHtml(item.message);

                return (
                  <TouchableOpacity
                    key={item.id}
                    style={[
                      styles.notificationCard,
                      {
                        backgroundColor: !item.isRead
                          ? isDark
                            ? 'rgba(249,115,22,0.06)'
                            : '#ffffff'
                          : theme.headerBg,
                        borderColor: !item.isRead
                          ? isDark
                            ? 'rgba(249,115,22,0.2)'
                            : '#fed7aa'
                          : theme.border,
                      },
                    ]}
                    activeOpacity={0.7}
                    onPress={() => {
                      toggleExpand(item.id);
                      if (!item.isRead) {
                        markAsRead(item.id);
                      }
                    }}
                  >
                    {/* Unread Left Orange Accent Stripe */}
                    {!item.isRead && (
                      <View style={styles.unreadStripe} />
                    )}

                    <View style={styles.cardMain}>
                      {/* Icon */}
                      <View
                        style={[
                          styles.iconBox,
                          { backgroundColor: iconConfig.bg },
                        ]}
                      >
                        <Feather
                          name={iconConfig.icon}
                          size={15}
                          color={iconConfig.color}
                        />
                      </View>

                      {/* Content Column */}
                      <View style={styles.contentCol}>
                        <View style={styles.cardHeaderRow}>
                          <Text
                            style={[
                              styles.cardTitle,
                              {
                                color: theme.text,
                                fontWeight: !item.isRead ? '800' : '600',
                              },
                            ]}
                            numberOfLines={isExpanded ? undefined : 1}
                          >
                            {item.title}
                          </Text>

                          <View style={styles.timeRow}>
                            {!item.isRead && (
                              <View style={styles.unreadDot} />
                            )}
                            <Text
                              style={[
                                styles.timeAgoText,
                                { color: theme.textMuted },
                              ]}
                            >
                              {formatTimeAgo(item.createdAt)}
                            </Text>
                          </View>
                        </View>

                        {/* Message */}
                        <Text
                          style={[
                            styles.cardMessage,
                            {
                              color: !item.isRead
                                ? theme.text
                                : theme.textSecondary,
                            },
                          ]}
                          numberOfLines={isExpanded ? undefined : 2}
                        >
                          {cleanMessage}
                        </Text>

                        {/* Attachments if any */}
                        {item.attachments && item.attachments.length > 0 && (
                          <View style={styles.attachmentsRow}>
                            {item.attachments.map((file, fIdx) => (
                              <TouchableOpacity
                                key={fIdx}
                                style={[
                                  styles.attachmentChip,
                                  {
                                    backgroundColor: theme.card,
                                    borderColor: theme.border,
                                  },
                                ]}
                                onPress={() => handleOpenLink(file.url)}
                              >
                                <Feather
                                  name="paperclip"
                                  size={11}
                                  color={Brand.orange}
                                />
                                <Text
                                  style={[
                                    styles.attachmentName,
                                    { color: theme.text },
                                  ]}
                                  numberOfLines={1}
                                >
                                  {file.name || 'Attachment'}
                                </Text>
                              </TouchableOpacity>
                            ))}
                          </View>
                        )}

                        {/* Action Link (if provided) */}
                        {item.link ? (
                          <TouchableOpacity
                            style={styles.linkRow}
                            onPress={() => handleOpenLink(item.link)}
                          >
                            <Text style={styles.linkText}>View Details</Text>
                            <Feather
                              name="arrow-right"
                              size={12}
                              color={Brand.orange}
                            />
                          </TouchableOpacity>
                        ) : null}

                        {/* Expanded Actions */}
                        {isExpanded && (
                          <View
                            style={[
                              styles.expandedFooter,
                              { borderTopColor: theme.border },
                            ]}
                          >
                            {!item.isRead ? (
                              <TouchableOpacity
                                style={styles.markReadTextBtn}
                                onPress={() => markAsRead(item.id)}
                              >
                                <Feather
                                  name="check"
                                  size={12}
                                  color={Brand.orange}
                                />
                                <Text style={styles.markReadText}>
                                  Mark as read
                                </Text>
                              </TouchableOpacity>
                            ) : (
                              <View style={styles.readStatusRow}>
                                <Feather
                                  name="check-circle"
                                  size={12}
                                  color="#10b981"
                                />
                                <Text
                                  style={[
                                    styles.readStatusText,
                                    { color: theme.textSecondary },
                                  ]}
                                >
                                  Read
                                </Text>
                              </View>
                            )}

                            <TouchableOpacity
                              onPress={() => toggleExpand(item.id)}
                              style={styles.collapseBtn}
                            >
                              <Text
                                style={[
                                  styles.collapseBtnText,
                                  { color: theme.textSecondary },
                                ]}
                              >
                                Less
                              </Text>
                              <Feather
                                name="chevron-up"
                                size={12}
                                color={theme.textSecondary}
                              />
                            </TouchableOpacity>
                          </View>
                        )}
                      </View>
                    </View>
                  </TouchableOpacity>
                );
              })
            )}
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalRootContainer: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalSheet: {
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderTopWidth: 1,
    maxHeight: '85%',
    minHeight: 380,
    paddingBottom: Platform.OS === 'ios' ? 36 : 22,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
      },
      android: {
        elevation: 8,
      },
    }),
  },
  handleContainer: {
    alignItems: 'center',
    paddingTop: 12,
    paddingBottom: 8,
    width: '100%',
  },
  dragHandle: {
    width: 44,
    height: 5,
    borderRadius: 2.5,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  unreadCountBadge: {
    backgroundColor: Brand.orange,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  unreadCountBadgeText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '800',
  },
  headerActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  markAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  markAllBtnText: {
    color: Brand.orange,
    fontSize: 11,
    fontWeight: '700',
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 8,
    borderBottomWidth: 1,
  },
  tabBtn: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 12,
  },
  tabBtnActive: {
    borderWidth: 1,
  },
  tabBtnText: {
    fontSize: 12,
  },
  scrollList: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 30,
    gap: 8,
  },
  loadingBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 50,
    gap: 8,
  },
  loadingText: {
    fontSize: 13,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    paddingHorizontal: 24,
    gap: 6,
  },
  emptyIconCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  emptySubtitle: {
    fontSize: 12,
    textAlign: 'center',
  },
  notificationCard: {
    borderRadius: 14,
    borderWidth: 1,
    position: 'relative',
    overflow: 'hidden',
    padding: 12,
  },
  unreadStripe: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
    backgroundColor: Brand.orange,
  },
  cardMain: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingLeft: 4,
  },
  iconBox: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  contentCol: {
    flex: 1,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 2,
  },
  cardTitle: {
    fontSize: 13,
    flex: 1,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  unreadDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Brand.orange,
  },
  timeAgoText: {
    fontSize: 10,
    fontWeight: '500',
  },
  cardMessage: {
    fontSize: 12,
    lineHeight: 17,
    marginTop: 2,
  },
  attachmentsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  attachmentChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    maxWidth: 160,
  },
  attachmentName: {
    fontSize: 10,
    fontWeight: '600',
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 6,
  },
  linkText: {
    fontSize: 11,
    fontWeight: '700',
    color: Brand.orange,
  },
  expandedFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
  },
  markReadTextBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  markReadText: {
    fontSize: 11,
    fontWeight: '700',
    color: Brand.orange,
  },
  readStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  readStatusText: {
    fontSize: 11,
    fontWeight: '600',
  },
  collapseBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  collapseBtnText: {
    fontSize: 11,
    fontWeight: '500',
  },
});

