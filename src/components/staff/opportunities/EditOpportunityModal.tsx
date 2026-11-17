// Breadcrumb: bas_mobile/src/components/staff/opportunities/EditOpportunityModal.tsx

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
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import {
  CrmOpportunity,
  CrmStage,
  CrmPipeline,
  CLIENT_TYPE_OPTIONS,
  FALLBACK_PIPELINE_STAGES,
} from '../../../services/crmOpportunityService';

export interface EditOpportunityModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (payload: Partial<CrmOpportunity>) => Promise<void>;
  opportunity: CrmOpportunity | null;
  stages: CrmStage[];
  pipelines: CrmPipeline[];
}

type PickerType = 'stage' | 'clientType' | null;

interface PickerItem {
  label: string;
  value: string;
  extra?: string;
}

export const EditOpportunityModal: React.FC<EditOpportunityModalProps> = ({
  visible,
  onClose,
  onSubmit,
  opportunity,
  stages,
  pipelines,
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

  // Form Fields State
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [expectedCloseDate, setExpectedCloseDate] = useState('');
  const [stageId, setStageId] = useState('');
  const [clientType, setClientType] = useState('NBD');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Searchable Picker State
  const [activePicker, setActivePicker] = useState<PickerType>(null);
  const [pickerSearch, setPickerSearch] = useState('');

  const effectiveStages = stages.length > 0 ? stages : FALLBACK_PIPELINE_STAGES;

  // Initialize form values from opportunity
  useEffect(() => {
    if (visible && opportunity) {
      setActivePicker(null);
      setPickerSearch('');

      setTitle(opportunity.title || '');
      setAmount(opportunity.amount ? String(opportunity.amount) : '');
      setExpectedCloseDate(
        opportunity.expectedCloseDate
          ? opportunity.expectedCloseDate.split('T')[0]
          : ''
      );
      setStageId(opportunity.stageId || effectiveStages[0]?.id || '');
      setClientType(opportunity.clientType || 'NBD');
      setDescription(opportunity.description || '');
    }
  }, [visible, opportunity, effectiveStages]);

  if (!opportunity) return null;

  const selectedStage = effectiveStages.find((s) => s.id === stageId) || effectiveStages[0];
  const selectedClientTypeObj =
    CLIENT_TYPE_OPTIONS.find((t) => t.value === clientType) || CLIENT_TYPE_OPTIONS[0];

  // Pickers Options
  const stageOptions: PickerItem[] = useMemo(() => {
    return effectiveStages.map((s) => ({
      label: s.name,
      value: s.id,
      extra: s.orderIndex ? `Stage #${s.orderIndex}` : undefined,
    }));
  }, [effectiveStages]);

  const clientTypePickerOptions: PickerItem[] = useMemo(() => {
    return CLIENT_TYPE_OPTIONS.map((c) => ({
      label: c.label,
      value: c.value,
      extra: c.value,
    }));
  }, []);

  const filteredPickerItems = useMemo<PickerItem[]>(() => {
    const q = pickerSearch.trim().toLowerCase();
    const sourceList = activePicker === 'stage' ? stageOptions : clientTypePickerOptions;
    if (!q) return sourceList;
    return sourceList.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        (item.extra && item.extra.toLowerCase().includes(q))
    );
  }, [activePicker, pickerSearch, stageOptions, clientTypePickerOptions]);

  const handleSelectPickerItem = (item: PickerItem) => {
    if (activePicker === 'stage') {
      setStageId(item.value);
    } else if (activePicker === 'clientType') {
      setClientType(item.value);
    }
    setActivePicker(null);
    setPickerSearch('');
  };

  const handleSave = async () => {
    if (!title.trim()) {
      Alert.alert('Validation Error', 'Please enter a Deal Title.');
      return;
    }

    if (!stageId) {
      Alert.alert('Validation Error', 'Please select a pipeline stage.');
      return;
    }

    setSubmitting(true);
    try {
      const payload: Partial<CrmOpportunity> = {
        title: title.trim(),
        amount: Number(amount) || 0,
        expectedCloseDate: expectedCloseDate ? expectedCloseDate : undefined,
        stageId,
        clientType,
        description: description.trim() || undefined,
      };

      await onSubmit(payload);
      closeWithAnimation();
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Operation failed.');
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
            if (activePicker) setActivePicker(null);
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
                Edit Deal Details
              </Text>
              <Text style={[styles.subtitle, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
                Update deal amount, close date and pipeline stage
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
            {/* Deal Title * */}
            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                Deal Title <Text style={{ color: '#ef4444' }}>*</Text>
              </Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                    color: isDark ? '#ffffff' : '#0f172a',
                  },
                ]}
                placeholder="e.g. Website Redesign for Acme Corp"
                placeholderTextColor={isDark ? '#64748b' : '#94a3b8'}
                value={title}
                onChangeText={setTitle}
              />
            </View>

            {/* Deal Amount & Expected Close Date */}
            <View style={styles.rowTwoCol}>
              <View style={[styles.formGroup, { flex: 1 }]}>
                <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                  Amount (₹)
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                      color: isDark ? '#ffffff' : '#0f172a',
                    },
                  ]}
                  placeholder="0.00"
                  placeholderTextColor={isDark ? '#64748b' : '#94a3b8'}
                  keyboardType="numeric"
                  value={amount}
                  onChangeText={setAmount}
                />
              </View>

              <View style={[styles.formGroup, { flex: 1 }]}>
                <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                  Target Close Date
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                      color: isDark ? '#ffffff' : '#0f172a',
                    },
                  ]}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={isDark ? '#64748b' : '#94a3b8'}
                  value={expectedCloseDate}
                  onChangeText={setExpectedCloseDate}
                />
              </View>
            </View>

            {/* Pipeline Stage * Dropdown */}
            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                Pipeline Stage <Text style={{ color: '#ef4444' }}>*</Text>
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
                  setPickerSearch('');
                  setActivePicker('stage');
                }}
                activeOpacity={0.7}
              >
                <View style={styles.dropdownValueRow}>
                  <Feather name="layers" size={14} color="#6366f1" style={{ marginRight: 8 }} />
                  <Text style={[styles.dropdownSelectText, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                    {selectedStage?.name || 'Select Stage...'}
                  </Text>
                </View>
                <Feather name="chevron-down" size={16} color={isDark ? '#a3a3a3' : '#64748b'} />
              </TouchableOpacity>
            </View>

            {/* Client Type Dropdown */}
            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                Client Type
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
                  setPickerSearch('');
                  setActivePicker('clientType');
                }}
                activeOpacity={0.7}
              >
                <View style={styles.dropdownValueRow}>
                  <Feather name="user-check" size={14} color="#6366f1" style={{ marginRight: 8 }} />
                  <Text style={[styles.dropdownSelectText, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                    {selectedClientTypeObj?.label || 'Select Type...'}
                  </Text>
                </View>
                <Feather name="chevron-down" size={16} color={isDark ? '#a3a3a3' : '#64748b'} />
              </TouchableOpacity>
            </View>

            {/* Deal Description & Requirements */}
            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                Deal Scope & Requirements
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
                placeholder="Enter client background, deal terms, budget details or requirements..."
                placeholderTextColor={isDark ? '#64748b' : '#94a3b8'}
                multiline
                numberOfLines={3}
                value={description}
                onChangeText={setDescription}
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
              style={[styles.submitBtn, { backgroundColor: '#6366f1' }]}
              onPress={handleSave}
              disabled={submitting}
              activeOpacity={0.8}
            >
              {submitting ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <>
                  <Feather name="check" size={15} color="#ffffff" />
                  <Text style={styles.submitBtnText}>Save Changes</Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          {/* Searchable Picker Overlay */}
          {activePicker && (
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
                  onPress={() => {
                    setActivePicker(null);
                    setPickerSearch('');
                  }}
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
                    {activePicker === 'stage' ? 'Select Pipeline Stage' : 'Select Client Type'}
                  </Text>
                  <Text
                    style={[
                      styles.pickerHeaderSubtitle,
                      { color: isDark ? '#a3a3a3' : '#64748b' },
                    ]}
                  >
                    {filteredPickerItems.length} options available
                  </Text>
                </View>

                <TouchableOpacity
                  onPress={() => {
                    setActivePicker(null);
                    setPickerSearch('');
                  }}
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
                  placeholder="Search options..."
                  placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                  value={pickerSearch}
                  onChangeText={setPickerSearch}
                  autoFocus
                />
                {pickerSearch.length > 0 && (
                  <TouchableOpacity onPress={() => setPickerSearch('')}>
                    <Feather name="x-circle" size={16} color={isDark ? '#737373' : '#94a3b8'} />
                  </TouchableOpacity>
                )}
              </View>

              {/* FlatList */}
              <FlatList
                data={filteredPickerItems}
                keyExtractor={(item) => item.value}
                renderItem={({ item }) => {
                  const isSelected =
                    (activePicker === 'stage' && stageId === item.value) ||
                    (activePicker === 'clientType' && clientType === item.value);

                  return (
                    <TouchableOpacity
                      style={[
                        styles.pickerItemRow,
                        {
                          borderBottomColor: isDark ? '#1f1f1f' : '#f1f5f9',
                          backgroundColor: isSelected
                            ? isDark
                              ? 'rgba(99, 102, 241, 0.15)'
                              : '#eef2ff'
                            : 'transparent',
                        },
                      ]}
                      onPress={() => handleSelectPickerItem(item)}
                      activeOpacity={0.7}
                    >
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[
                            styles.pickerItemLabel,
                            {
                              color: isSelected ? '#6366f1' : isDark ? '#ffffff' : '#0f172a',
                              fontWeight: isSelected ? '800' : '600',
                            },
                          ]}
                        >
                          {item.label}
                        </Text>
                        {item.extra && (
                          <Text
                            style={[
                              styles.pickerItemExtra,
                              { color: isDark ? '#737373' : '#94a3b8' },
                            ]}
                          >
                            {item.extra}
                          </Text>
                        )}
                      </View>
                      {isSelected && <Feather name="check" size={18} color="#6366f1" />}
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
    gap: 12,
  },
  formGroup: {
    gap: 5,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.1,
  },
  input: {
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 13,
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
  rowTwoCol: {
    flexDirection: 'row',
    gap: 10,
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
  dropdownValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 6,
  },
  dropdownSelectText: {
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 42,
    borderRadius: 10,
  },
  submitBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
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
  pickerHeaderSubtitle: {
    fontSize: 11,
    marginTop: 1,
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
  pickerItemExtra: {
    fontSize: 11,
    marginTop: 2,
  },
});

