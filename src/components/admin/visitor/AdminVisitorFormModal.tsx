// Breadcrumb: bas_mobile/src/components/admin/visitor/AdminVisitorFormModal.tsx

import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Platform,
  KeyboardAvoidingView,
  ActivityIndicator,
  Animated,
  PanResponder,
  Alert,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useKeyboardOffset } from '../../../hooks/useKeyboardOffset';
import { hapticFeedback } from '../../../utils/haptics';
import { AdminEmployee } from '../../../services/adminEmployeeService';
import {
  Visit,
  adminVisitorService,
} from './adminVisitorService';

export interface AdminVisitorFormModalProps {
  visible: boolean;
  onClose: () => void;
  apiUrl: string;
  token: string;
  initialData?: Visit | null;
  employees: AdminEmployee[];
  onSaved: (saved: Visit, isEdit: boolean) => void;
}

export const AdminVisitorFormModal: React.FC<AdminVisitorFormModalProps> = ({
  visible,
  onClose,
  apiUrl,
  token,
  initialData,
  employees,
  onSaved,
}) => {
  const { isDark } = useTheme();
  const isEdit = Boolean(initialData);

  // Form Fields
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [company, setCompany] = useState('');
  const [purpose, setPurpose] = useState('');
  const [hostId, setHostId] = useState('');

  // Dropdown state for host employee
  const [hostDropdownOpen, setHostDropdownOpen] = useState(false);
  const [hostSearch, setHostSearch] = useState('');

  const [saving, setSaving] = useState(false);

  const {
    androidPaddingBottom,
    scrollViewRef,
    handleContainerLayout,
    registerFieldY,
    handleFieldFocus,
  } = useKeyboardOffset(visible);

  // Slide Animation & Drag-to-dismiss gesture
  const translateY = useRef(new Animated.Value(600)).current;

  const closeWithAnimation = () => {
    Animated.timing(translateY, {
      toValue: 600,
      duration: 200,
      useNativeDriver: true,
    }).start(() => {
      onClose();
    });
  };

  const headerPanResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: (_, gesture) =>
          gesture.dy > 6 && Math.abs(gesture.dy) > Math.abs(gesture.dx),
        onPanResponderMove: (_, gesture) => {
          if (gesture.dy > 0) {
            translateY.setValue(gesture.dy);
          }
        },
        onPanResponderRelease: (_, gesture) => {
          if (gesture.dy > 90 || gesture.vy > 0.6) {
            closeWithAnimation();
          } else {
            Animated.spring(translateY, {
              toValue: 0,
              useNativeDriver: true,
              bounciness: 4,
            }).start();
          }
        },
      }),
    []
  );

  useEffect(() => {
    if (visible) {
      if (initialData) {
        setName(initialData.visitor?.name || '');
        setMobile(initialData.visitor?.mobile || '');
        setCompany(initialData.visitor?.company || '');
        setPurpose(initialData.purpose || '');
        setHostId(initialData.hostId || initialData.host?.id || '');
      } else {
        setName('');
        setMobile('');
        setCompany('');
        setPurpose('');
        setHostId('');
      }
      setHostDropdownOpen(false);
      setHostSearch('');

      Animated.spring(translateY, {
        toValue: 0,
        useNativeDriver: true,
        bounciness: 4,
      }).start();
    }
  }, [visible, initialData]);

  // Filtered employees for Host Selection
  const filteredHosts = useMemo(() => {
    const q = hostSearch.trim().toLowerCase();
    const activeEmps = employees.filter(
      (e) => (e.status || '').toUpperCase() === 'ACTIVE' || e.id === hostId
    );
    if (!q) return activeEmps;
    return activeEmps.filter((e) => {
      const full = `${e.firstName || ''} ${e.lastName || ''}`.toLowerCase();
      const desig = (e.designation || '').toLowerCase();
      return full.includes(q) || desig.includes(q);
    });
  }, [employees, hostSearch, hostId]);

  const selectedHost = useMemo(() => {
    return employees.find((e) => e.id === hostId);
  }, [employees, hostId]);

  const handleMobileChange = (text: string) => {
    const cleaned = text.replace(/\D/g, '').slice(0, 10);
    setMobile(cleaned);
  };

  const handleSave = async () => {
    const trimmedName = name.trim();
    const trimmedMobile = mobile.trim();
    const trimmedPurpose = purpose.trim();

    if (!trimmedName) {
      hapticFeedback.error();
      Alert.alert('Validation Error', 'Please enter visitor full name.');
      return;
    }

    if (trimmedMobile.length !== 10) {
      hapticFeedback.error();
      Alert.alert(
        'Validation Error',
        'Please enter a valid 10-digit mobile number.'
      );
      return;
    }

    if (!hostId) {
      hapticFeedback.error();
      Alert.alert('Validation Error', 'Please select a meeting host employee.');
      return;
    }

    if (!trimmedPurpose) {
      hapticFeedback.error();
      Alert.alert('Validation Error', 'Please specify the purpose of visit.');
      return;
    }

    setSaving(true);
    try {
      let saved: Visit;
      if (isEdit && initialData?.id) {
        saved = await adminVisitorService.update(apiUrl, token, initialData.id, {
          name: trimmedName,
          mobile: trimmedMobile,
          company: company.trim() || undefined,
          purpose: trimmedPurpose,
          hostId,
        });
      } else {
        saved = await adminVisitorService.create(apiUrl, token, {
          name: trimmedName,
          mobile: trimmedMobile,
          company: company.trim() || undefined,
          purpose: trimmedPurpose,
          hostId,
        });
      }

      hapticFeedback.success();
      onSaved(saved, isEdit);
      closeWithAnimation();
    } catch (err: any) {
      hapticFeedback.error();
      Alert.alert('Save Failed', err?.message || 'Could not save visitor entry.');
    } finally {
      setSaving(false);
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
      <View style={styles.overlay}>
        <TouchableOpacity
          style={styles.backdrop}
          activeOpacity={1}
          onPress={closeWithAnimation}
        />

        <Animated.View
          style={[
            styles.sheetContainer,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              transform: [{ translateY }],
            },
          ]}
          onLayout={handleContainerLayout}
        >
          {/* Slide Down Drag Handle */}
          <View {...headerPanResponder.panHandlers} style={styles.dragHandleBar}>
            <View
              style={[
                styles.dragHandle,
                { backgroundColor: isDark ? '#333333' : '#cbd5e1' },
              ]}
            />
          </View>

          {/* Modal Header Bar */}
          <View
            {...headerPanResponder.panHandlers}
            style={[
              styles.headerBar,
              { borderBottomColor: isDark ? '#262626' : '#e2e8f0' },
            ]}
          >
            <View>
              <Text
                style={[
                  styles.headerTitle,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                {isEdit ? 'Edit Visitor Entry' : 'New Visitor Check-In'}
              </Text>
              <Text
                style={[
                  styles.headerSubtitle,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                {isEdit
                  ? 'Update visit information and host details'
                  : 'Log entry for guest arriving at office reception'}
              </Text>
            </View>

            <TouchableOpacity
              style={[
                styles.closeIconBtn,
                { backgroundColor: isDark ? '#1f1f1f' : '#f1f5f9' },
              ]}
              onPress={closeWithAnimation}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather
                name="x"
                size={16}
                color={isDark ? '#d4d4d4' : '#475569'}
              />
            </TouchableOpacity>
          </View>

          {/* Form Scroll Area */}
          <ScrollView
            ref={scrollViewRef}
            style={styles.formScroll}
            contentContainerStyle={[
              styles.formScrollInner,
              { paddingBottom: 220 + androidPaddingBottom },
            ]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
              {/* Field 1: Visitor Full Name */}
              <View
                style={styles.fieldGroup}
                onLayout={(e) => registerFieldY('name', e.nativeEvent.layout.y)}
              >
                <Text
                  style={[
                    styles.fieldLabel,
                    { color: isDark ? '#a3a3a3' : '#475569' },
                  ]}
                >
                  VISITOR NAME <Text style={{ color: '#ef4444' }}>*</Text>
                </Text>
                <View
                  style={[
                    styles.inputBox,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                >
                  <Feather
                    name="user"
                    size={15}
                    color={isDark ? '#737373' : '#94a3b8'}
                    style={styles.inputIcon}
                  />
                  <TextInput
                    style={[
                      styles.textInput,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                    placeholder="e.g. Rahul Sharma"
                    placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                    value={name}
                    onChangeText={setName}
                    autoCapitalize="words"
                    onFocus={() => handleFieldFocus('name')}
                  />
                </View>
              </View>

              {/* Field 2: Mobile Number */}
              <View
                style={styles.fieldGroup}
                onLayout={(e) => registerFieldY('mobile', e.nativeEvent.layout.y)}
              >
                <Text
                  style={[
                    styles.fieldLabel,
                    { color: isDark ? '#a3a3a3' : '#475569' },
                  ]}
                >
                  MOBILE NUMBER <Text style={{ color: '#ef4444' }}>*</Text>
                </Text>
                <View
                  style={[
                    styles.inputBox,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                >
                  <Feather
                    name="phone"
                    size={15}
                    color={isDark ? '#737373' : '#94a3b8'}
                    style={styles.inputIcon}
                  />
                  <TextInput
                    style={[
                      styles.textInput,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                    placeholder="10-digit mobile number"
                    placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                    value={mobile}
                    onChangeText={handleMobileChange}
                    keyboardType="number-pad"
                    maxLength={10}
                    onFocus={() => handleFieldFocus('mobile')}
                  />
                </View>
              </View>

              {/* Field 3: Company / Organization */}
              <View
                style={styles.fieldGroup}
                onLayout={(e) => registerFieldY('company', e.nativeEvent.layout.y)}
              >
                <Text
                  style={[
                    styles.fieldLabel,
                    { color: isDark ? '#a3a3a3' : '#475569' },
                  ]}
                >
                  COMPANY / ORGANIZATION (OPTIONAL)
                </Text>
                <View
                  style={[
                    styles.inputBox,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                >
                  <Feather
                    name="briefcase"
                    size={15}
                    color={isDark ? '#737373' : '#94a3b8'}
                    style={styles.inputIcon}
                  />
                  <TextInput
                    style={[
                      styles.textInput,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                    placeholder="e.g. Acme Innovations Pvt Ltd"
                    placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                    value={company}
                    onChangeText={setCompany}
                    onFocus={() => handleFieldFocus('company')}
                  />
                </View>
              </View>

            {/* Field 4: Meeting Host */}
            <View style={styles.fieldGroup}>
              <Text
                style={[
                  styles.fieldLabel,
                  { color: isDark ? '#a3a3a3' : '#475569' },
                ]}
              >
                MEETING HOST <Text style={{ color: '#ef4444' }}>*</Text>
              </Text>
              <TouchableOpacity
                style={[
                  styles.inputBox,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: hostDropdownOpen
                      ? Brand.orange
                      : isDark
                      ? '#262626'
                      : '#e2e8f0',
                  },
                ]}
                onPress={() => {
                  hapticFeedback.selection();
                  setHostDropdownOpen((prev) => !prev);
                }}
                activeOpacity={0.8}
              >
                <Feather
                  name="user-check"
                  size={15}
                  color={
                    selectedHost ? Brand.orange : isDark ? '#737373' : '#94a3b8'
                  }
                  style={styles.inputIcon}
                />
                <Text
                  style={[
                    styles.pickerText,
                    selectedHost
                      ? { color: isDark ? '#ffffff' : '#0f172a', fontWeight: '600' }
                      : { color: isDark ? '#525252' : '#94a3b8' },
                  ]}
                  numberOfLines={1}
                >
                  {selectedHost
                    ? `${selectedHost.firstName} ${selectedHost.lastName}${
                        selectedHost.designation ? ` (${selectedHost.designation})` : ''
                      }`
                    : 'Select staff member...'}
                </Text>
                <Feather
                  name={hostDropdownOpen ? 'chevron-up' : 'chevron-down'}
                  size={16}
                  color={isDark ? '#737373' : '#94a3b8'}
                />
              </TouchableOpacity>

              {/* Host Searchable Dropdown List */}
              {hostDropdownOpen && (
                <View
                  style={[
                    styles.dropdownCard,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                      borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.dropdownSearchBox,
                      {
                        backgroundColor: isDark ? '#141414' : '#f8fafc',
                        borderColor: isDark ? '#262626' : '#e2e8f0',
                      },
                    ]}
                  >
                    <Feather
                      name="search"
                      size={13}
                      color={isDark ? '#737373' : '#94a3b8'}
                      style={{ marginRight: 6 }}
                    />
                    <TextInput
                      style={[
                        styles.dropdownSearchInput,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                      placeholder="Search staff..."
                      placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                      value={hostSearch}
                      onChangeText={setHostSearch}
                      autoCapitalize="none"
                    />
                  </View>

                  <ScrollView
                    nestedScrollEnabled
                    style={styles.dropdownList}
                    showsVerticalScrollIndicator
                  >
                    {filteredHosts.length === 0 ? (
                      <Text
                        style={[
                          styles.dropdownEmptyText,
                          { color: isDark ? '#737373' : '#94a3b8' },
                        ]}
                      >
                        No matching staff found
                      </Text>
                    ) : (
                      filteredHosts.map((emp) => {
                        const isSelected = emp.id === hostId;
                        return (
                          <TouchableOpacity
                            key={emp.id}
                            style={[
                              styles.dropdownItem,
                              isSelected && {
                                backgroundColor: isDark
                                  ? 'rgba(249, 115, 22, 0.12)'
                                  : '#fff7ed',
                              },
                            ]}
                            onPress={() => {
                              hapticFeedback.selection();
                              setHostId(emp.id);
                              setHostDropdownOpen(false);
                            }}
                          >
                            <View style={styles.dropdownItemContent}>
                              <Text
                                style={[
                                  styles.dropdownItemName,
                                  {
                                    color: isSelected
                                      ? Brand.orange
                                      : isDark
                                      ? '#ffffff'
                                      : '#0f172a',
                                    fontWeight: isSelected ? '700' : '500',
                                  },
                                ]}
                              >
                                {emp.firstName} {emp.lastName}
                              </Text>
                              {emp.designation && (
                                <Text
                                  style={[
                                    styles.dropdownItemSub,
                                    { color: isDark ? '#a3a3a3' : '#64748b' },
                                  ]}
                                >
                                  {emp.designation}
                                </Text>
                              )}
                            </View>
                            {isSelected && (
                              <Feather
                                name="check"
                                size={15}
                                color={Brand.orange}
                              />
                            )}
                          </TouchableOpacity>
                        );
                      })
                    )}
                  </ScrollView>
                </View>
              )}
            </View>

            {/* Field 5: Purpose of Visit */}
            <View
              style={styles.fieldGroup}
              onLayout={(e) => registerFieldY('purpose', e.nativeEvent.layout.y)}
            >
              <Text
                style={[
                  styles.fieldLabel,
                  { color: isDark ? '#a3a3a3' : '#475569' },
                ]}
              >
                PURPOSE OF VISIT <Text style={{ color: '#ef4444' }}>*</Text>
              </Text>
              <View
                style={[
                  styles.inputBox,
                  styles.textAreaBox,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <TextInput
                  style={[
                    styles.textAreaInput,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                  placeholder="e.g. Interview for Senior Backend Engineer position / Vendor product presentation"
                  placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                  value={purpose}
                  onChangeText={setPurpose}
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                  onFocus={() => {
                    handleFieldFocus('purpose');
                    setTimeout(() => {
                      scrollViewRef.current?.scrollToEnd({ animated: true });
                    }, 120);
                  }}
                />
              </View>
            </View>
          </ScrollView>

          {/* Action Footer Bar */}
          <View
            style={[
              styles.footerBar,
              {
                backgroundColor: isDark ? '#141414' : '#ffffff',
                borderTopColor: isDark ? '#262626' : '#e2e8f0',
              },
            ]}
          >
            <TouchableOpacity
              style={[
                styles.cancelBtn,
                {
                  backgroundColor: isDark ? '#1f1f1f' : '#f1f5f9',
                  borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                },
              ]}
              onPress={closeWithAnimation}
              disabled={saving}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.cancelBtnText,
                  { color: isDark ? '#d4d4d4' : '#475569' },
                ]}
              >
                Cancel
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.submitBtn,
                { backgroundColor: Brand.orange },
                saving && { opacity: 0.75 },
              ]}
              onPress={handleSave}
              disabled={saving}
              activeOpacity={0.85}
            >
              {saving ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <>
                  <Feather
                    name={isEdit ? 'check' : 'user-plus'}
                    size={16}
                    color="#ffffff"
                    style={{ marginRight: 6 }}
                  />
                  <Text style={styles.submitBtnText}>
                    {isEdit ? 'Update Entry' : 'Log Visitor Entry'}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
  },
  backdrop: {
    flex: 1,
  },
  sheetContainer: {
    maxHeight: '90%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingBottom: Platform.OS === 'ios' ? 24 : 12,
  },
  dragHandleBar: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  dragHandle: {
    width: 38,
    height: 4.5,
    borderRadius: 3,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.2,
    marginBottom: 2,
  },
  headerSubtitle: {
    fontSize: 12,
    fontWeight: '500',
  },
  closeIconBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formScroll: {
    flexGrow: 0,
  },
  formScrollInner: {
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 20,
  },
  fieldGroup: {
    marginBottom: 14,
  },
  fieldLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
    marginBottom: 6,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
  },
  inputIcon: {
    marginRight: 10,
  },
  textInput: {
    flex: 1,
    fontSize: 13.5,
    paddingVertical: 0,
    height: '100%',
  },
  pickerText: {
    flex: 1,
    fontSize: 13.5,
  },
  textAreaBox: {
    height: 84,
    paddingVertical: 10,
    alignItems: 'flex-start',
  },
  textAreaInput: {
    flex: 1,
    fontSize: 13,
    paddingVertical: 0,
    height: '100%',
  },
  dropdownCard: {
    marginTop: 6,
    borderRadius: 12,
    borderWidth: 1,
    padding: 8,
    maxHeight: 180,
  },
  dropdownSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 34,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 8,
    marginBottom: 6,
  },
  dropdownSearchInput: {
    flex: 1,
    fontSize: 12,
    paddingVertical: 0,
    height: '100%',
  },
  dropdownList: {
    maxHeight: 130,
  },
  dropdownEmptyText: {
    fontSize: 12,
    textAlign: 'center',
    paddingVertical: 10,
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: 8,
  },
  dropdownItemContent: {
    flex: 1,
  },
  dropdownItemName: {
    fontSize: 13,
  },
  dropdownItemSub: {
    fontSize: 11,
    marginTop: 1,
  },
  footerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 12,
    borderTopWidth: 1,
    gap: 10,
  },
  cancelBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  cancelBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  submitBtn: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
  },
  submitBtnText: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '800',
  },
});
