import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Brand } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import { useAuth } from '../../../context/AuthContext';
import {
  calculateMinutesDuration,
  formatMinutesToHours,
} from '../attendance/attendanceService';

interface StaffShiftWidgetProps {
  userName?: string;
  ipAddress?: string;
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

  const employeeDisplayName =
    userName ||
    user?.name ||
    `${user?.firstName || ''} ${user?.lastName || ''}`.trim() ||
    user?.employee?.name ||
    `${user?.employee?.firstName || ''} ${user?.employee?.lastName || ''}`.trim() ||
    user?.username ||
    'Employee';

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

  // Dynamic professional theme colors for the circular punch dial (matching Mark Attendance)
  const getCircleTheme = () => {
    if (isShiftActive) {
      return {
        bg: isDark ? '#061c14' : '#f0fdf4',
        border: '#10b981',
        outerBorder: isDark ? 'rgba(16, 185, 129, 0.20)' : 'rgba(16, 185, 129, 0.15)',
        iconColor: '#10b981',
        iconBg: isDark ? 'rgba(16, 185, 129, 0.14)' : '#dcfce7',
        titleColor: isDark ? '#ffffff' : '#0f172a',
        badgeColor: '#10b981',
        badgeBg: isDark ? 'rgba(16, 185, 129, 0.14)' : '#dcfce7',
        badgeText: 'ON DUTY',
        iconName: 'log-out' as keyof typeof Feather.glyphMap,
        title: 'PUNCH OUT',
        subtitle: `Working duration: ${workingHoursDisplay}`,
      };
    }
    if (isShiftCompleted) {
      return {
        bg: isDark ? '#0c1527' : '#f8fafc',
        border: '#3b82f6',
        outerBorder: isDark ? 'rgba(59, 130, 246, 0.20)' : 'rgba(59, 130, 246, 0.15)',
        iconColor: '#3b82f6',
        iconBg: isDark ? 'rgba(59, 130, 246, 0.14)' : '#dbeafe',
        titleColor: isDark ? '#ffffff' : '#0f172a',
        badgeColor: '#3b82f6',
        badgeBg: isDark ? 'rgba(59, 130, 246, 0.14)' : '#dbeafe',
        badgeText: 'COMPLETED',
        iconName: 'check-circle' as keyof typeof Feather.glyphMap,
        title: 'SHIFT DONE',
        subtitle: `Total logged: ${workingHoursDisplay}`,
      };
    }
    // Professional Executive Dial (Refined, no loud overwhelming orange)
    return {
      bg: isDark ? '#141722' : '#ffffff',
      border: isDark ? '#2e384d' : '#e2e8f0',
      outerBorder: isDark ? 'rgba(255, 255, 255, 0.05)' : '#f1f5f9',
      iconColor: Brand.orange,
      iconBg: isDark ? 'rgba(249, 115, 22, 0.12)' : '#fff7ed',
      titleColor: isDark ? '#ffffff' : '#0f172a',
      badgeColor: isDark ? '#94a3b8' : '#64748b',
      badgeBg: isDark ? 'rgba(255, 255, 255, 0.06)' : '#f1f5f9',
      badgeText: 'READY TO CLOCK IN',
      iconName: 'log-in' as keyof typeof Feather.glyphMap,
      title: 'PUNCH IN',
      subtitle: 'Tap to mark attendance',
    };
  };

  const circleTheme = getCircleTheme();

  return (
    <View style={styles.container}>
      {/* Sleek Mobile Card */}
      <View
        style={[
          styles.card,
          {
            backgroundColor: isDark ? '#141414' : '#ffffff',
            borderColor: isDark ? '#262626' : '#e2e8f0',
          },
        ]}
      >
        {/* Top Metadata Pills: Date + Office Wi-Fi shifted directly beside Date */}
        <View style={styles.topRow}>
          <View
            style={[
              styles.pill,
              {
                backgroundColor: isDark ? '#1f1f1f' : '#f8fafc',
                borderColor: isDark ? '#2a2a2a' : '#e2e8f0',
              },
            ]}
          >
            <Feather name="calendar" size={11} color={Brand.orange} />
            <Text style={[styles.pillText, { color: theme.textSecondary }]}>
              {currentDateDisplay}
            </Text>
          </View>

          {/* Mode Selector Pill ("Office Wi-Fi") shifted directly beside Date */}
          <TouchableOpacity
            style={[
              styles.pill,
              {
                backgroundColor: isDark ? 'rgba(99,102,241,0.12)' : '#e0e7ff',
                borderColor: isDark ? 'rgba(99,102,241,0.3)' : '#c7d2fe',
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
            <Text style={[styles.pillText, { color: '#4f46e5' }]}>
              {getModeLabel(selectedMarkMode)}
            </Text>
            <Feather name="chevron-down" size={11} color="#4f46e5" />
          </TouchableOpacity>
        </View>

        {/* Main Welcome Row: Employee Info on Left & Professional Compact Punch In Dial on Right */}
        <View style={styles.welcomeRow}>
          <View style={styles.welcomeLeftCol}>
            <Text style={[styles.welcomeLabel, { color: theme.textMuted }]}>
              Welcome back,
            </Text>
            <Text
              style={[
                styles.employeeNameText,
                { color: isDark ? '#ffffff' : '#0f172a' },
              ]}
              numberOfLines={1}
            >
              {employeeDisplayName}
            </Text>

            <View style={styles.statusBadgeRow}>
              <View
                style={[
                  styles.statusIndicator,
                  {
                    backgroundColor: isShiftCompleted
                      ? '#3b82f6'
                      : isShiftActive
                        ? '#10b981'
                        : '#f59e0b',
                  },
                ]}
              />
              <Text
                style={[
                  styles.statusSubtitle,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
                numberOfLines={2}
              >
                {isShiftCompleted
                  ? `Shift Completed • ${checkInFormatted} — ${checkOutFormatted}`
                  : isShiftActive
                    ? `Shift in Progress • Clocked in at ${checkInFormatted}`
                    : 'Ready to mark attendance'}
              </Text>
            </View>
          </View>

          {/* Compact Executive Circular Punch In / Out Dial Beside Employee Name */}
          <View style={styles.compactCircleChassisWrapper}>
            <View
              style={[
                styles.compactCircleChassis,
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
                  styles.compactCircleButton,
                  {
                    backgroundColor: circleTheme.bg,
                    borderColor: circleTheme.border,
                  },
                  actionLoading && { opacity: 0.75 },
                ]}
                onPress={onClockAction}
                disabled={actionLoading || isShiftCompleted}
                activeOpacity={0.85}
              >
                {actionLoading ? (
                  <ActivityIndicator size="small" color={circleTheme.iconColor} />
                ) : (
                  <View style={styles.compactCircleInner}>
                    <View
                      style={[
                        styles.compactIconCircled,
                        {
                          backgroundColor: circleTheme.iconBg,
                          borderColor: circleTheme.border,
                        },
                      ]}
                    >
                      <Feather
                        name={circleTheme.iconName}
                        size={19}
                        color={circleTheme.iconColor}
                      />
                    </View>

                    <Text
                      style={[
                        styles.compactCircleActionTitle,
                        { color: circleTheme.titleColor },
                      ]}
                      numberOfLines={1}
                    >
                      {circleTheme.title}
                    </Text>

                    <View
                      style={[
                        styles.statusPillSmall,
                        { backgroundColor: circleTheme.badgeBg },
                      ]}
                    >
                      <Text
                        style={[
                          styles.statusPillSmallText,
                          { color: circleTheme.badgeColor },
                        ]}
                        numberOfLines={1}
                      >
                        {isShiftActive
                          ? 'ON DUTY'
                          : isShiftCompleted
                            ? 'COMPLETED'
                            : 'READY'}
                      </Text>
                    </View>
                  </View>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Error notification if any */}
        {attendanceError ? (
          <View style={styles.errorBanner}>
            <Feather name="alert-triangle" size={13} color="#ef4444" />
            <Text style={styles.errorText}>{attendanceError}</Text>
          </View>
        ) : null}
      </View>

      {/* Confirmation Modal for Checkout */}
      <Modal
        visible={showCheckoutConfirm}
        transparent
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
                onPress={onCancelCheckout}
              >
                <Text style={[styles.modalCancelText, { color: theme.text }]}>
                  Keep Active
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, styles.modalConfirmBtn]}
                onPress={onConfirmCheckout}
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
        animationType="fade"
        onRequestClose={() => setModeModalVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setModeModalVisible(false)}
        >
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
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 14,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
  pillText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  welcomeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  welcomeLeftCol: {
    flex: 1,
    paddingRight: 4,
  },
  welcomeLabel: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.3,
    marginBottom: 2,
  },
  employeeNameText: {
    fontSize: 19,
    fontWeight: '900',
    letterSpacing: -0.3,
    marginBottom: 4,
  },
  statusBadgeRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    marginTop: 2,
  },
  statusIndicator: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    marginTop: 4,
  },
  statusSubtitle: {
    flex: 1,
    fontSize: 11.5,
    fontWeight: '600',
    lineHeight: 15,
  },
  compactCircleChassisWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  compactCircleChassis: {
    width: 116,
    height: 116,
    borderRadius: 58,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compactCircleButton: {
    width: 102,
    height: 102,
    borderRadius: 51,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 4,
  },
  compactCircleInner: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  compactIconCircled: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  compactCircleActionTitle: {
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0.6,
    marginBottom: 3,
  },
  statusPillSmall: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 5,
  },
  statusPillSmallText: {
    fontSize: 8,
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
    marginTop: 10,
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
    backgroundColor: 'rgba(249,115,22,0.06)',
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
