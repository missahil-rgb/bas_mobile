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
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Brand } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';

interface StaffShiftWidgetProps {
  userName: string;
  ipAddress: string;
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
  const router = useRouter();
  const { theme, isDark } = useTheme();
  const [modeModalVisible, setModeModalVisible] = useState(false);

  const hasCheckedIn = !!todaysAttendance?.checkInTime;
  const hasCheckedOut = !!todaysAttendance?.checkOutTime;
  const isShiftActive = hasCheckedIn && !hasCheckedOut;
  const isShiftCompleted = hasCheckedIn && hasCheckedOut;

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

  return (
    <View style={styles.container}>
      {/* Sleek Mobile Glassmorphic Card */}
      <View
        style={[
          styles.card,
          {
            backgroundColor: isDark ? '#141414' : '#ffffff',
            borderColor: isDark ? '#262626' : '#e2e8f0',
          },
        ]}
      >
        {/* Top Metadata Pills */}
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

          <View
            style={[
              styles.pill,
              {
                backgroundColor: isDark ? 'rgba(34,197,94,0.1)' : '#f0fdf4',
                borderColor: isDark ? 'rgba(34,197,94,0.25)' : '#bbf7d0',
              },
            ]}
          >
            <View style={styles.liveDot} />
            <Text style={[styles.pillText, { color: '#16a34a' }]}>
              {ipAddress && ipAddress !== 'Detecting...' ? ipAddress : 'Online'}
            </Text>
          </View>

          {/* Mode Selector Pill */}
          <TouchableOpacity
            style={[
              styles.pill,
              styles.modePill,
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

        {/* Center Shift Status & Punch Controller */}
        <View style={styles.centerSection}>
          <View style={styles.statusInfo}>
            <View style={styles.statusBadgeRow}>
              <View
                style={[
                  styles.statusIndicator,
                  {
                    backgroundColor: isShiftCompleted
                      ? '#94a3b8'
                      : isShiftActive
                      ? '#22c55e'
                      : '#f59e0b',
                  },
                ]}
              />
              <Text
                style={[
                  styles.statusTitle,
                  {
                    color: isShiftCompleted
                      ? theme.textMuted
                      : isShiftActive
                      ? '#16a34a'
                      : '#d97706',
                  },
                ]}
              >
                {isShiftCompleted
                  ? 'SHIFT COMPLETED'
                  : isShiftActive
                  ? 'SHIFT IN PROGRESS'
                  : 'READY TO START'}
              </Text>
            </View>

            <View style={styles.timeRow}>
              <Text style={[styles.timeLabel, { color: theme.textMuted }]}>
                {isShiftCompleted
                  ? `Shift: ${checkInFormatted} — ${checkOutFormatted}`
                  : isShiftActive
                  ? `Clocked in at ${checkInFormatted}`
                  : 'No punches recorded today'}
              </Text>
            </View>
          </View>

          {/* Primary Action Button */}
          <TouchableOpacity
            style={[
              styles.actionButton,
              isShiftCompleted
                ? styles.btnCompleted
                : isShiftActive
                ? styles.btnEndShift
                : styles.btnClockIn,
              actionLoading && { opacity: 0.7 },
            ]}
            onPress={onClockAction}
            disabled={actionLoading || isShiftCompleted}
            activeOpacity={0.8}
          >
            {actionLoading ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <View style={styles.btnContent}>
                <Feather
                  name={
                    isShiftCompleted
                      ? 'check-circle'
                      : isShiftActive
                      ? 'log-out'
                      : 'play'
                  }
                  size={15}
                  color="#ffffff"
                />
                <Text style={styles.btnText}>
                  {isShiftCompleted
                    ? 'Completed'
                    : isShiftActive
                    ? 'End Shift'
                    : 'Clock In'}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* Error notification if any */}
        {attendanceError ? (
          <View style={styles.errorBanner}>
            <Feather name="alert-triangle" size={13} color="#ef4444" />
            <Text style={styles.errorText}>{attendanceError}</Text>
          </View>
        ) : null}

        {/* Bottom Ledger Navigation */}
        <TouchableOpacity
          style={[
            styles.bottomLedger,
            { borderTopColor: isDark ? '#262626' : '#f1f5f9' },
          ]}
          onPress={() => router.push('/staff/attendance' as any)}
          activeOpacity={0.7}
        >
          <View style={styles.ledgerLeft}>
            <MaterialCommunityIcons
              name="calendar-clock"
              size={15}
              color={Brand.orange}
            />
            <Text style={[styles.ledgerText, { color: theme.textSecondary }]}>
              Attendance Ledger & Monthly History
            </Text>
          </View>
          <Feather name="arrow-right" size={13} color={Brand.orange} />
        </TouchableOpacity>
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
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
  modePill: {
    marginLeft: 'auto',
  },
  pillText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#16a34a',
  },
  centerSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  statusInfo: {
    flex: 1,
    paddingRight: 12,
  },
  statusBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  statusIndicator: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  statusTitle: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  timeRow: {
    marginTop: 2,
  },
  timeLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  actionButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 115,
  },
  btnClockIn: {
    backgroundColor: Brand.orange,
  },
  btnEndShift: {
    backgroundColor: '#ef4444',
  },
  btnCompleted: {
    backgroundColor: '#94a3b8',
  },
  btnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  btnText: {
    color: '#ffffff',
    fontSize: 12,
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
  bottomLedger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    marginTop: 14,
    paddingTop: 12,
  },
  ledgerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  ledgerText: {
    fontSize: 11,
    fontWeight: '600',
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

