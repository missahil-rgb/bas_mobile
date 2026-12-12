// Breadcrumb: bas_mobile/src/components/admin/reimbursement/AdminReimbursementStatusModal.tsx

import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Alert,
  Platform,
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import {
  ReimbursementClaim,
  reimbursementService,
  CATEGORY_LABELS,
} from '../../staff/reimbursement/reimbursementService';
import { hapticFeedback } from '../../../utils/haptics';

export interface AdminReimbursementStatusModalProps {
  visible: boolean;
  claim: ReimbursementClaim | null;
  onClose: () => void;
  apiUrl: string;
  token: string | null;
  onStatusUpdated: (updatedClaim: ReimbursementClaim) => void;
}

const STATUS_OPTIONS: { status: string; label: string; desc: string; icon: string; color: string; bg: string }[] = [
  {
    status: 'APPROVED',
    label: 'Approved',
    desc: 'Expense verified & approved for reimbursement',
    icon: 'check-circle',
    color: '#10b981',
    bg: 'rgba(16, 185, 129, 0.12)',
  },
  {
    status: 'PENDING',
    label: 'In Review',
    desc: 'Pending management & finance audit',
    icon: 'clock',
    color: '#f59e0b',
    bg: 'rgba(245, 158, 11, 0.12)',
  },
  {
    status: 'REJECTED',
    label: 'Rejected',
    desc: 'Claim declined / disallowed under policy',
    icon: 'x-circle',
    color: '#ef4444',
    bg: 'rgba(239, 68, 68, 0.12)',
  },
];

export const AdminReimbursementStatusModal: React.FC<AdminReimbursementStatusModalProps> = ({
  visible,
  claim,
  onClose,
  apiUrl,
  token,
  onStatusUpdated,
}) => {
  const { isDark } = useTheme();

  const [selectedStatus, setSelectedStatus] = useState<string>('APPROVED');
  const [adminNotes, setAdminNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const scrollViewRef = React.useRef<any>(null);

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

  useEffect(() => {
    if (claim) {
      const curStatus = (claim.status || 'PENDING').toUpperCase();
      setSelectedStatus(curStatus);
      setAdminNotes(claim.rejectionReason || '');
    }
  }, [claim, visible]);

  if (!claim) return null;

  const employeeName = claim.employee
    ? `${claim.employee.firstName || ''} ${claim.employee.lastName || ''}`.trim()
    : 'Staff Member';
  const categoryLabel = CATEGORY_LABELS[claim.category] || claim.category || 'General';

  const handleSubmit = async () => {
    if (!apiUrl || !token || !claim) return;

    if (selectedStatus === 'REJECTED' && !adminNotes.trim()) {
      hapticFeedback.error();
      Alert.alert('Reason Required', 'Please provide a rejection reason for this claim.');
      return;
    }

    setSubmitting(true);
    try {
      let payload: any = {};
      if (selectedStatus === 'APPROVED') {
        payload = { status: 'APPROVED' };
      } else if (selectedStatus === 'REJECTED') {
        payload = { status: 'REJECTED', rejectionReason: adminNotes.trim() };
      } else {
        payload = { status: 'PENDING' };
      }

      const res = await reimbursementService.updateClaimStatus(
        apiUrl,
        token,
        claim.id,
        payload
      );

      const updated = res.data || {
        ...claim,
        ...payload,
      };

      hapticFeedback.success();
      onStatusUpdated(updated);
      closeWithAnimation();
    } catch (err: any) {
      hapticFeedback.error();
      Alert.alert('Update Failed', err?.message || 'Could not update claim status.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={closeWithAnimation}
    >
      <View style={styles.backdrop}>
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={handleBackdropPress}
        />
        <Animated.View
          style={[
            styles.sheetContainer,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              transform: [{ translateY }],
            },
          ]}
          {...panResponder.panHandlers}
        >
          {/* Sheet Handle */}
          <View style={styles.handleContainer}>
            <View
              style={[
                styles.handle,
                { backgroundColor: isDark ? '#333333' : '#cbd5e1' },
              ]}
            />
          </View>

          {/* Modal Header */}
          <View
            style={[
              styles.navRow,
              { borderBottomColor: isDark ? '#262626' : '#f1f5f9' },
            ]}
          >
            <View>
              <Text
                style={[
                  styles.navTitle,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                Update Claim Status
              </Text>
              <Text
                style={[
                  styles.navSubtitle,
                  { color: isDark ? '#737373' : '#64748b' },
                ]}
              >
                {employeeName} • {reimbursementService.formatInr(claim.amount)}
              </Text>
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
                size={18}
                color={isDark ? '#d4d4d4' : '#475569'}
              />
            </TouchableOpacity>
          </View>

          <ScrollView
            ref={scrollViewRef}
            style={styles.scrollArea}
            contentContainerStyle={[styles.scrollContent, { paddingBottom: 220 }]}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
          >
            {/* Status Options matching Referral Status Modal */}
            <Text
              style={[
                styles.sectionLabel,
                { color: isDark ? '#8c8c8c' : '#64748b' },
              ]}
            >
              SELECT CLAIM STATUS
            </Text>

            <View style={styles.optionsList}>
              {STATUS_OPTIONS.map((opt) => {
                const isSelected = selectedStatus === opt.status;

                return (
                  <TouchableOpacity
                    key={opt.status}
                    style={[
                      styles.optionCard,
                      {
                        backgroundColor: isSelected
                          ? (isDark ? primaryAlpha(0.12) : Brand.orangeBg)
                          : (isDark ? '#1a1a1a' : '#f8fafc'),
                        borderColor: isSelected
                          ? Brand.orange
                          : (isDark ? '#262626' : '#e2e8f0'),
                      },
                    ]}
                    onPress={() => {
                      hapticFeedback.selection();
                      setSelectedStatus(opt.status);
                    }}
                    activeOpacity={0.7}
                  >
                    <View style={styles.optionLeft}>
                      <View
                        style={[
                          styles.statusBadge,
                          {
                            backgroundColor: opt.bg,
                            borderColor: opt.color,
                          },
                        ]}
                      >
                        <Feather
                          name={opt.icon as any}
                          size={11}
                          color={opt.color}
                          style={{ marginRight: 4 }}
                        />
                        <Text
                          style={[
                            styles.statusBadgeText,
                            { color: opt.color },
                          ]}
                        >
                          {opt.label}
                        </Text>
                      </View>
                      <Text
                        style={[
                          styles.optionDesc,
                          { color: isDark ? '#8c8c8c' : '#64748b' },
                        ]}
                      >
                        {opt.desc}
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.radioCircle,
                        {
                          borderColor: isSelected
                            ? Brand.orange
                            : (isDark ? '#404040' : '#cbd5e1'),
                          backgroundColor: isSelected ? Brand.orange : 'transparent',
                        },
                      ]}
                    >
                      {isSelected ? (
                        <Feather name="check" size={12} color="#ffffff" />
                      ) : null}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Admin Remarks / Reason */}
            <Text
              style={[
                styles.sectionLabel,
                {
                  color: isDark ? '#8c8c8c' : '#64748b',
                  marginTop: 14,
                },
              ]}
            >
              {selectedStatus === 'REJECTED' ? 'REJECTION REASON (REQUIRED)' : 'ADMIN REMARKS & NOTES'}
            </Text>
            <TextInput
              style={[
                styles.notesInput,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                  color: isDark ? '#ffffff' : '#0f172a',
                },
              ]}
              multiline
              numberOfLines={3}
              placeholder={
                selectedStatus === 'REJECTED'
                  ? 'State why this expense claim is rejected...'
                  : 'Add internal payment notes, voucher reference, etc...'
              }
              placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
              value={adminNotes}
              onChangeText={setAdminNotes}
              onFocus={() => {
                setTimeout(() => {
                  scrollViewRef.current?.scrollToEnd({ animated: true });
                }, 120);
              }}
            />

            {/* Submit Button */}
            <TouchableOpacity
              style={[
                styles.submitBtn,
                { backgroundColor: Brand.orange },
              ]}
              onPress={handleSubmit}
              disabled={submitting}
              activeOpacity={0.85}
            >
              {submitting ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <>
                  <Feather
                    name="check-circle"
                    size={16}
                    color="#ffffff"
                    style={{ marginRight: 6 }}
                  />
                  <Text style={styles.submitBtnText}>Update Claim Status</Text>
                </>
              )}
            </TouchableOpacity>

            <View style={{ height: 40 }} />
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
    paddingBottom: Platform.OS === 'ios' ? 24 : 16,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.15,
        shadowRadius: 12,
      },
      android: {
        elevation: 16,
      },
    }),
  },
  handleContainer: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  handle: {
    width: 38,
    height: 4.5,
    borderRadius: 3,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  navTitle: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  navSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollArea: {
    flexShrink: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 16,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  optionsList: {
    gap: 8,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  optionLeft: {
    flex: 1,
    paddingRight: 12,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    marginBottom: 4,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  optionDesc: {
    fontSize: 12,
    lineHeight: 16,
  },
  radioCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notesInput: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    fontSize: 13,
    minHeight: 70,
    textAlignVertical: 'top',
    marginBottom: 18,
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 14,
    shadowColor: Brand.orange,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  submitBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
});
