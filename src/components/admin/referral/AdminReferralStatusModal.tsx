// Breadcrumb: bas_mobile/src/components/admin/referral/AdminReferralStatusModal.tsx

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
  ReferralCandidate,
  ReferralStatus,
  referralService,
} from '../../staff/referral/referralService';

export interface AdminReferralStatusModalProps {
  visible: boolean;
  referral: ReferralCandidate | null;
  onClose: () => void;
  apiUrl: string;
  token: string | null;
  onStatusUpdated: (updatedReferral: ReferralCandidate) => void;
}

const STATUS_OPTIONS: { status: ReferralStatus; label: string; desc: string }[] = [
  { status: 'REFERRED', label: 'Referred', desc: 'Initial candidate referral submission' },
  { status: 'SHORTLISTED', label: 'Shortlisted', desc: 'Profile screened & approved for evaluation' },
  { status: 'INTERVIEWED', label: 'Interviewed', desc: 'Technical & HR interviews completed' },
  { status: 'OFFERED', label: 'Offered', desc: 'Official appointment letter released' },
  { status: 'JOINED', label: 'Joined', desc: 'Onboarded & employee reward eligible' },
  { status: 'REJECTED', label: 'Rejected', desc: 'Profile not meeting current role criteria' },
  { status: 'WITHDRAWN', label: 'Withdrawn', desc: 'Candidate opted out or unavailable' },
];

export const AdminReferralStatusModal: React.FC<AdminReferralStatusModalProps> = ({
  visible,
  referral,
  onClose,
  apiUrl,
  token,
  onStatusUpdated,
}) => {
  const { isDark } = useTheme();

  const [selectedStatus, setSelectedStatus] = useState<ReferralStatus>('REFERRED');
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
    if (referral) {
      setSelectedStatus(referral.currentStatus || 'REFERRED');
      setAdminNotes(referral.notes || '');
    }
  }, [referral]);

  if (!referral) return null;

  const currentTheme = referralService.getStatusTheme(referral.currentStatus);

  const handleSubmit = async () => {
    if (!apiUrl || !token || !referral) return;

    setSubmitting(true);
    try {
      const res = await referralService.updateReferralStatus(
        apiUrl,
        token,
        referral.id,
        selectedStatus,
        adminNotes.trim()
      );

      const updated = res.data || {
        ...referral,
        currentStatus: selectedStatus,
        notes: adminNotes.trim(),
      };

      onStatusUpdated(updated);
      closeWithAnimation();

      if (Platform.OS === 'web') {
        window.alert(`Referral status updated to ${selectedStatus}.`);
      } else {
        Alert.alert('Status Updated', `Candidate is now marked as ${selectedStatus}.`);
      }
    } catch (err: any) {
      Alert.alert('Update Failed', err.message || 'Could not update status.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={closeWithAnimation}
    >
      <View style={styles.backdrop}>
        <TouchableOpacity
          style={styles.dismissOverlay}
          activeOpacity={1}
          onPress={handleBackdropPress}
        />

        <Animated.View
          style={[
            styles.sheet,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              transform: [{ translateY }],
            },
          ]}
          {...panResponder.panHandlers}
        >
          {/* Drag Handle */}
          <View style={styles.grabberWrapper}>
            <View
              style={[
                styles.grabber,
                { backgroundColor: isDark ? '#404040' : '#cbd5e1' },
              ]}
            />
          </View>

          {/* Modal Header */}
          <View
            style={[
              styles.headerRow,
              { borderBottomColor: isDark ? '#262626' : '#e2e8f0' },
            ]}
          >
            <View style={{ flex: 1 }}>
              <Text
                style={[
                  styles.headerTitle,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                Update Pipeline Status
              </Text>
              <Text
                style={[
                  styles.headerSub,
                  { color: isDark ? '#8c8c8c' : '#64748b' },
                ]}
              >
                Candidate: {referral.fullName}
              </Text>
            </View>
            <TouchableOpacity
              onPress={closeWithAnimation}
              style={[
                styles.closeBtn,
                { backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9' },
              ]}
            >
              <Feather
                name="x"
                size={18}
                color={isDark ? '#d4d4d4' : '#64748b'}
              />
            </TouchableOpacity>
          </View>

          <ScrollView
            ref={scrollViewRef}
            style={styles.scrollBody}
            contentContainerStyle={{ paddingBottom: 220 }}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
          >
            {/* Status Options List */}
            <Text
              style={[
                styles.sectionLabel,
                { color: isDark ? '#8c8c8c' : '#64748b' },
              ]}
            >
              SELECT PIPELINE STAGE
            </Text>

            <View style={styles.optionsList}>
              {STATUS_OPTIONS.map((opt) => {
                const isSelected = selectedStatus === opt.status;
                const optTheme = referralService.getStatusTheme(opt.status);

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
                    onPress={() => setSelectedStatus(opt.status)}
                    activeOpacity={0.7}
                  >
                    <View style={styles.optionLeft}>
                      <View
                        style={[
                          styles.statusBadge,
                          {
                            backgroundColor: optTheme.bg,
                            borderColor: optTheme.border,
                          },
                        ]}
                      >
                        <Feather
                          name={optTheme.icon as any}
                          size={11}
                          color={optTheme.color}
                          style={{ marginRight: 4 }}
                        />
                        <Text
                          style={[
                            styles.statusBadgeText,
                            { color: optTheme.color },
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

            {/* Admin Notes */}
            <Text
              style={[
                styles.sectionLabel,
                {
                  color: isDark ? '#8c8c8c' : '#64748b',
                  marginTop: 14,
                },
              ]}
            >
              ADMIN REMARKS & EVALUATION NOTES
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
              placeholder="e.g. Cleared round 1 technical interview, strong skills..."
              placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
              value={adminNotes}
              onChangeText={setAdminNotes}
              onFocus={() => {
                setTimeout(() => {
                  scrollViewRef.current?.scrollToEnd({ animated: true });
                }, 120);
              }}
            />

            {/* Save Button */}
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
                  <Text style={styles.submitBtnText}>Update Pipeline Status</Text>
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
  dismissOverlay: {
    flex: 1,
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '88%',
    paddingBottom: Platform.OS === 'ios' ? 24 : 12,
  },
  grabberWrapper: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  grabber: {
    width: 36,
    height: 4,
    borderRadius: 2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  headerSub: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollBody: {
    paddingHorizontal: 20,
    paddingTop: 14,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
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
    marginRight: 12,
  },
  statusBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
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
    minHeight: 80,
    textAlignVertical: 'top',
    marginBottom: 16,
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 14,
    shadowColor: Brand.orange,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },
  submitBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '800',
  },
});
