// Breadcrumb: bas_mobile/src/components/staff/proposals/CreateProposalModal.tsx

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
import { useAuth } from '../../../context/AuthContext';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { Calendar } from '../../common/Calendar';
import {
  CreateProposalPayload,
  DropdownItem,
  EmployeeLiteItem,
  crmProposalService,
} from '../../../services/crmProposalService';

interface CreateProposalModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (payload: CreateProposalPayload) => Promise<void>;
  leads: DropdownItem[];
  opportunities: DropdownItem[];
  employees: EmployeeLiteItem[];
}

export const CreateProposalModal: React.FC<CreateProposalModalProps> = ({
  visible,
  onClose,
  onSubmit,
  leads,
  opportunities,
  employees,
}) => {
  const { isDark } = useTheme();
  const { apiUrl, token } = useAuth();
  const [localEmployees, setLocalEmployees] = useState<EmployeeLiteItem[]>([]);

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
  const [linkType, setLinkType] = useState<'OPPORTUNITY' | 'LEAD'>('OPPORTUNITY');
  const [selectedEntityId, setSelectedEntityId] = useState('');
  const [subject, setSubject] = useState('');
  const [assignedToEmployeeId, setAssignedToEmployeeId] = useState('');
  const [dueDateStr, setDueDateStr] = useState('');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Pickers State
  const [showEntityPicker, setShowEntityPicker] = useState(false);
  const [entityPickerSearch, setEntityPickerSearch] = useState('');
  const [showEmployeePicker, setShowEmployeePicker] = useState(false);
  const [employeePickerSearch, setEmployeePickerSearch] = useState('');
  const [showCalendar, setShowCalendar] = useState(false);

  // Initialize or reset form on open
  useEffect(() => {
    if (visible) {
      setLinkType('OPPORTUNITY');
      setSelectedEntityId('');
      setSubject('');
      setAssignedToEmployeeId('');
      setDetails('');
      setShowEntityPicker(false);
      setShowEmployeePicker(false);
      setShowCalendar(false);
      setEntityPickerSearch('');
      setEmployeePickerSearch('');

      // Auto-fetch employees if props list is empty
      if ((!employees || employees.length === 0) && apiUrl && token) {
        crmProposalService
          .fetchEmployeesOptions(apiUrl, token)
          .then((emps) => {
            if (emps && emps.length > 0) {
              setLocalEmployees(emps);
            }
          })
          .catch(() => {});
      }

      // Default due date to 7 days from now
      const defaultDate = new Date();
      defaultDate.setDate(defaultDate.getDate() + 7);
      const yyyy = defaultDate.getFullYear();
      const mm = String(defaultDate.getMonth() + 1).padStart(2, '0');
      const dd = String(defaultDate.getDate()).padStart(2, '0');
      setDueDateStr(`${yyyy}-${mm}-${dd}`);
    }
  }, [visible, employees, apiUrl, token]);

  // Active employees list (prefer props, fallback to locally fetched)
  const activeEmployees = useMemo(() => {
    return employees && employees.length > 0 ? employees : localEmployees;
  }, [employees, localEmployees]);

  // Selected Entity details
  const selectedEntityObj = useMemo(() => {
    const list = linkType === 'LEAD' ? leads : opportunities;
    return list.find((item) => item.id === selectedEntityId);
  }, [linkType, leads, opportunities, selectedEntityId]);

  // Selected Employee details
  const selectedEmployeeObj = useMemo(() => {
    return activeEmployees.find((emp) => emp.id === assignedToEmployeeId);
  }, [activeEmployees, assignedToEmployeeId]);

  // Auto-fill subject when entity selected
  const handleSelectEntity = (item: DropdownItem) => {
    setSelectedEntityId(item.id);
    setShowEntityPicker(false);
    if (!subject.trim() || subject.startsWith('Proposal for ')) {
      setSubject(`Proposal for ${item.label}`);
    }
  };

  // Filtered entities list
  const filteredEntities = useMemo(() => {
    const list = linkType === 'LEAD' ? leads : opportunities;
    if (!entityPickerSearch.trim()) return list;
    const q = entityPickerSearch.trim().toLowerCase();
    return list.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        (item.subLabel && item.subLabel.toLowerCase().includes(q))
    );
  }, [linkType, leads, opportunities, entityPickerSearch]);

  // Filtered employees list
  const filteredEmployees = useMemo(() => {
    if (!employeePickerSearch.trim()) return activeEmployees;
    const q = employeePickerSearch.trim().toLowerCase();
    return activeEmployees.filter(
      (emp) =>
        (emp.name || '').toLowerCase().includes(q) ||
        (emp.designation && emp.designation.toLowerCase().includes(q))
    );
  }, [activeEmployees, employeePickerSearch]);

  const handleSubmit = async () => {
    if (!subject.trim()) {
      Alert.alert('Required', 'Please enter a Subject for the proposal.');
      return;
    }
    if (!selectedEntityId) {
      Alert.alert(
        'Required',
        `Please select the related ${linkType === 'LEAD' ? 'Lead' : 'Opportunity'}.`
      );
      return;
    }

    try {
      setSubmitting(true);
      const payload: CreateProposalPayload = {
        subject: subject.trim(),
        details: details.trim() || undefined,
        dueAt: dueDateStr ? new Date(dueDateStr).toISOString() : null,
        opportunityId: linkType === 'OPPORTUNITY' ? selectedEntityId : null,
        leadId: linkType === 'LEAD' ? selectedEntityId : null,
        assignedToEmployeeId: assignedToEmployeeId || null,
      };

      await onSubmit(payload);
      closeWithAnimation();
    } catch (err: any) {
      Alert.alert('Submission Error', err.message || 'Failed to create proposal request');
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
        else if (showEntityPicker) setShowEntityPicker(false);
        else if (showEmployeePicker) setShowEmployeePicker(false);
        else closeWithAnimation();
      }}
    >
      <View style={styles.overlay}>
        <TouchableOpacity
          style={styles.dismissArea}
          activeOpacity={1}
          onPress={() => {
            if (showCalendar) setShowCalendar(false);
            else if (showEntityPicker) setShowEntityPicker(false);
            else if (showEmployeePicker) setShowEmployeePicker(false);
            else handleBackdropPress();
          }}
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
          {/* Drag Handle */}
          <View style={styles.dragHandleContainer}>
            <View
              style={[
                styles.dragHandle,
                { backgroundColor: isDark ? '#404040' : '#cbd5e1' },
              ]}
            />
          </View>

          {/* Modal Header */}
          <View
            style={[
              styles.headerRow,
              { borderBottomColor: isDark ? '#262626' : '#f1f5f9' },
            ]}
          >
            <View style={{ flex: 1, paddingRight: 8 }}>
              <Text
                style={[
                  styles.titleText,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                New Proposal Request
              </Text>
              <Text style={styles.subtitleText}>
                Draft or assign a commercial proposal request
              </Text>
            </View>

            <TouchableOpacity
              style={[
                styles.closeButton,
                { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
              ]}
              onPress={closeWithAnimation}
            >
              <Feather
                name="x"
                size={18}
                color={isDark ? '#a3a3a3' : '#64748b'}
              />
            </TouchableOpacity>
          </View>

          {/* Scrollable Form */}
          <ScrollView
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
          >
            {/* Related Entity Segment Toggle */}
            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                Related Record <Text style={{ color: '#ef4444' }}>*</Text>
              </Text>
              <View
                style={[
                  styles.segmentedControl,
                  {
                    backgroundColor: isDark ? '#1f1f1f' : '#f1f5f9',
                    borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                  },
                ]}
              >
                <TouchableOpacity
                  style={[
                    styles.segmentButton,
                    linkType === 'OPPORTUNITY' && {
                      backgroundColor: isDark ? '#2e1065' : '#ffffff',
                      shadowColor: '#000',
                      shadowOffset: { width: 0, height: 1 },
                      shadowOpacity: 0.1,
                      shadowRadius: 2,
                      elevation: 2,
                    },
                  ]}
                  onPress={() => {
                    setLinkType('OPPORTUNITY');
                    setSelectedEntityId('');
                  }}
                  activeOpacity={0.8}
                >
                  <Feather
                    name="trending-up"
                    size={13}
                    color={
                      linkType === 'OPPORTUNITY'
                        ? isDark
                          ? '#c4b5fd'
                          : '#6366f1'
                        : isDark
                        ? '#737373'
                        : '#64748b'
                    }
                    style={{ marginRight: 6 }}
                  />
                  <Text
                    style={[
                      styles.segmentText,
                      {
                        color:
                          linkType === 'OPPORTUNITY'
                            ? isDark
                              ? '#ffffff'
                              : '#4338ca'
                            : isDark
                            ? '#737373'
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
                    styles.segmentButton,
                    linkType === 'LEAD' && {
                      backgroundColor: isDark ? '#431407' : '#ffffff',
                      shadowColor: '#000',
                      shadowOffset: { width: 0, height: 1 },
                      shadowOpacity: 0.1,
                      shadowRadius: 2,
                      elevation: 2,
                    },
                  ]}
                  onPress={() => {
                    setLinkType('LEAD');
                    setSelectedEntityId('');
                  }}
                  activeOpacity={0.8}
                >
                  <Feather
                    name="target"
                    size={13}
                    color={
                      linkType === 'LEAD'
                        ? Brand.orange
                        : isDark
                        ? '#737373'
                        : '#64748b'
                    }
                    style={{ marginRight: 6 }}
                  />
                  <Text
                    style={[
                      styles.segmentText,
                      {
                        color:
                          linkType === 'LEAD'
                            ? isDark
                              ? '#ffffff'
                              : Brand.orange
                            : isDark
                            ? '#737373'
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

            {/* Entity Dropdown Selector */}
            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                Select {linkType === 'LEAD' ? 'Lead' : 'Opportunity'}{' '}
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
                onPress={() => setShowEntityPicker(true)}
                activeOpacity={0.7}
              >
                <View style={styles.dropdownValueRow}>
                  <Feather
                    name={linkType === 'LEAD' ? 'target' : 'trending-up'}
                    size={14}
                    color={linkType === 'LEAD' ? Brand.orange : '#6366f1'}
                    style={{ marginRight: 8 }}
                  />
                  <Text
                    style={[
                      styles.dropdownSelectText,
                      {
                        color: selectedEntityObj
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
                    {selectedEntityObj
                      ? selectedEntityObj.label
                      : `Choose ${linkType === 'LEAD' ? 'a lead...' : 'an opportunity...'}`}
                  </Text>
                </View>
                <Feather
                  name="chevron-down"
                  size={16}
                  color={isDark ? '#737373' : '#94a3b8'}
                />
              </TouchableOpacity>
            </View>

            {/* Subject Input */}
            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                Subject <Text style={{ color: '#ef4444' }}>*</Text>
              </Text>
              <TextInput
                style={[
                  styles.textInput,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                    color: isDark ? '#ffffff' : '#0f172a',
                  },
                ]}
                placeholder="e.g. Enterprise Commercial Proposal"
                placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                value={subject}
                onChangeText={setSubject}
              />
            </View>

            {/* Assignee & Due Date Row */}
            <View style={styles.rowTwoCol}>
              {/* Assignee Dropdown */}
              <View style={[styles.formGroup, { flex: 1 }]}>
                <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                  Assign To
                </Text>
                <TouchableOpacity
                  style={[
                    styles.dropdownSelect,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                    },
                  ]}
                  onPress={() => setShowEmployeePicker(true)}
                  activeOpacity={0.7}
                >
                  <View style={styles.dropdownValueRow}>
                    <Feather
                      name="user-check"
                      size={13}
                      color="#3b82f6"
                      style={{ marginRight: 6 }}
                    />
                    <Text
                      style={[
                        styles.dropdownSelectText,
                        {
                          color: selectedEmployeeObj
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
                      {selectedEmployeeObj ? selectedEmployeeObj.name : 'Unassigned'}
                    </Text>
                  </View>
                  <Feather
                    name="chevron-down"
                    size={14}
                    color={isDark ? '#737373' : '#94a3b8'}
                  />
                </TouchableOpacity>
              </View>

              {/* Due Date with Calendar Trigger */}
              <View style={[styles.formGroup, { flex: 1 }]}>
                <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                  Target Due Date
                </Text>
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => setShowCalendar(true)}
                  style={[
                    styles.dropdownSelect,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: showCalendar
                        ? '#8b5cf6'
                        : isDark
                        ? '#2e2e2e'
                        : '#e2e8f0',
                    },
                  ]}
                >
                  <View style={styles.dropdownValueRow}>
                    <Feather
                      name="calendar"
                      size={13}
                      color="#8b5cf6"
                      style={{ marginRight: 6 }}
                    />
                    <Text
                      style={[
                        styles.dropdownSelectText,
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
                    size={14}
                    color={isDark ? '#737373' : '#94a3b8'}
                  />
                </TouchableOpacity>
              </View>
            </View>

            {/* Details & Requirements Textarea */}
            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                Details & Requirements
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
                placeholder="Outline specific sections, pricing parameters, or client requirements..."
                placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                value={details}
                onChangeText={setDetails}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
              />
            </View>
          </ScrollView>

          {/* Submit Footer */}
          <View
            style={[
              styles.footer,
              {
                backgroundColor: isDark ? '#141414' : '#ffffff',
                borderTopColor: isDark ? '#262626' : '#f1f5f9',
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
              <Text
                style={[
                  styles.cancelBtnText,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                Cancel
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.submitBtn, { backgroundColor: Brand.orange }]}
              onPress={handleSubmit}
              disabled={submitting}
              activeOpacity={0.8}
            >
              <Feather name="file-text" size={15} color="#ffffff" />
              <Text style={styles.submitBtnText}>
                {submitting ? 'Creating...' : 'Create Request'}
              </Text>
            </TouchableOpacity>
          </View>
        </Animated.View>

        {/* --- Entity Picker Modal --- */}
        {showEntityPicker && (
          <View style={styles.pickerOverlay}>
            <TouchableOpacity
              style={styles.pickerDismissArea}
              activeOpacity={1}
              onPress={() => setShowEntityPicker(false)}
            />
            <View
              style={[
                styles.pickerCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                  borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                },
              ]}
            >
              <View style={styles.pickerHeader}>
                <Text
                  style={[
                    styles.pickerTitle,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  Choose {linkType === 'LEAD' ? 'Lead' : 'Opportunity'}
                </Text>
                <TouchableOpacity onPress={() => setShowEntityPicker(false)}>
                  <Feather name="x" size={18} color={isDark ? '#a3a3a3' : '#64748b'} />
                </TouchableOpacity>
              </View>

              <View
                style={[
                  styles.pickerSearchBar,
                  {
                    backgroundColor: isDark ? '#141414' : '#f8fafc',
                    borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                  },
                ]}
              >
                <Feather
                  name="search"
                  size={14}
                  color={isDark ? '#737373' : '#94a3b8'}
                  style={{ marginRight: 6 }}
                />
                <TextInput
                  style={[
                    styles.pickerSearchInput,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                  placeholder="Search records..."
                  placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                  value={entityPickerSearch}
                  onChangeText={setEntityPickerSearch}
                  autoCorrect={false}
                />
              </View>

              <FlatList
                data={filteredEntities}
                keyExtractor={(item) => item.id}
                style={{ maxHeight: 280 }}
                renderItem={({ item }) => {
                  const isSelected = item.id === selectedEntityId;
                  return (
                    <TouchableOpacity
                      style={[
                        styles.pickerItem,
                        isSelected && {
                          backgroundColor: isDark
                            ? 'rgba(234, 88, 12, 0.15)'
                            : Brand.orangeBg,
                        },
                      ]}
                      onPress={() => handleSelectEntity(item)}
                    >
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[
                            styles.pickerItemTitle,
                            {
                              color: isSelected
                                ? Brand.orange
                                : isDark
                                ? '#ffffff'
                                : '#0f172a',
                            },
                          ]}
                          numberOfLines={1}
                        >
                          {item.label}
                        </Text>
                        {item.subLabel ? (
                          <Text style={styles.pickerItemSubtitle} numberOfLines={1}>
                            {item.subLabel}
                          </Text>
                        ) : null}
                      </View>
                      {isSelected && (
                        <Feather name="check" size={16} color={Brand.orange} />
                      )}
                    </TouchableOpacity>
                  );
                }}
                ListEmptyComponent={
                  <View style={styles.pickerEmpty}>
                    <Text style={styles.pickerEmptyText}>No records found</Text>
                  </View>
                }
              />
            </View>
          </View>
        )}

        {/* --- Employee Picker Modal --- */}
        {showEmployeePicker && (
          <View style={styles.pickerOverlay}>
            <TouchableOpacity
              style={styles.pickerDismissArea}
              activeOpacity={1}
              onPress={() => setShowEmployeePicker(false)}
            />
            <View
              style={[
                styles.pickerCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                  borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                },
              ]}
            >
              <View style={styles.pickerHeader}>
                <Text
                  style={[
                    styles.pickerTitle,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  Assign to Employee
                </Text>
                <TouchableOpacity onPress={() => setShowEmployeePicker(false)}>
                  <Feather name="x" size={18} color={isDark ? '#a3a3a3' : '#64748b'} />
                </TouchableOpacity>
              </View>

              <View
                style={[
                  styles.pickerSearchBar,
                  {
                    backgroundColor: isDark ? '#141414' : '#f8fafc',
                    borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                  },
                ]}
              >
                <Feather
                  name="search"
                  size={14}
                  color={isDark ? '#737373' : '#94a3b8'}
                  style={{ marginRight: 6 }}
                />
                <TextInput
                  style={[
                    styles.pickerSearchInput,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                  placeholder="Search employees..."
                  placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                  value={employeePickerSearch}
                  onChangeText={setEmployeePickerSearch}
                  autoCorrect={false}
                />
              </View>

              <FlatList
                data={[
                  { id: '', name: '-- Unassigned --', designation: 'Leave blank' },
                  ...filteredEmployees,
                ]}
                keyExtractor={(item) => item.id || 'unassigned'}
                style={{ maxHeight: 280 }}
                renderItem={({ item }) => {
                  const isSelected = item.id === assignedToEmployeeId;
                  return (
                    <TouchableOpacity
                      style={[
                        styles.pickerItem,
                        isSelected && {
                          backgroundColor: isDark
                            ? 'rgba(59, 130, 246, 0.15)'
                            : '#eff6ff',
                        },
                      ]}
                      onPress={() => {
                        setAssignedToEmployeeId(item.id);
                        setShowEmployeePicker(false);
                      }}
                    >
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[
                            styles.pickerItemTitle,
                            {
                              color: isSelected
                                ? '#2563eb'
                                : isDark
                                ? '#ffffff'
                                : '#0f172a',
                            },
                          ]}
                          numberOfLines={1}
                        >
                          {item.name}
                        </Text>
                        {item.designation ? (
                          <Text style={styles.pickerItemSubtitle} numberOfLines={1}>
                            {item.designation}
                          </Text>
                        ) : null}
                      </View>
                      {isSelected && (
                        <Feather name="check" size={16} color="#2563eb" />
                      )}
                    </TouchableOpacity>
                  );
                }}
              />
            </View>
          </View>
        )}

        {/* --- Interactive Calendar Modal --- */}
        {showCalendar && (
          <View style={styles.calendarOverlay}>
            <TouchableOpacity
              style={styles.calendarDismissArea}
              activeOpacity={1}
              onPress={() => setShowCalendar(false)}
            />
            <View
              style={[
                styles.calendarCard,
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
                title="Select Target Due Date"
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
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'flex-end',
  },
  dismissArea: {
    flex: 1,
  },
  sheetContainer: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
    paddingBottom: Platform.OS === 'ios' ? 32 : 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 10,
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
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  titleText: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  subtitleText: {
    color: '#94a3b8',
    fontSize: 11.5,
    marginTop: 2,
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollView: {
    maxHeight: 500,
  },
  scrollContent: {
    padding: 20,
    gap: 14,
  },
  formGroup: {
    gap: 6,
  },
  label: {
    fontSize: 11.5,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  segmentedControl: {
    flexDirection: 'row',
    borderRadius: 10,
    borderWidth: 1,
    padding: 3,
    gap: 4,
  },
  segmentButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 8,
  },
  segmentText: {
    fontSize: 12,
  },
  dropdownSelect: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 44,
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
    fontSize: 12.5,
    fontWeight: '600',
  },
  textInput: {
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 13,
    fontWeight: '500',
  },
  rowTwoCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  textArea: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 12,
    fontSize: 12.5,
    lineHeight: 18,
    minHeight: 80,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  cancelBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  submitBtn: {
    flex: 1.6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    gap: 6,
    shadowColor: Brand.orange,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 2,
  },
  submitBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },

  /* Pickers */
  pickerOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
    zIndex: 999,
  },
  pickerDismissArea: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  pickerCard: {
    width: '100%',
    maxWidth: 380,
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 8,
  },
  pickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  pickerTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  pickerSearchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 38,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 10,
    marginBottom: 10,
  },
  pickerSearchInput: {
    flex: 1,
    fontSize: 12,
    paddingVertical: 0,
  },
  pickerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderRadius: 8,
    gap: 8,
  },
  pickerItemTitle: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  pickerItemSubtitle: {
    color: '#94a3b8',
    fontSize: 11,
    marginTop: 1,
  },
  pickerEmpty: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
  },
  pickerEmptyText: {
    color: '#94a3b8',
    fontSize: 12,
  },

  /* Calendar Overlay */
  calendarOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
    zIndex: 999,
  },
  calendarDismissArea: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  calendarCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 20,
    borderWidth: 1,
    padding: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 8,
  },
});

