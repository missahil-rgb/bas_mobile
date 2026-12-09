// Breadcrumb: bas_mobile/src/components/admin/officedoc/AdminOfficeDocFormModal.tsx

import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  FlatList,
  TextInput,
  Platform,
  ActivityIndicator,
  Animated,
  PanResponder,
  Switch,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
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

  // Full-screen Staff Sheet & Search state
  const [staffSheetOpen, setStaffSheetOpen] = useState(false);
  const [staffSearch, setStaffSearch] = useState('');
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
        onStartShouldSetPanResponder: () => false,
        onStartShouldSetPanResponderCapture: () => false,
        onMoveShouldSetPanResponder: (_, gesture) =>
          gesture.dy > 6 && Math.abs(gesture.dy) > Math.abs(gesture.dx),
        onMoveShouldSetPanResponderCapture: () => false,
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
    setStaffSheetOpen(false);
    setStaffSearch('');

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
    const activeEmps = employees.filter(
      (e) =>
        !e.status ||
        String(e.status).toUpperCase() === 'ACTIVE' ||
        e.id === staffId
    );
    const q = staffSearch.trim().toLowerCase();
    if (!q) return activeEmps;
    return activeEmps.filter((e) => {
      const name = `${e.firstName || ''} ${e.lastName || ''}`.toLowerCase();
      const dept = getDeptName(e.department).toLowerCase();
      const email = (e.email || '').toLowerCase();
      return name.includes(q) || dept.includes(q) || email.includes(q);
    });
  }, [employees, staffSearch, staffId]);

  const handleSave = async () => {
    if (!title.trim()) {
      hapticFeedback.error();
      Alert.alert('Required Field', 'Document Title is required.');
      return;
    }
    if (!otherParty.trim()) {
      hapticFeedback.error();
      Alert.alert(
        'Required Field',
        flow === 'INWARD'
          ? 'Received From is required.'
          : 'Sent To is required.'
      );
      return;
    }
    if (!staffId) {
      hapticFeedback.error();
      Alert.alert(
        'Required Field',
        flow === 'INWARD'
          ? 'Received By is required.'
          : 'Sent By is required.'
      );
      return;
    }
    if (!location.trim()) {
      hapticFeedback.error();
      Alert.alert('Required Field', 'Physical Location is required.');
      return;
    }

    setSaving(true);
    hapticFeedback.medium();

    try {
      const payload: OfficeDocPayload = {
        flow,
        title: title.trim(),
        otherParty: otherParty.trim(),
        staffId,
        location: location.trim(),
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
      onRequestClose={() => {
        if (staffSheetOpen) {
          setStaffSheetOpen(false);
        } else {
          closeWithAnimation();
        }
      }}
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

          {/* Modal Header Bar matching Portal */}
          <View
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
                {isEdit ? 'Edit Record' : 'Register Document'}
              </Text>
              <Text
                style={[
                  styles.headerSubtitle,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                Log physical files or letters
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
            {/* Field: Document Flow (Editable on Create, Read-only badge on Edit matching Portal) */}
            {!isEdit ? (
              <View style={styles.fieldGroup}>
                <Text
                  style={[
                    styles.fieldLabel,
                    { color: isDark ? '#a3a3a3' : '#475569' },
                  ]}
                >
                  DOCUMENT FLOW <Text style={{ color: '#ef4444' }}>*</Text>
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
                      name="arrow-left"
                      size={15}
                      color={
                        flow === 'INWARD'
                          ? '#10b981'
                          : isDark
                          ? '#737373'
                          : '#94a3b8'
                      }
                    />
                    <Text
                      style={[
                        styles.directionTitle,
                        {
                          marginLeft: 7,
                          color:
                            flow === 'INWARD'
                              ? '#10b981'
                              : isDark
                                ? '#ffffff'
                                : '#0f172a',
                        },
                      ]}
                    >
                      Received (In)
                    </Text>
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
                      name="arrow-right"
                      size={15}
                      color={
                        flow === 'OUTWARD'
                          ? '#3b82f6'
                          : isDark
                          ? '#737373'
                          : '#94a3b8'
                      }
                    />
                    <Text
                      style={[
                        styles.directionTitle,
                        {
                          marginLeft: 7,
                          color:
                            flow === 'OUTWARD'
                              ? '#3b82f6'
                              : isDark
                                ? '#ffffff'
                                : '#0f172a',
                        },
                      ]}
                    >
                      Dispatched (Out)
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <View
                style={[
                  styles.readonlyFlowCard,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.readonlyFlowLabel,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                >
                  DOCUMENT FLOW
                </Text>
                <View
                  style={[
                    styles.readonlyFlowPill,
                    {
                      backgroundColor:
                        flow === 'INWARD'
                          ? isDark
                            ? 'rgba(16, 185, 129, 0.16)'
                            : '#ecfdf5'
                          : isDark
                          ? 'rgba(249, 115, 22, 0.16)'
                          : '#fff7ed',
                      borderColor:
                        flow === 'INWARD'
                          ? 'rgba(16, 185, 129, 0.35)'
                          : 'rgba(249, 115, 22, 0.35)',
                    },
                  ]}
                >
                  <Feather
                    name={flow === 'INWARD' ? 'arrow-left' : 'arrow-right'}
                    size={13}
                    color={flow === 'INWARD' ? '#10b981' : Brand.orange}
                  />
                  <Text
                    style={[
                      styles.readonlyFlowPillText,
                      { color: flow === 'INWARD' ? '#10b981' : Brand.orange },
                    ]}
                  >
                    {flow === 'INWARD' ? 'Received (In)' : 'Dispatched (Out)'}
                  </Text>
                </View>
              </View>
            )}

            {/* Field 1: Document Title / Subject * */}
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
                DOCUMENT TITLE / SUBJECT <Text style={{ color: '#ef4444' }}>*</Text>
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
                  placeholder="e.g. Annual Audit Report 2024"
                  placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                  value={title}
                  onChangeText={setTitle}
                  onFocus={() => handleFieldFocus('title')}
                />
              </View>
            </View>

            {/* Field 2: Received From * / Sent To * */}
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
                {flow === 'INWARD' ? 'RECEIVED FROM' : 'SENT TO'}{' '}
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
                  placeholder="Company or Person Name"
                  placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                  value={otherParty}
                  onChangeText={setOtherParty}
                  onFocus={() => handleFieldFocus('otherParty')}
                />
              </View>
            </View>

            {/* Field 3: Received By (Staff) * / Sent By (Staff) * — Full-Screen Picker Sheet */}
            <View style={styles.fieldGroup}>
              <Text
                style={[
                  styles.fieldLabel,
                  { color: isDark ? '#a3a3a3' : '#475569' },
                ]}
              >
                {flow === 'INWARD'
                  ? 'RECEIVED BY (STAFF)'
                  : 'SENT BY (STAFF)'}{' '}
                <Text style={{ color: '#ef4444' }}>*</Text>
              </Text>

              <TouchableOpacity
                style={[
                  styles.selectBtn,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
                onPress={() => {
                  hapticFeedback.selection();
                  setStaffSearch('');
                  setStaffSheetOpen(true);
                }}
                activeOpacity={0.8}
              >
                <View style={styles.selectBtnLeft}>
                  <Feather
                    name="user"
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
                      ? `${selectedEmployee.firstName || ''} ${selectedEmployee.lastName || ''}${
                          getDeptName(selectedEmployee.department)
                            ? ` (${getDeptName(selectedEmployee.department)})`
                            : ''
                        }`
                      : 'Select Staff...'}
                  </Text>
                </View>
                <Feather
                  name="chevron-right"
                  size={16}
                  color={isDark ? '#737373' : '#94a3b8'}
                />
              </TouchableOpacity>
            </View>

            {/* Field 4: Physical Location / Storage * */}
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
                PHYSICAL LOCATION / STORAGE <Text style={{ color: '#ef4444' }}>*</Text>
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
                  placeholder="e.g. Cabinet B, Row 3"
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

            {/* Field 5: Mark as Confidential */}
            <View
              style={[
                styles.toggleCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isConfidential
                    ? isDark
                      ? 'rgba(239, 68, 68, 0.35)'
                      : '#fecaca'
                    : isDark
                    ? '#262626'
                    : '#e2e8f0',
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
                    Mark as Confidential
                  </Text>
                </View>
                <Text
                  style={[
                    styles.toggleSub,
                    { color: isDark ? '#8c8c8c' : '#64748b' },
                  ]}
                >
                  Only admins can view details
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
                    name="save"
                    size={15}
                    color="#ffffff"
                    style={{ marginRight: 6 }}
                  />
                  <Text style={styles.submitBtnText}>Save Record</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>

      {/* Full-Screen Sheet for Received By / Sent By (Staff) */}
      <Modal
        visible={staffSheetOpen}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={() => setStaffSheetOpen(false)}
      >
        <SafeAreaView
          style={[
            styles.fullPickerContainer,
            { backgroundColor: isDark ? '#0a0a0a' : '#ffffff' },
          ]}
          edges={['top', 'bottom', 'left', 'right']}
        >
          <View
            style={[
              styles.fullPickerHeader,
              { borderBottomColor: isDark ? '#262626' : '#e2e8f0' },
            ]}
          >
            <TouchableOpacity
              onPress={() => setStaffSheetOpen(false)}
              style={[
                styles.fullPickerBackBtn,
                { backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9' },
              ]}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather
                name="arrow-left"
                size={18}
                color={isDark ? '#e5e5e5' : '#334155'}
              />
            </TouchableOpacity>

            <View style={{ flex: 1 }}>
              <Text
                style={[
                  styles.fullPickerTitle,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                {flow === 'INWARD'
                  ? 'Select Received By (Staff)'
                  : 'Select Sent By (Staff)'}
              </Text>
              <Text
                style={[
                  styles.fullPickerSub,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                {filteredEmployees.length} active staff available
              </Text>
            </View>
          </View>

          <View style={styles.fullPickerSearchWrap}>
            <View
              style={[
                styles.fullPickerSearchBox,
                {
                  backgroundColor: isDark ? '#141414' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <Feather
                name="search"
                size={16}
                color={isDark ? '#737373' : '#94a3b8'}
              />
              <TextInput
                value={staffSearch}
                onChangeText={setStaffSearch}
                placeholder="Search staff..."
                placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                style={[
                  styles.fullPickerSearchInput,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
                autoCapitalize="none"
                autoFocus={Platform.OS !== 'web'}
              />
              {staffSearch ? (
                <TouchableOpacity onPress={() => setStaffSearch('')}>
                  <Feather
                    name="x-circle"
                    size={16}
                    color={isDark ? '#737373' : '#94a3b8'}
                  />
                </TouchableOpacity>
              ) : null}
            </View>
          </View>

          <FlatList
            data={filteredEmployees}
            keyExtractor={(emp) => emp.id}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.fullPickerListContent}
            ListEmptyComponent={
              <View style={styles.fullPickerEmpty}>
                <Feather
                  name="users"
                  size={28}
                  color={isDark ? '#525252' : '#cbd5e1'}
                />
                <Text
                  style={[
                    styles.fullPickerEmptyText,
                    { color: isDark ? '#737373' : '#94a3b8' },
                  ]}
                >
                  No staff found
                </Text>
              </View>
            }
            renderItem={({ item: emp }) => {
              const isSelected = emp.id === staffId;
              const fullName = `${emp.firstName || ''} ${emp.lastName || ''}`.trim();
              const dept = getDeptName(emp.department);
              const sub = [dept, emp.designation].filter(Boolean).join(' • ');
              const initials =
                `${(emp.firstName || '').charAt(0)}${(emp.lastName || '').charAt(0)}`.toUpperCase() ||
                'S';

              return (
                <TouchableOpacity
                  style={[
                    styles.fullPickerRow,
                    { borderBottomColor: isDark ? '#1a1a1a' : '#f1f5f9' },
                    isSelected && {
                      backgroundColor: isDark
                        ? 'rgba(249, 115, 22, 0.12)'
                        : '#fff7ed',
                    },
                  ]}
                  onPress={() => {
                    hapticFeedback.selection();
                    setStaffId(emp.id);
                    setStaffSheetOpen(false);
                  }}
                  activeOpacity={0.75}
                >
                  <View
                    style={[
                      styles.fullPickerAvatar,
                      {
                        backgroundColor: isSelected
                          ? Brand.orange
                          : isDark
                            ? '#1f1f1f'
                            : '#f1f5f9',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.fullPickerAvatarText,
                        {
                          color: isSelected
                            ? '#ffffff'
                            : isDark
                              ? '#d4d4d4'
                              : '#475569',
                        },
                      ]}
                    >
                      {initials}
                    </Text>
                  </View>

                  <View style={styles.dropdownItemContent}>
                    <Text
                      style={[
                        styles.fullPickerItemName,
                        {
                          color: isSelected
                            ? Brand.orange
                            : isDark
                              ? '#ffffff'
                              : '#0f172a',
                          fontWeight: isSelected ? '800' : '600',
                        },
                      ]}
                    >
                      {fullName}
                    </Text>
                    {sub ? (
                      <Text
                        style={[
                          styles.fullPickerItemSub,
                          { color: isDark ? '#a3a3a3' : '#64748b' },
                        ]}
                      >
                        {sub}
                      </Text>
                    ) : null}
                  </View>

                  {isSelected ? (
                    <View style={styles.fullPickerCheckBadge}>
                      <Feather name="check" size={14} color="#ffffff" />
                    </View>
                  ) : null}
                </TouchableOpacity>
              );
            }}
          />
        </SafeAreaView>
      </Modal>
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
  readonlyFlowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 11,
    marginBottom: 16,
  },
  readonlyFlowLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  readonlyFlowPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
  readonlyFlowPillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  fullPickerContainer: {
    flex: 1,
  },
  fullPickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  fullPickerBackBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullPickerTitle: {
    fontSize: 16.5,
    fontWeight: '800',
  },
  fullPickerSub: {
    fontSize: 11.5,
    fontWeight: '500',
    marginTop: 1,
  },
  fullPickerSearchWrap: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  fullPickerSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    height: 44,
    paddingHorizontal: 12,
  },
  fullPickerSearchInput: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
    paddingVertical: 0,
    height: '100%',
  },
  fullPickerListContent: {
    paddingBottom: 24,
  },
  fullPickerEmpty: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
    gap: 10,
  },
  fullPickerEmptyText: {
    fontSize: 13.5,
    fontWeight: '500',
  },
  fullPickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    gap: 12,
  },
  fullPickerAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullPickerAvatarText: {
    fontSize: 13,
    fontWeight: '800',
  },
  fullPickerItemName: {
    fontSize: 14.5,
  },
  fullPickerItemSub: {
    fontSize: 12,
    marginTop: 2,
  },
  fullPickerCheckBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Brand.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dropdownItemContent: {
    flex: 1,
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
