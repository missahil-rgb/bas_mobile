// Breadcrumb: bas_mobile/src/components/staff/officedoc/OfficeDocFormModal.tsx

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
  Animated,
  Switch,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Brand } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { OfficeDoc, EmployeeLite, officeDocService } from './officeDocService';
import { DocFlow } from './officeDocConstants';

interface OfficeDocFormModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (data: {
    flow: DocFlow;
    title: string;
    otherParty: string;
    staffId?: string | null;
    location?: string | null;
    isConfidential?: boolean;
  }) => Promise<void>;
  initialData?: OfficeDoc | null;
  apiUrl: string;
  token: string | null;
}

export const OfficeDocFormModal: React.FC<OfficeDocFormModalProps> = ({
  visible,
  onClose,
  onSubmit,
  initialData,
  apiUrl,
  token,
}) => {
  const { theme, isDark } = useTheme();
  const isEditMode = !!initialData;
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, Platform.OS === 'ios' ? 24 : 16);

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

  // Form State
  const [flow, setFlow] = useState<DocFlow>('INWARD');
  const [title, setTitle] = useState('');
  const [otherParty, setOtherParty] = useState('');
  const [staffId, setStaffId] = useState<string>('');
  const [location, setLocation] = useState('');
  const [isConfidential, setIsConfidential] = useState(false);

  // Staff Dropdown / Picker State
  const [employees, setEmployees] = useState<EmployeeLite[]>([]);
  const [loadingEmployees, setLoadingEmployees] = useState(false);
  const [showStaffPicker, setShowStaffPicker] = useState(false);
  const [staffSearch, setStaffSearch] = useState('');

  // Submission State
  const [submitting, setSubmitting] = useState(false);

  // Initialize or reset form
  useEffect(() => {
    if (!visible) return;

    if (initialData) {
      setFlow(initialData.flow || 'INWARD');
      setTitle(initialData.title || '');
      setOtherParty(initialData.otherParty || '');
      setStaffId(initialData.staffId || '');
      setLocation(initialData.location || '');
      setIsConfidential(initialData.isConfidential || false);
    } else {
      setFlow('INWARD');
      setTitle('');
      setOtherParty('');
      setStaffId('');
      setLocation('');
      setIsConfidential(false);
    }

    // Load employees list for staff assignment
    if (apiUrl && token) {
      setLoadingEmployees(true);
      officeDocService
        .getEmployeesList(apiUrl, token)
        .then((list) => setEmployees(list))
        .catch((e) => console.warn('Failed to load employees list:', e))
        .finally(() => setLoadingEmployees(false));
    }
  }, [visible, initialData, apiUrl, token]);

  const selectedStaff = employees.find((e) => e.id === staffId);
  const selectedStaffName = selectedStaff
    ? `${selectedStaff.firstName || ''} ${selectedStaff.lastName || ''}`.trim() ||
      selectedStaff.username ||
      'Selected Staff'
    : staffId && initialData?.staff
    ? `${initialData.staff.firstName || ''} ${initialData.staff.lastName || ''}`.trim()
    : null;

  const filteredEmployees = employees.filter((emp) => {
    if (!staffSearch.trim()) return true;
    const name = `${emp.firstName || ''} ${emp.lastName || ''} ${emp.username || ''} ${
      emp.department?.name || ''
    }`.toLowerCase();
    return name.includes(staffSearch.toLowerCase().trim());
  });

  const handleSave = async () => {
    if (!title.trim()) {
      Alert.alert('Validation Error', 'Please enter a document title or subject.');
      return;
    }
    if (!otherParty.trim()) {
      Alert.alert(
        'Validation Error',
        `Please enter the ${flow === 'INWARD' ? 'sender' : 'receiver'} name.`
      );
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        flow,
        title: title.trim(),
        otherParty: otherParty.trim(),
        staffId: staffId || null,
        location: location.trim() || null,
        isConfidential,
      });
      closeWithAnimation();
    } catch (err: any) {
      Alert.alert('Submission Error', err.message || 'Failed to save office document.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={closeWithAnimation}
      statusBarTranslucent
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.backdrop}
      >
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
              borderColor: isDark ? '#262626' : '#e2e8f0',
              transform: [{ translateY }],
            },
          ]}
        >
            {/* Drag Handle */}
            <View style={styles.dragHandleWrap} {...panResponder.panHandlers}>
              <View
                style={[
                  styles.dragHandle,
                  { backgroundColor: isDark ? '#333333' : '#cbd5e1' },
                ]}
              />
            </View>

            {/* Modal Header */}
            <View
              style={[
                styles.modalHeader,
                { borderBottomColor: isDark ? '#262626' : '#f1f5f9' },
              ]}
            >
              <View>
                <Text style={[styles.modalTitle, { color: theme.text }]}>
                  {isEditMode ? 'Edit Document' : 'Register Document'}
                </Text>
                <Text style={[styles.modalSubtitle, { color: theme.textMuted }]}>
                  Physical file & dispatch tracking
                </Text>
              </View>

              <TouchableOpacity
                onPress={closeWithAnimation}
                style={[
                  styles.closeBtn,
                  { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
                ]}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Feather name="x" size={16} color={theme.textMuted} />
              </TouchableOpacity>
            </View>

            {/* Form Scroll Body */}
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.formContent}
              keyboardShouldPersistTaps="handled"
              onScroll={handleScroll}
              onScrollEndDrag={handleScrollEndDrag}
              scrollEventThrottle={16}
            >
              {/* 1. Flow Switcher */}
              <View style={styles.section}>
                <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
                  DOCUMENT FLOW DIRECTION <Text style={{ color: '#ef4444' }}>*</Text>
                </Text>

                <View style={styles.flowButtonGroup}>
                  {/* INWARD Button */}
                  <TouchableOpacity
                    style={[
                      styles.flowButton,
                      flow === 'INWARD'
                        ? {
                            backgroundColor: 'rgba(16, 185, 129, 0.14)',
                            borderColor: '#10b981',
                            borderWidth: 2,
                          }
                        : {
                            backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                            borderColor: isDark ? '#262626' : '#e2e8f0',
                            borderWidth: 1,
                          },
                    ]}
                    onPress={() => setFlow('INWARD')}
                    activeOpacity={0.8}
                  >
                    <Feather
                      name="arrow-down-left"
                      size={18}
                      color={flow === 'INWARD' ? '#10b981' : theme.textMuted}
                    />
                    <View>
                      <Text
                        style={[
                          styles.flowButtonTitle,
                          {
                            color: flow === 'INWARD' ? '#10b981' : theme.text,
                            fontWeight: '800',
                          },
                        ]}
                      >
                        INWARD
                      </Text>
                      <Text
                        style={[
                          styles.flowButtonSub,
                          { color: theme.textMuted },
                        ]}
                      >
                        Received Letter
                      </Text>
                    </View>
                  </TouchableOpacity>

                  {/* OUTWARD Button */}
                  <TouchableOpacity
                    style={[
                      styles.flowButton,
                      flow === 'OUTWARD'
                        ? {
                            backgroundColor: 'rgba(59, 130, 246, 0.14)',
                            borderColor: '#3b82f6',
                            borderWidth: 2,
                          }
                        : {
                            backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                            borderColor: isDark ? '#262626' : '#e2e8f0',
                            borderWidth: 1,
                          },
                    ]}
                    onPress={() => setFlow('OUTWARD')}
                    activeOpacity={0.8}
                  >
                    <Feather
                      name="arrow-up-right"
                      size={18}
                      color={flow === 'OUTWARD' ? '#3b82f6' : theme.textMuted}
                    />
                    <View>
                      <Text
                        style={[
                          styles.flowButtonTitle,
                          {
                            color: flow === 'OUTWARD' ? '#3b82f6' : theme.text,
                            fontWeight: '800',
                          },
                        ]}
                      >
                        OUTWARD
                      </Text>
                      <Text
                        style={[
                          styles.flowButtonSub,
                          { color: theme.textMuted },
                        ]}
                      >
                        Dispatched Letter
                      </Text>
                    </View>
                  </TouchableOpacity>
                </View>
              </View>

              {/* 2. Document Title */}
              <View style={styles.section}>
                <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
                  DOCUMENT TITLE / SUBJECT <Text style={{ color: '#ef4444' }}>*</Text>
                </Text>
                <TextInput
                  style={[
                    styles.textInput,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                      color: theme.text,
                    },
                  ]}
                  placeholder="E.g. Agreement Copy, Tax Demand Notice..."
                  placeholderTextColor={theme.textMuted}
                  value={title}
                  onChangeText={setTitle}
                />
              </View>

              {/* 3. Other Party */}
              <View style={styles.section}>
                <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
                  {flow === 'INWARD' ? 'RECEIVED FROM (SENDER)' : 'DISPATCHED TO (RECEIVER)'}{' '}
                  <Text style={{ color: '#ef4444' }}>*</Text>
                </Text>
                <TextInput
                  style={[
                    styles.textInput,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                      color: theme.text,
                    },
                  ]}
                  placeholder={
                    flow === 'INWARD'
                      ? 'Sender company or individual name'
                      : 'Recipient company or individual name'
                  }
                  placeholderTextColor={theme.textMuted}
                  value={otherParty}
                  onChangeText={setOtherParty}
                />
              </View>

              {/* 4. Assigned Staff */}
              <View style={styles.section}>
                <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
                  ASSIGNED STAFF (OPTIONAL)
                </Text>

                <TouchableOpacity
                  style={[
                    styles.pickerTrigger,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                  onPress={() => setShowStaffPicker(true)}
                  activeOpacity={0.8}
                >
                  <View style={styles.pickerTriggerLeft}>
                    <Feather
                      name="user-check"
                      size={16}
                      color={selectedStaffName ? '#6366f1' : theme.textMuted}
                    />
                    <Text
                      style={[
                        styles.pickerTriggerText,
                        {
                          color: selectedStaffName ? theme.text : theme.textMuted,
                          fontWeight: selectedStaffName ? '700' : '500',
                        },
                      ]}
                      numberOfLines={1}
                    >
                      {selectedStaffName || 'None (General Registry)'}
                    </Text>
                  </View>

                  <Feather name="chevron-down" size={16} color={theme.textMuted} />
                </TouchableOpacity>

                {staffId ? (
                  <TouchableOpacity
                    style={styles.clearStaffBtn}
                    onPress={() => setStaffId('')}
                  >
                    <Text style={styles.clearStaffText}>Remove Assigned Staff</Text>
                  </TouchableOpacity>
                ) : null}
              </View>

              {/* 5. Physical Storage Location */}
              <View style={styles.section}>
                <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
                  PHYSICAL STORAGE LOCATION
                </Text>
                <TextInput
                  style={[
                    styles.textInput,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                      color: theme.text,
                    },
                  ]}
                  placeholder="E.g. Cabinet A, Shelf 3, Filing Folder #12"
                  placeholderTextColor={theme.textMuted}
                  value={location}
                  onChangeText={setLocation}
                />
              </View>

              {/* 6. Confidential Toggle */}
              <View
                style={[
                  styles.confidentialCard,
                  {
                    backgroundColor: isConfidential
                      ? isDark
                        ? 'rgba(239, 68, 68, 0.12)'
                        : '#fef2f2'
                      : isDark
                      ? '#1a1a1a'
                      : '#f8fafc',
                    borderColor: isConfidential
                      ? isDark
                        ? 'rgba(239, 68, 68, 0.3)'
                        : '#fecaca'
                      : isDark
                      ? '#262626'
                      : '#e2e8f0',
                  },
                ]}
              >
                <View style={styles.confidentialTexts}>
                  <View style={styles.confidentialHeader}>
                    <Feather
                      name="lock"
                      size={14}
                      color={isConfidential ? '#ef4444' : theme.textSecondary}
                    />
                    <Text
                      style={[
                        styles.confidentialTitle,
                        {
                          color: isConfidential ? '#ef4444' : theme.text,
                          fontWeight: '800',
                        },
                      ]}
                    >
                      Confidential Document
                    </Text>
                  </View>
                  <Text style={[styles.confidentialSub, { color: theme.textMuted }]}>
                    Restricts viewing access to authorized personnel and managers.
                  </Text>
                </View>

                <Switch
                  value={isConfidential}
                  onValueChange={setIsConfidential}
                  trackColor={{ false: isDark ? '#333333' : '#e2e8f0', true: '#ef4444' }}
                  thumbColor="#ffffff"
                />
              </View>
            </ScrollView>

            {/* Bottom Actions */}
            <View
              style={[
                styles.modalFooter,
                {
                  borderTopColor: isDark ? '#262626' : '#f1f5f9',
                  paddingBottom: bottomInset,
                },
              ]}
            >
              <TouchableOpacity
                style={[
                  styles.cancelBtn,
                  { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
                ]}
                onPress={closeWithAnimation}
                disabled={submitting}
              >
                <Text style={[styles.cancelBtnText, { color: theme.textSecondary }]}>
                  Cancel
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.submitBtn,
                  {
                    backgroundColor: Brand.orange,
                    opacity: submitting ? 0.7 : 1,
                  },
                ]}
                onPress={handleSave}
                disabled={submitting}
                activeOpacity={0.8}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <>
                    <Feather
                      name={isEditMode ? 'check' : 'plus'}
                      size={16}
                      color="#ffffff"
                    />
                    <Text style={styles.submitBtnText}>
                      {isEditMode ? 'Save Changes' : 'Register Document'}
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </Animated.View>
        </KeyboardAvoidingView>

        {/* Staff Selection Sub-Modal */}
        {showStaffPicker && (
          <Modal
            visible={showStaffPicker}
            transparent
            animationType="fade"
            onRequestClose={() => setShowStaffPicker(false)}
          >
            <View style={styles.pickerBackdrop}>
              <View
                style={[
                  styles.pickerCard,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <View style={styles.pickerHeader}>
                  <Text style={[styles.pickerTitle, { color: theme.text }]}>
                    Select Assigned Staff
                  </Text>
                  <TouchableOpacity
                    onPress={() => setShowStaffPicker(false)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Feather name="x" size={18} color={theme.textMuted} />
                  </TouchableOpacity>
                </View>

                {/* Search input in picker */}
                <View
                  style={[
                    styles.pickerSearch,
                    {
                      backgroundColor: isDark ? '#141414' : '#f8fafc',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                >
                  <Feather name="search" size={14} color={theme.textMuted} />
                  <TextInput
                    style={[styles.pickerSearchInput, { color: theme.text }]}
                    placeholder="Search staff by name or dept..."
                    placeholderTextColor={theme.textMuted}
                    value={staffSearch}
                    onChangeText={setStaffSearch}
                  />
                </View>

                {/* Staff List */}
                <ScrollView style={{ maxHeight: 300 }}>
                  <TouchableOpacity
                    style={[
                      styles.staffItem,
                      !staffId && { backgroundColor: isDark ? '#222' : '#f1f5f9' },
                    ]}
                    onPress={() => {
                      setStaffId('');
                      setShowStaffPicker(false);
                    }}
                  >
                    <Feather name="minus-circle" size={16} color={theme.textMuted} />
                    <Text style={[styles.staffItemName, { color: theme.textSecondary }]}>
                      None (General Registry)
                    </Text>
                  </TouchableOpacity>

                  {loadingEmployees ? (
                    <ActivityIndicator size="small" color={Brand.orange} style={{ margin: 20 }} />
                  ) : filteredEmployees.length === 0 ? (
                    <Text style={[styles.noStaffText, { color: theme.textMuted }]}>
                      No employees match your search.
                    </Text>
                  ) : (
                    filteredEmployees.map((emp) => {
                      const name =
                        `${emp.firstName || ''} ${emp.lastName || ''}`.trim() ||
                        emp.username ||
                        'Staff';
                      const isSelected = staffId === emp.id;

                      return (
                        <TouchableOpacity
                          key={emp.id}
                          style={[
                            styles.staffItem,
                            isSelected && {
                              backgroundColor: isDark
                                ? 'rgba(249, 115, 22, 0.15)'
                                : '#fff7ed',
                            },
                          ]}
                          onPress={() => {
                            setStaffId(emp.id);
                            setShowStaffPicker(false);
                          }}
                        >
                          <Feather
                            name="user"
                            size={16}
                            color={isSelected ? Brand.orange : theme.textMuted}
                          />
                          <View style={{ flex: 1 }}>
                            <Text
                              style={[
                                styles.staffItemName,
                                {
                                  color: isSelected ? Brand.orange : theme.text,
                                  fontWeight: isSelected ? '800' : '600',
                                },
                              ]}
                            >
                              {name}
                            </Text>
                            {emp.department?.name && (
                              <Text
                                style={[
                                  styles.staffItemDept,
                                  { color: theme.textMuted },
                                ]}
                              >
                                {emp.department.name}
                              </Text>
                            )}
                          </View>
                          {isSelected && (
                            <Feather name="check" size={16} color={Brand.orange} />
                          )}
                        </TouchableOpacity>
                      );
                    })
                  )}
                </ScrollView>
              </View>
            </View>
          </Modal>
        )}
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderBottomWidth: 0,
    maxHeight: '92%',
    overflow: 'hidden',
  },
  dragHandleWrap: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  dragHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  modalSubtitle: {
    fontSize: 11,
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
  formContent: {
    padding: 20,
    gap: 16,
  },
  section: {
    gap: 6,
  },
  fieldLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  flowButtonGroup: {
    flexDirection: 'row',
    gap: 10,
  },
  flowButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 14,
  },
  flowButtonTitle: {
    fontSize: 13,
  },
  flowButtonSub: {
    fontSize: 10,
    marginTop: 1,
  },
  textInput: {
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 13,
    fontWeight: '600',
  },
  pickerTrigger: {
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pickerTriggerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    marginRight: 8,
  },
  pickerTriggerText: {
    fontSize: 13,
  },
  clearStaffBtn: {
    alignSelf: 'flex-start',
    marginTop: 4,
  },
  clearStaffText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#ef4444',
  },
  confidentialCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  confidentialTexts: {
    flex: 1,
    marginRight: 12,
  },
  confidentialHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  confidentialTitle: {
    fontSize: 13,
  },
  confidentialSub: {
    fontSize: 11,
    lineHeight: 15,
  },
  modalFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderTopWidth: 1,
    gap: 10,
  },
  cancelBtn: {
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  submitBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 14,
  },
  submitBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#ffffff',
  },
  pickerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  pickerCard: {
    width: '100%',
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
  },
  pickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  pickerTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  pickerSearch: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 10,
    gap: 6,
  },
  pickerSearchInput: {
    flex: 1,
    fontSize: 12,
    paddingVertical: 0,
  },
  staffItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: 10,
    marginBottom: 4,
  },
  staffItemName: {
    fontSize: 13,
  },
  staffItemDept: {
    fontSize: 11,
  },
  noStaffText: {
    fontSize: 12,
    textAlign: 'center',
    marginVertical: 16,
  },
});

