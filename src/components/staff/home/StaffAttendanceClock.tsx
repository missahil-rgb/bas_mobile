import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';

interface StaffAttendanceClockProps {
  userName?: string;
  totalPendingTasks: number;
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

export const StaffAttendanceClock: React.FC<StaffAttendanceClockProps> = ({
  userName = 'Agent',
  totalPendingTasks,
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
  const isAttendanceClosedForToday = hasCheckedIn && hasCheckedOut;
  const isCheckoutPending = hasCheckedIn && !hasCheckedOut;

  const requiresFaceVerification = (() => {
    if (!selectedMarkMode || selectedMarkMode === 'NOT_SELECTED') return false;
    const normalized = String(selectedMarkMode).toUpperCase();
    return (
      normalized.includes('FACE') ||
      normalized === 'FACE_RECOGNITION' ||
      normalized === 'FACE_VERIFICATION'
    );
  })();

  const actionLabel = isAttendanceClosedForToday
    ? 'Completed'
    : isCheckoutPending
      ? 'Check Out'
      : 'Check In';

  const checkInFormatted = todaysAttendance?.checkInTime
    ? new Date(todaysAttendance.checkInTime).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    })
    : '--:--';

  const getModeLabel = (mode: string) => {
    if (!mode || mode === 'NOT_SELECTED') return 'Select Mode';
    return mode.replace(/_/g, ' ');
  };

  const isButtonDisabled =
    actionLoading ||
    isAttendanceClosedForToday ||
    selectedMarkMode === 'NOT_SELECTED' ||
    requiresFaceVerification;

  return (
    <View style={styles.container}>
      {/* Top Meta Chips (Date, IP, Mode) */}
      <View style={styles.chipsRow}>
        <View
          style={[
            styles.chip,
            { backgroundColor: isDark ? '#141414' : '#ffffff', borderColor: isDark ? '#262626' : '#e2e8f0' },
          ]}
        >
          <Feather name="calendar" size={11} color={Brand.orange} />
          <Text style={[styles.chipText, { color: theme.textSecondary }]}>
            {currentDateDisplay}
          </Text>
        </View>

        <View
          style={[
            styles.chip,
            { backgroundColor: isDark ? primaryAlpha(0.1) : Brand.orangeBg, borderColor: primaryAlpha(0.25) },
          ]}
        >
          <Feather name="wifi" size={11} color={Brand.orange} />
          <Text style={[styles.chipText, { color: Brand.orange, fontWeight: '700' }]}>
            {ipAddress}
          </Text>
        </View>

        {allowedModes.length > 0 && (
          <TouchableOpacity
            style={[
              styles.chip,
              styles.modeChip,
              { backgroundColor: isDark ? 'rgba(99,102,241,0.12)' : '#e0e7ff', borderColor: 'rgba(99,102,241,0.28)' },
            ]}
            onPress={() => setModeModalVisible(true)}
            activeOpacity={0.7}
          >
            <Feather name="shield" size={11} color="#6366f1" />
            <Text style={[styles.chipText, { color: '#6366f1', fontWeight: '800' }]}>
              {getModeLabel(selectedMarkMode)}
            </Text>
            <Feather name="chevron-down" size={11} color="#6366f1" />
          </TouchableOpacity>
        )}
      </View>

      {/* Hero Welcome Card */}
      <View
        style={[
          styles.heroCard,
          {
            backgroundColor: isDark ? '#141414' : '#ffffff',
            borderColor: isDark ? '#262626' : '#e2e8f0',
          },
        ]}
      >
        {/* Top Accent Orange Bar */}
        <View style={styles.heroAccentBar} />

        <View style={styles.heroHeader}>
          <Text style={[styles.greetingLabel, { color: theme.textMuted }]}>
            WELCOME BACK
          </Text>
          <Text style={[styles.userNameText, { color: theme.text }]}>
            {userName}{' '}
            <Text style={{ color: Brand.orange }}>⚡</Text>
          </Text>
          <Text style={[styles.heroSub, { color: theme.textSecondary }]}>
            System pulse is optimal. You have{' '}
            <Text style={{ color: Brand.orange, fontWeight: '800' }}>
              {totalPendingTasks} pending tasks
            </Text>{' '}
            across your workflows.
          </Text>
        </View>

        {/* Check-In Command Module */}
        <View
          style={[
            styles.clockModule,
            {
              backgroundColor: isDark ? '#191919' : '#f8fafc',
              borderColor: isDark ? '#2a2a2a' : '#e2e8f0',
            },
          ]}
        >
          <View style={styles.clockRow}>
            <View>
              <View style={styles.statusLabelRow}>
                <View
                  style={[
                    styles.statusDot,
                    {
                      backgroundColor: hasCheckedIn
                        ? isAttendanceClosedForToday
                          ? '#94a3b8'
                          : '#22c55e'
                        : '#f59e0b',
                    },
                  ]}
                />
                <Text style={[styles.clockLabel, { color: theme.textMuted }]}>
                  {isAttendanceClosedForToday
                    ? 'SHIFT COMPLETED'
                    : hasCheckedIn
                      ? 'SHIFT ACTIVE'
                      : 'CHECK-IN TIME'}
                </Text>
              </View>
              <Text style={[styles.timeText, { color: theme.text }]}>
                {checkInFormatted}
              </Text>
            </View>

            <TouchableOpacity
              style={[
                styles.actionBtn,
                isAttendanceClosedForToday
                  ? styles.actionBtnClosed
                  : isCheckoutPending
                    ? styles.actionBtnCheckout
                    : styles.actionBtnCheckin,
                isButtonDisabled && styles.actionBtnDisabled,
              ]}
              onPress={onClockAction}
              disabled={isButtonDisabled}
              activeOpacity={0.8}
            >
              {actionLoading ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <>
                  <Feather
                    name={
                      isAttendanceClosedForToday
                        ? 'check-circle'
                        : isCheckoutPending
                          ? 'log-out'
                          : 'play'
                    }
                    size={15}
                    color="#ffffff"
                  />
                  <Text style={styles.actionBtnText}>{actionLabel}</Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          {/* Sub status info banner */}
          <View style={styles.subStatusContainer}>
            {!todaysAttendance?.checkInTime && selectedMarkMode !== 'NOT_SELECTED' && (
              <Text style={[styles.subStatusText, { color: theme.textSecondary }]}>
                Ready via <Text style={{ color: Brand.orange, fontWeight: '800' }}>{getModeLabel(selectedMarkMode)}</Text>
              </Text>
            )}
            {isAttendanceClosedForToday && (
              <View style={styles.statusNoticeRow}>
                <Feather name="check-circle" size={12} color="#22c55e" />
                <Text style={[styles.statusNoticeText, { color: '#22c55e' }]}>
                  Shift completed for today
                </Text>
              </View>
            )}
            {requiresFaceVerification && (
              <View style={styles.statusNoticeRow}>
                <Feather name="alert-triangle" size={12} color="#f59e0b" />
                <Text style={[styles.statusNoticeText, { color: '#f59e0b' }]}>
                  Face verification required via Attendance portal
                </Text>
              </View>
            )}
            {attendanceError && (
              <View style={styles.statusNoticeRow}>
                <Feather name="alert-circle" size={12} color="#ef4444" />
                <Text style={[styles.statusNoticeText, { color: '#ef4444' }]}>
                  {attendanceError}
                </Text>
              </View>
            )}
          </View>

          {/* Quick link to Attendance Ledger */}
          <TouchableOpacity
            style={[
              styles.ledgerLinkBtn,
              { borderTopColor: isDark ? '#262626' : '#e2e8f0' },
            ]}
            onPress={() => router.push('/staff/attendance')}
            activeOpacity={0.75}
          >
            <View style={styles.ledgerLinkLeft}>
              <Feather name="calendar" size={13} color={Brand.orange} />
              <Text style={[styles.ledgerLinkText, { color: Brand.orange }]}>
                View Attendance Ledger & Timeline
              </Text>
            </View>
            <Feather name="arrow-right" size={13} color={Brand.orange} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Mode Selection Modal */}
      <Modal
        visible={modeModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setModeModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: isDark ? '#1a1a1a' : '#ffffff', borderColor: theme.border },
            ]}
          >
            <View style={styles.modalHeader}>
              <View style={styles.modalTitleRow}>
                <Feather name="shield" size={18} color={Brand.orange} />
                <Text style={[styles.modalTitle, { color: theme.text }]}>
                  Select Attendance Mode
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setModeModalVisible(false)}
                style={styles.closeBtn}
              >
                <Feather name="x" size={18} color={theme.textSecondary} />
              </TouchableOpacity>
            </View>

            <View style={styles.modeList}>
              {allowedModes.map((mode) => {
                const isSelected = selectedMarkMode === mode;
                return (
                  <TouchableOpacity
                    key={mode}
                    style={[
                      styles.modeItem,
                      {
                        backgroundColor: isSelected
                          ? isDark
                            ? primaryAlpha(0.15)
                            : Brand.orangeBg
                          : isDark
                            ? '#222222'
                            : '#f8fafc',
                        borderColor: isSelected ? Brand.orange : theme.border,
                      },
                    ]}
                    onPress={() => {
                      onSelectMode(mode);
                      setModeModalVisible(false);
                    }}
                    activeOpacity={0.7}
                  >
                    <View style={styles.modeItemLeft}>
                      <View
                        style={[
                          styles.modeRadio,
                          {
                            borderColor: isSelected ? Brand.orange : theme.textMuted,
                            backgroundColor: isSelected ? Brand.orange : 'transparent',
                          },
                        ]}
                      >
                        {isSelected && <View style={styles.modeRadioInner} />}
                      </View>
                      <Text
                        style={[
                          styles.modeItemText,
                          {
                            color: isSelected ? Brand.orange : theme.text,
                            fontWeight: isSelected ? '800' : '600',
                          },
                        ]}
                      >
                        {getModeLabel(mode)}
                      </Text>
                    </View>
                    {isSelected && (
                      <Feather name="check" size={16} color={Brand.orange} />
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>
      </Modal>

      {/* Check-Out Confirmation Modal */}
      <Modal
        visible={showCheckoutConfirm}
        transparent
        animationType="fade"
        onRequestClose={onCancelCheckout}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: isDark ? '#1a1a1a' : '#ffffff', borderColor: theme.border },
            ]}
          >
            <View style={styles.confirmIconContainer}>
              <MaterialCommunityIcons name="logout-variant" size={28} color="#ef4444" />
            </View>
            <Text style={[styles.confirmTitle, { color: theme.text }]}>
              Confirm Check-Out
            </Text>
            <Text style={[styles.confirmMessage, { color: theme.textSecondary }]}>
              Are you sure you want to end your shift for today? This action cannot be undone.
            </Text>

            <View style={styles.confirmButtonsRow}>
              <TouchableOpacity
                style={[
                  styles.confirmBtn,
                  styles.cancelBtn,
                  { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
                ]}
                onPress={onCancelCheckout}
                activeOpacity={0.7}
              >
                <Text style={[styles.cancelBtnText, { color: theme.text }]}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.confirmBtn, styles.proceedBtn]}
                onPress={onConfirmCheckout}
                activeOpacity={0.7}
              >
                <Text style={styles.proceedBtnText}>Confirm Check-Out</Text>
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
    marginBottom: 16,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
  modeChip: {
    marginLeft: 'auto',
  },
  chipText: {
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  heroCard: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 18,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 3,
  },
  heroAccentBar: {
    height: 3,
    backgroundColor: Brand.orange,
    borderRadius: 2,
    marginBottom: 12,
    width: 36,
  },
  heroHeader: {
    marginBottom: 14,
  },
  greetingLabel: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  userNameText: {
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: -0.5,
    marginTop: 2,
  },
  heroSub: {
    fontSize: 12,
    lineHeight: 18,
    marginTop: 4,
  },
  clockModule: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
  },
  clockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statusLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  clockLabel: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  timeText: {
    fontSize: 22,
    fontWeight: '900',
    fontFamily: 'monospace',
    letterSpacing: -0.5,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 3,
  },
  actionBtnCheckin: {
    backgroundColor: Brand.orange,
    shadowColor: Brand.orange,
  },
  actionBtnCheckout: {
    backgroundColor: '#e11d48',
    shadowColor: '#e11d48',
  },
  actionBtnClosed: {
    backgroundColor: '#64748b',
    shadowColor: '#64748b',
  },
  actionBtnDisabled: {
    opacity: 0.5,
  },
  actionBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  subStatusContainer: {
    marginTop: 10,
    gap: 4,
  },
  subStatusText: {
    fontSize: 10,
    fontWeight: '600',
  },
  statusNoticeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  statusNoticeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 20,
    borderWidth: 1,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 15,
    elevation: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  modalTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modalTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  closeBtn: {
    padding: 4,
  },
  modeList: {
    gap: 8,
  },
  modeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  modeItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  modeRadio: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modeRadioInner: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#ffffff',
  },
  modeItemText: {
    fontSize: 12,
    textTransform: 'uppercase',
  },
  confirmIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(239,68,68,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
    marginBottom: 12,
  },
  confirmTitle: {
    fontSize: 16,
    fontWeight: '900',
    textAlign: 'center',
    marginBottom: 8,
  },
  confirmMessage: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 18,
  },
  confirmButtonsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  confirmBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtn: {},
  cancelBtnText: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  proceedBtn: {
    backgroundColor: '#e11d48',
  },
  proceedBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  ledgerLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 12,
    marginTop: 10,
    borderTopWidth: 1,
  },
  ledgerLinkLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  ledgerLinkText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
