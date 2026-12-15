// Breadcrumb: bas_mobile/src/components/staff/home/StaffShiftWidget.tsx

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Pressable,
  Modal,
  Platform,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import { useAuth } from '../../../context/AuthContext';
import {
  calculateMinutesDuration,
  formatMinutesToHours,
} from '../attendance/attendanceService';
import { hapticFeedback } from '../../../utils/haptics';

interface StaffShiftWidgetProps {
  userName?: string;
  ipAddress?: string;
  onRefreshIp?: () => void;
  currentDateDisplay: string;
  selectedMarkMode: string;
  allowedModes: string[];
  onSelectMode: (mode: string) => void;
  todaysAttendance: any;
  actionLoading: boolean;
  attendanceError: string | null;
  onClockAction: () => void;
  showCheckoutConfirm: boolean;
  onCancelCheckout: () => void;
  onConfirmCheckout: () => void;
}

export const StaffShiftWidget: React.FC<StaffShiftWidgetProps> = ({
  userName,
  ipAddress,
  onRefreshIp,
  currentDateDisplay,
  selectedMarkMode,
  allowedModes = [],
  onSelectMode,
  todaysAttendance,
  actionLoading,
  attendanceError,
  onClockAction,
  showCheckoutConfirm,
  onCancelCheckout,
  onConfirmCheckout,
}) => {
  const { theme, isDark } = useTheme();
  const { user } = useAuth();
  const [modeModalVisible, setModeModalVisible] = useState(false);

  const hasCheckedIn = !!todaysAttendance?.checkInTime;
  const hasCheckedOut = !!todaysAttendance?.checkOutTime;
  const isShiftActive = hasCheckedIn && !hasCheckedOut;
  const isShiftCompleted = hasCheckedIn && hasCheckedOut;

  // Immediate Press: Medium for Punch In, Heavy for Punch Out before API starts
  const handleDialPress = () => {
    if (actionLoading) return;
    if (isShiftCompleted) {
      hapticFeedback.error();
      return;
    }
    if (isShiftActive) {
      hapticFeedback.punchOut();
    } else {
      hapticFeedback.punchIn();
    }
    onClockAction();
  };

  const handleConfirmCheckout = () => {
    if (actionLoading) return;
    hapticFeedback.punchOut();
    onConfirmCheckout();
  };

  const handleCancelCheckout = () => {
    hapticFeedback.selection();
    onCancelCheckout();
  };

  // Working minutes today
  const workingMinutes = calculateMinutesDuration(
    todaysAttendance?.checkInTime,
    todaysAttendance?.checkOutTime,
    todaysAttendance?.date || new Date().toISOString()
  );
  const workingHoursDisplay = formatMinutesToHours(workingMinutes);

  const checkInFormatted = todaysAttendance?.checkInTime
    ? new Date(todaysAttendance.checkInTime).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    })
    : '--:--';

  const checkOutFormatted = todaysAttendance?.checkOutTime
    ? new Date(todaysAttendance.checkOutTime).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    })
    : '--:--';

  const getModeLabel = (mode: string) => {
    switch (mode) {
      case 'IP_BASED':
        return 'Office Wi-Fi';
      case 'GEO_FENCE':
        return 'GPS Zone';
      case 'FIELD_LOCATION':
        return 'Field Duty';
      case 'NOT_SELECTED':
        return 'Select Mode';
      default:
        return mode.replace(/_/g, ' ');
    }
  };

  const getModeIcon = (mode: string): keyof typeof Feather.glyphMap => {
    switch (mode) {
      case 'IP_BASED':
        return 'wifi';
      case 'GEO_FENCE':
        return 'map-pin';
      case 'FIELD_LOCATION':
        return 'navigation';
      default:
        return 'shield';
    }
  };

  // Dynamic theme colors for the circular punch dial
  const getCircleTheme = () => {
    if (isShiftActive) {
      return {
        bg: isDark ? '#200b0b' : '#fef2f2',
        border: '#ef4444',
        outerBorder: isDark ? 'rgba(239, 68, 68, 0.18)' : 'rgba(239, 68, 68, 0.12)',
        iconColor: '#ef4444',
        iconBg: isDark ? 'rgba(239, 68, 68, 0.15)' : '#fee2e2',
        titleColor: isDark ? '#ffffff' : '#0f172a',
        badgeColor: '#ef4444',
        badgeBg: isDark ? 'rgba(239, 68, 68, 0.14)' : '#fee2e2',
        badgeText: 'ON DUTY',
        iconName: 'log-out' as keyof typeof Feather.glyphMap,
        title: 'PUNCH OUT',
      };
    }
    if (isShiftCompleted) {
      return {
        bg: isDark ? '#0c1527' : '#f8fafc',
        border: '#3b82f6',
        outerBorder: isDark ? 'rgba(59, 130, 246, 0.18)' : 'rgba(59, 130, 246, 0.12)',
        iconColor: '#3b82f6',
        iconBg: isDark ? 'rgba(59, 130, 246, 0.14)' : '#dbeafe',
        titleColor: isDark ? '#ffffff' : '#0f172a',
        badgeColor: '#3b82f6',
        badgeBg: isDark ? 'rgba(59, 130, 246, 0.14)' : '#dbeafe',
        badgeText: 'COMPLETED',
        iconName: 'check-circle' as keyof typeof Feather.glyphMap,
        title: 'SHIFT DONE',
      };
    }
    return {
      bg: isDark ? '#161922' : '#ffffff',
      border: isDark ? '#334155' : '#cbd5e1',
      outerBorder: isDark ? primaryAlpha(0.14) : Brand.orangeBg,
      iconColor: Brand.orange,
      iconBg: isDark ? primaryAlpha(0.12) : Brand.orangeBg,
      titleColor: isDark ? '#ffffff' : '#0f172a',
      badgeColor: Brand.orange,
      badgeBg: isDark ? primaryAlpha(0.12) : Brand.orangeBg,
      badgeText: 'READY',
      iconName: 'log-in' as keyof typeof Feather.glyphMap,
      title: 'PUNCH IN',
    };
  };

  const circleTheme = getCircleTheme();

  return (
    <View style={styles.container}>
      {/* 1. Direct Section Header: Title, Live Status Badge & Verification Mode Picker (horizontally slideable) */}
      <ScrollView
        horizontal
        nestedScrollEnabled
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.sectionHeader}
        style={styles.sectionHeaderScroll}
      >
        <View style={styles.sectionTitleRow}>
          <Feather name="check-circle" size={13} color={Brand.orange} />
          <Text style={[styles.sectionTitle, { color: isDark ? '#ffffff' : '#0f172a' }]}>
            Shift Attendance
          </Text>
          <View
            style={[
              styles.liveBadge,
              { backgroundColor: circleTheme.badgeBg },
            ]}
          >
            <View style={[styles.liveDot, { backgroundColor: circleTheme.badgeColor }]} />
            <Text style={[styles.liveBadgeText, { color: circleTheme.badgeColor }]}>
              {circleTheme.badgeText}
            </Text>
          </View>
        </View>

        {/* Right Action Group: Live Network IP (if Wi-Fi Mode) + Mode Selector */}
        <View style={styles.headerRightGroup}>
          {selectedMarkMode === 'IP_BASED' && (
            <TouchableOpacity
              style={[
                styles.ipPill,
                {
                  backgroundColor: isDark ? 'rgba(59,130,246,0.1)' : '#eff6ff',
                  borderColor: isDark ? 'rgba(59,130,246,0.25)' : '#bfdbfe',
                },
              ]}
              onPress={onRefreshIp}
              activeOpacity={0.7}
            >
              <Feather name="wifi" size={10} color="#3b82f6" />
              <Text
                style={[styles.ipPillText, { color: isDark ? '#93c5fd' : '#1d4ed8' }]}
                numberOfLines={1}
              >
                {ipAddress && ipAddress !== 'Detecting...' ? ipAddress : 'Detecting...'}
              </Text>
              <Feather name="refresh-cw" size={9} color="#3b82f6" />
            </TouchableOpacity>
          )}

          {/* Mode Selector Pill (Tap to Switch Mode) */}
          <TouchableOpacity
            style={[
              styles.modePill,
              {
                backgroundColor: isDark ? 'rgba(99,102,241,0.12)' : '#eef2ff',
                borderColor: isDark ? 'rgba(99,102,241,0.28)' : '#c7d2fe',
              },
            ]}
            onPress={() => setModeModalVisible(true)}
            activeOpacity={0.7}
          >
            <Feather
              name={getModeIcon(selectedMarkMode)}
              size={11}
              color="#6366f1"
            />
            <Text style={[styles.modePillText, { color: '#4f46e5' }]}>
              {getModeLabel(selectedMarkMode)}
            </Text>
            <Feather name="chevron-down" size={10} color="#4f46e5" />
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* 2. Direct Main Content (No Card Container): Status & Timings on Left, Tactile Dial on Right */}
      <View style={styles.directContentRow}>
        {/* Left: Date, Live Shift Headline, Duration & Direct Timing Chips */}
        <View style={styles.directInfoCol}>
          <Text style={[styles.dateText, { color: isDark ? '#737373' : '#64748b' }]}>
            {currentDateDisplay}
          </Text>

          <Text
            style={[
              styles.headlineText,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
            numberOfLines={1}
          >
            {isShiftCompleted
              ? 'Workday Completed'
              : isShiftActive
                ? 'Shift in Progress'
                : 'Ready to Punch In'}
          </Text>

          <Text
            style={[
              styles.statusSubtitle,
              { color: isDark ? '#a3a3a3' : '#64748b' },
            ]}
            numberOfLines={2}
          >
            {isShiftCompleted
              ? `Total logged: ${workingHoursDisplay}`
              : isShiftActive
                ? `Clocked in at ${checkInFormatted} • ${workingHoursDisplay}`
                : 'Tap dial to record your shift start'}
          </Text>

          {/* Clean Direct Timing Chips (Shown when clocked in or completed) */}
          {(hasCheckedIn || isShiftCompleted) && (
            <View style={styles.timeChipsRow}>
              <View
                style={[
                  styles.timeChip,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <Feather name="arrow-down-left" size={11} color="#10b981" />
                <Text style={[styles.timeChipLabel, { color: isDark ? '#737373' : '#64748b' }]}>
                  IN
                </Text>
                <Text style={[styles.timeChipValue, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                  {checkInFormatted}
                </Text>
              </View>

              {hasCheckedOut && (
                <View
                  style={[
                    styles.timeChip,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                >
                  <Feather name="arrow-up-right" size={11} color="#3b82f6" />
                  <Text style={[styles.timeChipLabel, { color: isDark ? '#737373' : '#64748b' }]}>
                    OUT
                  </Text>
                  <Text style={[styles.timeChipValue, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                    {checkOutFormatted}
                  </Text>
                </View>
              )}
            </View>
          )}
        </View>

        {/* Right: Tactile Circular Punch Dial Sitting Directly on the Dashboard */}
        <View style={styles.dialChassisWrapper}>
          <View
            style={[
              styles.dialChassis,
              {
                backgroundColor: circleTheme.outerBorder,
                borderColor: isDark
                  ? 'rgba(255, 255, 255, 0.08)'
                  : 'rgba(0, 0, 0, 0.06)',
              },
            ]}
          >
            <TouchableOpacity
              style={[
                styles.dialButton,
                {
                  backgroundColor: circleTheme.bg,
                  borderColor: circleTheme.border,
                },
                actionLoading && { opacity: 0.75 },
              ]}
              onPress={handleDialPress}
              disabled={actionLoading || isShiftCompleted}
              activeOpacity={0.82}
            >
              {actionLoading ? (
                <ActivityIndicator size="small" color={circleTheme.iconColor} />
              ) : (
                <View style={styles.dialInner}>
                  <View
                    style={[
                      styles.dialIconWrap,
                      {
                        backgroundColor: circleTheme.iconBg,
                        borderColor: circleTheme.border,
                      },
                    ]}
                  >
                    <Feather
                      name={circleTheme.iconName}
                      size={18}
                      color={circleTheme.iconColor}
                    />
                  </View>

                  <Text
                    style={[
                      styles.dialActionTitle,
                      { color: circleTheme.titleColor },
                    ]}
                    numberOfLines={1}
                  >
                    {circleTheme.title}
                  </Text>

                  <View
                    style={[
                      styles.dialMiniBadge,
                      { backgroundColor: circleTheme.badgeBg },
                    ]}
                  >
                    <Text
                      style={[
                        styles.dialMiniBadgeText,
                        { color: circleTheme.badgeColor },
                      ]}
                      numberOfLines={1}
                    >
                      {circleTheme.badgeText}
                    </Text>
                  </View>
                </View>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Inline Attendance Error Banner (Direct, No Card Box) */}
      {attendanceError ? (
        <View style={styles.errorBanner}>
          <Feather name="alert-triangle" size={13} color="#ef4444" />
          <Text style={styles.errorText}>{attendanceError}</Text>
        </View>
      ) : null}

      {/* Checkout Confirmation Modal */}
      <Modal
        visible={showCheckoutConfirm}
        transparent
        statusBarTranslucent
        animationType="fade"
        onRequestClose={onCancelCheckout}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalBox,
              { backgroundColor: isDark ? '#1a1a1a' : '#ffffff' },
            ]}
          >
            <View style={styles.modalIconWrap}>
              <Feather name="log-out" size={24} color="#ef4444" />
            </View>
            <Text style={[styles.modalTitle, { color: theme.text }]}>
              End Work Shift?
            </Text>
            <Text style={[styles.modalSub, { color: theme.textSecondary }]}>
              Are you sure you want to clock out for today? This will record your final shift checkout time.
            </Text>
            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={[
                  styles.modalBtn,
                  styles.modalCancelBtn,
                  { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
                ]}
                onPress={handleCancelCheckout}
                disabled={actionLoading}
              >
                <Text style={[styles.modalCancelText, { color: theme.text }]}>
                  Keep Active
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.modalBtn,
                  styles.modalConfirmBtn,
                  actionLoading && { opacity: 0.7 },
                ]}
                onPress={handleConfirmCheckout}
                disabled={actionLoading}
              >
                <Text style={styles.modalConfirmText}>Confirm Clock Out</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Mode Picker Modal */}
      <Modal
        visible={modeModalVisible}
        transparent
        statusBarTranslucent
        animationType="fade"
        onRequestClose={() => setModeModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            accessibilityLabel="Close attendance mode picker"
            style={StyleSheet.absoluteFill}
            onPress={() => setModeModalVisible(false)}
          />
          <View
            style={[
              styles.modeModalBox,
              { backgroundColor: isDark ? '#1a1a1a' : '#ffffff' },
            ]}
          >
            <Text style={[styles.modeModalTitle, { color: theme.text }]}>
              Select Attendance Verification Mode
            </Text>
            <Text style={[styles.modeModalSub, { color: theme.textSecondary }]}>
              Choose how your attendance coordinates are verified:
            </Text>

            {allowedModes.map((mode) => (
              <TouchableOpacity
                key={mode}
                style={[
                  styles.modeOption,
                  selectedMarkMode === mode && styles.modeOptionActive,
                  { borderColor: isDark ? '#2a2a2a' : '#e2e8f0' },
                ]}
                onPress={() => {
                  onSelectMode(mode);
                  setModeModalVisible(false);
                }}
              >
                <View style={styles.modeOptionLeft}>
                  <Feather
                    name={getModeIcon(mode)}
                    size={16}
                    color={selectedMarkMode === mode ? Brand.orange : theme.textSecondary}
                  />
                  <Text
                    style={[
                      styles.modeOptionText,
                      {
                        color:
                          selectedMarkMode === mode
                            ? Brand.orange
                            : theme.text,
                        fontWeight: selectedMarkMode === mode ? '700' : '500',
                      },
                    ]}
                  >
                    {getModeLabel(mode)}
                  </Text>
                </View>
                {selectedMarkMode === mode && (
                  <Feather name="check" size={16} color={Brand.orange} />
                )}
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  sectionHeaderScroll: {
    marginBottom: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 2,
    minWidth: '100%',
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  liveDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  liveBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  headerRightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  ipPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 3.5,
    borderRadius: 12,
    borderWidth: 1,
    maxWidth: 145,
  },
  ipPillText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.1,
  },
  modePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 12,
    borderWidth: 1,
  },
  modePillText: {
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  directContentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
    paddingVertical: 4,
    gap: 12,
  },
  directInfoCol: {
    flex: 1,
    paddingRight: 4,
  },
  dateText: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.2,
    marginBottom: 2,
  },
  headlineText: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
    marginBottom: 2,
  },
  statusSubtitle: {
    fontSize: 11.5,
    fontWeight: '500',
    lineHeight: 16,
  },
  timeChipsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
  },
  timeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
  },
  timeChipLabel: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  timeChipValue: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  dialChassisWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  dialChassis: {
    width: 98,
    height: 98,
    borderRadius: 49,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dialButton: {
    width: 86,
    height: 86,
    borderRadius: 43,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 6,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  dialInner: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  dialIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  dialActionTitle: {
    fontSize: 10.5,
    fontWeight: '900',
    letterSpacing: 0.4,
    marginBottom: 2,
  },
  dialMiniBadge: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  dialMiniBadgeText: {
    fontSize: 7.5,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#fee2e2',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    marginTop: 8,
  },
  errorText: {
    color: '#ef4444',
    fontSize: 11,
    fontWeight: '600',
    flex: 1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalBox: {
    width: '100%',
    maxWidth: 340,
    borderRadius: 20,
    padding: 22,
    alignItems: 'center',
  },
  modalIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#fee2e2',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 6,
  },
  modalSub: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 18,
  },
  modalBtnRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  modalBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  modalCancelBtn: {},
  modalConfirmBtn: {
    backgroundColor: '#ef4444',
  },
  modalCancelText: {
    fontSize: 12,
    fontWeight: '700',
  },
  modalConfirmText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  modeModalBox: {
    width: '100%',
    maxWidth: 340,
    borderRadius: 20,
    padding: 20,
  },
  modeModalTitle: {
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 4,
  },
  modeModalSub: {
    fontSize: 12,
    marginBottom: 14,
  },
  modeOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 8,
  },
  modeOptionActive: {
    borderColor: Brand.orange,
    backgroundColor: primaryAlpha(0.06),
  },
  modeOptionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  modeOptionText: {
    fontSize: 13,
  },
});
