// Breadcrumb: bas_mobile/src/components/common/NotificationModal.tsx

import React, { useMemo, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Platform,
  Linking,
  Animated,
  PanResponder,
  Dimensions,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Brand, primaryAlpha } from '../../constants/theme';
import { SkeletonLoader } from '../../components/common';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import { isImplementedAdminRoute } from '../../admin/data/adminSidebarData';
import {
  AppNotification,
  stripHtml,
  formatTimeAgo,
} from '../../services/notificationService';

export interface NotificationModalProps {
  visible: boolean;
  onClose: () => void;
  notifications?: AppNotification[];
  unreadCount?: number;
  isLoading?: boolean;
  markAsRead?: (id: string) => Promise<any>;
  markAllAsRead?: () => Promise<any>;
}

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const SHEET_OFFSET = Math.max(SCREEN_HEIGHT, 700);

export const NotificationModal: React.FC<NotificationModalProps> = ({
  visible,
  onClose,
  notifications = [],
  unreadCount = 0,
  isLoading = false,
  markAsRead,
  markAllAsRead,
}) => {
  const { theme, isDark } = useTheme();
  const { portal } = useAuth();
  const insets = useSafeAreaInsets();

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

  // Animate open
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
    }
  }, [visible]);

  const handleOpenLink = (url?: string | null) => {
    if (!url) return;
    try {
      const finalUrl = url.startsWith('http') ? url : `https://${url}`;
      Linking.openURL(finalUrl).catch(() => {});
    } catch {}
  };

  /**
   * Resolves notification destination route intelligently based on link, title, message, and type.
   */
  const resolveNotificationRoute = (item: AppNotification): string | null => {
    if (!item) return null;

    const ADMIN_ROUTE_ALIASES: Record<string, string> = {
      '/admin/dashboard': '/admin',
      '/admin/profile': '/profile',
      '/admin/grievance': '/admin/grievances',
      '/admin/ip-management': '/admin/attendance-controls',
      '/admin/notification-control': '/admin/notifications',
      '/admin/tally-connections': '/admin/tally',
      '/logistics/my-parcels': '/admin/parcels',
      '/logistics/office-docs': '/admin/office-docs',
      '/staff/office-docs': '/admin/office-docs',
      '/admin/office-doc': '/admin/office-docs',
      '/staff/profile': '/profile',
      '/staff/help': '/admin/help',
      '/staff/penalty': '/admin/penalties',
      '/staff/attendance': '/admin/attendance',
      '/staff/leave': '/admin/leaves',
      '/staff/grievance': '/admin/grievances',
      '/staff/complaints': '/admin/complaints',
      '/staff/reimbursement': '/admin/reimbursements',
      '/staff/payroll': '/admin/payroll',
      '/staff/referral': '/admin/referrals',
      '/staff/payments': '/admin/payments',
      '/staff/leads': '/admin/crm',
      '/staff/assets': '/admin/assets',
      '/staff/settings': '/admin/settings',
    };

    const normalizeAdminPath = (routePath: string): string | null => {
      const [cleanPath] = routePath.split(/[?#]/);
      const normalized = cleanPath.replace(/\/+$/, '') || '/';
      const mapped =
        ADMIN_ROUTE_ALIASES[normalized] ||
        (normalized.startsWith('/admin/crm') ? '/admin/crm' : normalized);
      if (mapped === '/profile' || isImplementedAdminRoute(mapped)) {
        return mapped;
      }
      return null;
    };

    const mapPortalRoute = (staffRoute: string): string => {
      if (portal === 'admin') {
        return normalizeAdminPath(staffRoute) || '/admin';
      }
      if (portal === 'client') {
        if (staffRoute.includes('payment')) return '/client/billing';
        if (staffRoute.includes('complaint') || staffRoute.includes('help') || staffRoute.includes('grievance')) {
          return '/client/support';
        }
        if (staffRoute.includes('profile') || staffRoute.includes('settings')) return '/client/settings';
        return '/client';
      }
      return staffRoute;
    };

    // 1. Direct external web links & explicit app routes
    if (item.link) {
      const rawLink = item.link.trim();
      if (rawLink.startsWith('http://') || rawLink.startsWith('https://')) {
        return rawLink;
      }
      if (
        portal === 'admin' &&
        (rawLink.startsWith('/admin') ||
          rawLink.startsWith('/staff/') ||
          rawLink.startsWith('/logistics/') ||
          rawLink === '/profile')
      ) {
        const mappedAdmin = normalizeAdminPath(rawLink);
        if (mappedAdmin) return mappedAdmin;
      } else if (rawLink.startsWith('/staff/') || rawLink.startsWith('/admin/') || rawLink.startsWith('/client/')) {
        return rawLink;
      }
    }

    // Combine text sources for keyword extraction
    const rawLinkLower = (item.link || '').toLowerCase().trim();
    const titleLower = (item.title || '').toLowerCase().trim();
    const messageLower = (item.message || '').toLowerCase().trim();
    const typeLower = (item.type || '').toLowerCase().trim();
    const fullText = `${titleLower} ${messageLower} ${typeLower} ${rawLinkLower}`;

    // -----------------------------------------------------------------
    // SPECIFIC DOMAIN MATCHING (CHECKED BEFORE GENERIC 'TASK')
    // -----------------------------------------------------------------

    if (
      portal === 'admin' &&
      (rawLinkLower.includes('parcel') || fullText.includes('parcel'))
    ) {
      return '/admin/parcels';
    }

    if (
      portal === 'admin' &&
      (rawLinkLower.includes('office-doc') || fullText.includes('office doc') || fullText.includes('officedoc'))
    ) {
      return '/admin/office-docs';
    }

    // 1. Help Desk / Tickets / Queries
    if (
      rawLinkLower.includes('help') ||
      rawLinkLower.includes('ticket') ||
      rawLinkLower.includes('support') ||
      fullText.includes('help request') ||
      fullText.includes('help desk') ||
      fullText.includes('help ticket') ||
      fullText.includes('ticket #') ||
      fullText.includes('ticket') ||
      fullText.includes('help_request') ||
      fullText.includes('reputation_gained') ||
      titleLower.includes('help')
    ) {
      return mapPortalRoute('/staff/help');
    }

    // 2. Penalties / Violations / Fines
    if (
      rawLinkLower.includes('penalt') ||
      rawLinkLower.includes('violation') ||
      fullText.includes('penalty') ||
      fullText.includes('penalties') ||
      fullText.includes('penalized') ||
      fullText.includes('violation') ||
      fullText.includes('fine issued') ||
      fullText.includes('penalty_issued') ||
      fullText.includes('penalty_waived') ||
      titleLower.includes('penalty') ||
      titleLower.includes('violation')
    ) {
      return mapPortalRoute('/staff/penalty');
    }

    // 3. Attendance / Shift / Punch
    if (
      rawLinkLower.includes('attendance') ||
      rawLinkLower.includes('punch') ||
      rawLinkLower.includes('clock') ||
      rawLinkLower.includes('shift') ||
      fullText.includes('attendance') ||
      fullText.includes('missed punch') ||
      fullText.includes('checkout alert') ||
      fullText.includes('checkin') ||
      fullText.includes('checkout') ||
      fullText.includes('clock-in') ||
      fullText.includes('clock-out') ||
      fullText.includes('shift timing') ||
      titleLower.includes('attendance')
    ) {
      return mapPortalRoute('/staff/attendance');
    }

    // 4. Leave / Time Off / Vacation
    if (
      rawLinkLower.includes('leave') ||
      rawLinkLower.includes('timeoff') ||
      fullText.includes('leave request') ||
      fullText.includes('leave application') ||
      fullText.includes('leave approved') ||
      fullText.includes('leave rejected') ||
      fullText.includes('leave balance') ||
      fullText.includes('time off') ||
      fullText.includes('time-off') ||
      fullText.includes('casual leave') ||
      fullText.includes('sick leave') ||
      fullText.includes('earned leave') ||
      titleLower.includes('leave')
    ) {
      return mapPortalRoute('/staff/leave');
    }

    // 5. Client Complaints vs Staff Grievances
    if (
      rawLinkLower.includes('complaint') ||
      fullText.includes('complaint') ||
      titleLower.includes('complaint')
    ) {
      return portal === 'admin' ? '/admin/complaints' : mapPortalRoute('/staff/grievance');
    }

    if (
      rawLinkLower.includes('grievance') ||
      fullText.includes('grievance') ||
      fullText.includes('dispute') ||
      titleLower.includes('grievance')
    ) {
      return mapPortalRoute('/staff/grievance');
    }

    // 6. Reimbursements / Claims / Expenses
    if (
      rawLinkLower.includes('reimburse') ||
      rawLinkLower.includes('claim') ||
      rawLinkLower.includes('expense') ||
      fullText.includes('reimbursement') ||
      fullText.includes('claim submitted') ||
      fullText.includes('claim approved') ||
      fullText.includes('claim rejected') ||
      fullText.includes('expense claim') ||
      titleLower.includes('claim') ||
      titleLower.includes('reimbursement')
    ) {
      return mapPortalRoute('/staff/reimbursement');
    }

    // 7. Payroll / Salary / Payslips
    if (
      rawLinkLower.includes('payroll') ||
      rawLinkLower.includes('salary') ||
      rawLinkLower.includes('payslip') ||
      fullText.includes('payroll') ||
      fullText.includes('salary slip') ||
      fullText.includes('payslip') ||
      fullText.includes('salary structure') ||
      fullText.includes('salary generated') ||
      titleLower.includes('payroll') ||
      titleLower.includes('salary')
    ) {
      return mapPortalRoute('/staff/payroll');
    }

    // 8. Memo
    if (
      rawLinkLower.includes('memo') ||
      fullText.includes('memo issued') ||
      fullText.includes('memorandum') ||
      fullText.includes('memo') ||
      titleLower.includes('memo')
    ) {
      return mapPortalRoute('/staff/memo');
    }

    // 9. Chat / Direct Messages
    if (
      rawLinkLower.includes('chat') ||
      rawLinkLower.includes('message') ||
      fullText.includes('chat_new_message') ||
      fullText.includes('sent you a message') ||
      fullText.includes('new message from') ||
      titleLower.includes('chat') ||
      titleLower.includes('message')
    ) {
      return mapPortalRoute('/staff/chat');
    }

    // 10. Appointments / Meetings / Calendar
    if (
      rawLinkLower.includes('appointment') ||
      rawLinkLower.includes('calendar') ||
      rawLinkLower.includes('meeting') ||
      fullText.includes('appointment booked') ||
      fullText.includes('appointment request') ||
      fullText.includes('appointment cancelled') ||
      fullText.includes('calendar event') ||
      fullText.includes('meeting scheduled') ||
      titleLower.includes('appointment') ||
      titleLower.includes('meeting')
    ) {
      return mapPortalRoute('/staff/appointment');
    }

    // 11. Leads / CRM
    if (
      rawLinkLower.includes('lead') ||
      rawLinkLower.includes('crm') ||
      rawLinkLower.includes('deal') ||
      fullText.includes('lead assigned') ||
      fullText.includes('crm opportunity') ||
      fullText.includes('new lead') ||
      titleLower.includes('lead')
    ) {
      return mapPortalRoute('/staff/leads');
    }

    // 12. Office Documents
    if (
      rawLinkLower.includes('office-doc') ||
      rawLinkLower.includes('officedoc') ||
      fullText.includes('office doc') ||
      fullText.includes('document signed') ||
      fullText.includes('new company policy') ||
      titleLower.includes('document')
    ) {
      return mapPortalRoute('/staff/office-docs');
    }

    // 13. Assets / Inventory
    if (
      rawLinkLower.includes('asset') ||
      rawLinkLower.includes('inventory') ||
      fullText.includes('asset assigned') ||
      fullText.includes('asset returned') ||
      fullText.includes('inventory request') ||
      titleLower.includes('asset')
    ) {
      return mapPortalRoute('/staff/assets');
    }

    // 14. Profile / Password / Settings
    if (
      rawLinkLower.includes('profile') ||
      rawLinkLower.includes('password') ||
      rawLinkLower.includes('settings') ||
      fullText.includes('password reset') ||
      fullText.includes('profile updated') ||
      titleLower.includes('profile') ||
      titleLower.includes('password')
    ) {
      if (portal === 'admin') {
        return rawLinkLower.includes('settings') ? '/admin/settings' : '/profile';
      }
      return mapPortalRoute('/staff/profile');
    }

    // 15. Tasks (Delegation, Checklist, FMS)
    // Evaluated only if not belonging to specific domains above
    if (
      rawLinkLower.includes('delegat') ||
      rawLinkLower.includes('checklist') ||
      rawLinkLower.includes('fms') ||
      rawLinkLower.includes('workflow') ||
      rawLinkLower.includes('task') ||
      fullText.includes('delegat') ||
      fullText.includes('checklist') ||
      fullText.includes('fms') ||
      fullText.includes('workflow') ||
      fullText.includes('task assigned') ||
      fullText.includes('task completed') ||
      fullText.includes('task delayed') ||
      fullText.includes('task')
    ) {
      return mapPortalRoute('/staff/tasks');
    }

    // General fallback by portal
    return mapPortalRoute('/staff');
  };

  /**
   * Action when clicking anywhere on a notification item:
   * Marks as read, closes modal, and navigates to the relevant screen.
   */
  const handleNotificationPress = (item: AppNotification) => {
    try {
      if (!item.isRead && markAsRead) {
        markAsRead(item.id);
      }
    } catch (e) {
      console.warn('markAsRead error:', e);
    }

    closeWithAnimation();

    try {
      const targetRoute = resolveNotificationRoute(item);
      if (targetRoute) {
        if (targetRoute.startsWith('http://') || targetRoute.startsWith('https://')) {
          Linking.openURL(targetRoute).catch(() => {});
        } else {
          router.push(targetRoute as any);
        }
      }
    } catch (err) {
      console.warn('Notification navigation error:', err);
    }
  };

  const safeList = Array.isArray(notifications) ? notifications : [];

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
              backgroundColor: isDark ? theme.card : '#fffdf9',
              borderTopColor: isDark ? '#334155' : '#e2e8f0',
              paddingBottom: Math.max(insets.bottom, 14) + 12,
              transform: [{ translateY: slideAnim }],
            },
          ]}
          {...panResponder.panHandlers}
        >
          {/* Drag Handle */}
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
              {
                borderBottomColor: isDark ? '#334155' : '#e5e7eb',
              },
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
              {unreadCount > 0 && markAllAsRead && (
                <TouchableOpacity
                  style={[
                    styles.markAllBtn,
                    {
                      backgroundColor: isDark
                        ? primaryAlpha(0.15)
                        : Brand.orangeBg,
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
                  {
                    backgroundColor: isDark
                      ? 'rgba(255, 255, 255, 0.08)'
                      : 'rgba(0, 0, 0, 0.05)',
                  },
                ]}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              >
                <Feather name="x" size={18} color={theme.textSecondary} />
              </TouchableOpacity>
            </View>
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
            {isLoading && safeList.length === 0 ? (
              <View style={{ paddingHorizontal: 20, paddingTop: 16 }}>
                <SkeletonLoader type="list" count={4} />
              </View>
            ) : safeList.length === 0 ? (
              <View style={styles.emptyContainer}>
                <View
                  style={[
                    styles.emptyIconCircle,
                    {
                      backgroundColor: isDark
                        ? 'rgba(255, 255, 255, 0.06)'
                        : 'rgba(0, 0, 0, 0.04)',
                    },
                  ]}
                >
                  <Feather name="bell" size={28} color={theme.textMuted} />
                </View>
                <Text style={[styles.emptyTitle, { color: theme.text }]}>
                  You're all caught up!
                </Text>
                <Text
                  style={[styles.emptySubtitle, { color: theme.textSecondary }]}
                >
                  No notifications to show right now.
                </Text>
              </View>
            ) : (
              safeList.map((item: AppNotification, index: number) => {
                if (!item || !item.id) return null;
                const cleanMessage = stripHtml(String(item.message || ''));
                const isLast = index === safeList.length - 1;

                return (
                  <View key={item.id}>
                    <TouchableOpacity
                      style={[
                        styles.notificationItem,
                        {
                          backgroundColor: !item.isRead
                            ? isDark
                              ? primaryAlpha(0.08)
                              : '#fff8f1'
                            : 'transparent',
                        },
                      ]}
                      activeOpacity={0.65}
                      onPress={() => handleNotificationPress(item)}
                    >
                      <View style={styles.itemRow}>
                        <View style={styles.itemContent}>
                          {/* Top Row: Title + Time */}
                          <View style={styles.itemHeaderRow}>
                            <View style={styles.titleWithDot}>
                              {!item.isRead && (
                                <View style={styles.unreadDot} />
                              )}
                              <Text
                                style={[
                                  styles.itemTitle,
                                  {
                                    color: theme.text,
                                    fontWeight: !item.isRead ? '700' : '600',
                                  },
                                ]}
                                numberOfLines={1}
                              >
                                {item.title}
                              </Text>
                            </View>
                            <Text
                              style={[
                                styles.timeAgoText,
                                { color: theme.textMuted },
                              ]}
                            >
                              {formatTimeAgo(item.createdAt)}
                            </Text>
                          </View>

                          {/* Message Body */}
                          <Text
                            style={[
                              styles.itemMessage,
                              {
                                color: !item.isRead
                                  ? theme.text
                                  : theme.textSecondary,
                              },
                            ]}
                            numberOfLines={3}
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
                                      backgroundColor: isDark
                                        ? 'rgba(255, 255, 255, 0.06)'
                                        : '#ffffff',
                                      borderColor: isDark ? '#374151' : '#e2e8f0',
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
                        </View>

                        <Feather
                          name="chevron-right"
                          size={16}
                          color={isDark ? '#64748b' : '#94a3b8'}
                          style={styles.chevronIcon}
                        />
                      </View>
                    </TouchableOpacity>

                    {/* Clear divider line between items */}
                    {!isLast && (
                      <View
                        style={[
                          styles.dividerLine,
                          {
                            backgroundColor: isDark
                              ? 'rgba(255, 255, 255, 0.08)'
                              : '#e5e7eb',
                          },
                        ]}
                      />
                    )}
                  </View>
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
    overflow: 'hidden',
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
    paddingVertical: 14,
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
  scrollList: {
    paddingTop: 0,
    paddingBottom: 40,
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
  notificationItem: {
    paddingVertical: 14,
    paddingHorizontal: 20,
  },
  dividerLine: {
    height: 1,
    marginHorizontal: 16,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  itemContent: {
    flex: 1,
  },
  itemHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 4,
  },
  titleWithDot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  itemTitle: {
    fontSize: 13.5,
    letterSpacing: -0.2,
    flex: 1,
  },
  timeAgoText: {
    fontSize: 10.5,
    fontWeight: '500',
  },
  itemMessage: {
    fontSize: 12,
    lineHeight: 18,
  },
  unreadDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: Brand.orange,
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
  chevronIcon: {
    marginLeft: 4,
  },
});
