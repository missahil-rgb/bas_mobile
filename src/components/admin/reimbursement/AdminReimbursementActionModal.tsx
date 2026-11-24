// Breadcrumb: bas_mobile/src/components/admin/reimbursement/AdminReimbursementActionModal.tsx

import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
  Platform,
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import {
  ReimbursementClaim,
  reimbursementService,
} from '../../staff/reimbursement/reimbursementService';
import { hapticFeedback } from '../../../utils/haptics';

export type AdminReimbursementActionType = 'APPROVE' | 'REJECT' | 'PAYOUT';

export interface AdminReimbursementActionModalProps {
  visible: boolean;
  claim: ReimbursementClaim | null;
  actionType: AdminReimbursementActionType;
  onClose: () => void;
  apiUrl: string;
  token: string | null;
  onSuccess: (updatedClaim: ReimbursementClaim) => void;
}

export const AdminReimbursementActionModal: React.FC<AdminReimbursementActionModalProps> = ({
  visible,
  claim,
  actionType,
  onClose,
  apiUrl,
  token,
  onSuccess,
}) => {
  const { isDark } = useTheme();

  const [rejectionReason, setRejectionReason] = useState('');
  const [markPaidImmediately, setMarkPaidImmediately] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const {
    translateY,
    panResponder,
    closeWithAnimation,
    handleBackdropPress,
  } = useBottomSheetDismiss({
    visible,
    onClose,
  });

  useEffect(() => {
    setRejectionReason('');
    setMarkPaidImmediately(false);
  }, [claim, actionType, visible]);

  if (!claim) return null;

  const employeeName = claim.employee
    ? `${claim.employee.firstName || ''} ${claim.employee.lastName || ''}`.trim()
    : 'Staff Member';

  const formattedAmount = reimbursementService.formatInr(claim.amount);

  const handleSubmit = async () => {
    if (!token || !apiUrl) {
      Alert.alert('Session Expired', 'Please log in again to perform this action.');
      return;
    }

    if (actionType === 'REJECT' && !rejectionReason.trim()) {
      hapticFeedback.error();
      Alert.alert('Reason Required', 'Please provide a reason for rejecting this claim.');
      return;
    }

    setSubmitting(true);
    try {
      let payload: any = {};
      if (actionType === 'APPROVE') {
        payload = {
          status: 'APPROVED',
          payoutStatus: markPaidImmediately ? 'PAID' : 'NOT_PAID',
        };
      } else if (actionType === 'REJECT') {
        payload = {
          status: 'REJECTED',
          rejectionReason: rejectionReason.trim(),
        };
      } else if (actionType === 'PAYOUT') {
        payload = {
          status: 'APPROVED',
          payoutStatus: 'PAID',
        };
      }

      const updated = await reimbursementService.updateClaimStatus(
        apiUrl,
        token,
        claim.id,
        payload
      );

      hapticFeedback.success();
      onSuccess(updated || { ...claim, ...payload });
      closeWithAnimation();
    } catch (err: any) {
      hapticFeedback.error();
      Alert.alert('Update Failed', err.message || 'Unable to update claim status.');
    } finally {
      setSubmitting(false);
    }
  };

  const getActionConfig = () => {
    switch (actionType) {
      case 'APPROVE':
        return {
          title: 'Approve Expense Claim',
          icon: 'check-circle',
          iconColor: '#10b981',
          iconBg: isDark ? 'rgba(16, 185, 129, 0.15)' : '#ecfdf5',
          confirmText: 'Confirm Approval',
          confirmBg: '#10b981',
          subtitle: `Approve reimbursement claim for ${employeeName}?`,
        };
      case 'REJECT':
        return {
          title: 'Reject Expense Claim',
          icon: 'x-circle',
          iconColor: '#ef4444',
          iconBg: isDark ? 'rgba(239, 68, 68, 0.15)' : '#fef2f2',
          confirmText: 'Confirm Rejection',
          confirmBg: '#ef4444',
          subtitle: `Decline reimbursement claim for ${employeeName}.`,
        };
      case 'PAYOUT':
        return {
          title: 'Disburse Reimbursement',
          icon: 'credit-card',
          iconColor: '#3b82f6',
          iconBg: isDark ? 'rgba(59, 130, 246, 0.15)' : '#eff6ff',
          confirmText: 'Mark as Paid',
          confirmBg: '#3b82f6',
          subtitle: `Record payment settlement for ${employeeName}.`,
        };
    }
  };

  const actionConfig = getActionConfig();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={closeWithAnimation}
    >
      <View style={styles.overlay}>
        <TouchableOpacity
          style={styles.backdrop}
          activeOpacity={1}
          onPress={handleBackdropPress}
        />

        <Animated.View
          style={[
            styles.sheet,
            {
              transform: [{ translateY }],
              backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
            },
          ]}
          {...panResponder.panHandlers}
        >
          {/* Drag Handle */}
          <View style={styles.dragHandleContainer}>
            <View
              style={[
                styles.dragHandle,
                { backgroundColor: isDark ? '#404040' : '#cbd5e1' },
              ]}
            />
          </View>

          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View
                style={[
                  styles.iconWrap,
                  { backgroundColor: actionConfig.iconBg },
                ]}
              >
                <Feather
                  name={actionConfig.icon as any}
                  size={20}
                  color={actionConfig.iconColor}
                />
              </View>
              <View>
                <Text
                  style={[
                    styles.sheetTitle,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  {actionConfig.title}
                </Text>
                <Text
                  style={[
                    styles.sheetSubtitle,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                  numberOfLines={1}
                >
                  {actionConfig.subtitle}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={closeWithAnimation}
              style={[
                styles.closeBtn,
                { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
              ]}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Feather
                name="x"
                size={16}
                color={isDark ? '#a3a3a3' : '#64748b'}
              />
            </TouchableOpacity>
          </View>

          {/* Claim Summary Box */}
          <View
            style={[
              styles.summaryBox,
              {
                backgroundColor: isDark ? '#141414' : '#f8fafc',
                borderColor: isDark ? '#262626' : '#e2e8f0',
              },
            ]}
          >
            <View style={styles.summaryRow}>
              <Text style={[styles.summaryLabel, { color: isDark ? '#737373' : '#64748b' }]}>
                Employee:
              </Text>
              <Text style={[styles.summaryVal, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                {employeeName}
              </Text>
            </View>

            <View style={styles.summaryRow}>
              <Text style={[styles.summaryLabel, { color: isDark ? '#737373' : '#64748b' }]}>
                Amount:
              </Text>
              <Text style={[styles.summaryAmountVal, { color: actionConfig.iconColor }]}>
                {formattedAmount}
              </Text>
            </View>

            {claim.description ? (
              <View style={[styles.summaryRow, { alignItems: 'flex-start', marginTop: 4 }]}>
                <Text style={[styles.summaryLabel, { color: isDark ? '#737373' : '#64748b' }]}>
                  Description:
                </Text>
                <Text
                  style={[styles.summaryVal, { color: isDark ? '#a3a3a3' : '#475569', flex: 1, textAlign: 'right' }]}
                  numberOfLines={2}
                >
                  {claim.description}
                </Text>
              </View>
            ) : null}
          </View>

          {/* Conditional Input Section */}
          {actionType === 'REJECT' && (
            <View style={styles.inputSection}>
              <Text
                style={[
                  styles.inputLabel,
                  { color: isDark ? '#e5e5e5' : '#1e293b' },
                ]}
              >
                Rejection Reason <Text style={{ color: '#ef4444' }}>*</Text>
              </Text>
              <TextInput
                style={[
                  styles.textArea,
                  {
                    backgroundColor: isDark ? '#141414' : '#ffffff',
                    borderColor: isDark ? '#333333' : '#cbd5e1',
                    color: isDark ? '#ffffff' : '#0f172a',
                  },
                ]}
                placeholder="Explain why this expense claim is being declined..."
                placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                multiline
                numberOfLines={3}
                value={rejectionReason}
                onChangeText={setRejectionReason}
                textAlignVertical="top"
              />
            </View>
          )}

          {actionType === 'APPROVE' && (
            <TouchableOpacity
              style={[
                styles.checkboxRow,
                {
                  backgroundColor: isDark ? '#141414' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
              onPress={() => setMarkPaidImmediately(!markPaidImmediately)}
              activeOpacity={0.75}
            >
              <View
                style={[
                  styles.checkboxBox,
                  markPaidImmediately && {
                    backgroundColor: '#10b981',
                    borderColor: '#10b981',
                  },
                  { borderColor: isDark ? '#404040' : '#cbd5e1' },
                ]}
              >
                {markPaidImmediately && <Feather name="check" size={12} color="#ffffff" />}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.checkboxTitle, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                  Mark Payment Disbursed Immediately
                </Text>
                <Text style={[styles.checkboxDesc, { color: isDark ? '#737373' : '#64748b' }]}>
                  Sets payout status to PAID directly on approval
                </Text>
              </View>
            </TouchableOpacity>
          )}

          {/* Action Button Row */}
          <View style={styles.actionRow}>
            <TouchableOpacity
              style={[
                styles.cancelBtn,
                { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
              ]}
              onPress={closeWithAnimation}
              disabled={submitting}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.cancelBtnText,
                  { color: isDark ? '#d4d4d4' : '#475569' },
                ]}
              >
                Cancel
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.confirmBtn,
                { backgroundColor: actionConfig.confirmBg },
                submitting && { opacity: 0.7 },
              ]}
              onPress={handleSubmit}
              disabled={submitting}
              activeOpacity={0.85}
            >
              {submitting ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Text style={styles.confirmBtnText}>{actionConfig.confirmText}</Text>
              )}
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingBottom: Platform.OS === 'ios' ? 36 : 24,
    maxHeight: '90%',
  },
  dragHandleContainer: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  dragHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetTitle: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  sheetSubtitle: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryBox: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    marginBottom: 16,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 3,
  },
  summaryLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  summaryVal: {
    fontSize: 13,
    fontWeight: '700',
  },
  summaryAmountVal: {
    fontSize: 15,
    fontWeight: '800',
  },
  inputSection: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 12.5,
    fontWeight: '700',
    marginBottom: 6,
  },
  textArea: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    fontSize: 13,
    minHeight: 80,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    marginBottom: 16,
  },
  checkboxBox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  checkboxDesc: {
    fontSize: 11,
    marginTop: 1,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 6,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  confirmBtn: {
    flex: 2,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmBtnText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#ffffff',
  },
});
