// Breadcrumb: bas_mobile/src/components/admin/officedoc/AdminOfficeDocFormModal.tsx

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
  ActivityIndicator,
  Animated,
  PanResponder,
  Switch,
  Alert,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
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

  // Staff Dropdown & Search state
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [dropdownSearch, setDropdownSearch] = useState('');
  const [saving, setSaving] = useState(false);

  const {
    androidPaddingBottom,
    scrollViewRef,
    handleContainerLayout,
    registerFieldY,
    handleFieldFocus,
  } = useKeyboardOffset(visible);

  // Slide Animation & Drag-to-dismiss gesture matching AdminVisitorFormModal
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
    if (!visible) return;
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

    Animated.spring(translateY, {
      toValue: 0,
      useNativeDriver: true,
      bounciness: 4,
    }).start();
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
    if (!title.trim()) {
      hapticFeedback.error();
      Alert.alert('Required Field', 'Please enter a document title.');
      return;
    }
    if (!otherParty.trim()) {
      hapticFeedback.error();
      Alert.alert(
        'Required Field',
        flow === 'INWARD'
          ? 'Please enter the sender or source party.'
          : 'Please enter the recipient or destination party.'
      );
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
      Alert.alert(
        'Save Failed',
        err?.message ||
          `Failed to ${isEdit ? 'update' : 'create'} office document.`
      );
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
          {/* Slide Down Drag Handle matching Visitor & Appointment */}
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
            <View style={{ flex: 1, paddingRight: 8 }}>
              <Text
                style={[
                  styles.headerTitle,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                {isEdit ? 'Edit Office Document' : 'Register Office Document'}
              </Text>
              <Text
                style={[
                  styles.headerSubtitle,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                {isEdit
                  ? 'Update document records and storage rack'
                  : 'Register incoming or outgoing files'}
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
            {/* Field: Document Direction (Segmented Pill Buttons) */}
            <View style={styles.fieldGroup}>
              <Text
                style={[
                  styles.fieldLabel,
                  { color: isDark ? '#a3a3a3' : '#475569' },
                ]}
              >
                DOCUMENT DIRECTION <Text style={{ color: '#ef4444' }}>*</Text>
              </Text>

              <View style={styles.directionRow}>
                {/* INWARD TOGGLE */}
                <TouchableOpacity
                  style={[
                    styles.directionBtn,
                    {
                      backgroundColor:
                        flow === 'INWARD'
                          ? isDark
                            ? 'rgba(16, 185, 129, 0.16)'
                            : '#ecfdf5'
                          : isDark
                          ? '#1a1a1a'
                          : '#f8fafc',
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
                  <Feather
                    name="arrow-down-left"
                    size={16}
                    color={
                      flow === 'INWARD'
                        ? '#10b981'
                        : isDark
                        ? '#737373'
                        : '#94a3b8'
                    }
                  />
                  <View style={{ marginLeft: 8, flex: 1 }}>
                    <Text
                      style={[
                        styles.directionTitle,
                        {
                          color:
                            flow === 'INWARD'
                              ? '#10b981'
                              : isDark
                              ? '#ffffff'
                              : '#0f172a',
                        },
                      ]}
                    >
                      Inward
                    </Text>
                    <Text
                      style={[
                        styles.directionSub,
                        { color: isDark ? '#737373' : '#94a3b8' },
                      ]}
                    >
                      Received document
                    </Text>
                  </View>
                  {flow === 'INWARD' && (
                    <Feather name="check" size={15} color="#10b981" />
                  )}
                </TouchableOpacity>

                {/* OUTWARD TOGGLE */}
                <TouchableOpacity
                  style={[
                    styles.directionBtn,
                    {
                      backgroundColor:
                        flow === 'OUTWARD'
                          ? isDark
                            ? 'rgba(59, 130, 246, 0.16)'
                            : '#eff6ff'
                          : isDark
                          ? '#1a1a1a'
                          : '#f8fafc',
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
                  <Feather
                    name="arrow-up-right"
                    size={16}
                    color={
                      flow === 'OUTWARD'
                        ? '#3b82f6'
                        : isDark
                        ? '#737373'
                        : '#94a3b8'
                    }
                  />
                  <View style={{ marginLeft: 8, flex: 1 }}>
                    <Text
                      style={[
                        styles.directionTitle,
                        {
                          color:
                            flow === 'OUTWARD'
                              ? '#3b82f6'
                              : isDark
                              ? '#ffffff'
                              : '#0f172a',
                        },
                      ]}
                    >
                      Outward
                    </Text>
                    <Text
                      style={[
                        styles.directionSub,
                        { color: isDark ? '#737373' : '#94a3b8' },
                      ]}
                    >
                      Dispatched outward
                    </Text>
                  </View>
                  {flow === 'OUTWARD' && (
                    <Feather name="check" size={15} color="#3b82f6" />
                  )}
                </TouchableOpacity>
              </View>
            </View>

            {/* Field 1: Document Title */}
            <View
              style={styles.fieldGroup}
              onLayout={(e) => registerFieldY('title', e.nativeEvent.layout.y)}
            >
              <Text
                style={[
                  styles.fieldLabel,
                  { color: isDark ? '#a3a3a3' : '#475569' },
                ]}
              >
                DOCUMENT TITLE <Text style={{ color: '#ef4444' }}>*</Text>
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
                  name="file-text"
                  size={15}
                  color={isDark ? '#737373' : '#94a3b8'}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={[
                    styles.textInput,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                  placeholder="e.g. Annual Audit Report 2024 / Client Contract"
                  placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                  value={title}
                  onChangeText={setTitle}
                  onFocus={() => handleFieldFocus('title')}
                />
              </View>
            </View>

            {/* Field 2: Counterparty (Sender / Receiver) */}
            <View
              style={styles.fieldGroup}
              onLayout={(e) =>
                registerFieldY('otherParty', e.nativeEvent.layout.y)
              }
            >
              <Text
                style={[
                  styles.fieldLabel,
                  { color: isDark ? '#a3a3a3' : '#475569' },
                ]}
              >
                {flow === 'INWARD'
                  ? 'SENDER / SOURCE PARTY'
                  : 'RECIPIENT / DESTINATION PARTY'}{' '}
                <Text style={{ color: '#ef4444' }}>*</Text>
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
                  placeholder={
                    flow === 'INWARD'
                      ? 'e.g. Income Tax Department / Vendor / Client'
                      : 'e.g. Ministry of Finance / Head Office'
                  }
                  placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                  value={otherParty}
                  onChangeText={setOtherParty}
                  onFocus={() => {
                    handleFieldFocus('otherParty');
                    setTimeout(() => {
                      scrollViewRef.current?.scrollToEnd({ animated: true });
                    }, 120);
                  }}
                />
              </View>
            </View>

            {/* Field 3: Assigned Staff Selector */}
            <View style={styles.fieldGroup}>
              <Text
                style={[
                  styles.fieldLabel,
                  { color: isDark ? '#a3a3a3' : '#475569' },
                ]}
              >
                ASSIGNED IN-CHARGE (OPTIONAL)
              </Text>

              <TouchableOpacity
                style={[
                  styles.selectBtn,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: dropdownOpen
                      ? Brand.orange
                      : isDark
                      ? '#262626'
                      : '#e2e8f0',
                  },
                ]}
                onPress={() => {
                  hapticFeedback.selection();
                  setDropdownOpen(!dropdownOpen);
                }}
                activeOpacity={0.8}
              >
                <View style={styles.selectBtnLeft}>
                  <Feather
                    name="user-check"
                    size={15}
                    color={
                      selectedEmployee
                        ? Brand.orange
                        : isDark
                        ? '#737373'
                        : '#94a3b8'
                    }
                    style={styles.inputIcon}
                  />
                  <Text
                    style={[
                      styles.selectBtnText,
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
                      ? `${selectedEmployee.firstName || ''} ${selectedEmployee.lastName || ''} (${getDeptName(selectedEmployee.department) || 'Staff'})`
                      : 'Select staff member to assign...'}
                  </Text>
                </View>
                <Feather
                  name={dropdownOpen ? 'chevron-up' : 'chevron-down'}
                  size={16}
                  color={isDark ? '#737373' : '#94a3b8'}
                />
              </TouchableOpacity>

              {/* Staff Dropdown Menu */}
              {dropdownOpen && (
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
                      placeholder="Filter staff by name or department..."
                      placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                      value={dropdownSearch}
                      onChangeText={setDropdownSearch}
                      autoCapitalize="none"
                    />
                  </View>

                  <ScrollView
                    nestedScrollEnabled
                    style={styles.dropdownList}
                    showsVerticalScrollIndicator
                    keyboardShouldPersistTaps="handled"
                  >
                    <TouchableOpacity
                      style={[
                        styles.dropdownItem,
                        !staffId && {
                          backgroundColor: isDark
                            ? 'rgba(249, 115, 22, 0.12)'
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
                          styles.dropdownItemName,
                          { color: isDark ? '#a3a3a3' : '#64748b' },
                        ]}
                      >
                        — None (Unassigned)
                      </Text>
                    </TouchableOpacity>

                    {filteredEmployees.length === 0 ? (
                      <Text
                        style={[
                          styles.dropdownEmptyText,
                          { color: isDark ? '#737373' : '#94a3b8' },
                        ]}
                      >
                        No matching staff found
                      </Text>
                    ) : (
                      filteredEmployees.map((emp) => {
                        const isSelected = emp.id === staffId;
                        const fullName = `${emp.firstName || ''} ${emp.lastName || ''}`.trim();
                        const dept = getDeptName(emp.department);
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
                              setStaffId(emp.id);
                              setDropdownOpen(false);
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
                                {fullName}
                              </Text>
                              {dept ? (
                                <Text
                                  style={[
                                    styles.dropdownItemSub,
                                    { color: isDark ? '#a3a3a3' : '#64748b' },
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
                      })
                    )}
                  </ScrollView>
                </View>
              )}
            </View>

            {/* Field 4: Physical Storage Location / Shelf */}
            <View
              style={styles.fieldGroup}
              onLayout={(e) =>
                registerFieldY('location', e.nativeEvent.layout.y)
              }
            >
              <Text
                style={[
                  styles.fieldLabel,
                  { color: isDark ? '#a3a3a3' : '#475569' },
                ]}
              >
                STORAGE LOCATION / SHELF (OPTIONAL)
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
                  name="map-pin"
                  size={15}
                  color={isDark ? '#737373' : '#94a3b8'}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={[
                    styles.textInput,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                  placeholder="e.g. Cabinet B, Shelf 3 / Room 102"
                  placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                  value={location}
                  onChangeText={setLocation}
                  onFocus={() => {
                    handleFieldFocus('location');
                    setTimeout(() => {
                      scrollViewRef.current?.scrollToEnd({ animated: true });
                    }, 120);
                  }}
                />
              </View>
            </View>

            {/* Field 5: Confidentiality Toggle Card */}
            <View
              style={[
                styles.toggleCard,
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
                    color={
                      isConfidential
                        ? '#ef4444'
                        : isDark
                        ? '#8c8c8c'
                        : '#64748b'
                    }
                    style={{ marginRight: 6 }}
                  />
                  <Text
                    style={[
                      styles.toggleTitle,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    Confidential Document
                  </Text>
                </View>
                <Text
                  style={[
                    styles.toggleSub,
                    { color: isDark ? '#8c8c8c' : '#64748b' },
                  ]}
                >
                  Restricts file access and details to authorized personnel
                </Text>
              </View>

              <Switch
                value={isConfidential}
                onValueChange={(val) => {
                  hapticFeedback.selection();
                  setIsConfidential(val);
                }}
                trackColor={{
                  false: isDark ? '#333333' : '#cbd5e1',
                  true: '#ef4444',
                }}
                thumbColor="#ffffff"
              />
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
                    name={isEdit ? 'check' : 'plus'}
                    size={16}
                    color="#ffffff"
                    style={{ marginRight: 6 }}
                  />
                  <Text style={styles.submitBtnText}>
                    {isEdit ? 'Update Document' : 'Register Document'}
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
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  sheetContainer: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 20,
    overflow: 'hidden',
  },
  dragHandleBar: {
    alignItems: 'center',
    paddingVertical: 10,
    width: '100%',
  },
  dragHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  headerSubtitle: {
    fontSize: 11,
    marginTop: 1,
  },
  closeIconBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formScroll: {
    flexShrink: 1,
  },
  formScrollInner: {
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  fieldGroup: {
    marginBottom: 16,
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  directionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  directionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  directionTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  directionSub: {
    fontSize: 10.5,
    marginTop: 1,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 46,
  },
  inputIcon: {
    marginRight: 10,
  },
  textInput: {
    flex: 1,
    fontSize: 13,
    paddingVertical: 0,
  },
  selectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 46,
  },
  selectBtnLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 8,
  },
  selectBtnText: {
    fontSize: 13,
    flex: 1,
  },
  dropdownCard: {
    marginTop: 6,
    borderRadius: 12,
    borderWidth: 1,
    maxHeight: 220,
    overflow: 'hidden',
  },
  dropdownSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  dropdownSearchInput: {
    flex: 1,
    fontSize: 12,
    paddingVertical: 0,
  },
  dropdownList: {
    maxHeight: 170,
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  dropdownItemContent: {
    flex: 1,
  },
  dropdownItemName: {
    fontSize: 13,
  },
  dropdownItemSub: {
    fontSize: 11,
    marginTop: 2,
  },
  dropdownEmptyText: {
    textAlign: 'center',
    fontSize: 12,
    paddingVertical: 16,
  },
  toggleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 8,
  },
  toggleTitle: {
    fontSize: 13,
    fontWeight: '600',
  },
  toggleSub: {
    fontSize: 11,
    marginTop: 2,
  },
  footerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderTopWidth: 1,
    gap: 10,
  },
  cancelBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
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
    height: 44,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
});
