// Breadcrumb: bas_mobile/src/components/staff/followups/ScheduleFollowupModal.tsx

import React, { useState, useEffect, useMemo } from 'react';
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
  FlatList,
  Alert,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { Calendar } from '../../common/Calendar';
import { TargetOption } from '../../../services/crmFollowupService';

interface ScheduleFollowupModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (payload: {
    leadId?: string;
    opportunityId?: string;
    assignedEmployeeId: string;
    dueAt: string;
    remarks?: string;
  }) => Promise<void>;
  leads: TargetOption[];
  opportunities: TargetOption[];
  currentEmployeeId: string;
}

export const ScheduleFollowupModal: React.FC<ScheduleFollowupModalProps> = ({
  visible,
  onClose,
  onSubmit,
  leads,
  opportunities,
  currentEmployeeId,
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

  const [targetType, setTargetType] = useState<'LEAD' | 'OPPORTUNITY'>('LEAD');
  const [selectedTargetId, setSelectedTargetId] = useState('');
  const [dueDateStr, setDueDateStr] = useState('');
  const [dueTimeStr, setDueTimeStr] = useState('11:00');
  const [remarks, setRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Searchable Target Picker
  const [showTargetPicker, setShowTargetPicker] = useState(false);
  const [pickerSearch, setPickerSearch] = useState('');

  // Interactive Calendar
  const [showCalendar, setShowCalendar] = useState(false);

  useEffect(() => {
    if (visible) {
      setTargetType('LEAD');
      setSelectedTargetId('');
      setShowTargetPicker(false);
      setShowCalendar(false);
      setPickerSearch('');
      setRemarks('');
      setDueTimeStr('11:00');

      // Default due date to tomorrow (YYYY-MM-DD)
      const d = new Date();
      d.setDate(d.getDate() + 1);
      setDueDateStr(d.toISOString().split('T')[0]);
    }
  }, [visible]);

  const activeOptions = targetType === 'LEAD' ? leads : opportunities;

  const filteredOptions = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    if (!q) return activeOptions;
    return activeOptions.filter(
      (o) =>
        o.label.toLowerCase().includes(q) ||
        (o.subLabel && o.subLabel.toLowerCase().includes(q))
    );
  }, [activeOptions, pickerSearch]);

  const selectedTargetObj = activeOptions.find((o) => o.id === selectedTargetId);

  const handleSave = async () => {
    if (!selectedTargetId) {
      Alert.alert(
        'Required Field',
        `Please select a ${targetType === 'LEAD' ? 'Lead' : 'Opportunity'} to follow up.`
      );
      return;
    }

    if (!dueDateStr) {
      Alert.alert('Required Field', 'Please select a due date.');
      return;
    }

    setSubmitting(true);
    try {
      // Build ISO string
      const isoDue = new Date(`${dueDateStr}T${dueTimeStr || '10:00'}:00`).toISOString();

      const payload: any = {
        assignedEmployeeId: currentEmployeeId,
        dueAt: isoDue,
        remarks: remarks.trim() || undefined,
      };

      if (targetType === 'LEAD') {
        payload.leadId = selectedTargetId;
      } else {
        payload.opportunityId = selectedTargetId;
      }

      await onSubmit(payload);
      closeWithAnimation();
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to schedule follow-up');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="none"
      transparent
      onRequestClose={() => {
        if (showCalendar) setShowCalendar(false);
        else if (showTargetPicker) setShowTargetPicker(false);
        else closeWithAnimation();
      }}
    >
      <View style={styles.overlay}>
        <TouchableOpacity
          style={styles.dismissArea}
          activeOpacity={1}
          onPress={() => {
            if (showCalendar) setShowCalendar(false);
            else if (showTargetPicker) setShowTargetPicker(false);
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
                Schedule New Follow-up
              </Text>
              <Text style={[styles.subtitle, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
                Set reminders to reach out to leads and move deals forward
              </Text>
            </View>
            <TouchableOpacity
              onPress={closeWithAnimation}
              style={[styles.closeBtn, { backgroundColor: isDark ? '#1e1e1e' : '#f1f5f9' }]}
            >
              <Feather name="x" size={16} color={isDark ? '#d4d4d4' : '#64748b'} />
            </TouchableOpacity>
          </View>

          {/* Form Scroll Body */}
          <ScrollView
            showsVerticalScrollIndicator={false}
            style={styles.body}
            contentContainerStyle={styles.bodyContent}
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
          >
            {/* Target Type Switcher (Lead vs Opportunity) */}
            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                Follow-up Target <Text style={{ color: '#ef4444' }}>*</Text>
              </Text>
              <View
                style={[
                  styles.switchContainer,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9',
                    borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                  },
                ]}
              >
                <TouchableOpacity
                  style={[
                    styles.switchTab,
                    targetType === 'LEAD' && {
                      backgroundColor: isDark ? '#312e81' : '#ffffff',
                      shadowColor: '#000',
                      shadowOffset: { width: 0, height: 2 },
                      shadowOpacity: 0.1,
                      shadowRadius: 4,
                      elevation: 2,
                    },
                  ]}
                  onPress={() => {
                    setTargetType('LEAD');
                    setSelectedTargetId('');
                  }}
                  activeOpacity={0.8}
                >
                  <Feather
                    name="target"
                    size={14}
                    color={targetType === 'LEAD' ? (isDark ? '#a5b4fc' : Brand.orange) : '#94a3b8'}
                  />
                  <Text
                    style={[
                      styles.switchTabText,
                      {
                        color:
                          targetType === 'LEAD'
                            ? isDark
                              ? '#ffffff'
                              : '#0f172a'
                            : isDark
                            ? '#a3a3a3'
                            : '#64748b',
                        fontWeight: targetType === 'LEAD' ? '800' : '600',
                      },
                    ]}
                  >
                    Lead
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.switchTab,
                    targetType === 'OPPORTUNITY' && {
                      backgroundColor: isDark ? '#312e81' : '#ffffff',
                      shadowColor: '#000',
                      shadowOffset: { width: 0, height: 2 },
                      shadowOpacity: 0.1,
                      shadowRadius: 4,
                      elevation: 2,
                    },
                  ]}
                  onPress={() => {
                    setTargetType('OPPORTUNITY');
                    setSelectedTargetId('');
                  }}
                  activeOpacity={0.8}
                >
                  <Feather
                    name="trending-up"
                    size={14}
                    color={targetType === 'OPPORTUNITY' ? (isDark ? '#a5b4fc' : '#6366f1') : '#94a3b8'}
                  />
                  <Text
                    style={[
                      styles.switchTabText,
                      {
                        color:
                          targetType === 'OPPORTUNITY'
                            ? isDark
                              ? '#ffffff'
                              : '#0f172a'
                            : isDark
                            ? '#a3a3a3'
                            : '#64748b',
                        fontWeight: targetType === 'OPPORTUNITY' ? '800' : '600',
                      },
                    ]}
                  >
                    Opportunity
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Target Record Selector */}
            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                Select {targetType === 'LEAD' ? 'Lead' : 'Opportunity'}{' '}
                <Text style={{ color: '#ef4444' }}>*</Text>
              </Text>
              <TouchableOpacity
                style={[
                  styles.dropdownSelect,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                  },
                ]}
                onPress={() => setShowTargetPicker(true)}
                activeOpacity={0.7}
              >
                <View style={styles.dropdownValueRow}>
                  <Feather
                    name={targetType === 'LEAD' ? 'user' : 'briefcase'}
                    size={14}
                    color={targetType === 'LEAD' ? Brand.orange : '#6366f1'}
                    style={{ marginRight: 8 }}
                  />
                  <Text
                    style={[
                      styles.dropdownSelectText,
                      {
                        color: selectedTargetObj
                          ? isDark
                            ? '#ffffff'
                            : '#0f172a'
                          : isDark
                          ? '#64748b'
                          : '#94a3b8',
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {selectedTargetObj
                      ? selectedTargetObj.label
                      : `Choose ${targetType === 'LEAD' ? 'a lead...' : 'an opportunity...'}`}
                  </Text>
                </View>
                <Feather name="chevron-down" size={16} color={isDark ? '#737373' : '#94a3b8'} />
              </TouchableOpacity>
            </View>

            {/* Due Date & Time (2 Columns) */}
            <View style={styles.rowTwoCol}>
              <View style={[styles.formGroup, { flex: 1.4 }]}>
                <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                  Due Date <Text style={{ color: '#ef4444' }}>*</Text>
                </Text>
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => setShowCalendar(true)}
                  style={[
                    styles.datePickerBtn,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: showCalendar ? Brand.orange : isDark ? '#2e2e2e' : '#e2e8f0',
                    },
                  ]}
                >
                  <View style={styles.datePickerLeft}>
                    <Feather
                      name="calendar"
                      size={14}
                      color={Brand.orange}
                      style={{ marginRight: 6 }}
                    />
                    <Text
                      style={[
                        styles.datePickerText,
                        {
                          color: dueDateStr
                            ? isDark
                              ? '#ffffff'
                              : '#0f172a'
                            : isDark
                            ? '#64748b'
                            : '#94a3b8',
                        },
                      ]}
                      numberOfLines={1}
                    >
                      {dueDateStr || 'YYYY-MM-DD'}
                    </Text>
                  </View>
                  <Feather
                    name="chevron-down"
                    size={13}
                    color={isDark ? '#737373' : '#94a3b8'}
                  />
                </TouchableOpacity>
              </View>

              <View style={[styles.formGroup, { flex: 1 }]}>
                <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                  Time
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
                  placeholder="e.g. 11:30"
                  placeholderTextColor={isDark ? '#64748b' : '#94a3b8'}
                  value={dueTimeStr}
                  onChangeText={setDueTimeStr}
                />
              </View>
            </View>

            {/* Objective / Notes */}
            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                Follow-up Notes / Agenda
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
                placeholder="e.g. Call to discuss product pricing & schedule onboarding demo"
                placeholderTextColor={isDark ? '#64748b' : '#94a3b8'}
                multiline
                numberOfLines={3}
                value={remarks}
                onChangeText={setRemarks}
              />
            </View>
          </ScrollView>

          {/* Footer Save Button */}
          <View style={[styles.footer, { borderTopColor: isDark ? '#262626' : '#f1f5f9' }]}>
            <TouchableOpacity
              style={[
                styles.cancelBtn,
                {
                  borderColor: isDark ? '#333333' : '#cbd5e1',
                  backgroundColor: isDark ? '#1e1e1e' : '#ffffff',
                },
              ]}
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
                { backgroundColor: Brand.orange, opacity: submitting ? 0.6 : 1 },
              ]}
              onPress={handleSave}
              disabled={submitting}
            >
              <Feather name="check" size={16} color="#ffffff" />
              <Text style={styles.submitBtnText}>
                {submitting ? 'Scheduling...' : 'Schedule Task'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Searchable Target Picker Overlay */}
          {showTargetPicker && (
            <View
              style={[
                styles.pickerContainer,
                { backgroundColor: isDark ? '#121212' : '#ffffff' },
              ]}
            >
              <View style={[styles.pickerHeader, { borderBottomColor: isDark ? '#262626' : '#f1f5f9' }]}>
                <TouchableOpacity
                  onPress={() => setShowTargetPicker(false)}
                  style={styles.pickerBackBtn}
                >
                  <Feather name="arrow-left" size={18} color={isDark ? '#ffffff' : '#0f172a'} />
                </TouchableOpacity>
                <View style={{ flex: 1, marginLeft: 8 }}>
                  <Text style={[styles.pickerHeaderTitle, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                    Select {targetType === 'LEAD' ? 'Lead' : 'Opportunity'}
                  </Text>
                  <Text style={[styles.pickerHeaderSubtitle, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
                    {activeOptions.length} available targets
                  </Text>
                </View>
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
                  style={[styles.pickerSearchInput, { color: isDark ? '#ffffff' : '#0f172a' }]}
                  placeholder={`Search ${targetType.toLowerCase()} by name or company...`}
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

              <FlatList
                data={filteredOptions}
                keyExtractor={(item) => item.id}
                keyboardShouldPersistTaps="handled"
                renderItem={({ item }) => {
                  const isSelected = selectedTargetId === item.id;
                  return (
                    <TouchableOpacity
                      style={[
                        styles.pickerItemRow,
                        {
                          borderBottomColor: isDark ? '#1f1f1f' : '#f1f5f9',
                          backgroundColor: isSelected
                            ? isDark
                              ? 'rgba(99, 102, 241, 0.15)'
                              : '#eff6ff'
                            : 'transparent',
                        },
                      ]}
                      onPress={() => {
                        setSelectedTargetId(item.id);
                        setShowTargetPicker(false);
                      }}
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
                        {item.subLabel ? (
                          <Text
                            style={{
                              fontSize: 11.5,
                              color: isDark ? '#a3a3a3' : '#64748b',
                              marginTop: 2,
                            }}
                          >
                            {item.subLabel}
                          </Text>
                        ) : null}
                      </View>
                      {isSelected && <Feather name="check" size={18} color="#6366f1" />}
                    </TouchableOpacity>
                  );
                }}
              />
            </View>
          )}
        </Animated.View>

        {/* Interactive Calendar Overlay */}
        {showCalendar && (
          <View style={styles.calendarOverlayBackdrop}>
            <TouchableOpacity
              style={styles.calendarOverlayDismiss}
              activeOpacity={1}
              onPress={() => setShowCalendar(false)}
            />
            <View
              style={[
                styles.calendarModalCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                  borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                },
              ]}
            >
              <Calendar
                selectedDate={dueDateStr || new Date().toISOString().split('T')[0]}
                onSelectDate={(dt) => {
                  setDueDateStr(dt);
                  setShowCalendar(false);
                }}
                onClose={() => setShowCalendar(false)}
                title="Select Due Date"
              />
            </View>
          </View>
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
  switchContainer: {
    flexDirection: 'row',
    borderRadius: 10,
    borderWidth: 1,
    padding: 3,
    gap: 4,
  },
  switchTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 8,
    gap: 6,
  },
  switchTabText: {
    fontSize: 12.5,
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
  rowTwoCol: {
    flexDirection: 'row',
    gap: 10,
  },
  datePickerBtn: {
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
  },
  datePickerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  datePickerText: {
    fontSize: 13,
    fontWeight: '600',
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

  /* Calendar Overlay Backdrop */
  calendarOverlayBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    zIndex: 9999,
    elevation: 30,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  calendarOverlayDismiss: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  calendarModalCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 20,
    borderWidth: 1,
    padding: 12,
    elevation: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
  },
});

