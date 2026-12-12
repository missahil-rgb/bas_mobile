// Breadcrumb: bas_mobile/src/components/admin/visitor/AdminVisitorFormModal.tsx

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
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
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

  // Full-screen sheet state for host employee picker
  const [hostSheetOpen, setHostSheetOpen] = useState(false);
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
      setHostSheetOpen(false);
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
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
                onPress={() => {
                  hapticFeedback.selection();
                  setHostSearch('');
                  setHostSheetOpen(true);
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
                  name="chevron-right"
                  size={16}
                  color={isDark ? '#737373' : '#94a3b8'}
                />
              </TouchableOpacity>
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

      {/* Full-Screen Meeting Host Picker Sheet */}
      <Modal
        visible={hostSheetOpen}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={() => setHostSheetOpen(false)}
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
              onPress={() => setHostSheetOpen(false)}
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
                Select Meeting Host
              </Text>
              <Text
                style={[
                  styles.fullPickerSub,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                {filteredHosts.length} active staff available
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
                value={hostSearch}
                onChangeText={setHostSearch}
                placeholder="Search staff by name or designation..."
                placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                style={[
                  styles.fullPickerSearchInput,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
                autoCapitalize="none"
                autoFocus={Platform.OS !== 'web'}
              />
              {hostSearch ? (
                <TouchableOpacity onPress={() => setHostSearch('')}>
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
            data={filteredHosts}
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
                  No matching staff found
                </Text>
              </View>
            }
            renderItem={({ item: emp }) => {
              const isSelected = emp.id === hostId;
              const initials = `${(emp.firstName || '').charAt(0)}${(emp.lastName || '').charAt(0)}`.toUpperCase() || 'S';
              return (
                <TouchableOpacity
                  style={[
                    styles.fullPickerRow,
                    { borderBottomColor: isDark ? '#1a1a1a' : '#f1f5f9' },
                    isSelected && {
                      backgroundColor: isDark
                        ? primaryAlpha(0.12)
                        : Brand.orangeBg,
                    },
                  ]}
                  onPress={() => {
                    hapticFeedback.selection();
                    setHostId(emp.id);
                    setHostSheetOpen(false);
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
                      {emp.firstName} {emp.lastName}
                    </Text>
                    {emp.designation ? (
                      <Text
                        style={[
                          styles.fullPickerItemSub,
                          { color: isDark ? '#a3a3a3' : '#64748b' },
                        ]}
                      >
                        {emp.designation}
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
    letterSpacing: -0.2,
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
