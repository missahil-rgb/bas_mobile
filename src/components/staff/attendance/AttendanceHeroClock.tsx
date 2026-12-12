// Breadcrumb: bas_mobile/src/components/staff/attendance/AttendanceHeroClock.tsx

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
  Alert,
  Modal,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import {
  AttendanceMode,
  AttendanceRecord,
  EmployeeAttendanceConfig,
  PayrollPolicy,
  formatTimeDisplay,
  calculateMinutesDuration,
  formatMinutesToHours,
} from './attendanceService';

interface AttendanceHeroClockProps {
  todayRecord: AttendanceRecord | null;
  config: EmployeeAttendanceConfig;
  payrollPolicy: PayrollPolicy | null;
  selectedMode: AttendanceMode;
  onSelectMode: (mode: AttendanceMode) => void;
  onClockIn: () => Promise<void>;
  onClockOut: () => Promise<void>;
  actionLoading: boolean;
  canMarkAttendance: boolean;
  currentIp: string;
  isGpsLocating?: boolean;
  onRefreshGps?: () => void;
}

export const AttendanceHeroClock: React.FC<AttendanceHeroClockProps> = ({
  todayRecord,
  config,
  payrollPolicy,
  selectedMode,
  onSelectMode,
  onClockIn,
  onClockOut,
  actionLoading,
  canMarkAttendance,
  currentIp,
  isGpsLocating = false,
  onRefreshGps,
}) => {
  const { theme, isDark } = useTheme();

  // Live real-time clock
  const [currentTime, setCurrentTime] = useState<string>('');
  const [showCheckoutModal, setShowCheckoutModal] = useState<boolean>(false);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const hasCheckedIn = !!todayRecord?.checkInTime;
  const hasCheckedOut = !!todayRecord?.checkOutTime;
  const isShiftCompleted = hasCheckedIn && hasCheckedOut;
  const isClockedIn = hasCheckedIn && !hasCheckedOut;

  // Working minutes today
  const workingMinutes = calculateMinutesDuration(
    todayRecord?.checkInTime,
    todayRecord?.checkOutTime,
    todayRecord?.date || new Date().toISOString()
  );
  const workingHoursDisplay = formatMinutesToHours(workingMinutes);

  // Shift schedule definition
  const shiftStart =
    (config.useEmployeeShift && config.shiftStartTime) ||
    payrollPolicy?.standardStartTime ||
    payrollPolicy?.startTime ||
    '10:00 AM';
  const shiftEnd =
    (config.useEmployeeShift && config.shiftEndTime) ||
    payrollPolicy?.standardEndTime ||
    payrollPolicy?.endTime ||
    '07:00 PM';

  const todayDateString = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const getModeLabel = (mode: AttendanceMode) => {
    switch (mode) {
      case 'IP_BASED':
        return 'Office WiFi';
      case 'GEO_FENCE':
        return 'Office GPS';
      case 'FIELD_LOCATION':
        return 'Field Location';
      default:
        return mode;
    }
  };

  const getModeIcon = (mode: AttendanceMode): keyof typeof Feather.glyphMap => {
    switch (mode) {
      case 'IP_BASED':
        return 'wifi';
      case 'GEO_FENCE':
        return 'map-pin';
      case 'FIELD_LOCATION':
        return 'navigation';
      default:
        return 'clock';
    }
  };

  const handleActionPress = () => {
    if (!canMarkAttendance) {
      Alert.alert(
        'Permission Required',
        'Your role does not have the capability to mark attendance (mark_attendance).'
      );
      return;
    }

    if (isShiftCompleted) {
      Alert.alert(
        'Shift Already Completed',
        'You have already punched in and out for today.'
      );
      return;
    }

    if (isClockedIn) {
      setShowCheckoutModal(true);
    } else {
      onClockIn();
    }
  };

  const confirmCheckout = () => {
    setShowCheckoutModal(false);
    onClockOut();
  };

  return (
    <View style={styles.container}>
      {/* 1. Top Timing Row: Left = Small Time, Right = Date & Shift */}
      <View style={styles.topInfoRow}>
        {/* Left: Small live time */}
        <View style={styles.topLeftTimeCol}>
          <View style={styles.liveIndicatorRow}>
            <View
              style={[
                styles.livePulseDot,
                { backgroundColor: isClockedIn ? '#10b981' : Brand.orange },
              ]}
            />
            <Text
              style={[
                styles.liveLabelSmall,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
            >
              LIVE TIME
            </Text>
          </View>
          <Text
            style={[
              styles.timeTextSmall,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
          >
            {currentTime || '00:00:00'}
          </Text>
        </View>

        {/* Right: Today Date and Shift Timing */}
        <View style={styles.topRightShiftCol}>
          <Text
            style={[
              styles.dateTextSmall,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
          >
            {todayDateString}
          </Text>
          <Text
            style={[
              styles.shiftTextSmall,
              { color: isDark ? '#a3a3a3' : '#64748b' },
            ]}
          >
            Shift: {shiftStart} - {shiftEnd}
          </Text>
        </View>
      </View>

      {/* 2. Punch Method Mode Selector (Small Chips) */}
      {config.allowedModes && config.allowedModes.length > 0 && (
        <View style={styles.modeSection}>
          <View style={styles.modeChipsRow}>
            {config.allowedModes.map((mode) => {
              const isSelected = selectedMode === mode;
              return (
                <TouchableOpacity
                  key={mode}
                  style={[
                    styles.modeChipSmall,
                    {
                      backgroundColor: isSelected
                        ? isDark
                          ? primaryAlpha(0.16)
                          : Brand.orangeBg
                        : isDark
                          ? '#1a1a1a'
                          : '#f8fafc',
                      borderColor: isSelected
                        ? Brand.orange
                        : isDark
                          ? '#2b2b2b'
                          : '#e2e8f0',
                    },
                  ]}
                  onPress={() => onSelectMode(mode)}
                  activeOpacity={0.75}
                >
                  <Feather
                    name={getModeIcon(mode)}
                    size={11}
                    color={
                      isSelected
                        ? Brand.orange
                        : isDark
                          ? '#a3a3a3'
                          : '#64748b'
                    }
                  />
                  <Text
                    style={[
                      styles.modeChipTextSmall,
                      {
                        color: isSelected
                          ? isDark
                            ? '#ffffff'
                            : Brand.orange
                          : isDark
                            ? '#a3a3a3'
                            : '#64748b',
                        fontWeight: isSelected ? '800' : '600',
                      },
                    ]}
                  >
                    {getModeLabel(mode)}
                  </Text>
                </TouchableOpacity>
              );
            })}

            {/* GPS calibration if geofence / field */}
            {(selectedMode === 'GEO_FENCE' ||
              selectedMode === 'FIELD_LOCATION') && (
                <TouchableOpacity
                  style={[
                    styles.modeChipSmall,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#2b2b2b' : '#e2e8f0',
                    },
                  ]}
                  onPress={onRefreshGps}
                >
                  <Feather
                    name="crosshair"
                    size={11}
                    color={isGpsLocating ? Brand.orange : '#10b981'}
                  />
                  <Text
                    style={[
                      styles.modeChipTextSmall,
                      { color: isGpsLocating ? Brand.orange : '#10b981' },
                    ]}
                  >
                    {isGpsLocating ? 'Calibrating...' : 'GPS OK'}
                  </Text>
                </TouchableOpacity>
              )}
          </View>
        </View>
      )}

      {/* 3. Small Punching Button Row */}
      <View style={styles.punchBtnRow}>
        <TouchableOpacity
          style={[
            styles.punchBtnSmall,
            isClockedIn
              ? styles.punchBtnOut
              : isShiftCompleted
                ? styles.punchBtnCompleted
                : styles.punchBtnIn,
            actionLoading && { opacity: 0.75 },
          ]}
          onPress={handleActionPress}
          disabled={actionLoading || isShiftCompleted || !canMarkAttendance}
          activeOpacity={0.88}
        >
          {actionLoading ? (
            <ActivityIndicator size="small" color="#ffffff" />
          ) : (
            <View style={styles.btnInnerRow}>
              <Feather
                name={
                  isClockedIn
                    ? 'log-out'
                    : isShiftCompleted
                      ? 'check-circle'
                      : 'log-in'
                }
                size={14}
                color="#ffffff"
              />
              <Text style={styles.punchBtnTextSmall}>
                {!canMarkAttendance
                  ? 'View Only'
                  : isClockedIn
                    ? 'Punch Out'
                    : isShiftCompleted
                      ? 'Completed'
                      : 'Punch In'}
              </Text>
            </View>
          )}
        </TouchableOpacity>

        {/* Small Status Pill badge right beside or inline */}
        <View
          style={[
            styles.statusBadgeSmall,
            isClockedIn
              ? {
                backgroundColor: isDark ? '#052e16' : '#dcfce7',
                borderColor: isDark ? '#166534' : '#bbf7d0',
              }
              : isShiftCompleted
                ? {
                  backgroundColor: isDark ? '#172554' : '#dbeafe',
                  borderColor: isDark ? '#1e40af' : '#bfdbfe',
                }
                : {
                  backgroundColor: isDark ? '#262626' : '#f1f5f9',
                  borderColor: isDark ? '#363636' : '#e2e8f0',
                },
          ]}
        >
          <View
            style={[
              styles.statusDotTiny,
              {
                backgroundColor: isClockedIn
                  ? '#10b981'
                  : isShiftCompleted
                    ? '#3b82f6'
                    : '#94a3b8',
              },
            ]}
          />
          <Text
            style={[
              styles.statusTextTiny,
              {
                color: isClockedIn
                  ? '#10b981'
                  : isShiftCompleted
                    ? '#3b82f6'
                    : isDark
                      ? '#a3a3a3'
                      : '#64748b',
              },
            ]}
          >
            {isClockedIn
              ? 'ON DUTY'
              : isShiftCompleted
                ? 'COMPLETED'
                : 'NOT CHECKED IN'}
          </Text>
        </View>
      </View>

      {/* 4. Punch In & Punch Out Details Below Punch Button */}
      <View
        style={[
          styles.punchDetailsStrip,
          {
            backgroundColor: isDark ? '#171717' : '#f8fafc',
            borderColor: isDark ? '#262626' : '#e2e8f0',
          },
        ]}
      >
        <View style={styles.detailItem}>
          <Text
            style={[
              styles.detailLabel,
              { color: isDark ? '#737373' : '#94a3b8' },
            ]}
          >
            PUNCH IN
          </Text>
          <Text
            style={[
              styles.detailValue,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
          >
            {formatTimeDisplay(todayRecord?.checkInTime)}
          </Text>
        </View>

        <View
          style={[
            styles.detailDivider,
            { backgroundColor: isDark ? '#2a2a2a' : '#e2e8f0' },
          ]}
        />

        <View style={styles.detailItem}>
          <Text
            style={[
              styles.detailLabel,
              { color: isDark ? '#737373' : '#94a3b8' },
            ]}
          >
            PUNCH OUT
          </Text>
          <Text
            style={[
              styles.detailValue,
              {
                color: isClockedIn
                  ? '#10b981'
                  : isDark
                    ? '#ffffff'
                    : '#0f172a',
              },
            ]}
          >
            {isClockedIn ? 'On Duty' : formatTimeDisplay(todayRecord?.checkOutTime)}
          </Text>
        </View>

        <View
          style={[
            styles.detailDivider,
            { backgroundColor: isDark ? '#2a2a2a' : '#e2e8f0' },
          ]}
        />

        <View style={styles.detailItem}>
          <Text
            style={[
              styles.detailLabel,
              { color: isDark ? '#737373' : '#94a3b8' },
            ]}
          >
            DURATION
          </Text>
          <Text style={[styles.detailValue, { color: '#10b981' }]}>
            {workingMinutes > 0 ? workingHoursDisplay : '--:--'}
          </Text>
        </View>
      </View>

      {/* Checkout Confirmation Modal */}
      <Modal
        visible={showCheckoutModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowCheckoutModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalCard,
              {
                backgroundColor: isDark ? '#1c1c1c' : '#ffffff',
                borderColor: isDark ? '#2d2d2d' : '#e2e8f0',
              },
            ]}
          >
            <View style={styles.modalIconWrap}>
              <Feather name="alert-circle" size={26} color="#ef4444" />
            </View>

            <Text
              style={[
                styles.modalTitle,
                { color: isDark ? '#ffffff' : '#0f172a' },
              ]}
            >
              Confirm Punch Out
            </Text>

            <Text
              style={[
                styles.modalDesc,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
            >
              Are you sure you want to clock out now? Logged duration will be{' '}
              <Text style={{ fontWeight: '800', color: Brand.orange }}>
                {workingHoursDisplay}
              </Text>
              .
            </Text>

            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={[
                  styles.modalCancelBtn,
                  {
                    backgroundColor: isDark ? '#262626' : '#f1f5f9',
                    borderColor: isDark ? '#363636' : '#e2e8f0',
                  },
                ]}
                onPress={() => setShowCheckoutModal(false)}
              >
                <Text
                  style={[
                    styles.modalCancelText,
                    { color: isDark ? '#d4d4d4' : '#475569' },
                  ]}
                >
                  Cancel
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.modalConfirmBtn}
                onPress={confirmCheckout}
              >
                <Text style={styles.modalConfirmText}>Punch Out</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 14,
    paddingHorizontal: 2,
  },
  topInfoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingVertical: 4,
    marginBottom: 10,
  },
  topLeftTimeCol: {
    gap: 1,
  },
  liveIndicatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  livePulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  liveLabelSmall: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  timeTextSmall: {
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  topRightShiftCol: {
    alignItems: 'flex-end',
    gap: 1,
  },
  dateTextSmall: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  shiftTextSmall: {
    fontSize: 11,
    fontWeight: '500',
  },
  modeSection: {
    marginBottom: 10,
  },
  modeChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  modeChipSmall: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
  },
  modeChipTextSmall: {
    fontSize: 11,
  },
  punchBtnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  punchBtnSmall: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  punchBtnIn: {
    backgroundColor: '#10b981',
  },
  punchBtnOut: {
    backgroundColor: '#dc2626',
  },
  punchBtnCompleted: {
    backgroundColor: '#3b82f6',
  },
  btnInnerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  punchBtnTextSmall: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  statusBadgeSmall: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  statusDotTiny: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusTextTiny: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  punchDetailsStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  detailItem: {
    flex: 1,
    alignItems: 'center',
  },
  detailLabel: {
    fontSize: 8.5,
    fontWeight: '800',
    letterSpacing: 0.4,
    marginBottom: 3,
  },
  detailValue: {
    fontSize: 13,
    fontWeight: '800',
  },
  detailDivider: {
    width: 1,
    height: 24,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    maxWidth: 340,
    borderRadius: 20,
    borderWidth: 1,
    padding: 20,
    alignItems: 'center',
  },
  modalIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(239, 68, 68, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 6,
  },
  modalDesc: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 17,
    marginBottom: 18,
  },
  modalBtnRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  modalCancelText: {
    fontSize: 12,
    fontWeight: '700',
  },
  modalConfirmBtn: {
    flex: 1.2,
    backgroundColor: '#dc2626',
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
  },
  modalConfirmText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
});
