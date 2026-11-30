// Breadcrumb: bas_mobile/src/components/admin/officedoc/AdminOfficeDocFormModal.tsx

import React, { useState, useEffect, useMemo } from 'react';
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
  Switch,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { useKeyboardOffset } from '../../../hooks/useKeyboardOffset';
import { hapticFeedback } from '../../../utils/haptics';
import { AdminEmployee } from '../../../services/adminEmployeeService';
import {
  OfficeDoc,
  OfficeDocFlow,
  OfficeDocPayload,
  adminOfficeDocService,
} from './adminOfficeDocService';

export interface AdminOfficeDocFormModalProps {
  visible: boolean;
  onClose: () => void;
  apiUrl: string;
  token: string;
  initialData?: OfficeDoc | null;
  employees: AdminEmployee[];
  onSaved: (doc: OfficeDoc, isEdit: boolean) => void;
}

const getDeptName = (
  dept?: { id: string; name: string } | string | null
): string => {
  if (!dept) return '';
  if (typeof dept === 'string') return dept;
  return dept.name || '';
};

export const AdminOfficeDocFormModal: React.FC<AdminOfficeDocFormModalProps> = ({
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

  const [flow, setFlow] = useState<OfficeDocFlow>('INWARD');
  const [title, setTitle] = useState('');
  const [otherParty, setOtherParty] = useState('');
  const [staffId, setStaffId] = useState<string>('');
  const [location, setLocation] = useState('');
  const [isConfidential, setIsConfidential] = useState(false);

  // Staff Dropdown & Search state matching UserFormModal
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [dropdownSearch, setDropdownSearch] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const {
    translateY,
    panResponder,
    closeWithAnimation,
    handleBackdropPress,
    handleScroll,
    handleScrollEndDrag,
  } = useBottomSheetDismiss({ visible, onClose });

  const {
    androidPaddingBottom,
    scrollViewRef,
    handleContainerLayout,
    registerFieldY,
    handleFieldFocus,
  } = useKeyboardOffset(visible);

  useEffect(() => {
    if (!visible) return;
    setErrorMsg('');
    setDropdownOpen(false);
    setDropdownSearch('');

    if (initialData) {
      const normalizedFlow: OfficeDocFlow =
        (initialData.flow || '').toUpperCase() === 'OUTWARD'
          ? 'OUTWARD'
          : 'INWARD';
      setFlow(normalizedFlow);
      setTitle(initialData.title || '');
      setOtherParty(initialData.otherParty || '');
      setStaffId(initialData.staffId || initialData.staff?.id || '');
      setLocation(initialData.location || '');
      setIsConfidential(Boolean(initialData.isConfidential));
    } else {
      setFlow('INWARD');
      setTitle('');
      setOtherParty('');
      setStaffId('');
      setLocation('');
      setIsConfidential(false);
    }
  }, [visible, initialData]);

  const selectedEmployee = useMemo(() => {
    if (!staffId) return null;
    return employees.find((e) => e.id === staffId) || null;
  }, [staffId, employees]);

  const filteredEmployees = useMemo(() => {
    const q = dropdownSearch.trim().toLowerCase();
    if (!q) return employees;
    return employees.filter((e) => {
      const name = `${e.firstName || ''} ${e.lastName || ''}`.toLowerCase();
      const dept = getDeptName(e.department).toLowerCase();
      const email = (e.email || '').toLowerCase();
      return name.includes(q) || dept.includes(q) || email.includes(q);
    });
  }, [employees, dropdownSearch]);

  const handleSave = async () => {
    setErrorMsg('');

    if (!title.trim()) {
      setErrorMsg('Please enter a document title.');
      hapticFeedback.error();
      return;
    }
    if (!otherParty.trim()) {
      setErrorMsg(
        flow === 'INWARD'
          ? 'Please enter the sender or source party.'
          : 'Please enter the recipient or destination party.'
      );
      hapticFeedback.error();
      return;
    }

    setSaving(true);
    hapticFeedback.medium();

    try {
      const payload: OfficeDocPayload = {
        flow,
        title: title.trim(),
        otherParty: otherParty.trim(),
        staffId: staffId || null,
        location: location.trim() || null,
        isConfidential,
      };

      let resultDoc: OfficeDoc;
      if (isEdit && initialData?.id) {
        resultDoc = await adminOfficeDocService.update(
          apiUrl,
          token,
          initialData.id,
          payload
        );
      } else {
        resultDoc = await adminOfficeDocService.create(apiUrl, token, payload);
      }

      hapticFeedback.success();
      onSaved(resultDoc, isEdit);
      closeWithAnimation();
    } catch (err: any) {
      hapticFeedback.error();
      setErrorMsg(
        err?.message ||
          `Failed to ${isEdit ? 'update' : 'create'} office document.`
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={closeWithAnimation}
      statusBarTranslucent
    >
      <View style={styles.modalOverlay}>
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
              transform: [{ translateY }],
            },
          ]}
          {...panResponder.panHandlers}
          onLayout={handleContainerLayout}
        >
          {/* Top Pill Handle matching UserFormModal and DepartmentFormModal */}
          <View style={styles.handleContainer}>
            <View
              style={[
                styles.handleBar,
                { backgroundColor: isDark ? '#333333' : '#d1d5db' },
              ]}
            />
          </View>

          {/* Modal Header */}
          <View
            style={[
              styles.headerRow,
              { borderBottomColor: isDark ? '#262626' : '#f3f4f6' },
            ]}
          >
            <View style={{ flex: 1 }}>
              <Text
                style={[
                  styles.modalTitle,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                {isEdit ? 'Edit Office Document' : 'New Office Document'}
              </Text>
              <Text
                style={[
                  styles.modalSubtitle,
                  { color: isDark ? '#9ca3af' : '#64748b' },
                ]}
              >
                {isEdit
                  ? 'Update document records and storage rack'
                  : 'Register incoming or outgoing files'}
              </Text>
            </View>

            <TouchableOpacity
              onPress={closeWithAnimation}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              style={[
                styles.closeBtn,
                { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
              ]}
            >
              <Feather
                name="x"
                size={16}
                color={isDark ? '#9ca3af' : '#64748b'}
              />
            </TouchableOpacity>
          </View>

          {/* Inline Error Alert matching DepartmentFormModal & UserFormModal */}
          {errorMsg ? (
            <View style={styles.errorBanner}>
              <Feather
                name="alert-circle"
                size={14}
                color="#ef4444"
                style={{ marginRight: 6 }}
              />
              <Text style={styles.errorBannerText}>{errorMsg}</Text>
            </View>
          ) : null}

          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={{ flexShrink: 1 }}
          >
            <ScrollView
              ref={scrollViewRef}
              style={styles.scrollArea}
              contentContainerStyle={[
                styles.scrollContent,
                { paddingBottom: 24 + androidPaddingBottom },
              ]}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              onScroll={handleScroll}
              onScrollEndDrag={handleScrollEndDrag}
              scrollEventThrottle={16}
            >
              {/* Profile/Direction Selection Cards matching UserFormModal */}
              <View style={styles.fieldSection}>
                <Text
                  style={[
                    styles.inputLabel,
                    { color: isDark ? '#9ca3af' : '#475569' },
                  ]}
                >
                  DOCUMENT DIRECTION *
                </Text>

                <View style={styles.directionCardsRow}>
                  {/* INWARD CARD */}
                  <TouchableOpacity
                    style={[
                      styles.directionCard,
                      {
                        backgroundColor:
                          flow === 'INWARD'
                            ? isDark
                              ? 'rgba(16, 185, 129, 0.15)'
                              : '#ecfdf5'
                            : isDark
                            ? '#1a1a1a'
                            : '#ffffff',
                        borderColor:
                          flow === 'INWARD'
                            ? '#10b981'
                            : isDark
                            ? '#262626'
                            : '#e2e8f0',
                      },
                    ]}
                    onPress={() => {
                      hapticFeedback.selection();
                      setFlow('INWARD');
                    }}
                    activeOpacity={0.8}
                  >
                    <View style={styles.directionIconWrap}>
                      <Feather
                        name="arrow-down-left"
                        size={18}
                        color={
                          flow === 'INWARD'
                            ? '#10b981'
                            : isDark
                            ? '#9ca3af'
                            : '#64748b'
                        }
                      />
                    </View>

                    <View style={{ flex: 1 }}>
                      <Text
                        style={[
                          styles.directionCardTitle,
                          {
                            color:
                              flow === 'INWARD'
                                ? '#10b981'
                                : isDark
                                ? '#d1d5db'
                                : '#334155',
                          },
                        ]}
                      >
                        INCOMING
                      </Text>
                      <Text
                        style={[
                          styles.directionCardSub,
                          { color: isDark ? '#9ca3af' : '#64748b' },
                        ]}
                      >
                        Received from party
                      </Text>
                    </View>

                    {flow === 'INWARD' && (
                      <Feather name="check" size={16} color="#10b981" />
                    )}
                  </TouchableOpacity>

                  {/* OUTWARD CARD */}
                  <TouchableOpacity
                    style={[
                      styles.directionCard,
                      {
                        backgroundColor:
                          flow === 'OUTWARD'
                            ? isDark
                              ? 'rgba(59, 130, 246, 0.15)'
                              : '#eff6ff'
                            : isDark
                            ? '#1a1a1a'
                            : '#ffffff',
                        borderColor:
                          flow === 'OUTWARD'
                            ? '#3b82f6'
                            : isDark
                            ? '#262626'
                            : '#e2e8f0',
                      },
                    ]}
                    onPress={() => {
                      hapticFeedback.selection();
                      setFlow('OUTWARD');
                    }}
                    activeOpacity={0.8}
                  >
                    <View style={styles.directionIconWrap}>
                      <Feather
                        name="arrow-up-right"
                        size={18}
                        color={
                          flow === 'OUTWARD'
                            ? '#3b82f6'
                            : isDark
                            ? '#9ca3af'
                            : '#64748b'
                        }
                      />
                    </View>

                    <View style={{ flex: 1 }}>
                      <Text
                        style={[
                          styles.directionCardTitle,
                          {
                            color:
                              flow === 'OUTWARD'
                                ? '#3b82f6'
                                : isDark
                                ? '#d1d5db'
                                : '#334155',
                          },
                        ]}
                      >
                        OUTGOING
                      </Text>
                      <Text
                        style={[
                          styles.directionCardSub,
                          { color: isDark ? '#9ca3af' : '#64748b' },
                        ]}
                      >
                        Dispatched outward
                      </Text>
                    </View>

                    {flow === 'OUTWARD' && (
                      <Feather name="check" size={16} color="#3b82f6" />
                    )}
                  </TouchableOpacity>
                </View>
              </View>

              {/* Title Field */}
              <View
                style={styles.fieldSection}
                onLayout={(e) => registerFieldY('title', e.nativeEvent.layout.y)}
              >
                <Text
                  style={[
                    styles.inputLabel,
                    { color: isDark ? '#9ca3af' : '#475569' },
                  ]}
                >
                  DOCUMENT TITLE *
                </Text>
                <TextInput
                  style={[
                    styles.inputField,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                      borderColor: isDark ? '#262626' : '#cbd5e1',
                      color: isDark ? '#ffffff' : '#0f172a',
                    },
                  ]}
                  value={title}
                  onChangeText={setTitle}
                  placeholder="e.g. Annual Audit Report 2024"
                  placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                  onFocus={() => handleFieldFocus('title')}
                />
              </View>

              {/* Counterparty Field */}
              <View
                style={styles.fieldSection}
                onLayout={(e) =>
                  registerFieldY('otherParty', e.nativeEvent.layout.y)
                }
              >
                <Text
                  style={[
                    styles.inputLabel,
                    { color: isDark ? '#9ca3af' : '#475569' },
                  ]}
                >
                  {flow === 'INWARD'
                    ? 'SENDER / SOURCE PARTY *'
                    : 'RECIPIENT / DESTINATION PARTY *'}
                </Text>
                <TextInput
                  style={[
                    styles.inputField,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                      borderColor: isDark ? '#262626' : '#cbd5e1',
                      color: isDark ? '#ffffff' : '#0f172a',
                    },
                  ]}
                  value={otherParty}
                  onChangeText={setOtherParty}
                  placeholder={
                    flow === 'INWARD'
                      ? 'e.g. Income Tax Department / Vendor'
                      : 'e.g. Ministry of Finance / Client'
                  }
                  placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                  onFocus={() => handleFieldFocus('otherParty')}
                />
              </View>

              {/* Searchable Assigned Staff matching UserFormModal Custom Select Box */}
              <View style={styles.fieldSection}>
                <Text
                  style={[
                    styles.inputLabel,
                    { color: isDark ? '#9ca3af' : '#475569' },
                  ]}
                >
                  ASSIGNED STAFF (OPTIONAL)
                </Text>

                <TouchableOpacity
                  style={[
                    styles.customSelectBox,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                      borderColor: dropdownOpen
                        ? Brand.orange
                        : isDark
                        ? '#262626'
                        : '#cbd5e1',
                    },
                  ]}
                  activeOpacity={0.8}
                  onPress={() => setDropdownOpen(!dropdownOpen)}
                >
                  <Text
                    style={[
                      styles.selectBoxText,
                      {
                        color: selectedEmployee
                          ? isDark
                            ? '#ffffff'
                            : '#0f172a'
                          : isDark
                          ? '#525252'
                          : '#94a3b8',
                        fontWeight: selectedEmployee ? '600' : '400',
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {selectedEmployee
                      ? `${selectedEmployee.firstName} ${selectedEmployee.lastName} (${getDeptName(selectedEmployee.department) || 'Staff'})`
                      : 'Search by employee name or department...'}
                  </Text>
                  <Feather
                    name={dropdownOpen ? 'chevron-up' : 'chevron-down'}
                    size={18}
                    color={
                      dropdownOpen
                        ? Brand.orange
                        : isDark
                        ? '#9ca3af'
                        : '#64748b'
                    }
                  />
                </TouchableOpacity>

                {/* Dropdown Options matching UserFormModal */}
                {dropdownOpen && (
                  <View
                    style={[
                      styles.dropdownMenu,
                      {
                        backgroundColor: isDark ? '#1f1f1f' : '#ffffff',
                        borderColor: isDark ? '#333333' : '#e2e8f0',
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.dropdownSearchWrapper,
                        {
                          backgroundColor: isDark ? '#141414' : '#f8fafc',
                          borderColor: isDark ? '#262626' : '#e2e8f0',
                        },
                      ]}
                    >
                      <Feather
                        name="search"
                        size={14}
                        color={isDark ? '#9ca3af' : '#64748b'}
                      />
                      <TextInput
                        style={[
                          styles.dropdownSearchInput,
                          { color: isDark ? '#ffffff' : '#0f172a' },
                        ]}
                        placeholder="Type to filter staff..."
                        placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                        value={dropdownSearch}
                        onChangeText={setDropdownSearch}
                      />
                    </View>

                    <ScrollView
                      style={styles.dropdownScroll}
                      nestedScrollEnabled
                      keyboardShouldPersistTaps="handled"
                    >
                      <TouchableOpacity
                        style={[
                          styles.dropdownItem,
                          !staffId && {
                            backgroundColor: isDark
                              ? 'rgba(249, 115, 22, 0.15)'
                              : '#fff7ed',
                          },
                        ]}
                        onPress={() => {
                          setStaffId('');
                          setDropdownOpen(false);
                        }}
                      >
                        <Text
                          style={[
                            styles.dropdownItemText,
                            { color: isDark ? '#9ca3af' : '#64748b' },
                          ]}
                        >
                          — None (Unassigned)
                        </Text>
                      </TouchableOpacity>

                      {filteredEmployees.map((emp) => {
                        const fullName = `${emp.firstName || ''} ${emp.lastName || ''}`.trim();
                        const isSelected = emp.id === staffId;
                        const dept = getDeptName(emp.department);
                        return (
                          <TouchableOpacity
                            key={emp.id}
                            style={[
                              styles.dropdownItem,
                              isSelected && {
                                backgroundColor: isDark
                                  ? 'rgba(249, 115, 22, 0.15)'
                                  : '#fff7ed',
                              },
                            ]}
                            onPress={() => {
                              hapticFeedback.selection();
                              setStaffId(emp.id);
                              setDropdownOpen(false);
                            }}
                          >
                            <View style={{ flex: 1 }}>
                              <Text
                                style={[
                                  styles.dropdownItemText,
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
                                {fullName}
                              </Text>
                              {dept ? (
                                <Text
                                  style={[
                                    styles.dropdownItemSub,
                                    { color: isDark ? '#8c8c8c' : '#64748b' },
                                  ]}
                                >
                                  {dept}
                                </Text>
                              ) : null}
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
                      })}
                    </ScrollView>
                  </View>
                )}
              </View>

              {/* Physical Storage Location */}
              <View
                style={styles.fieldSection}
                onLayout={(e) =>
                  registerFieldY('location', e.nativeEvent.layout.y)
                }
              >
                <Text
                  style={[
                    styles.inputLabel,
                    { color: isDark ? '#9ca3af' : '#475569' },
                  ]}
                >
                  STORAGE LOCATION / SHELF (OPTIONAL)
                </Text>
                <TextInput
                  style={[
                    styles.inputField,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                      borderColor: isDark ? '#262626' : '#cbd5e1',
                      color: isDark ? '#ffffff' : '#0f172a',
                    },
                  ]}
                  value={location}
                  onChangeText={setLocation}
                  placeholder="e.g. Cabinet B, Shelf 3 / Room 102"
                  placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                  onFocus={() => handleFieldFocus('location')}
                />
              </View>

              {/* Confidential Toggle Card matching UserFormModal */}
              <View
                style={[
                  styles.confidentialCard,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <View style={{ flex: 1, paddingRight: 12 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Feather
                      name="lock"
                      size={14}
                      color={isConfidential ? '#ef4444' : isDark ? '#8c8c8c' : '#64748b'}
                      style={{ marginRight: 6 }}
                    />
                    <Text
                      style={[
                        styles.confidentialTitle,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                    >
                      Confidential Document
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.confidentialSub,
                      { color: isDark ? '#8c8c8c' : '#64748b' },
                    ]}
                  >
                    Restricts viewing access to authorized personnel
                  </Text>
                </View>

                <Switch
                  value={isConfidential}
                  onValueChange={(val) => {
                    hapticFeedback.selection();
                    setIsConfidential(val);
                  }}
                  trackColor={{ false: isDark ? '#333' : '#cbd5e1', true: '#ef4444' }}
                  thumbColor="#ffffff"
                />
              </View>
            </ScrollView>
          </KeyboardAvoidingView>

          {/* Action Footer matching DepartmentFormModal & UserFormModal */}
          <View
            style={[
              styles.footer,
              {
                borderTopColor: isDark ? '#262626' : '#e2e8f0',
                backgroundColor: isDark ? '#141414' : '#ffffff',
              },
            ]}
          >
            <TouchableOpacity
              style={[
                styles.cancelBtn,
                {
                  backgroundColor: isDark ? '#1e293b' : '#f1f5f9',
                  borderColor: isDark ? '#334155' : '#cbd5e1',
                },
              ]}
              onPress={closeWithAnimation}
              disabled={saving}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.cancelBtnText,
                  { color: isDark ? '#e2e8f0' : '#475569' },
                ]}
              >
                Cancel
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.saveBtn,
                {
                  backgroundColor: Brand.orange,
                  opacity: saving ? 0.7 : 1,
                },
              ]}
              onPress={handleSave}
              disabled={saving}
              activeOpacity={0.7}
            >
              {saving ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <>
                  <Feather
                    name="check"
                    size={16}
                    color="#ffffff"
                    style={{ marginRight: 6 }}
                  />
                  <Text style={styles.saveBtnText}>
                    {isEdit ? 'Save Changes' : 'Create Record'}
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
  modalOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'flex-end',
    zIndex: 1000,
  },
  sheetContainer: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 20,
  },
  handleContainer: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  handleBar: {
    width: 36,
    height: 4,
    borderRadius: 2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  modalSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fecaca',
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginHorizontal: 16,
    marginTop: 10,
    borderRadius: 8,
  },
  errorBannerText: {
    color: '#b91c1c',
    fontSize: 12.5,
    fontWeight: '600',
    flex: 1,
  },
  scrollArea: {
    flexGrow: 0,
  },
  scrollContent: {
    padding: 18,
    gap: 14,
  },
  fieldSection: {
    gap: 5,
  },
  inputLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  directionCardsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 2,
  },
  directionCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    gap: 8,
  },
  directionIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  directionCardTitle: {
    fontSize: 12.5,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  directionCardSub: {
    fontSize: 10.5,
    marginTop: 1,
  },
  inputField: {
    height: 46,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    fontSize: 13.5,
  },
  customSelectBox: {
    height: 46,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectBoxText: {
    fontSize: 13.5,
    flex: 1,
    marginRight: 6,
  },
  dropdownMenu: {
    borderRadius: 10,
    borderWidth: 1,
    overflow: 'hidden',
    marginTop: 4,
  },
  dropdownSearchWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderBottomWidth: 1,
    gap: 6,
  },
  dropdownSearchInput: {
    flex: 1,
    fontSize: 13,
    paddingVertical: 0,
  },
  dropdownScroll: {
    maxHeight: 180,
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  dropdownItemText: {
    fontSize: 13,
  },
  dropdownItemSub: {
    fontSize: 11,
    marginTop: 1,
  },
  confidentialCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  confidentialTitle: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  confidentialSub: {
    fontSize: 11.5,
    marginTop: 2,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderTopWidth: 1,
  },
  cancelBtn: {
    flex: 1,
    height: 46,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  saveBtn: {
    flex: 2,
    height: 46,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  saveBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#ffffff',
  },
});
