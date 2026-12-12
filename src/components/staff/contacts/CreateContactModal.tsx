// Breadcrumb: bas_mobile/src/components/staff/contacts/CreateContactModal.tsx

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
import { Calendar } from '../../common/Calendar';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import {
  CrmContact,
  CrmAccountOption,
} from '../../../services/crmContactService';

export interface CreateContactModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (payload: Partial<CrmContact>) => Promise<void>;
  initialContact: CrmContact | null;
  accounts: CrmAccountOption[];
}

export const CreateContactModal: React.FC<CreateContactModalProps> = ({
  visible,
  onClose,
  onSubmit,
  initialContact,
  accounts,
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

  const isEditing = Boolean(initialContact && initialContact.id);

  // Form Fields State
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [gender, setGender] = useState('MALE');
  const [designation, setDesignation] = useState('');
  const [createdAt, setCreatedAt] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [emailId, setEmailId] = useState('');
  const [accountId, setAccountId] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Searchable Account Picker State
  const [showAccountPicker, setShowAccountPicker] = useState(false);
  const [pickerSearch, setPickerSearch] = useState('');

  // Calendar Picker State
  const [showCalendar, setShowCalendar] = useState(false);

  useEffect(() => {
    if (visible) {
      setShowAccountPicker(false);
      setShowCalendar(false);
      setPickerSearch('');

      if (initialContact) {
        setFirstName(initialContact.firstName || '');
        setLastName(initialContact.lastName || '');
        setGender(initialContact.gender || 'MALE');
        setDesignation(initialContact.designation || '');
        setPhoneNumber(initialContact.phoneNumber || '');
        setEmailId(initialContact.emailId || '');
        setAccountId(initialContact.accountId || '');
        setNotes(initialContact.notes || '');
        setCreatedAt(
          initialContact.createdAt
            ? initialContact.createdAt.split('T')[0]
            : new Date().toISOString().split('T')[0]
        );
      } else {
        setFirstName('');
        setLastName('');
        setGender('MALE');
        setDesignation('');
        setPhoneNumber('');
        setEmailId('');
        setAccountId('');
        setNotes('');
        setCreatedAt(new Date().toISOString().split('T')[0]);
      }
    }
  }, [visible, initialContact]);

  const handlePhoneChange = (val: string) => {
    let clean = val;
    if (clean.startsWith('+')) {
      clean = '+' + clean.replace(/\D/g, '').slice(0, 15);
    } else {
      clean = clean.replace(/\D/g, '').slice(0, 10);
    }
    setPhoneNumber(clean);
  };

  const handleEmailChange = (val: string) => {
    setEmailId(val.replace(/\s/g, ''));
  };

  const selectedAccountObj = accounts.find((a) => a.id === accountId);

  const filteredAccounts = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    if (!q) return accounts;
    return accounts.filter((a) => a.name.toLowerCase().includes(q));
  }, [accounts, pickerSearch]);

  const handleSave = async () => {
    if (!firstName.trim()) {
      Alert.alert('Validation Error', 'Please enter a Contact First Name.');
      return;
    }

    if (phoneNumber && phoneNumber.replace(/\D/g, '').length < 10) {
      Alert.alert('Validation Error', 'Please enter a valid phone number (min 10 digits).');
      return;
    }

    if (emailId && emailId.trim()) {
      const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
      if (!emailRegex.test(emailId.trim())) {
        Alert.alert('Validation Error', 'Please enter a valid email address (e.g. name@domain.com).');
        return;
      }
    }

    setSubmitting(true);
    try {
      const payload: Partial<CrmContact> = {
        firstName: firstName.trim(),
        lastName: lastName.trim() || undefined,
        gender,
        designation: designation.trim() || undefined,
        createdAt: createdAt.trim() || undefined,
        phoneNumber: phoneNumber.trim() || undefined,
        emailId: emailId.trim() || undefined,
        accountId: accountId || undefined,
        notes: notes.trim() || undefined,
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
    <Modal
      visible={visible}
      animationType="none"
      transparent
      onRequestClose={() => {
        if (showCalendar) setShowCalendar(false);
        else if (showAccountPicker) setShowAccountPicker(false);
        else closeWithAnimation();
      }}
    >
      <View style={styles.overlay}>
        <TouchableOpacity
          style={styles.dismissArea}
          activeOpacity={1}
          onPress={() => {
            if (showCalendar) setShowCalendar(false);
            else if (showAccountPicker) setShowAccountPicker(false);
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
                {isEditing ? 'Edit Contact Details' : 'Add New Contact'}
              </Text>
              <Text style={[styles.subtitle, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
                {isEditing ? 'Update stakeholder profile and organization link' : 'Record a new key contact in your CRM rolodex'}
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
            {/* First & Last Name */}
            <View style={styles.rowTwoCol}>
              <View style={[styles.formGroup, { flex: 1 }]}>
                <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                  First Name <Text style={{ color: '#ef4444' }}>*</Text>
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
                  placeholder="e.g. Rajesh"
                  placeholderTextColor={isDark ? '#64748b' : '#94a3b8'}
                  value={firstName}
                  onChangeText={setFirstName}
                />
              </View>

              <View style={[styles.formGroup, { flex: 1 }]}>
                <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                  Last Name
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
                  placeholder="e.g. Verma"
                  placeholderTextColor={isDark ? '#64748b' : '#94a3b8'}
                  value={lastName}
                  onChangeText={setLastName}
                />
              </View>
            </View>

            {/* Date of Creation & Designation / Job Title */}
            <View style={styles.rowTwoCol}>
              <View style={[styles.formGroup, { flex: 1 }]}>
                <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                  Date of Creation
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
                          color: createdAt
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
                      {createdAt || 'YYYY-MM-DD'}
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
                  Designation / Job Title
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
                  placeholder="e.g. Finance Director"
                  placeholderTextColor={isDark ? '#64748b' : '#94a3b8'}
                  value={designation}
                  onChangeText={setDesignation}
                />
              </View>
            </View>

            {/* Phone & Email */}
            <View style={styles.rowTwoCol}>
              <View style={[styles.formGroup, { flex: 1 }]}>
                <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                  Phone Number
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
                  placeholder="10-digit mobile"
                  placeholderTextColor={isDark ? '#64748b' : '#94a3b8'}
                  keyboardType="phone-pad"
                  value={phoneNumber}
                  onChangeText={handlePhoneChange}
                />
              </View>

              <View style={[styles.formGroup, { flex: 1 }]}>
                <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                  Email Address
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
                  placeholder="name@domain.com"
                  placeholderTextColor={isDark ? '#64748b' : '#94a3b8'}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={emailId}
                  onChangeText={handleEmailChange}
                />
              </View>
            </View>

            {/* Gender Selector */}
            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>Gender</Text>
              <View style={styles.pillsRow}>
                {['MALE', 'FEMALE', 'OTHER'].map((g) => {
                  const isSel = gender === g;
                  return (
                    <TouchableOpacity
                      key={g}
                      style={[
                        styles.genderPill,
                        {
                          backgroundColor: isSel
                            ? isDark
                              ? primaryAlpha(0.15)
                              : Brand.orangeBg
                            : isDark
                            ? '#1a1a1a'
                            : '#f8fafc',
                          borderColor: isSel
                            ? Brand.orange
                            : isDark
                            ? '#2e2e2e'
                            : '#e2e8f0',
                        },
                      ]}
                      onPress={() => setGender(g)}
                      activeOpacity={0.7}
                    >
                      <Text
                        style={[
                          styles.genderPillText,
                          {
                            color: isSel
                              ? Brand.orange
                              : isDark
                              ? '#a3a3a3'
                              : '#64748b',
                            fontWeight: isSel ? '800' : '600',
                          },
                        ]}
                      >
                        {g}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Link to CRM Account Dropdown */}
            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                Link to CRM Account / Entity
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
                  setShowAccountPicker(true);
                }}
                activeOpacity={0.7}
              >
                <View style={styles.dropdownValueRow}>
                  <Feather name="briefcase" size={14} color={Brand.orange} style={{ marginRight: 8 }} />
                  <Text
                    style={[
                      styles.dropdownSelectText,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    {selectedAccountObj?.name || 'Select Linked Account (Optional)...'}
                  </Text>
                </View>
                <Feather name="chevron-down" size={16} color={isDark ? '#a3a3a3' : '#64748b'} />
              </TouchableOpacity>
            </View>

            {/* Notes / Background Details */}
            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                Background Notes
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
                placeholder="Enter client history, personal notes, or preferred communication channels..."
                placeholderTextColor={isDark ? '#64748b' : '#94a3b8'}
                multiline
                numberOfLines={3}
                value={notes}
                onChangeText={setNotes}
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
              style={[styles.submitBtn, { backgroundColor: Brand.orange }]}
              onPress={handleSave}
              disabled={submitting}
              activeOpacity={0.8}
            >
              {submitting ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <>
                  <Feather name={isEditing ? 'check' : 'plus'} size={15} color="#ffffff" />
                  <Text style={styles.submitBtnText}>
                    {isEditing ? 'Save Changes' : 'Create Contact'}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          {/* Searchable Account Picker Overlay */}
          {showAccountPicker && (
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
                  onPress={() => setShowAccountPicker(false)}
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
                    Select Linked Account
                  </Text>
                  <Text
                    style={[
                      styles.pickerHeaderSubtitle,
                      { color: isDark ? '#a3a3a3' : '#64748b' },
                    ]}
                  >
                    {filteredAccounts.length} accounts available
                  </Text>
                </View>

                <TouchableOpacity
                  onPress={() => setShowAccountPicker(false)}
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
                  placeholder="Search account by name..."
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

              {/* Option to clear / unselect account */}
              <TouchableOpacity
                style={[
                  styles.pickerItemRow,
                  { borderBottomColor: isDark ? '#1f1f1f' : '#f1f5f9' },
                ]}
                onPress={() => {
                  setAccountId('');
                  setShowAccountPicker(false);
                }}
              >
                <Text style={{ color: '#ef4444', fontSize: 13, fontWeight: '700' }}>
                  -- No Account Linked (Independent Contact) --
                </Text>
              </TouchableOpacity>

              {/* FlatList */}
              <FlatList
                data={filteredAccounts}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => {
                  const isSelected = accountId === item.id;
                  return (
                    <TouchableOpacity
                      style={[
                        styles.pickerItemRow,
                        {
                          borderBottomColor: isDark ? '#1f1f1f' : '#f1f5f9',
                          backgroundColor: isSelected
                            ? isDark
                              ? primaryAlpha(0.15)
                              : Brand.orangeBg
                            : 'transparent',
                        },
                      ]}
                      onPress={() => {
                        setAccountId(item.id);
                        setShowAccountPicker(false);
                      }}
                      activeOpacity={0.7}
                    >
                      <Text
                        style={[
                          styles.pickerItemLabel,
                          {
                            color: isSelected ? Brand.orange : isDark ? '#ffffff' : '#0f172a',
                            fontWeight: isSelected ? '800' : '600',
                          },
                        ]}
                      >
                        {item.name}
                      </Text>
                      {isSelected && <Feather name="check" size={18} color={Brand.orange} />}
                    </TouchableOpacity>
                  );
                }}
              />
            </View>
          )}
        </Animated.View>

        {/* Calendar Picker Modal Overlay */}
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
                selectedDate={createdAt || new Date().toISOString().split('T')[0]}
                onSelectDate={(dt) => {
                  setCreatedAt(dt);
                  setShowCalendar(false);
                }}
                onClose={() => setShowCalendar(false)}
                title="Select Date of Creation"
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
  input: {
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 13,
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
  dateInputWrapper: {
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  inputBare: {
    flex: 1,
    height: '100%',
    fontSize: 13,
    padding: 0,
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
  pillsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  genderPill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  genderPillText: {
    fontSize: 11,
    textTransform: 'uppercase',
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

