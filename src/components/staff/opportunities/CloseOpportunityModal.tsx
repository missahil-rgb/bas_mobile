// Breadcrumb: bas_mobile/src/components/staff/opportunities/CloseOpportunityModal.tsx

import React, { useState, useEffect, useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
  Platform,
  Animated,
  FlatList,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import {
  CrmOpportunity,
  CrmLostReason,
  FALLBACK_LOST_REASONS,
} from '../../../services/crmOpportunityService';

interface CloseOpportunityModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (
    id: string,
    payload: { status: 'WON' | 'LOST'; lostReasonId?: string; remarks?: string }
  ) => Promise<void>;
  opportunity: CrmOpportunity | null;
  initialAction?: 'WON' | 'LOST';
  lostReasons: CrmLostReason[];
}

export const CloseOpportunityModal: React.FC<CloseOpportunityModalProps> = ({
  visible,
  onClose,
  onSubmit,
  opportunity,
  initialAction = 'WON',
  lostReasons,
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

  const [status, setStatus] = useState<'WON' | 'LOST'>(initialAction);
  const [lostReasonId, setLostReasonId] = useState('');
  const [remarks, setRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Lost Reason Picker Overlay
  const [showReasonPicker, setShowReasonPicker] = useState(false);
  const [searchReason, setSearchReason] = useState('');

  const effectiveLostReasons =
    lostReasons.length > 0 ? lostReasons : FALLBACK_LOST_REASONS;

  useEffect(() => {
    if (visible) {
      setStatus(initialAction);
      setLostReasonId('');
      setRemarks('');
      setShowReasonPicker(false);
      setSearchReason('');
    }
  }, [visible, initialAction]);

  if (!opportunity) return null;

  const selectedReasonObj = effectiveLostReasons.find((r) => r.id === lostReasonId);

  const filteredReasons = useMemo(() => {
    const q = searchReason.trim().toLowerCase();
    if (!q) return effectiveLostReasons;
    return effectiveLostReasons.filter((r) => r.name.toLowerCase().includes(q));
  }, [effectiveLostReasons, searchReason]);

  const handleSubmit = async () => {
    if (status === 'LOST' && !lostReasonId) {
      Alert.alert('Validation Error', 'Please select a reason for the lost deal.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(opportunity.id, {
        status,
        lostReasonId: status === 'LOST' ? lostReasonId : undefined,
        remarks: remarks.trim() || undefined,
      });
      closeWithAnimation();
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to update deal.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} animationType="none" transparent onRequestClose={closeWithAnimation}>
      <View style={styles.overlay}>
        <TouchableOpacity
          style={styles.dismissArea}
          activeOpacity={1}
          onPress={() => {
            if (showReasonPicker) setShowReasonPicker(false);
            else handleBackdropPress();
          }}
        />

        <Animated.View
          style={[
            styles.sheet,
            {
              backgroundColor: isDark ? '#121212' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
              transform: [{ translateY }],
            },
          ]}
          {...panResponder.panHandlers}
        >
          {/* Top Sheet Handle */}
          <View style={[styles.handle, { backgroundColor: isDark ? '#333333' : '#cbd5e1' }]} />

          {/* Header Row */}
          <View style={[styles.headerRow, { borderBottomColor: isDark ? '#262626' : '#f1f5f9' }]}>
            <View>
              <Text style={[styles.title, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                Close Opportunity
              </Text>
              <Text
                style={[styles.subtitle, { color: isDark ? '#a3a3a3' : '#64748b' }]}
                numberOfLines={1}
              >
                {opportunity.title}
              </Text>
            </View>
            <TouchableOpacity
              onPress={closeWithAnimation}
              style={[styles.closeBtn, { backgroundColor: isDark ? '#1e1e1e' : '#f1f5f9' }]}
            >
              <Feather name="x" size={16} color={isDark ? '#d4d4d4' : '#64748b'} />
            </TouchableOpacity>
          </View>

          {/* Scrollable Form Body */}
          <ScrollView
            showsVerticalScrollIndicator={false}
            style={styles.body}
            contentContainerStyle={styles.bodyContent}
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
          >
            {/* Status Big Toggle Cards */}
            <View style={styles.toggleRow}>
              <TouchableOpacity
                style={[
                  styles.toggleCard,
                  {
                    backgroundColor:
                      status === 'WON'
                        ? isDark
                          ? 'rgba(16, 185, 129, 0.15)'
                          : '#ecfdf5'
                        : isDark
                        ? '#181818'
                        : '#f8fafc',
                    borderColor:
                      status === 'WON'
                        ? '#10b981'
                        : isDark
                        ? '#2e2e2e'
                        : '#e2e8f0',
                  },
                ]}
                onPress={() => setStatus('WON')}
                activeOpacity={0.8}
              >
                <Feather
                  name="check-circle"
                  size={26}
                  color={status === 'WON' ? '#10b981' : isDark ? '#737373' : '#94a3b8'}
                />
                <Text
                  style={[
                    styles.toggleCardText,
                    {
                      color:
                        status === 'WON'
                          ? '#10b981'
                          : isDark
                          ? '#a3a3a3'
                          : '#64748b',
                    },
                  ]}
                >
                  Closed Won
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.toggleCard,
                  {
                    backgroundColor:
                      status === 'LOST'
                        ? isDark
                          ? 'rgba(239, 68, 68, 0.15)'
                          : '#fef2f2'
                        : isDark
                        ? '#181818'
                        : '#f8fafc',
                    borderColor:
                      status === 'LOST'
                        ? '#ef4444'
                        : isDark
                        ? '#2e2e2e'
                        : '#e2e8f0',
                  },
                ]}
                onPress={() => setStatus('LOST')}
                activeOpacity={0.8}
              >
                <Feather
                  name="x-circle"
                  size={26}
                  color={status === 'LOST' ? '#ef4444' : isDark ? '#737373' : '#94a3b8'}
                />
                <Text
                  style={[
                    styles.toggleCardText,
                    {
                      color:
                        status === 'LOST'
                          ? '#ef4444'
                          : isDark
                          ? '#a3a3a3'
                          : '#64748b',
                    },
                  ]}
                >
                  Closed Lost
                </Text>
              </TouchableOpacity>
            </View>

            {/* Lost Reason Selector (Required when LOST) */}
            {status === 'LOST' && (
              <View style={styles.formGroup}>
                <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                  Reason for Loss <Text style={{ color: '#ef4444' }}>*</Text>
                </Text>
                <TouchableOpacity
                  style={[
                    styles.dropdownSelect,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                    },
                  ]}
                  onPress={() => {
                    setSearchReason('');
                    setShowReasonPicker(true);
                  }}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.dropdownSelectText,
                      {
                        color: selectedReasonObj
                          ? isDark
                            ? '#ffffff'
                            : '#0f172a'
                          : isDark
                          ? '#737373'
                          : '#94a3b8',
                      },
                    ]}
                  >
                    {selectedReasonObj?.name || 'Select a reason for loss...'}
                  </Text>
                  <Feather name="chevron-down" size={16} color={isDark ? '#a3a3a3' : '#64748b'} />
                </TouchableOpacity>
              </View>
            )}

            {/* Closing Remarks (Optional) */}
            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                Closing Remarks (Optional)
              </Text>
              <TextInput
                style={[
                  styles.textArea,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                    color: isDark ? '#ffffff' : '#0f172a',
                  },
                ]}
                placeholder="Add any closure notes, debrief or next steps..."
                placeholderTextColor={isDark ? '#64748b' : '#94a3b8'}
                multiline
                numberOfLines={3}
                value={remarks}
                onChangeText={setRemarks}
              />
            </View>
          </ScrollView>

          {/* Action Footer */}
          <View style={[styles.footer, { borderTopColor: isDark ? '#262626' : '#f1f5f9' }]}>
            <TouchableOpacity
              style={[styles.cancelBtn, { borderColor: isDark ? '#333333' : '#cbd5e1' }]}
              onPress={closeWithAnimation}
              disabled={submitting}
            >
              <Text style={[styles.cancelBtnText, { color: isDark ? '#d4d4d4' : '#475569' }]}>
                Cancel
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.submitBtn,
                {
                  backgroundColor: status === 'WON' ? '#10b981' : '#ef4444',
                },
              ]}
              onPress={handleSubmit}
              disabled={submitting}
              activeOpacity={0.8}
            >
              {submitting ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Text style={styles.submitBtnText}>
                  Mark as {status === 'WON' ? 'Closed Won' : 'Closed Lost'}
                </Text>
              )}
            </TouchableOpacity>
          </View>

          {/* Lost Reason Picker Overlay */}
          {showReasonPicker && (
            <View
              style={[
                styles.pickerContainer,
                { backgroundColor: isDark ? '#121212' : '#ffffff' },
              ]}
            >
              <View
                style={[
                  styles.pickerHeader,
                  { borderBottomColor: isDark ? '#262626' : '#f1f5f9' },
                ]}
              >
                <TouchableOpacity
                  onPress={() => setShowReasonPicker(false)}
                  style={styles.pickerBackBtn}
                >
                  <Feather name="arrow-left" size={20} color={isDark ? '#ffffff' : '#0f172a'} />
                </TouchableOpacity>

                <View style={{ flex: 1, marginLeft: 8 }}>
                  <Text
                    style={[
                      styles.pickerHeaderTitle,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    Select Reason for Loss
                  </Text>
                </View>

                <TouchableOpacity
                  onPress={() => setShowReasonPicker(false)}
                  style={[
                    styles.closeBtn,
                    { backgroundColor: isDark ? '#1e1e1e' : '#f1f5f9' },
                  ]}
                >
                  <Feather name="x" size={16} color={isDark ? '#d4d4d4' : '#64748b'} />
                </TouchableOpacity>
              </View>

              {/* Search Bar */}
              <View
                style={[
                  styles.pickerSearchBar,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                  },
                ]}
              >
                <Feather
                  name="search"
                  size={16}
                  color={isDark ? '#737373' : '#94a3b8'}
                  style={{ marginRight: 8 }}
                />
                <TextInput
                  style={[
                    styles.pickerSearchInput,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                  placeholder="Search reason..."
                  placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                  value={searchReason}
                  onChangeText={setSearchReason}
                  autoFocus
                />
                {searchReason.length > 0 && (
                  <TouchableOpacity onPress={() => setSearchReason('')}>
                    <Feather name="x-circle" size={16} color={isDark ? '#737373' : '#94a3b8'} />
                  </TouchableOpacity>
                )}
              </View>

              <FlatList
                data={filteredReasons}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => {
                  const isSelected = lostReasonId === item.id;
                  return (
                    <TouchableOpacity
                      style={[
                        styles.pickerItemRow,
                        {
                          borderBottomColor: isDark ? '#1f1f1f' : '#f1f5f9',
                          backgroundColor: isSelected
                            ? isDark
                              ? 'rgba(239, 68, 68, 0.15)'
                              : '#fef2f2'
                            : 'transparent',
                        },
                      ]}
                      onPress={() => {
                        setLostReasonId(item.id);
                        setShowReasonPicker(false);
                      }}
                      activeOpacity={0.7}
                    >
                      <Text
                        style={[
                          styles.pickerItemLabel,
                          {
                            color: isSelected ? '#ef4444' : isDark ? '#ffffff' : '#0f172a',
                            fontWeight: isSelected ? '800' : '600',
                          },
                        ]}
                      >
                        {item.name}
                      </Text>
                      {isSelected && <Feather name="check" size={18} color="#ef4444" />}
                    </TouchableOpacity>
                  );
                }}
              />
            </View>
          )}
        </Animated.View>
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
    overflow: 'hidden',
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
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  title: {
    fontSize: 17,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 12,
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
    paddingHorizontal: 20,
  },
  bodyContent: {
    paddingVertical: 14,
    gap: 14,
  },
  toggleRow: {
    flexDirection: 'row',
    gap: 12,
  },
  toggleCard: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 18,
    borderRadius: 14,
    borderWidth: 2,
  },
  toggleCardText: {
    fontSize: 13,
    fontWeight: '800',
  },
  formGroup: {
    gap: 5,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.1,
  },
  dropdownSelect: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
  },
  dropdownSelectText: {
    fontSize: 13,
    fontWeight: '600',
  },
  textArea: {
    minHeight: 70,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
    textAlignVertical: 'top',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  cancelBtn: {
    flex: 1,
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  submitBtn: {
    flex: 2,
    alignItems: 'center',
    justifyContent: 'center',
    height: 42,
    borderRadius: 10,
  },
  submitBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
  },

  /* Picker Overlay */
  pickerContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1000,
    elevation: 20,
    flexDirection: 'column',
  },
  pickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  pickerBackBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerHeaderTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  pickerSearchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginVertical: 10,
    paddingHorizontal: 12,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
  },
  pickerSearchInput: {
    flex: 1,
    fontSize: 13,
    height: '100%',
  },
  pickerItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  pickerItemLabel: {
    fontSize: 13.5,
  },
});

