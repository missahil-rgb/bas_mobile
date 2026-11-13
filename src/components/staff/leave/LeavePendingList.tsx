import React, { useState, useRef, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Platform,
  Linking,
  Modal,
  ScrollView,
  Animated,
  PanResponder,
  Dimensions,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Brand } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import { useAuth } from '../../../context/AuthContext';
import { buildFileUrl } from '../../../utils/fileHelper';
import { LeaveRequest, leaveService, isLeaveDatePassed, isUserLeave } from './leaveService';

interface LeavePendingListProps {
  leaves: LeaveRequest[];
  loading: boolean;
  onRefresh: () => void;
  onRequestLeave: () => void;
  apiUrl: string;
  token: string | null;
}

const formatReadableDate = (isoStr: string): string => {
  if (!isoStr) return '';
  const [y, m, d] = isoStr.split('-').map(Number);
  if (!y || !m || !d) {
    const dt = new Date(isoStr);
    return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }
  const dateObj = new Date(y, m - 1, d);
  return dateObj.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

const formatDateTime = (dateStr?: string | null): string => {
  if (!dateStr) return 'Just now';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return String(dateStr);
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return String(dateStr);
  }
};

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const SHEET_OFFSET = Math.max(SCREEN_HEIGHT, 700);

export const LeavePendingList: React.FC<LeavePendingListProps> = ({
  leaves,
  loading,
  onRefresh,
  onRequestLeave,
  apiUrl,
  token,
}) => {
  const { theme, isDark } = useTheme();
  const { user } = useAuth();
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [selectedModalItem, setSelectedModalItem] = useState<LeaveRequest | null>(null);

  // Synchronized native animation refs
  const slideAnim = useRef(new Animated.Value(SHEET_OFFSET)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const isClosingRef = useRef(false);
  const modalOpenedAtRef = useRef(0);

  const openDetailsModal = useCallback(
    (item: LeaveRequest) => {
      if (isClosingRef.current) return;
      modalOpenedAtRef.current = Date.now();
      slideAnim.setValue(SHEET_OFFSET);
      fadeAnim.setValue(0);
      setSelectedModalItem(item);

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
    },
    [fadeAnim, slideAnim]
  );

  const closeDetailsModal = useCallback(() => {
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
      setSelectedModalItem(null);
      isClosingRef.current = false;
      // Do NOT reset slideAnim to 0 here — leaving it at SHEET_OFFSET guarantees zero flicker/re-open!
    });
  }, [fadeAnim, slideAnim]);

  const handleBackdropPress = useCallback(() => {
    // Prevent ghost-clicks / touch-through from card click
    if (Date.now() - modalOpenedAtRef.current < 450) {
      return;
    }
    closeDetailsModal();
  }, [closeDetailsModal]);

  const scrollOffsetRef = useRef(0);

  const modalPanResponder = useMemo(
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
            closeDetailsModal();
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
    [closeDetailsModal, slideAnim]
  );

  const pendingLeaves = useMemo(() => {
    return leaves.filter((l) => l.status === 'PENDING' && (!user || isUserLeave(l, user)));
  }, [leaves, user]);

  const handleCancel = (item: LeaveRequest) => {
    if (isLeaveDatePassed(item.startDate, item.endDate)) {
      const msg = 'This leave request date has already passed and cannot be cancelled.';
      if (Platform.OS === 'web') {
        window.alert(msg);
      } else {
        Alert.alert('Cannot Cancel', msg);
      }
      return;
    }

    const performCancel = async (reasonText?: string) => {
      setCancellingId(item.id);
      try {
        await leaveService.cancelLeaveRequest(
          apiUrl,
          token,
          item.id,
          reasonText || 'Cancelled by staff member'
        );
        if (Platform.OS === 'web') {
          window.alert('Leave request cancelled successfully.');
        } else {
          Alert.alert('Cancelled', 'Leave request cancelled successfully.');
        }
        onRefresh();
      } catch (err: any) {
        const rawMsg = err.message || '';
        const isPermErr =
          rawMsg.toLowerCase().includes('cancel_leave_request') ||
          rawMsg.toLowerCase().includes('forbidden') ||
          rawMsg.toLowerCase().includes('insufficient permissions') ||
          rawMsg.toLowerCase().includes('no capabilities found') ||
          rawMsg.toLowerCase().includes('permission') ||
          rawMsg.toLowerCase().includes('capability') ||
          rawMsg.toLowerCase().includes('capabilities') ||
          rawMsg.toLowerCase().includes('403');

        const title = isPermErr ? 'Permission Denied' : 'Cancel Failed';
        const msg = isPermErr
          ? `Missing Capability: You do not have the 'cancel_leave_request' permission required by the backend to cancel leave requests.\n\nPlease contact your administrator to grant this capability.`
          : rawMsg || 'Unable to cancel leave request.';

        if (Platform.OS === 'web') {
          window.alert(`${title}: ${msg}`);
        } else {
          Alert.alert(title, msg);
        }
      } finally {
        setCancellingId(null);
      }
    };

    if (Platform.OS === 'web') {
      if (window.confirm('Are you sure you want to withdraw this pending leave application?')) {
        performCancel();
      }
    } else {
      Alert.alert(
        'Withdraw Leave Request',
        'Are you sure you want to withdraw this application? Your leave balance will be restored immediately.',
        [
          { text: 'Keep Application', style: 'cancel' },
          {
            text: 'Withdraw Request',
            style: 'destructive',
            onPress: () => performCancel(),
          },
        ]
      );
    }
  };

  const handleOpenDoc = (url: string) => {
    const clean = buildFileUrl(url, apiUrl);
    if (!clean) return;
    if (Platform.OS === 'web') {
      window.open(clean, '_blank');
    } else {
      Linking.openURL(clean).catch(() => {});
    }
  };

  return (
    <View style={styles.sectionWrap}>
      {/* Section Header */}
      <View style={styles.sectionHeaderRow}>
        <View style={styles.headerTitleWrap}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Pending Requests</Text>
          <View style={styles.pendingCountPill}>
            <Text style={styles.pendingCountText}>{pendingLeaves.length}</Text>
          </View>
        </View>
        <Text style={[styles.sectionSubtitle, { color: theme.textMuted }]}>
          Awaiting manager review
        </Text>
      </View>

      {/* Loading State */}
      {loading && pendingLeaves.length === 0 ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="small" color={Brand.orange} />
        </View>
      ) : pendingLeaves.length === 0 ? (
        /* Empty State */
        <View
          style={[
            styles.emptyCard,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
        >
          <View
            style={[
              styles.emptyIconCircle,
              { backgroundColor: isDark ? 'rgba(16, 185, 129, 0.12)' : '#ecfdf5' },
            ]}
          >
            <Feather name="check" size={20} color="#10b981" />
          </View>
          <Text style={[styles.emptyTitle, { color: theme.text }]}>
            No Pending Requests
          </Text>
          <Text style={[styles.emptySub, { color: theme.textSecondary }]}>
            All submitted time off applications have been processed.
          </Text>
        </View>
      ) : (
        /* Pending Cards List: Clicking any card directly opens the Full Details Slip */
        <View style={styles.cardsStack}>
          {pendingLeaves.map((item) => {
            const startStr = formatReadableDate(item.startDate);
            const endStr = formatReadableDate(item.endDate);
            const isSingleDay = item.startDate === item.endDate;

            return (
              <TouchableOpacity
                key={item.id}
                activeOpacity={0.78}
                onPress={() => openDetailsModal(item)}
                style={[
                  styles.pendingCard,
                  {
                    backgroundColor: isDark ? '#141414' : '#ffffff',
                    borderColor: theme.border,
                  },
                ]}
              >
                {/* Compact Row 1: Type name, duration badge & Under Review pill + chevron */}
                <View style={styles.cardHeader}>
                  <View style={styles.typeBadgeRow}>
                    <View style={styles.pendingDot} />
                    <Text style={[styles.leaveTypeName, { color: theme.text }]}>
                      {item.leaveType?.name || 'Leave Request'}
                    </Text>
                    <View
                      style={[
                        styles.daysCountBadge,
                        { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
                      ]}
                    >
                      <Text style={[styles.daysCountText, { color: theme.text }]}>
                        {item.isHalfDay ? '0.5 Day' : `${item.totalDays} ${item.totalDays === 1 ? 'Day' : 'Days'}`}
                      </Text>
                    </View>
                    {item.isHalfDay ? (
                      <View
                        style={[
                          styles.halfDayTag,
                          { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
                        ]}
                      >
                        <Text
                          style={[
                            styles.halfDayTagText,
                            { color: theme.textSecondary },
                          ]}
                        >
                          {item.halfDayType === 'SECOND_HALF' ? '2nd Half' : '1st Half'}
                        </Text>
                      </View>
                    ) : null}
                  </View>

                  <View style={styles.statusAndChevron}>
                    <View style={styles.statusPill}>
                      <Feather name="clock" size={10} color="#d97706" />
                      <Text style={styles.statusPillText}>Under Review</Text>
                    </View>
                    <Feather
                      name="chevron-right"
                      size={15}
                      color={theme.textMuted}
                    />
                  </View>
                </View>

                {/* Compact Row 2: Date Range & Tap Hint */}
                <View style={styles.dateDurationRow}>
                  <View style={styles.dateRangeWrap}>
                    <Feather name="calendar" size={12} color={theme.textMuted} />
                    <Text style={[styles.dateRangeText, { color: theme.textSecondary }]}>
                      {isSingleDay ? startStr : `${startStr} – ${endStr}`}
                    </Text>
                  </View>

                  <View style={styles.tapDetailsWrap}>
                    <Text style={[styles.tapDetailsHint, { color: theme.textSecondary }]}>
                      View details
                    </Text>
                    <Feather name="arrow-right" size={11} color={theme.textMuted} />
                  </View>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      {/* Full Details Modal Slip (Smooth Bottom Sheet with Gesture Dismiss) */}
      {selectedModalItem && (
        <Modal
          visible={!!selectedModalItem}
          transparent
          animationType="none"
          onRequestClose={closeDetailsModal}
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

            {/* Animated Sheet */}
            <Animated.View
              style={[
                styles.modalSheet,
                {
                  backgroundColor: theme.card,
                  borderTopColor: theme.border,
                  transform: [{ translateY: slideAnim }],
                },
              ]}
              {...modalPanResponder.panHandlers}
            >
              {/* Drag Handle (Swiping down closes) */}
              <View style={styles.modalHandleWrap}>
                <View
                  style={[
                    styles.modalDragHandle,
                    { backgroundColor: isDark ? '#4b5563' : '#cbd5e1' },
                  ]}
                />
              </View>

              {/* Modal Header */}
              <View style={styles.modalHeader}>
                <View style={styles.modalHeaderTitleWrap}>
                  <View style={styles.modalHeaderIconWrap}>
                    <Feather name="file-text" size={16} color="#ffffff" />
                  </View>
                  <View>
                    <Text style={[styles.modalHeaderTitle, { color: theme.text }]}>
                      Pending Leave Details
                    </Text>
                    <Text style={[styles.modalHeaderSub, { color: theme.textMuted }]}>
                      Application Slip & Breakdown
                    </Text>
                  </View>
                </View>

                <TouchableOpacity
                  onPress={closeDetailsModal}
                  style={[
                    styles.modalCloseBtn,
                    { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : '#f1f5f9' },
                  ]}
                  hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                >
                  <Feather name="x" size={18} color={theme.text} />
                </TouchableOpacity>
              </View>

              {/* Modal Content ScrollView with Pull-Down to Close */}
              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.modalBodyScroll}
                scrollEventThrottle={16}
                onScroll={(e) => {
                  scrollOffsetRef.current = e.nativeEvent.contentOffset.y;
                }}
                onScrollEndDrag={(e) => {
                  if (Date.now() - modalOpenedAtRef.current < 500) return;
                  if (e.nativeEvent.contentOffset.y < -40) {
                    closeDetailsModal();
                  }
                }}
              >
                {/* Status Hero Card */}
                <View
                  style={[
                    styles.modalHeroCard,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: theme.border,
                    },
                  ]}
                >
                  <View style={styles.modalHeroTop}>
                    <View style={styles.modalHeroBadge}>
                      <View style={styles.pendingDot} />
                      <Text style={styles.modalHeroBadgeText}>Under Review</Text>
                    </View>
                    <Text style={[styles.modalHeroDate, { color: theme.textMuted }]}>
                      Applied on {formatDateTime(selectedModalItem.createdAt || (selectedModalItem as any).appliedAt)}
                    </Text>
                  </View>
                  <Text style={[styles.modalHeroTypeName, { color: theme.text }]}>
                    {selectedModalItem.leaveType?.name || 'Leave Request'}
                  </Text>
                </View>

                {/* Metrics Breakdown Grid */}
                <View style={styles.modalGrid}>
                  <View
                    style={[
                      styles.modalGridCell,
                      { backgroundColor: isDark ? '#1f1f1f' : '#f8fafc' },
                    ]}
                  >
                    <Text style={[styles.modalGridLabel, { color: theme.textMuted }]}>START DATE</Text>
                    <Text style={[styles.modalGridVal, { color: theme.text }]}>
                      {formatReadableDate(selectedModalItem.startDate)}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.modalGridCell,
                      { backgroundColor: isDark ? '#1f1f1f' : '#f8fafc' },
                    ]}
                  >
                    <Text style={[styles.modalGridLabel, { color: theme.textMuted }]}>END DATE</Text>
                    <Text style={[styles.modalGridVal, { color: theme.text }]}>
                      {formatReadableDate(selectedModalItem.endDate)}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.modalGridCell,
                      { backgroundColor: isDark ? '#1f1f1f' : '#f8fafc' },
                    ]}
                  >
                    <Text style={[styles.modalGridLabel, { color: theme.textMuted }]}>DURATION</Text>
                    <Text style={[styles.modalGridVal, { color: theme.text }]}>
                      {selectedModalItem.isHalfDay
                        ? '0.5 Day'
                        : `${selectedModalItem.totalDays} ${selectedModalItem.totalDays === 1 ? 'Day' : 'Days'}`}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.modalGridCell,
                      { backgroundColor: isDark ? '#1f1f1f' : '#f8fafc' },
                    ]}
                  >
                    <Text style={[styles.modalGridLabel, { color: theme.textMuted }]}>SHIFT TYPE</Text>
                    <Text style={[styles.modalGridVal, { color: theme.text }]}>
                      {selectedModalItem.isHalfDay
                        ? selectedModalItem.halfDayType === 'SECOND_HALF'
                          ? '2nd Half'
                          : '1st Half'
                        : 'Full Day'}
                    </Text>
                  </View>
                </View>

                {/* Reason Section */}
                <View style={styles.modalSection}>
                  <Text style={[styles.modalSectionTitle, { color: theme.textMuted }]}>REASON</Text>
                  <View
                    style={[
                      styles.modalReasonCard,
                      { backgroundColor: isDark ? '#1c1c1c' : '#f8fafc' },
                    ]}
                  >
                    <Text style={[styles.modalReasonText, { color: theme.text }]}>
                      "{selectedModalItem.reason || 'No detailed reason provided.'}"
                    </Text>
                  </View>
                </View>

                {/* Attached Document (if any) */}
                {selectedModalItem.documentUrl ? (
                  <View style={styles.modalSection}>
                    <Text style={[styles.modalSectionTitle, { color: theme.textMuted }]}>ATTACHED DOCUMENT</Text>
                    <TouchableOpacity
                      style={[
                        styles.modalDocBtn,
                        { backgroundColor: isDark ? '#222222' : '#f1f5f9' },
                      ]}
                      activeOpacity={0.7}
                      onPress={() => handleOpenDoc(selectedModalItem.documentUrl!)}
                    >
                      <Feather name="paperclip" size={14} color={theme.textSecondary} />
                      <Text style={[styles.modalDocBtnText, { color: theme.text }]}>View Uploaded File</Text>
                    </TouchableOpacity>
                  </View>
                ) : null}

                {/* Withdraw CTA */}
                {!isLeaveDatePassed(selectedModalItem.startDate, selectedModalItem.endDate) ? (
                  <TouchableOpacity
                    style={[
                      styles.modalWithdrawBtn,
                      cancellingId === selectedModalItem.id && { opacity: 0.6 },
                    ]}
                    disabled={cancellingId === selectedModalItem.id}
                    activeOpacity={0.8}
                    onPress={() => {
                      const target = selectedModalItem;
                      closeDetailsModal();
                      handleCancel(target);
                    }}
                  >
                    {cancellingId === selectedModalItem.id ? (
                      <ActivityIndicator size="small" color="#ffffff" />
                    ) : (
                      <>
                        <Feather name="trash-2" size={14} color="#ffffff" />
                        <Text style={styles.modalWithdrawBtnText}>Withdraw This Request</Text>
                      </>
                    )}
                  </TouchableOpacity>
                ) : null}
              </ScrollView>
            </Animated.View>
          </View>
        </Modal>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  sectionWrap: {
    marginTop: 20,
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  headerTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  pendingCountPill: {
    backgroundColor: 'rgba(245, 158, 11, 0.2)',
    paddingHorizontal: 7,
    paddingVertical: 1,
    borderRadius: 10,
  },
  pendingCountText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#f59e0b',
  },
  sectionSubtitle: {
    fontSize: 11,
    fontWeight: '600',
  },
  centerBox: {
    paddingVertical: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyCard: {
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 24,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 4,
  },
  emptySub: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 16,
    marginBottom: 0,
  },
  emptyActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Brand.orange,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 20,
  },
  emptyActionBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#ffffff',
  },
  cardsStack: {
    gap: 10,
  },
  pendingCard: {
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 13,
    shadowColor: '#f59e0b',
    shadowOffset: { width: 0, height: 1.5 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1.5,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  typeBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  pendingDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#f59e0b',
  },
  leaveTypeName: {
    fontSize: 13,
    fontWeight: '800',
  },
  halfDayTag: {
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 4,
  },
  halfDayTagText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#64748b',
  },
  statusAndChevron: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(245, 158, 11, 0.14)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 10,
  },
  statusPillText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#d97706',
  },
  dateDurationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dateRangeWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  dateRangeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  tapDetailsWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  tapDetailsHint: {
    fontSize: 10,
    fontWeight: '700',
  },
  daysCountBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 6,
  },
  daysCountText: {
    fontSize: 10,
    fontWeight: '700',
  },
  expandedContent: {
    marginTop: 4,
  },
  detailsDivider: {
    height: 1,
    marginVertical: 8,
  },
  reasonSection: {
    marginBottom: 8,
  },
  fieldLabel: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.4,
    marginBottom: 4,
  },
  reasonBox: {
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  reasonText: {
    fontSize: 11,
    fontStyle: 'italic',
    lineHeight: 15,
  },
  timingFlagsRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 8,
  },
  timingFlag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
  },
  timingFlagText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#d97706',
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: 'rgba(150,150,150,0.1)',
    paddingTop: 8,
    marginTop: 2,
  },
  appliedMetaCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flex: 1,
  },
  appliedMetaText: {
    fontSize: 10,
    fontWeight: '600',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  docLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 6,
  },
  docLinkText: {
    fontSize: 10,
    fontWeight: '700',
    color: Brand.orange,
  },
  modalSheetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 6,
  },
  modalSheetBtnText: {
    fontSize: 10,
    fontWeight: '700',
    color: Brand.orange,
  },
  withdrawBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  withdrawBtnText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#ef4444',
  },
  /* Modal Slip Styles */
  modalRootContainer: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalSheet: {
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderTopWidth: 1,
    maxHeight: '85%',
    paddingBottom: Platform.OS === 'ios' ? 36 : 24,
  },
  modalHandleWrap: {
    alignItems: 'center',
    paddingTop: 12,
    paddingBottom: 8,
    width: '100%',
  },
  modalDragHandle: {
    width: 44,
    height: 5,
    borderRadius: 2.5,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(150,150,150,0.1)',
  },
  modalHeaderTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  modalHeaderIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#0f172a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalHeaderTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  modalHeaderSub: {
    fontSize: 11,
    fontWeight: '500',
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBodyScroll: {
    padding: 20,
    gap: 14,
  },
  modalHeroCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
  },
  modalHeroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  modalHeroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  modalHeroBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#d97706',
  },
  modalHeroDate: {
    fontSize: 11,
  },
  modalHeroTypeName: {
    fontSize: 16,
    fontWeight: '800',
  },
  modalGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  modalGridCell: {
    width: '48%',
    borderRadius: 10,
    padding: 10,
  },
  modalGridLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.3,
    marginBottom: 3,
  },
  modalGridVal: {
    fontSize: 13,
    fontWeight: '700',
  },
  modalSection: {
    gap: 6,
  },
  modalSectionTitle: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  modalReasonCard: {
    borderRadius: 10,
    padding: 12,
  },
  modalReasonText: {
    fontSize: 12,
    fontStyle: 'italic',
    lineHeight: 18,
  },
  modalDocBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 10,
  },
  modalDocBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0f172a',
  },
  modalWithdrawBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#ef4444',
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 6,
  },
  modalWithdrawBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#ffffff',
  },
});
