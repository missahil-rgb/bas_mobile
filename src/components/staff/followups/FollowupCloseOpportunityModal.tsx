// Breadcrumb: bas_mobile/src/components/staff/followups/FollowupCloseOpportunityModal.tsx

import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Platform,
  Animated,
  Alert,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import {
  CrmOpportunity,
  CrmLostReason,
  FALLBACK_LOST_REASONS,
} from '../../../services/crmOpportunityService';

interface FollowupCloseOpportunityModalProps {
  visible: boolean;
  onClose: () => void;
  opportunity: CrmOpportunity | null;
  lostReasons: CrmLostReason[];
  onSubmit: (payload: {
    status: 'WON' | 'LOST';
    lostReasonId?: string;
    remarks?: string;
  }) => Promise<void>;
}

export const FollowupCloseOpportunityModal: React.FC<FollowupCloseOpportunityModalProps> = ({
  visible,
  onClose,
  opportunity,
  lostReasons,
  onSubmit,
}) => {
  const { isDark } = useTheme();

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

  const [status, setStatus] = useState<'WON' | 'LOST'>('WON');
  const [lostReasonId, setLostReasonId] = useState('');
  const [remarks, setRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showReasonPicker, setShowReasonPicker] = useState(false);

  const effectiveLostReasons =
    lostReasons.length > 0 ? lostReasons : FALLBACK_LOST_REASONS;

  useEffect(() => {
    if (visible) {
      setStatus('WON');
      setLostReasonId('');
      setRemarks('');
      setShowReasonPicker(false);
    }
  }, [visible]);

  if (!opportunity) return null;

  const selectedReasonObj = effectiveLostReasons.find(
    (r) => r.id === lostReasonId
  );

  const handleSubmit = async () => {
    if (status === 'LOST' && !lostReasonId) {
      Alert.alert('Required Field', 'Please select a reason for the lost deal.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        status,
        lostReasonId: status === 'LOST' ? lostReasonId : undefined,
        remarks: remarks.trim() || undefined,
      });
      closeWithAnimation();
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to close opportunity.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="none"
      transparent
      onRequestClose={closeWithAnimation}
    >
      <View style={styles.overlay}>
        <TouchableOpacity
          style={styles.dismissArea}
          activeOpacity={1}
          onPress={handleBackdropPress}
        />

        <Animated.View
          style={[
            styles.sheet,
            {
              backgroundColor: isDark ? '#141419' : '#ffffff',
              borderColor: isDark ? '#262633' : '#e2e8f0',
              transform: [{ translateY }],
            },
          ]}
          {...panResponder.panHandlers}
        >
          {/* Top Sheet Handle */}
          <View
            style={[
              styles.handle,
              { backgroundColor: isDark ? '#333333' : '#cbd5e1' },
            ]}
          />

          {/* Header Row (matches Screenshot 3) */}
          <View
            style={[
              styles.headerRow,
              { borderBottomColor: isDark ? '#262633' : '#f1f5f9' },
            ]}
          >
            <View style={{ flex: 1 }}>
              <Text
                style={[
                  styles.headerTitle,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                Close Opportunity
              </Text>
              <Text
                style={[
                  styles.headerSubtitle,
                  { color: isDark ? '#94a3b8' : '#64748b' },
                ]}
                numberOfLines={1}
              >
                {opportunity.title}
              </Text>
            </View>

            <TouchableOpacity
              onPress={closeWithAnimation}
              style={[
                styles.closeBtn,
                { backgroundColor: isDark ? '#22222b' : '#f1f5f9' },
              ]}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather
                name="x"
                size={16}
                color={isDark ? '#a1a1aa' : '#64748b'}
              />
            </TouchableOpacity>
          </View>

          {/* Body Content */}
          <ScrollView
            showsVerticalScrollIndicator={false}
            style={styles.body}
            contentContainerStyle={styles.bodyContent}
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
          >
            {/* Status Toggle: Closed Won vs Closed Lost Cards */}
            <View style={styles.statusCardsRow}>
              {/* Closed Won Card */}
              <TouchableOpacity
                style={[
                  styles.statusCard,
                  status === 'WON'
                    ? {
                        backgroundColor: isDark
                          ? 'rgba(16, 185, 129, 0.15)'
                          : '#ecfdf5',
                        borderColor: '#10b981',
                        borderWidth: 2,
                      }
                    : {
                        backgroundColor: isDark ? '#1c1c24' : '#f8fafc',
                        borderColor: isDark ? '#2c2c3d' : '#e2e8f0',
                        borderWidth: 1,
                      },
                ]}
                onPress={() => setStatus('WON')}
                activeOpacity={0.8}
              >
                <Feather
                  name="check-circle"
                  size={26}
                  color={status === 'WON' ? '#10b981' : isDark ? '#71717a' : '#94a3b8'}
                />
                <Text
                  style={[
                    styles.statusCardText,
                    {
                      color:
                        status === 'WON'
                          ? '#10b981'
                          : isDark
                          ? '#a1a1aa'
                          : '#64748b',
                    },
                  ]}
                >
                  Closed Won
                </Text>
              </TouchableOpacity>

              {/* Closed Lost Card */}
              <TouchableOpacity
                style={[
                  styles.statusCard,
                  status === 'LOST'
                    ? {
                        backgroundColor: isDark
                          ? 'rgba(239, 68, 68, 0.15)'
                          : '#fef2f2',
                        borderColor: '#ef4444',
                        borderWidth: 2,
                      }
                    : {
                        backgroundColor: isDark ? '#1c1c24' : '#f8fafc',
                        borderColor: isDark ? '#2c2c3d' : '#e2e8f0',
                        borderWidth: 1,
                      },
                ]}
                onPress={() => setStatus('LOST')}
                activeOpacity={0.8}
              >
                <Feather
                  name="x-circle"
                  size={26}
                  color={status === 'LOST' ? '#ef4444' : isDark ? '#71717a' : '#94a3b8'}
                />
                <Text
                  style={[
                    styles.statusCardText,
                    {
                      color:
                        status === 'LOST'
                          ? '#ef4444'
                          : isDark
                          ? '#a1a1aa'
                          : '#64748b',
                    },
                  ]}
                >
                  Closed Lost
                </Text>
              </TouchableOpacity>
            </View>

            {/* Conditional Lost Reason */}
            {status === 'LOST' && (
              <View style={styles.formGroup}>
                <Text
                  style={[
                    styles.label,
                    { color: isDark ? '#a1a1aa' : '#475569' },
                  ]}
                >
                  REASON FOR LOSS *
                </Text>
                <TouchableOpacity
                  style={[
                    styles.dropdownBox,
                    {
                      backgroundColor: isDark ? '#1c1c24' : '#f8fafc',
                      borderColor: lostReasonId
                        ? '#ef4444'
                        : isDark
                        ? '#2c2c3d'
                        : '#e2e8f0',
                    },
                  ]}
                  onPress={() => setShowReasonPicker(true)}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.dropdownText,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                    numberOfLines={1}
                  >
                    {selectedReasonObj
                      ? selectedReasonObj.name
                      : '-- Select a Reason --'}
                  </Text>
                  <Feather
                    name="chevron-down"
                    size={14}
                    color={isDark ? '#71717a' : '#94a3b8'}
                  />
                </TouchableOpacity>
              </View>
            )}

            {/* Closing Remarks (Optional) */}
            <View style={styles.formGroup}>
              <Text
                style={[
                  styles.label,
                  { color: isDark ? '#a1a1aa' : '#475569' },
                ]}
              >
                CLOSING REMARKS (OPTIONAL)
              </Text>
              <TextInput
                style={[
                  styles.textArea,
                  {
                    backgroundColor: isDark ? '#1c1c24' : '#f8fafc',
                    borderColor: isDark ? '#2c2c3d' : '#e2e8f0',
                    color: isDark ? '#ffffff' : '#0f172a',
                  },
                ]}
                placeholder="Add any final notes here..."
                placeholderTextColor={isDark ? '#52525b' : '#94a3b8'}
                multiline
                numberOfLines={3}
                value={remarks}
                onChangeText={setRemarks}
              />
            </View>

            {/* Bottom Submit Button */}
            <View style={styles.submitWrap}>
              <TouchableOpacity
                style={[
                  styles.submitBtn,
                  {
                    backgroundColor: status === 'WON' ? '#059669' : '#dc2626',
                    opacity: submitting ? 0.6 : 1,
                  },
                ]}
                onPress={handleSubmit}
                disabled={submitting}
                activeOpacity={0.8}
              >
                <Text style={styles.submitBtnText}>
                  {submitting
                    ? 'Saving...'
                    : status === 'WON'
                    ? 'Mark as WON'
                    : 'Mark as LOST'}
                </Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </Animated.View>

        {/* Reason Picker Modal */}
        {showReasonPicker && (
          <Modal
            visible={showReasonPicker}
            transparent
            animationType="fade"
            onRequestClose={() => setShowReasonPicker(false)}
          >
            <TouchableOpacity
              style={styles.pickerOverlay}
              activeOpacity={1}
              onPress={() => setShowReasonPicker(false)}
            >
              <View
                style={[
                  styles.pickerCard,
                  {
                    backgroundColor: isDark ? '#18181f' : '#ffffff',
                    borderColor: isDark ? '#2c2c3d' : '#e2e8f0',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.pickerHeaderTitle,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  Select Reason for Loss
                </Text>
                <ScrollView style={{ maxHeight: 260 }}>
                  {effectiveLostReasons.map((r) => (
                    <TouchableOpacity
                      key={r.id}
                      style={[
                        styles.pickerItem,
                        lostReasonId === r.id && {
                          backgroundColor: isDark
                            ? 'rgba(239, 68, 68, 0.15)'
                            : '#fef2f2',
                        },
                      ]}
                      onPress={() => {
                        setLostReasonId(r.id);
                        setShowReasonPicker(false);
                      }}
                    >
                      <Text
                        style={[
                          styles.pickerItemText,
                          {
                            color:
                              lostReasonId === r.id
                                ? '#ef4444'
                                : isDark
                                ? '#d4d4d8'
                                : '#334155',
                            fontWeight: lostReasonId === r.id ? '800' : '500',
                          },
                        ]}
                      >
                        {r.name}
                      </Text>
                      {lostReasonId === r.id && (
                        <Feather name="check" size={14} color="#ef4444" />
                      )}
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            </TouchableOpacity>
          </Modal>
        )}
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  dismissArea: {
    flex: 1,
  },
  sheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
    borderBottomWidth: 0,
    maxHeight: '90%',
    paddingBottom: Platform.OS === 'ios' ? 24 : 14,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: 8,
    marginBottom: 4,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  headerSubtitle: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flexShrink: 1,
  },
  bodyContent: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    gap: 16,
  },
  statusCardsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  statusCard: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    borderRadius: 14,
    gap: 8,
  },
  statusCardText: {
    fontSize: 13,
    fontWeight: '800',
  },
  formGroup: {
    gap: 6,
  },
  label: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  dropdownBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
  },
  dropdownText: {
    fontSize: 12.5,
    fontWeight: '600',
    flex: 1,
  },
  textArea: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 12,
    fontSize: 12.5,
    textAlignVertical: 'top',
    minHeight: 75,
  },
  submitWrap: {
    paddingTop: 6,
  },
  submitBtn: {
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  submitBtnText: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '800',
  },
  pickerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  pickerCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 5,
  },
  pickerHeaderTitle: {
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 10,
  },
  pickerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    marginBottom: 2,
  },
  pickerItemText: {
    fontSize: 12.5,
  },
});
