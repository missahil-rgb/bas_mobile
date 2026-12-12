// Breadcrumb: bas_mobile/src/components/staff/attendance/AttendanceDetailModal.tsx

import React, { useRef, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
  Animated,
  PanResponder,
} from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import {
  AttendanceRecord,
  formatTimeDisplay,
  calculateMinutesDuration,
  formatMinutesToHours,
} from './attendanceService';

interface AttendanceDetailModalProps {
  visible: boolean;
  record: AttendanceRecord | null;
  onClose: () => void;
  isAdminMode?: boolean;
}

export const AttendanceDetailModal: React.FC<AttendanceDetailModalProps> = ({
  visible,
  record,
  onClose,
  isAdminMode = false,
}) => {
  const { theme, isDark } = useTheme();

  const translateY = useRef(new Animated.Value(600)).current;
  const isClosingRef = useRef(false);
  const modalOpenedAtRef = useRef(0);
  const scrollOffsetRef = useRef(0);

  const closeWithAnimation = useCallback(() => {
    if (isClosingRef.current) return;
    isClosingRef.current = true;
    Animated.timing(translateY, {
      toValue: 600,
      duration: 180,
      useNativeDriver: true,
    }).start(() => {
      isClosingRef.current = false;
      onClose();
    });
  }, [onClose, translateY]);

  const handleBackdropPress = useCallback(() => {
    if (Date.now() - modalOpenedAtRef.current < 450) return;
    closeWithAnimation();
  }, [closeWithAnimation]);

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
            translateY.setValue(gestureState.dy);
          }
        },
        onPanResponderRelease: (_, gestureState) => {
          if (gestureState.dy > 75 || gestureState.vy > 0.5) {
            closeWithAnimation();
          } else {
            Animated.spring(translateY, {
              toValue: 0,
              bounciness: 4,
              useNativeDriver: true,
            }).start();
          }
        },
        onPanResponderTerminate: () => {
          Animated.spring(translateY, {
            toValue: 0,
            bounciness: 4,
            useNativeDriver: true,
          }).start();
        },
      }),
    [closeWithAnimation, translateY]
  );

  useEffect(() => {
    if (visible) {
      modalOpenedAtRef.current = Date.now();
      isClosingRef.current = false;
      translateY.setValue(600);
      Animated.spring(translateY, {
        toValue: 0,
        bounciness: 3,
        speed: 14,
        useNativeDriver: true,
      }).start();
    }
  }, [visible, translateY]);

  if (!record) return null;

  const dateObj = new Date(record.date);
  const dateFormatted = !isNaN(dateObj.getTime())
    ? dateObj.toLocaleDateString('en-US', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : record.date;

  const statusUpper = (record.status || 'UNKNOWN').toUpperCase();
  const isMissedCheckout =
    !!record.remarks?.includes('[System: Missed Checkout]') &&
    !record.checkOutTime;
  const isLeave = statusUpper === 'ON_LEAVE' || statusUpper === 'LEAVE';
  const isHoliday = statusUpper === 'HOLIDAY';
  const isWeekend = statusUpper === 'WEEKEND' || statusUpper === 'WEEK_OFF';
  const isClockedIn = !!(record.checkInTime && !record.checkOutTime && !isMissedCheckout);

  const minutes = calculateMinutesDuration(
    record.checkInTime,
    record.checkOutTime,
    record.date
  );
  const durationText = formatMinutesToHours(minutes);

  return (
    <Modal
      transparent
      visible={visible}
      animationType="none"
      statusBarTranslucent
      onRequestClose={closeWithAnimation}
    >
      <View style={styles.backdrop}>
        <TouchableOpacity
          style={styles.touchOutside}
          activeOpacity={1}
          onPress={handleBackdropPress}
        />

        <Animated.View
          style={[
            styles.modalSheet,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderTopColor: isDark ? '#262626' : '#e2e8f0',
              transform: [{ translateY }],
            },
          ]}
          {...panResponder.panHandlers}
        >
          {/* Top Grab Handle */}
          <View style={styles.handleWrap}>
            <View
              style={[
                styles.dragHandle,
                { backgroundColor: isDark ? '#404040' : '#cbd5e1' },
              ]}
            />
          </View>

          {/* Header Bar */}
          <View style={styles.headerBar}>
            <View style={styles.headerTitleWrap}>
              <View
                style={[
                  styles.headerIconWrap,
                  { backgroundColor: isDark ? '#1f1a16' : Brand.orangeBg },
                ]}
              >
                <Feather name="calendar" size={16} color={Brand.orange} />
              </View>
              <View>
                <Text
                  style={[
                    styles.headerTitle,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  Attendance Record
                </Text>
                <Text
                  style={[
                    styles.headerSub,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                >
                  {dateFormatted}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={closeWithAnimation}
              style={[
                styles.closeBtn,
                {
                  backgroundColor: isDark
                    ? 'rgba(255,255,255,0.06)'
                    : '#f1f5f9',
                },
              ]}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            >
              <Feather
                name="x"
                size={18}
                color={isDark ? '#d4d4d4' : '#475569'}
              />
            </TouchableOpacity>
          </View>

          <ScrollView
            contentContainerStyle={styles.contentScroll}
            showsVerticalScrollIndicator={false}
            scrollEventThrottle={16}
            onScroll={(e) => {
              scrollOffsetRef.current = e.nativeEvent.contentOffset.y;
            }}
            onScrollEndDrag={(e) => {
              if (Date.now() - modalOpenedAtRef.current < 500) return;
              if (e.nativeEvent.contentOffset.y < -40) {
                closeWithAnimation();
              }
            }}
          >
            {/* Status Hero Card with Full Scheduler & Policy Statuses */}
            <View
              style={[
                styles.statusBanner,
                isMissedCheckout
                  ? {
                      backgroundColor: isDark ? 'rgba(239, 68, 68, 0.16)' : '#fef2f2',
                      borderColor: isDark ? '#7f1d1d' : '#fecaca',
                    }
                  : isLeave
                  ? {
                      backgroundColor: isDark ? 'rgba(59, 130, 246, 0.16)' : '#eff6ff',
                      borderColor: isDark ? '#1e3a8a' : '#bfdbfe',
                    }
                  : isHoliday
                  ? {
                      backgroundColor: isDark ? 'rgba(236, 72, 153, 0.16)' : '#fdf2f8',
                      borderColor: isDark ? '#831843' : '#fbcfe8',
                    }
                  : isWeekend
                  ? {
                      backgroundColor: isDark ? 'rgba(99, 102, 241, 0.16)' : '#eef2ff',
                      borderColor: isDark ? '#312e81' : '#c7d2fe',
                    }
                  : statusUpper === 'PRESENT' || statusUpper === 'COMPLETED'
                  ? {
                      backgroundColor: isDark ? '#052e16' : '#dcfce7',
                      borderColor: isDark ? '#166534' : '#bbf7d0',
                    }
                  : statusUpper === 'LATE'
                  ? {
                      backgroundColor: isDark ? '#2b1a09' : '#fffbeb',
                      borderColor: isDark ? '#78350f' : '#fef3c7',
                    }
                  : statusUpper === 'HALF_DAY'
                  ? {
                      backgroundColor: isDark ? '#1f1338' : '#f5f3ff',
                      borderColor: isDark ? '#4c1d95' : '#ede9fe',
                    }
                  : {
                      backgroundColor: isDark ? '#2e1215' : '#fef2f2',
                      borderColor: isDark ? '#7f1d1d' : '#fee2e2',
                    },
              ]}
            >
              <View style={styles.bannerLeft}>
                <Feather
                  name={
                    isMissedCheckout
                      ? 'alert-circle'
                      : isLeave
                      ? 'calendar'
                      : isHoliday
                      ? 'calendar'
                      : isWeekend
                      ? 'coffee'
                      : statusUpper === 'PRESENT' || statusUpper === 'COMPLETED'
                      ? 'check-circle'
                      : statusUpper === 'LATE'
                      ? 'alert-triangle'
                      : statusUpper === 'HALF_DAY'
                      ? 'clock'
                      : 'x-circle'
                  }
                  size={22}
                  color={
                    isMissedCheckout
                      ? '#ef4444'
                      : isLeave
                      ? '#3b82f6'
                      : isHoliday
                      ? '#ec4899'
                      : isWeekend
                      ? '#6366f1'
                      : statusUpper === 'PRESENT' || statusUpper === 'COMPLETED'
                      ? '#10b981'
                      : statusUpper === 'LATE'
                      ? '#f59e0b'
                      : statusUpper === 'HALF_DAY'
                      ? '#8b5cf6'
                      : '#ef4444'
                  }
                />
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.bannerStatusText,
                      {
                        color:
                          isMissedCheckout
                            ? '#ef4444'
                            : isLeave
                            ? '#3b82f6'
                            : isHoliday
                            ? '#ec4899'
                            : isWeekend
                            ? '#6366f1'
                            : statusUpper === 'PRESENT' ||
                              statusUpper === 'COMPLETED'
                            ? '#10b981'
                            : statusUpper === 'LATE'
                            ? '#f59e0b'
                            : statusUpper === 'HALF_DAY'
                            ? '#8b5cf6'
                            : '#ef4444',
                      },
                    ]}
                  >
                    {isMissedCheckout
                      ? 'MISSED CHECKOUT'
                      : isClockedIn
                      ? 'ON DUTY'
                      : isLeave
                      ? 'APPROVED LEAVE'
                      : isHoliday
                      ? 'OFFICIAL HOLIDAY'
                      : isWeekend
                      ? 'WEEKEND OFF'
                      : statusUpper}
                  </Text>
                  <Text
                    style={[
                      styles.bannerSubText,
                      { color: isDark ? '#a3a3a3' : '#64748b' },
                    ]}
                  >
                    {isMissedCheckout
                      ? 'Nightly Scheduler Flag: Missing Punch-Out'
                      : isLeave
                      ? 'Scheduled Approved Leave Day'
                      : isHoliday
                      ? record.remarks || 'Public / Company Holiday'
                      : isWeekend
                      ? 'Scheduled Weekly Rest Day'
                      : `Duration: ${durationText}`}
                  </Text>
                </View>
              </View>
            </View>

            {/* Missed Checkout Warning Notice Box */}
            {isMissedCheckout && (
              <View
                style={[
                  styles.missedCheckoutAlertBox,
                  {
                    backgroundColor: isDark
                      ? 'rgba(239, 68, 68, 0.12)'
                      : '#fef2f2',
                    borderColor: isDark ? '#7f1d1d' : '#fecaca',
                  },
                ]}
              >
                <Feather name="alert-triangle" size={16} color="#ef4444" />
                <View style={{ flex: 1 }}>
                  <Text
                    style={[styles.missedAlertTitle, { color: '#ef4444' }]}
                  >
                    Missing Punch-Out Attention
                  </Text>
                  <Text
                    style={[
                      styles.missedAlertBody,
                      { color: isDark ? '#e2e8f0' : '#475569' },
                    ]}
                  >
                    You checked in on this day but did not punch out before the nightly closing scheduler ran at 11:59 PM. This record is flagged for Admin review/regularization.
                  </Text>
                </View>
              </View>
            )}

            {/* Punch Timestamps Row */}
            <View style={styles.sectionWrap}>
              <Text
                style={[
                  styles.sectionTitle,
                  { color: isDark ? '#737373' : '#94a3b8' },
                ]}
              >
                PUNCH TIMESTAMPS
              </Text>
              <View
                style={[
                  styles.infoBox,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#2a2a2a' : '#e2e8f0',
                  },
                ]}
              >
                <View style={styles.infoRow}>
                  <View style={styles.infoCol}>
                    <Text
                      style={[
                        styles.infoLabel,
                        { color: isDark ? '#737373' : '#94a3b8' },
                      ]}
                    >
                      CHECK-IN TIME
                    </Text>
                    <Text
                      style={[
                        styles.infoVal,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                    >
                      {formatTimeDisplay(record.checkInTime)}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.verticalSep,
                      { backgroundColor: isDark ? '#2c2c2c' : '#e2e8f0' },
                    ]}
                  />

                  <View style={styles.infoCol}>
                    <Text
                      style={[
                        styles.infoLabel,
                        { color: isDark ? '#737373' : '#94a3b8' },
                      ]}
                    >
                      CHECK-OUT TIME
                    </Text>
                    <Text
                      style={[
                        styles.infoVal,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                    >
                      {isClockedIn
                        ? 'On Duty'
                        : formatTimeDisplay(record.checkOutTime)}
                    </Text>
                  </View>
                </View>
              </View>
            </View>

            {/* Verification & Security Metadata */}
            <View style={styles.sectionWrap}>
              <Text
                style={[
                  styles.sectionTitle,
                  { color: isDark ? '#737373' : '#94a3b8' },
                ]}
              >
                LOCATION & VERIFICATION
              </Text>
              <View
                style={[
                  styles.infoBox,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#2a2a2a' : '#e2e8f0',
                  },
                ]}
              >
                <View style={styles.metaLine}>
                  <Feather
                    name="activity"
                    size={14}
                    color={Brand.orange}
                  />
                  <Text
                    style={[
                      styles.metaLabel,
                      { color: isDark ? '#a3a3a3' : '#64748b' },
                    ]}
                  >
                    Mark Mode:
                  </Text>
                  <Text
                    style={[
                      styles.metaVal,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    {record.markMode?.replace(/_/g, ' ') || 'Direct Punch'}
                  </Text>
                </View>

                {record.ipAddress && (
                  <View style={styles.metaLine}>
                    <Feather name="globe" size={14} color="#6366f1" />
                    <Text
                      style={[
                        styles.metaLabel,
                        { color: isDark ? '#a3a3a3' : '#64748b' },
                      ]}
                    >
                      IP Address:
                    </Text>
                    <Text
                      style={[
                        styles.metaVal,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                    >
                      {record.ipAddress}
                    </Text>
                  </View>
                )}

                {record.latitude !== null &&
                  record.latitude !== undefined &&
                  record.longitude !== null &&
                  record.longitude !== undefined && (
                    <View style={styles.metaLine}>
                      <Feather name="crosshair" size={14} color="#10b981" />
                      <Text
                        style={[
                          styles.metaLabel,
                          { color: isDark ? '#a3a3a3' : '#64748b' },
                        ]}
                      >
                        Coordinates:
                      </Text>
                      <Text
                        style={[
                          styles.metaVal,
                          { color: isDark ? '#ffffff' : '#0f172a' },
                        ]}
                      >
                        {record.latitude.toFixed(4)},{' '}
                        {record.longitude.toFixed(4)}
                        {record.accuracy ? ` (±${Math.round(record.accuracy)}m)` : ''}
                      </Text>
                    </View>
                  )}

                {record.address && (
                  <View style={[styles.metaLine, { alignItems: 'flex-start' }]}>
                    <Feather
                      name="map-pin"
                      size={14}
                      color="#ef4444"
                      style={{ marginTop: 2 }}
                    />
                    <Text
                      style={[
                        styles.metaLabel,
                        { color: isDark ? '#a3a3a3' : '#64748b' },
                      ]}
                    >
                      Location:
                    </Text>
                    <Text
                      style={[
                        styles.metaVal,
                        { flex: 1, color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                    >
                      {record.address}
                    </Text>
                  </View>
                )}
              </View>
            </View>

            {/* Remarks / Log Details */}
            {record.remarks ? (
              <View style={styles.sectionWrap}>
                <Text
                  style={[
                    styles.sectionTitle,
                    { color: isDark ? '#737373' : '#94a3b8' },
                  ]}
                >
                  AUDIT REMARKS
                </Text>
                <View
                  style={[
                    styles.infoBox,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#2a2a2a' : '#e2e8f0',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.remarksText,
                      { color: isDark ? '#d4d4d4' : '#334155' },
                    ]}
                  >
                    {record.remarks}
                  </Text>
                </View>
              </View>
            ) : null}

            {/* Done Button */}
            <TouchableOpacity
              style={styles.doneBtn}
              onPress={closeWithAnimation}
              activeOpacity={0.85}
            >
              <Text style={styles.doneBtnText}>Close Details</Text>
            </TouchableOpacity>

            <View style={{ height: 24 }} />
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'flex-end',
  },
  touchOutside: {
    ...StyleSheet.absoluteFill,
  },
  modalSheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    maxHeight: '88%',
    width: '100%',
    ...Platform.select({
      ios: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.2,
        shadowRadius: 16,
      },
      android: {
        elevation: 16,
      },
    }),
  },
  handleWrap: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  dragHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
  },
  headerBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 6,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(150, 150, 150, 0.1)',
  },
  headerTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  headerSub: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 1,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contentScroll: {
    padding: 20,
    gap: 16,
  },
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
  },
  bannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  bannerStatusText: {
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  bannerSubText: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  sectionWrap: {
    gap: 6,
  },
  sectionTitle: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  infoBox: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoCol: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.4,
    marginBottom: 4,
  },
  infoVal: {
    fontSize: 16,
    fontWeight: '800',
  },
  verticalSep: {
    width: 1,
    height: 30,
    marginHorizontal: 16,
  },
  metaLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  metaLabel: {
    fontSize: 12,
    fontWeight: '600',
    width: 85,
  },
  metaVal: {
    fontSize: 12,
    fontWeight: '700',
  },
  remarksText: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500',
  },
  diffBannerSub: {
    fontSize: 10,
    fontWeight: '600',
  },
  missedCheckoutAlertBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  missedAlertTitle: {
    fontSize: 12.5,
    fontWeight: '800',
    marginBottom: 3,
  },
  missedAlertBody: {
    fontSize: 11,
    lineHeight: 16,
    fontWeight: '500',
  },
  doneBtn: {
    backgroundColor: Brand.orange,
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  doneBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '800',
  },
});
