// Breadcrumb: bas_mobile/src/components/staff/followups/FollowupRequestProposalModal.tsx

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
import { Calendar } from '../../common/Calendar';
import { CrmFollowup } from '../../../services/crmFollowupService';

interface FollowupRequestProposalModalProps {
  visible: boolean;
  onClose: () => void;
  followup: CrmFollowup | null;
  employees: { id: string; label: string }[];
  onSubmit: (payload: {
    subject: string;
    details?: string;
    dueAt?: string | null;
    opportunityId?: string | null;
    leadId?: string | null;
    assignedToEmployeeId?: string | null;
  }) => Promise<void>;
}

export const FollowupRequestProposalModal: React.FC<FollowupRequestProposalModalProps> = ({
  visible,
  onClose,
  followup,
  employees,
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

  const [subject, setSubject] = useState('');
  const [linkType, setLinkType] = useState<'OPPORTUNITY' | 'LEAD'>('OPPORTUNITY');
  const [assignedToEmployeeId, setAssignedToEmployeeId] = useState('');
  const [dueDateStr, setDueDateStr] = useState('');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Pickers
  const [showEmployeePicker, setShowEmployeePicker] = useState(false);
  const [showCalendar, setShowCalendar] = useState(false);

  useEffect(() => {
    if (visible && followup) {
      const isOpp = Boolean(followup.opportunityId);
      setLinkType(isOpp ? 'OPPORTUNITY' : 'LEAD');
      const targetName =
        followup.opportunity?.title ||
        followup.lead?.companyName ||
        followup.lead?.name ||
        followup.contextLabel ||
        'Deal';
      setSubject(`Proposal for ${targetName}`);
      setAssignedToEmployeeId('');
      setDueDateStr('');
      setDetails('');
      setShowEmployeePicker(false);
      setShowCalendar(false);
    }
  }, [visible, followup]);

  if (!followup) return null;

  const targetTitle =
    followup.opportunity?.title ||
    followup.lead?.companyName ||
    followup.lead?.name ||
    followup.contextLabel ||
    'Target Record';

  const selectedEmployee = employees.find((e) => e.id === assignedToEmployeeId);

  const handleSubmit = async () => {
    if (!subject.trim()) {
      Alert.alert('Required Field', 'Please enter a Subject.');
      return;
    }

    setSubmitting(true);
    try {
      let isoDue: string | null = null;
      if (dueDateStr) {
        isoDue = new Date(`${dueDateStr}T18:00:00`).toISOString();
      }

      await onSubmit({
        subject: subject.trim(),
        details: details.trim() || undefined,
        dueAt: isoDue,
        opportunityId: linkType === 'OPPORTUNITY' ? followup.opportunityId || null : null,
        leadId: linkType === 'LEAD' ? followup.leadId || null : null,
        assignedToEmployeeId: assignedToEmployeeId || null,
      });
      closeWithAnimation();
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to create proposal request.');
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
        else closeWithAnimation();
      }}
    >
      <View style={styles.overlay}>
        <TouchableOpacity
          style={styles.dismissArea}
          activeOpacity={1}
          onPress={() => {
            if (showCalendar) setShowCalendar(false);
            else handleBackdropPress();
          }}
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

          {/* Header Row (matches Screenshot 2) */}
          <View
            style={[
              styles.headerRow,
              { borderBottomColor: isDark ? '#262633' : '#f1f5f9' },
            ]}
          >
            <View style={styles.headerLeft}>
              <View style={styles.iconCircle}>
                <Feather name="file-text" size={17} color="#a855f7" />
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    styles.headerTitle,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  New Proposal Request
                </Text>
                <Text
                  style={[
                    styles.headerSubtitle,
                    { color: isDark ? '#94a3b8' : '#64748b' },
                  ]}
                  numberOfLines={1}
                >
                  Provide the necessary details and assign this to a proposal writer.
                </Text>
              </View>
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

          {/* Form Scroll Body */}
          <ScrollView
            showsVerticalScrollIndicator={false}
            style={styles.body}
            contentContainerStyle={styles.bodyContent}
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
          >
            {/* Subject Input */}
            <View style={styles.formGroup}>
              <Text
                style={[
                  styles.label,
                  { color: isDark ? '#a1a1aa' : '#475569' },
                ]}
              >
                SUBJECT *
              </Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: isDark ? '#1c1c24' : '#f8fafc',
                    borderColor: isDark ? '#2c2c3d' : '#e2e8f0',
                    color: isDark ? '#ffffff' : '#0f172a',
                  },
                ]}
                placeholder="Enter subject..."
                placeholderTextColor={isDark ? '#52525b' : '#94a3b8'}
                value={subject}
                onChangeText={setSubject}
              />
            </View>

            {/* Related To Segmented Tab */}
            <View style={styles.formGroup}>
              <Text
                style={[
                  styles.label,
                  { color: isDark ? '#a1a1aa' : '#475569' },
                ]}
              >
                RELATED TO *
              </Text>
              <View
                style={[
                  styles.segmentedWrap,
                  {
                    backgroundColor: isDark ? '#1c1c24' : '#f1f5f9',
                    borderColor: isDark ? '#2c2c3d' : '#e2e8f0',
                  },
                ]}
              >
                <TouchableOpacity
                  style={[
                    styles.segmentOption,
                    linkType === 'OPPORTUNITY' && [
                      styles.segmentActive,
                      {
                        backgroundColor: isDark ? '#2c2c3d' : '#ffffff',
                      },
                    ],
                  ]}
                  onPress={() => setLinkType('OPPORTUNITY')}
                  activeOpacity={0.8}
                >
                  <Text
                    style={[
                      styles.segmentText,
                      {
                        color:
                          linkType === 'OPPORTUNITY'
                            ? '#a855f7'
                            : isDark
                            ? '#71717a'
                            : '#64748b',
                        fontWeight: linkType === 'OPPORTUNITY' ? '800' : '600',
                      },
                    ]}
                  >
                    Opportunity
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.segmentOption,
                    linkType === 'LEAD' && [
                      styles.segmentActive,
                      {
                        backgroundColor: isDark ? '#2c2c3d' : '#ffffff',
                      },
                    ],
                  ]}
                  onPress={() => setLinkType('LEAD')}
                  activeOpacity={0.8}
                >
                  <Text
                    style={[
                      styles.segmentText,
                      {
                        color:
                          linkType === 'LEAD'
                            ? '#a855f7'
                            : isDark
                            ? '#71717a'
                            : '#64748b',
                        fontWeight: linkType === 'LEAD' ? '800' : '600',
                      },
                    ]}
                  >
                    Lead
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Target Opportunity / Lead (Locked display) */}
            <View style={styles.formGroup}>
              <View
                style={[
                  styles.lockedTargetBox,
                  {
                    backgroundColor: isDark ? '#1a1a20' : '#f8fafc',
                    borderColor: isDark ? '#2c2c3a' : '#e2e8f0',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.lockedTargetText,
                    { color: isDark ? '#e4e4e7' : '#334155' },
                  ]}
                  numberOfLines={1}
                >
                  {targetTitle}
                </Text>
                <Feather
                  name="lock"
                  size={13}
                  color={isDark ? '#71717a' : '#94a3b8'}
                />
              </View>
            </View>

            {/* Row: Assign To & Target Due Date */}
            <View style={styles.rowTwoCols}>
              <View style={styles.col}>
                <Text
                  style={[
                    styles.label,
                    { color: isDark ? '#a1a1aa' : '#475569' },
                  ]}
                >
                  ASSIGN TO
                </Text>
                <TouchableOpacity
                  style={[
                    styles.dropdownBox,
                    {
                      backgroundColor: isDark ? '#1c1c24' : '#f8fafc',
                      borderColor: isDark ? '#2c2c3d' : '#e2e8f0',
                    },
                  ]}
                  onPress={() => setShowEmployeePicker(true)}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.dropdownText,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                    numberOfLines={1}
                  >
                    {selectedEmployee ? selectedEmployee.label : '-- Unassigned --'}
                  </Text>
                  <Feather
                    name="chevron-down"
                    size={14}
                    color={isDark ? '#71717a' : '#94a3b8'}
                  />
                </TouchableOpacity>
              </View>

              <View style={styles.col}>
                <Text
                  style={[
                    styles.label,
                    { color: isDark ? '#a1a1aa' : '#475569' },
                  ]}
                >
                  TARGET DUE DATE
                </Text>
                <TouchableOpacity
                  style={[
                    styles.dateInputBox,
                    {
                      backgroundColor: isDark ? '#1c1c24' : '#f8fafc',
                      borderColor: isDark ? '#2c2c3d' : '#e2e8f0',
                    },
                  ]}
                  onPress={() => setShowCalendar(true)}
                  activeOpacity={0.7}
                >
                  <Feather
                    name="calendar"
                    size={13}
                    color={isDark ? '#a1a1aa' : '#64748b'}
                    style={{ marginRight: 6 }}
                  />
                  <Text
                    style={[
                      styles.dateInputText,
                      {
                        color: dueDateStr
                          ? isDark
                            ? '#ffffff'
                            : '#0f172a'
                          : isDark
                          ? '#52525b'
                          : '#94a3b8',
                      },
                    ]}
                  >
                    {dueDateStr || 'dd-mm-yyyy'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Details & Requirements */}
            <View style={styles.formGroup}>
              <Text
                style={[
                  styles.label,
                  { color: isDark ? '#a1a1aa' : '#475569' },
                ]}
              >
                DETAILS & REQUIREMENTS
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
                placeholder="Outline specific sections, pricing parameters, or client requirements..."
                placeholderTextColor={isDark ? '#52525b' : '#94a3b8'}
                multiline
                numberOfLines={4}
                value={details}
                onChangeText={setDetails}
              />
            </View>
          </ScrollView>

          {/* Footer Actions */}
          <View
            style={[
              styles.footer,
              { borderTopColor: isDark ? '#262633' : '#f1f5f9' },
            ]}
          >
            <TouchableOpacity
              style={[
                styles.cancelBtn,
                { backgroundColor: isDark ? '#22222b' : '#f1f5f9' },
              ]}
              onPress={closeWithAnimation}
              disabled={submitting}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.cancelBtnText,
                  { color: isDark ? '#d4d4d8' : '#475569' },
                ]}
              >
                Cancel
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.submitBtn, { opacity: submitting ? 0.6 : 1 }]}
              onPress={handleSubmit}
              disabled={submitting}
              activeOpacity={0.8}
            >
              <Text style={styles.submitBtnText}>
                {submitting ? 'Creating...' : 'Create Request'}
              </Text>
            </TouchableOpacity>
          </View>
        </Animated.View>

        {/* Employee Picker Modal */}
        {showEmployeePicker && (
          <Modal
            visible={showEmployeePicker}
            transparent
            animationType="fade"
            onRequestClose={() => setShowEmployeePicker(false)}
          >
            <TouchableOpacity
              style={styles.pickerOverlay}
              activeOpacity={1}
              onPress={() => setShowEmployeePicker(false)}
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
                  Assign To Proposal Writer
                </Text>
                <ScrollView style={{ maxHeight: 260 }}>
                  <TouchableOpacity
                    style={[
                      styles.pickerItem,
                      !assignedToEmployeeId && {
                        backgroundColor: isDark
                          ? 'rgba(168, 85, 247, 0.15)'
                          : '#faf5ff',
                      },
                    ]}
                    onPress={() => {
                      setAssignedToEmployeeId('');
                      setShowEmployeePicker(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.pickerItemText,
                        {
                          color: !assignedToEmployeeId
                            ? '#a855f7'
                            : isDark
                            ? '#d4d4d8'
                            : '#334155',
                          fontWeight: !assignedToEmployeeId ? '800' : '500',
                        },
                      ]}
                    >
                      -- Unassigned --
                    </Text>
                    {!assignedToEmployeeId && (
                      <Feather name="check" size={14} color="#a855f7" />
                    )}
                  </TouchableOpacity>

                  {employees.map((emp) => (
                    <TouchableOpacity
                      key={emp.id}
                      style={[
                        styles.pickerItem,
                        assignedToEmployeeId === emp.id && {
                          backgroundColor: isDark
                            ? 'rgba(168, 85, 247, 0.15)'
                            : '#faf5ff',
                        },
                      ]}
                      onPress={() => {
                        setAssignedToEmployeeId(emp.id);
                        setShowEmployeePicker(false);
                      }}
                    >
                      <Text
                        style={[
                          styles.pickerItemText,
                          {
                            color:
                              assignedToEmployeeId === emp.id
                                ? '#a855f7'
                                : isDark
                                ? '#d4d4d8'
                                : '#334155',
                            fontWeight:
                              assignedToEmployeeId === emp.id ? '800' : '500',
                          },
                        ]}
                      >
                        {emp.label}
                      </Text>
                      {assignedToEmployeeId === emp.id && (
                        <Feather name="check" size={14} color="#a855f7" />
                      )}
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            </TouchableOpacity>
          </Modal>
        )}

        {/* Target Due Date Calendar */}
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
                title="Target Due Date"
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
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    marginRight: 8,
  },
  iconCircle: {
    width: 32,
    height: 32,
    borderRadius: 9,
    backgroundColor: 'rgba(168, 85, 247, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  headerSubtitle: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 1,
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
    paddingVertical: 14,
    gap: 12,
  },
  formGroup: {
    gap: 5,
  },
  label: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.4,
    marginBottom: 4,
  },
  input: {
    height: 40,
    borderRadius: 9,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 13,
  },
  segmentedWrap: {
    flexDirection: 'row',
    padding: 3,
    borderRadius: 10,
    borderWidth: 1,
  },
  segmentOption: {
    flex: 1,
    paddingVertical: 7,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
  },
  segmentActive: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  segmentText: {
    fontSize: 12,
  },
  lockedTargetBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    height: 38,
    borderRadius: 9,
    borderWidth: 1,
  },
  lockedTargetText: {
    fontSize: 12,
    fontWeight: '700',
    flex: 1,
    marginRight: 8,
  },
  rowTwoCols: {
    flexDirection: 'row',
    gap: 10,
  },
  col: {
    flex: 1,
  },
  dropdownBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 38,
    borderRadius: 9,
    borderWidth: 1,
    paddingHorizontal: 11,
  },
  dropdownText: {
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  dateInputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 38,
    borderRadius: 9,
    borderWidth: 1,
    paddingHorizontal: 11,
  },
  dateInputText: {
    fontSize: 12,
    fontWeight: '600',
  },
  textArea: {
    borderRadius: 9,
    borderWidth: 1,
    padding: 10,
    fontSize: 12.5,
    textAlignVertical: 'top',
    minHeight: 80,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 10,
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  cancelBtn: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 9,
  },
  cancelBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  submitBtn: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 9,
    backgroundColor: '#7c3aed',
  },
  submitBtnText: {
    color: '#ffffff',
    fontSize: 12.5,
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
  calendarOverlayBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999,
  },
  calendarOverlayDismiss: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  calendarModalCard: {
    width: '90%',
    maxWidth: 360,
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
    padding: 8,
    zIndex: 10000,
  },
});
