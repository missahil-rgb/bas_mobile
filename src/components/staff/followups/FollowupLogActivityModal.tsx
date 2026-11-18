// Breadcrumb: bas_mobile/src/components/staff/followups/FollowupLogActivityModal.tsx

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
import { ActivityConfigItem } from '../../../services/crmActivityService';

interface FollowupLogActivityModalProps {
  visible: boolean;
  onClose: () => void;
  followup: CrmFollowup | null;
  activityTypes: ActivityConfigItem[];
  currentUser: any;
  onSubmit: (payload: {
    activityTypeId: string;
    priority: string;
    status: 'COMPLETED' | 'PENDING';
    entityType: 'OPPORTUNITY' | 'LEAD';
    entityId: string;
    assignedEmployeeId: string;
    dueAt: string;
    remarks: string;
  }) => Promise<void>;
}

const PRIORITIES = [
  { label: 'Low', value: 'LOW' },
  { label: 'Medium', value: 'MEDIUM' },
  { label: 'High', value: 'HIGH' },
  { label: 'Urgent', value: 'URGENT' },
];

const STATUSES = [
  { label: 'Completed', value: 'COMPLETED' },
  { label: 'Scheduled', value: 'PENDING' },
];

export const FollowupLogActivityModal: React.FC<FollowupLogActivityModalProps> = ({
  visible,
  onClose,
  followup,
  activityTypes,
  currentUser,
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

  const [activityTypeId, setActivityTypeId] = useState('');
  const [priority, setPriority] = useState('MEDIUM');
  const [status, setStatus] = useState<'COMPLETED' | 'PENDING'>('COMPLETED');
  const [logDateStr, setLogDateStr] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Pickers state
  const [showTypePicker, setShowTypePicker] = useState(false);
  const [showPriorityPicker, setShowPriorityPicker] = useState(false);
  const [showStatusPicker, setShowStatusPicker] = useState(false);
  const [showCalendar, setShowCalendar] = useState(false);

  useEffect(() => {
    if (visible && followup) {
      setActivityTypeId(activityTypes.length > 0 ? activityTypes[0].id : '');
      setPriority('MEDIUM');
      setStatus('COMPLETED');
      setNotes('');
      setLogDateStr(new Date().toISOString().split('T')[0]);
      setShowTypePicker(false);
      setShowPriorityPicker(false);
      setShowStatusPicker(false);
      setShowCalendar(false);
    }
  }, [visible, followup, activityTypes]);

  if (!followup) return null;

  const targetTitle =
    followup.opportunity?.title ||
    followup.lead?.companyName ||
    followup.lead?.name ||
    followup.contextLabel ||
    'Target Record';

  const isOpportunity = Boolean(followup.opportunityId);
  const entityType: 'OPPORTUNITY' | 'LEAD' = isOpportunity ? 'OPPORTUNITY' : 'LEAD';
  const entityId = followup.opportunityId || followup.leadId || '';

  const selectedTypeObj = activityTypes.find((t) => t.id === activityTypeId);
  const selectedPriorityObj = PRIORITIES.find((p) => p.value === priority);
  const selectedStatusObj = STATUSES.find((s) => s.value === status);

  const performerName =
    currentUser?.name ||
    `${currentUser?.firstName || ''} ${currentUser?.lastName || ''}`.trim() ||
    'Current User';

  const handleSubmit = async () => {
    if (!activityTypeId) {
      Alert.alert('Required Field', 'Please select an Activity Type.');
      return;
    }
    if (!notes.trim()) {
      Alert.alert('Required Field', 'Please enter Meeting / Call Notes.');
      return;
    }

    setSubmitting(true);
    try {
      const nowTime = new Date().toTimeString().split(' ')[0].substring(0, 5);
      const isoDue = new Date(`${logDateStr || new Date().toISOString().split('T')[0]}T${nowTime}:00`).toISOString();

      await onSubmit({
        activityTypeId,
        priority,
        status,
        entityType,
        entityId,
        assignedEmployeeId: currentUser?.employeeId || currentUser?.id || '',
        dueAt: isoDue,
        remarks: notes.trim(),
      });
      closeWithAnimation();
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to log activity.');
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

          {/* Header Row (matches Screenshot 1) */}
          <View
            style={[
              styles.headerRow,
              { borderBottomColor: isDark ? '#262633' : '#f1f5f9' },
            ]}
          >
            <View style={styles.headerLeft}>
              <View style={styles.iconCircle}>
                <Feather name="activity" size={17} color="#2dd4bf" />
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    styles.headerTitle,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  Log New Activity
                </Text>
                <Text
                  style={[
                    styles.headerSubtitle,
                    { color: isDark ? '#94a3b8' : '#64748b' },
                  ]}
                  numberOfLines={1}
                >
                  Logging activity specifically for {targetTitle}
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
            {/* Row 1: Activity Type & Priority */}
            <View style={styles.rowTwoCols}>
              <View style={styles.col}>
                <Text
                  style={[
                    styles.label,
                    { color: isDark ? '#a1a1aa' : '#475569' },
                  ]}
                >
                  ACTIVITY TYPE *
                </Text>
                <TouchableOpacity
                  style={[
                    styles.dropdownBox,
                    {
                      backgroundColor: isDark ? '#1c1c24' : '#f8fafc',
                      borderColor: isDark ? '#2c2c3d' : '#e2e8f0',
                    },
                  ]}
                  onPress={() => setShowTypePicker(true)}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.dropdownText,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                    numberOfLines={1}
                  >
                    {selectedTypeObj ? selectedTypeObj.name : '-- Select Type --'}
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
                  PRIORITY
                </Text>
                <TouchableOpacity
                  style={[
                    styles.dropdownBox,
                    {
                      backgroundColor: isDark ? '#1c1c24' : '#f8fafc',
                      borderColor: isDark ? '#2c2c3d' : '#e2e8f0',
                    },
                  ]}
                  onPress={() => setShowPriorityPicker(true)}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.dropdownText,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    {selectedPriorityObj?.label || 'Medium'}
                  </Text>
                  <Feather
                    name="chevron-down"
                    size={14}
                    color={isDark ? '#71717a' : '#94a3b8'}
                  />
                </TouchableOpacity>
              </View>
            </View>

            {/* Row 2: Status & Related Entity */}
            <View style={styles.rowTwoCols}>
              <View style={styles.col}>
                <Text
                  style={[
                    styles.label,
                    { color: isDark ? '#a1a1aa' : '#475569' },
                  ]}
                >
                  STATUS *
                </Text>
                <TouchableOpacity
                  style={[
                    styles.dropdownBox,
                    {
                      backgroundColor: isDark ? '#1c1c24' : '#f8fafc',
                      borderColor: isDark ? '#2c2c3d' : '#e2e8f0',
                    },
                  ]}
                  onPress={() => setShowStatusPicker(true)}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.dropdownText,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    {selectedStatusObj?.label || 'Completed'}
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
                  RELATED ENTITY *
                </Text>
                <View
                  style={[
                    styles.dropdownBox,
                    styles.lockedBox,
                    {
                      backgroundColor: isDark ? '#1a1a20' : '#f1f5f9',
                      borderColor: isDark ? '#2c2c3a' : '#e2e8f0',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.dropdownText,
                      { color: isDark ? '#a1a1aa' : '#64748b' },
                    ]}
                  >
                    {isOpportunity ? 'Opportunity' : 'Lead'}
                  </Text>
                </View>
              </View>
            </View>

            {/* Row 3: Target Opportunity / Lead (Locked) & Performed By */}
            <View style={styles.rowTwoCols}>
              <View style={styles.col}>
                <Text
                  style={[
                    styles.label,
                    { color: isDark ? '#a1a1aa' : '#475569' },
                  ]}
                >
                  TARGET {isOpportunity ? 'OPPORTUNITY' : 'LEAD'} (LOCKED) *
                </Text>
                <View
                  style={[
                    styles.dropdownBox,
                    styles.lockedBox,
                    {
                      backgroundColor: isDark ? '#1a1a20' : '#f1f5f9',
                      borderColor: isDark ? '#2c2c3a' : '#e2e8f0',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.dropdownText,
                      { color: isDark ? '#a1a1aa' : '#64748b' },
                    ]}
                    numberOfLines={1}
                  >
                    {targetTitle}
                  </Text>
                </View>
              </View>

              <View style={styles.col}>
                <Text
                  style={[
                    styles.label,
                    { color: isDark ? '#a1a1aa' : '#475569' },
                  ]}
                >
                  PERFORMED BY
                </Text>
                <View
                  style={[
                    styles.dropdownBox,
                    styles.lockedBox,
                    {
                      backgroundColor: isDark ? '#1a1a20' : '#f1f5f9',
                      borderColor: isDark ? '#2c2c3a' : '#e2e8f0',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.dropdownText,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                    numberOfLines={1}
                  >
                    {performerName}
                  </Text>
                </View>
              </View>
            </View>

            {/* Row 4: Log Date & Time */}
            <View style={styles.formGroup}>
              <Text
                style={[
                  styles.label,
                  { color: isDark ? '#a1a1aa' : '#475569' },
                ]}
              >
                LOG DATE & TIME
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
                <Text
                  style={[
                    styles.dateInputText,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  {logDateStr || 'Select date'}
                </Text>
                <Feather
                  name="calendar"
                  size={14}
                  color={isDark ? '#a1a1aa' : '#64748b'}
                />
              </TouchableOpacity>
            </View>

            {/* Row 5: Meeting / Call Notes */}
            <View style={styles.formGroup}>
              <Text
                style={[
                  styles.label,
                  { color: isDark ? '#a1a1aa' : '#475569' },
                ]}
              >
                MEETING / CALL NOTES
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
                placeholder="What happened?"
                placeholderTextColor={isDark ? '#52525b' : '#94a3b8'}
                multiline
                numberOfLines={4}
                value={notes}
                onChangeText={setNotes}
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
                {submitting ? 'Logging...' : 'Log Activity'}
              </Text>
            </TouchableOpacity>
          </View>
        </Animated.View>

        {/* Activity Type Picker Modal */}
        {showTypePicker && (
          <Modal
            visible={showTypePicker}
            transparent
            animationType="fade"
            onRequestClose={() => setShowTypePicker(false)}
          >
            <TouchableOpacity
              style={styles.pickerOverlay}
              activeOpacity={1}
              onPress={() => setShowTypePicker(false)}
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
                  Select Activity Type
                </Text>
                <ScrollView style={{ maxHeight: 260 }}>
                  {activityTypes.map((t) => (
                    <TouchableOpacity
                      key={t.id}
                      style={[
                        styles.pickerItem,
                        activityTypeId === t.id && {
                          backgroundColor: isDark
                            ? 'rgba(45, 212, 191, 0.15)'
                            : '#f0fdfa',
                        },
                      ]}
                      onPress={() => {
                        setActivityTypeId(t.id);
                        setShowTypePicker(false);
                      }}
                    >
                      <Text
                        style={[
                          styles.pickerItemText,
                          {
                            color:
                              activityTypeId === t.id
                                ? '#0d9488'
                                : isDark
                                ? '#d4d4d8'
                                : '#334155',
                            fontWeight: activityTypeId === t.id ? '800' : '500',
                          },
                        ]}
                      >
                        {t.name}
                      </Text>
                      {activityTypeId === t.id && (
                        <Feather name="check" size={14} color="#0d9488" />
                      )}
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            </TouchableOpacity>
          </Modal>
        )}

        {/* Priority Picker Modal */}
        {showPriorityPicker && (
          <Modal
            visible={showPriorityPicker}
            transparent
            animationType="fade"
            onRequestClose={() => setShowPriorityPicker(false)}
          >
            <TouchableOpacity
              style={styles.pickerOverlay}
              activeOpacity={1}
              onPress={() => setShowPriorityPicker(false)}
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
                  Select Priority
                </Text>
                {PRIORITIES.map((p) => (
                  <TouchableOpacity
                    key={p.value}
                    style={[
                      styles.pickerItem,
                      priority === p.value && {
                        backgroundColor: isDark
                          ? 'rgba(45, 212, 191, 0.15)'
                          : '#f0fdfa',
                      },
                    ]}
                    onPress={() => {
                      setPriority(p.value);
                      setShowPriorityPicker(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.pickerItemText,
                        {
                          color:
                            priority === p.value
                              ? '#0d9488'
                              : isDark
                              ? '#d4d4d8'
                              : '#334155',
                          fontWeight: priority === p.value ? '800' : '500',
                        },
                      ]}
                    >
                      {p.label}
                    </Text>
                    {priority === p.value && (
                      <Feather name="check" size={14} color="#0d9488" />
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            </TouchableOpacity>
          </Modal>
        )}

        {/* Status Picker Modal */}
        {showStatusPicker && (
          <Modal
            visible={showStatusPicker}
            transparent
            animationType="fade"
            onRequestClose={() => setShowStatusPicker(false)}
          >
            <TouchableOpacity
              style={styles.pickerOverlay}
              activeOpacity={1}
              onPress={() => setShowStatusPicker(false)}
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
                  Select Status
                </Text>
                {STATUSES.map((s) => (
                  <TouchableOpacity
                    key={s.value}
                    style={[
                      styles.pickerItem,
                      status === s.value && {
                        backgroundColor: isDark
                          ? 'rgba(45, 212, 191, 0.15)'
                          : '#f0fdfa',
                      },
                    ]}
                    onPress={() => {
                      setStatus(s.value as any);
                      setShowStatusPicker(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.pickerItemText,
                        {
                          color:
                            status === s.value
                              ? '#0d9488'
                              : isDark
                              ? '#d4d4d8'
                              : '#334155',
                          fontWeight: status === s.value ? '800' : '500',
                        },
                      ]}
                    >
                      {s.label}
                    </Text>
                    {status === s.value && (
                      <Feather name="check" size={14} color="#0d9488" />
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            </TouchableOpacity>
          </Modal>
        )}

        {/* Calendar Modal */}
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
                selectedDate={logDateStr || new Date().toISOString().split('T')[0]}
                onSelectDate={(dt) => {
                  setLogDateStr(dt);
                  setShowCalendar(false);
                }}
                onClose={() => setShowCalendar(false)}
                title="Activity Log Date"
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
    backgroundColor: 'rgba(45, 212, 191, 0.15)',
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
  rowTwoCols: {
    flexDirection: 'row',
    gap: 10,
  },
  col: {
    flex: 1,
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
  dropdownBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 38,
    borderRadius: 9,
    borderWidth: 1,
    paddingHorizontal: 11,
  },
  lockedBox: {
    opacity: 0.75,
  },
  dropdownText: {
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  dateInputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
    backgroundColor: '#0d9488',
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
