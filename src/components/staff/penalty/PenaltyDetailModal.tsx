// Breadcrumb: bas_mobile/src/components/staff/penalty/PenaltyDetailModal.tsx

import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Platform,
  ActivityIndicator,
  Alert,
  Animated,
} from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { Penalty } from './penaltyService';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';

interface PenaltyDetailModalProps {
  visible: boolean;
  penalty: Penalty | null;
  onClose: () => void;
  isAdminMode?: boolean;
  canEdit?: boolean;
  onUpdateStatus?: (id: string, status: string) => Promise<void>;
}

export const PenaltyDetailModal: React.FC<PenaltyDetailModalProps> = ({
  visible,
  penalty,
  onClose,
  isAdminMode = false,
  canEdit = false,
  onUpdateStatus,
}) => {
  const { theme, isDark } = useTheme();
  const [updating, setUpdating] = useState(false);

  const {
    translateY,
    panResponder,
    closeWithAnimation,
    handleBackdropPress,
    handleScroll,
    handleScrollEndDrag,
  } = useBottomSheetDismiss({
    visible,
    onClose,
  });

  if (!penalty) return null;

  const dateObj = new Date(penalty.penaltyDate);
  const formattedDate = !isNaN(dateObj.getTime())
    ? dateObj.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : penalty.penaltyDate;

  const createdDateObj = new Date(penalty.createdAt);
  const formattedCreatedAt = !isNaN(createdDateObj.getTime())
    ? createdDateObj.toLocaleString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : penalty.createdAt;

  const statusUpper = (penalty.status || '').toUpperCase();

  const getStatusDesc = () => {
    switch (statusUpper) {
      case 'ISSUED':
        return 'This penalty fine has been officially issued and is pending resolution or payroll deduction.';
      case 'PAID':
        return 'This penalty fine has been fully paid, verified, and settled.';
      case 'DEDUCTED':
        return 'This fine has been automatically deducted from payroll earnings.';
      case 'WAIVED':
        return 'This penalty has been officially reviewed and waived by management.';
      default:
        return 'Status details recorded in the compliance ledger.';
    }
  };

  const handleStatusChange = async (newStatus: string) => {
    if (!onUpdateStatus) return;
    const actionLabel = newStatus === 'PAID' ? 'Mark as Paid' : 'Waive Penalty';

    const perform = async () => {
      setUpdating(true);
      try {
        await onUpdateStatus(penalty.id, newStatus);
        closeWithAnimation();
      } catch (err: any) {
        Alert.alert('Update Failed', err.message || 'Could not update penalty status');
      } finally {
        setUpdating(false);
      }
    };

    Alert.alert(
      actionLabel,
      `Confirm status update for ${penalty.uniqueId} to ${newStatus}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Confirm', onPress: perform },
      ]
    );
  };

  return (
    <Modal
      transparent
      visible={visible}
      animationType="none"
      statusBarTranslucent
      onRequestClose={closeWithAnimation}
    >
      <View style={styles.backdrop}>
        {/* Clickable Backdrop */}
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={handleBackdropPress}
        />

        {/* Mobile Bottom Sheet Card */}
        <Animated.View
          style={[
            styles.bottomSheet,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
              transform: [{ translateY }],
            },
          ]}
          {...panResponder.panHandlers}
        >
          {/* Sheet Grabber Handle */}
          <View style={styles.handleContainer}>
            <View
              style={[
                styles.grabberHandle,
                { backgroundColor: isDark ? '#333333' : '#cbd5e1' },
              ]}
            />
          </View>

          {/* Sheet Header */}
          <View style={styles.sheetHeader}>
            <View style={styles.headerIdRow}>
              <View
                style={[
                  styles.uniqueIdTag,
                  {
                    backgroundColor: isDark ? '#1e1e1e' : '#f1f5f9',
                    borderColor: isDark ? '#2c2c2c' : '#e2e8f0',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.uniqueIdText,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                >
                  {penalty.uniqueId || '#PENALTY'}
                </Text>
              </View>

              <View
                style={[
                  styles.statusPill,
                  statusUpper === 'PAID'
                    ? {
                        backgroundColor: isDark ? '#052e16' : '#dcfce7',
                        borderColor: isDark ? '#166534' : '#bbf7d0',
                      }
                    : statusUpper === 'ISSUED'
                    ? {
                        backgroundColor: isDark ? '#3d1216' : '#fee2e2',
                        borderColor: isDark ? '#7f1d1d' : '#fecaca',
                      }
                    : statusUpper === 'DEDUCTED'
                    ? {
                        backgroundColor: isDark ? '#112240' : '#dbeafe',
                        borderColor: isDark ? '#1e3a8a' : '#bfdbfe',
                      }
                    : {
                        backgroundColor: isDark ? '#222222' : '#f1f5f9',
                        borderColor: isDark ? '#333333' : '#e2e8f0',
                      },
                ]}
              >
                <View
                  style={[
                    styles.statusDot,
                    {
                      backgroundColor:
                        statusUpper === 'PAID'
                          ? '#16a34a'
                          : statusUpper === 'ISSUED'
                          ? '#ef4444'
                          : statusUpper === 'DEDUCTED'
                          ? '#2563eb'
                          : '#64748b',
                    },
                  ]}
                />
                <Text
                  style={[
                    styles.statusPillText,
                    statusUpper === 'PAID'
                      ? { color: '#16a34a' }
                      : statusUpper === 'ISSUED'
                      ? { color: '#ef4444' }
                      : statusUpper === 'DEDUCTED'
                      ? { color: '#2563eb' }
                      : { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                >
                  {statusUpper}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              style={[
                styles.closeCircleBtn,
                { backgroundColor: isDark ? '#222222' : '#f1f5f9' },
              ]}
              onPress={closeWithAnimation}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather
                name="x"
                size={16}
                color={isDark ? '#a3a3a3' : '#64748b'}
              />
            </TouchableOpacity>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.sheetScroll}
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
          >
            {/* Fine Amount Display */}
            <View
              style={[
                styles.amountCard,
                {
                  backgroundColor: isDark ? '#1a0e10' : '#fff1f2',
                  borderColor: isDark
                    ? 'rgba(239, 68, 68, 0.25)'
                    : '#fecdd3',
                },
              ]}
            >
              <Text
                style={[
                  styles.amountCardLabel,
                  { color: isDark ? '#f87171' : '#e11d48' },
                ]}
              >
                TOTAL PENALTY FINE
              </Text>
              <Text style={styles.amountCardValue}>
                ₹{Number(penalty.amount || 0).toLocaleString()}
              </Text>
            </View>

            {/* Infraction Description */}
            <View style={styles.detailBlock}>
              <Text
                style={[
                  styles.detailBlockLabel,
                  { color: isDark ? '#737373' : '#94a3b8' },
                ]}
              >
                INFRACTION DETAILS
              </Text>
              <View
                style={[
                  styles.detailCard,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.reasonText,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  {penalty.reason}
                </Text>
              </View>
            </View>

            {/* Status Information Box */}
            <View
              style={[
                styles.statusInfoBox,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <Feather
                name="info"
                size={15}
                color={isDark ? '#818cf8' : '#6366f1'}
                style={{ marginTop: 2 }}
              />
              <Text
                style={[
                  styles.statusInfoText,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                {getStatusDesc()}
              </Text>
            </View>

            {/* Metadata Rows */}
            <View
              style={[
                styles.metaContainer,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              {penalty.employee && (
                <View
                  style={[
                    styles.metaRow,
                    { borderBottomColor: isDark ? '#262626' : '#f1f5f9' },
                  ]}
                >
                  <Text
                    style={[
                      styles.metaLabel,
                      { color: isDark ? '#737373' : '#94a3b8' },
                    ]}
                  >
                    Employee
                  </Text>
                  <Text
                    style={[
                      styles.metaVal,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    {penalty.employee.firstName} {penalty.employee.lastName}
                    {penalty.employee.designation
                      ? ` (${penalty.employee.designation})`
                      : ''}
                  </Text>
                </View>
              )}

              <View
                style={[
                  styles.metaRow,
                  { borderBottomColor: isDark ? '#262626' : '#f1f5f9' },
                ]}
              >
                <Text
                  style={[
                    styles.metaLabel,
                    { color: isDark ? '#737373' : '#94a3b8' },
                  ]}
                >
                  Infraction Date
                </Text>
                <Text
                  style={[
                    styles.metaVal,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  {formattedDate}
                </Text>
              </View>

              <View
                style={[
                  styles.metaRow,
                  { borderBottomColor: isDark ? '#262626' : '#f1f5f9' },
                ]}
              >
                <Text
                  style={[
                    styles.metaLabel,
                    { color: isDark ? '#737373' : '#94a3b8' },
                  ]}
                >
                  Issued By
                </Text>
                <Text
                  style={[
                    styles.metaVal,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  {penalty.issuedBy?.username || 'System Administrator'}
                </Text>
              </View>

              <View style={[styles.metaRow, { borderBottomWidth: 0 }]}>
                <Text
                  style={[
                    styles.metaLabel,
                    { color: isDark ? '#737373' : '#94a3b8' },
                  ]}
                >
                  Recorded Timestamp
                </Text>
                <Text
                  style={[
                    styles.metaVal,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                >
                  {formattedCreatedAt}
                </Text>
              </View>
            </View>

            {/* Admin Resolution Action Buttons: ONLY show when canEdit is true */}
            {canEdit && statusUpper === 'ISSUED' && (
              <View style={styles.actionButtonsRow}>
                <TouchableOpacity
                  style={[styles.statusBtn, styles.paidStatusBtn]}
                  onPress={() => handleStatusChange('PAID')}
                  disabled={updating}
                  activeOpacity={0.85}
                >
                  {updating ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <>
                      <Feather name="check-circle" size={16} color="#ffffff" />
                      <Text style={styles.statusBtnText}>Mark as Paid</Text>
                    </>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.statusBtn,
                    {
                      backgroundColor: isDark ? '#262626' : '#f1f5f9',
                      borderWidth: 1,
                      borderColor: isDark ? '#333333' : '#e2e8f0',
                    },
                  ]}
                  onPress={() => handleStatusChange('WAIVED')}
                  disabled={updating}
                  activeOpacity={0.8}
                >
                  <Feather
                    name="slash"
                    size={15}
                    color={isDark ? '#a3a3a3' : '#64748b'}
                  />
                  <Text
                    style={[
                      styles.statusBtnText,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    Waive Penalty
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Close Button */}
            <TouchableOpacity
              style={[
                styles.closeSheetBtn,
                { backgroundColor: isDark ? '#222222' : '#f1f5f9' },
              ]}
              onPress={closeWithAnimation}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.closeSheetBtnText,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                Close
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'flex-end',
  },
  bottomSheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1,
    borderBottomWidth: 0,
    maxHeight: '88%',
    ...Platform.select({
      ios: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: -6 },
        shadowOpacity: 0.3,
        shadowRadius: 16,
      },
      android: {
        elevation: 16,
      },
    }),
  },
  handleContainer: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 6,
  },
  grabberHandle: {
    width: 38,
    height: 4.5,
    borderRadius: 3,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(150, 150, 150, 0.08)',
  },
  headerIdRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  uniqueIdTag: {
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 7,
    borderWidth: 1,
  },
  uniqueIdText: {
    fontSize: 11,
    fontWeight: '800',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: 7,
    borderWidth: 1,
  },
  statusDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  statusPillText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  closeCircleBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetScroll: {
    padding: 20,
    paddingBottom: Platform.OS === 'ios' ? 36 : 24,
    gap: 16,
  },
  amountCard: {
    borderRadius: 20,
    borderWidth: 1,
    paddingVertical: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  amountCardLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  amountCardValue: {
    fontSize: 34,
    fontWeight: '900',
    color: '#ef4444',
    letterSpacing: -0.5,
  },
  detailBlock: {},
  detailBlockLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 6,
  },
  detailCard: {
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
  },
  reasonText: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '500',
  },
  statusInfoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  statusInfoText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '500',
  },
  metaContainer: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  metaLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  metaVal: {
    fontSize: 12,
    fontWeight: '700',
    maxWidth: '65%',
    textAlign: 'right',
  },
  actionButtonsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  statusBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 13,
    borderRadius: 14,
  },
  paidStatusBtn: {
    backgroundColor: '#10b981',
  },
  statusBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  closeSheetBtn: {
    paddingVertical: 13,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  closeSheetBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
});
