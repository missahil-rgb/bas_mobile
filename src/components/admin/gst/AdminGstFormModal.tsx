// Breadcrumb: bas_mobile/src/components/admin/gst/AdminGstFormModal.tsx

import React, { useState, useEffect, useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Platform,
  KeyboardAvoidingView,
  Animated,
  FlatList,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { State } from 'country-state-city';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { useKeyboardOffset } from '../../../hooks/useKeyboardOffset';
import { Calendar } from '../../common';
import { hapticFeedback } from '../../../utils/haptics';
import {
  GstClientOption,
  GstProfileRecord,
  GstUpsertPayload,
  adminGstService,
  getGstClientName,
  getGstClientOptionLabel,
  isValidGstin,
} from './adminGstService';

export interface AdminGstFormModalProps {
  visible: boolean;
  onClose: () => void;
  apiUrl: string;
  token: string;
  clients: GstClientOption[];
  initialData?: GstProfileRecord | null;
  onSaved: (saved: GstProfileRecord) => void;
}

type PickerKind = 'client' | 'state' | null;

interface PickerItem {
  value: string;
  label: string;
  subtitle?: string;
}

const INDIAN_STATES = State.getStatesOfCountry('IN');
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const toIsoDateInput = (val?: string | null): string => {
  if (!val) return '';
  if (DATE_RE.test(val.trim())) return val.trim();
  const d = new Date(val);
  if (isNaN(d.getTime())) return '';
  return d.toISOString().split('T')[0];
};

export const AdminGstFormModal: React.FC<AdminGstFormModalProps> = ({
  visible,
  onClose,
  apiUrl,
  token,
  clients,
  initialData,
  onSaved,
}) => {
  const { isDark } = useTheme();
  const isEditing = Boolean(initialData?.id);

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

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pickerKind, setPickerKind] = useState<PickerKind>(null);
  const [pickerSearch, setPickerSearch] = useState('');
  const [showCalendar, setShowCalendar] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Exact form fields matching Portal GstProfileModal.tsx
  const [clientId, setClientId] = useState('');
  const [gstin, setGstin] = useState('');
  const [stateName, setStateName] = useState('');
  const [tradeName, setTradeName] = useState('');
  const [registrationDate, setRegistrationDate] = useState('');
  const [portalUsername, setPortalUsername] = useState('');
  const [portalPassword, setPortalPassword] = useState('');

  useEffect(() => {
    if (!visible) return;
    setErrorMsg(null);
    setPickerKind(null);
    setPickerSearch('');
    setShowCalendar(false);
    setShowPassword(false);

    if (initialData) {
      setClientId(initialData.clientId || '');
      setGstin(initialData.gstin || '');
      setStateName(initialData.state || '');
      setTradeName(initialData.tradeName || '');
      setRegistrationDate(toIsoDateInput(initialData.registrationDate));
      setPortalUsername(initialData.portalUsername || '');
      setPortalPassword(initialData.portalPassword || '');
    } else {
      setClientId('');
      setGstin('');
      setStateName('');
      setTradeName('');
      setRegistrationDate('');
      setPortalUsername('');
      setPortalPassword('');
    }
  }, [visible, initialData]);

  const selectedClientLabel = useMemo(() => {
    if (!clientId) return '';
    const match = clients.find((c) => c.id === clientId);
    if (match) return getGstClientOptionLabel(match);
    if (initialData && initialData.clientId === clientId) {
      return getGstClientName(initialData);
    }
    return clientId;
  }, [clientId, clients, initialData]);

  const pickerItems = useMemo<PickerItem[]>(() => {
    const q = pickerSearch.trim().toLowerCase();
    let list: PickerItem[] = [];

    if (pickerKind === 'client') {
      list = clients
        .map((c) => ({
          value: c.id,
          label: getGstClientOptionLabel(c),
          subtitle: [c.displayId, c.city, c.state].filter(Boolean).join(' • '),
        }))
        .sort((a, b) => a.label.localeCompare(b.label));
    } else if (pickerKind === 'state') {
      list = INDIAN_STATES.map((s) => ({
        value: s.name,
        label: s.name,
        subtitle: s.isoCode,
      }));
    }

    if (!q) return list;
    return list.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.value.toLowerCase().includes(q) ||
        (item.subtitle || '').toLowerCase().includes(q)
    );
  }, [pickerKind, pickerSearch, clients]);

  const handleSelectPicker = (item: PickerItem) => {
    hapticFeedback.selection();
    if (pickerKind === 'client') {
      setClientId(item.value);
    } else if (pickerKind === 'state') {
      setStateName(item.label);
    }
    setPickerKind(null);
    setPickerSearch('');
  };

  const handleSubmit = async () => {
    setErrorMsg(null);
    const normalizedGstin = gstin.trim().toUpperCase();

    if (!clientId) {
      setErrorMsg('Please select a client.');
      return;
    }

    if (normalizedGstin.length !== 15) {
      setErrorMsg('GSTIN must be exactly 15 characters.');
      return;
    }

    if (!isValidGstin(normalizedGstin)) {
      setErrorMsg(
        'Invalid GSTIN format (e.g. 07XXXXX1234X1Z1). Check digits and letters.'
      );
      return;
    }

    if (registrationDate.trim() && !DATE_RE.test(registrationDate.trim())) {
      setErrorMsg('Reg. Date must be formatted as YYYY-MM-DD.');
      return;
    }

    const payload: GstUpsertPayload = {
      gstin: normalizedGstin,
      state: stateName.trim() || undefined,
      tradeName: tradeName.trim() || undefined,
      registrationDate: registrationDate.trim() || undefined,
      portalUsername: portalUsername.trim() || undefined,
      portalPassword: portalPassword.trim() || undefined,
      ...(isEditing ? {} : { isActive: true }),
    };

    setSubmitting(true);
    try {
      const saved =
        isEditing && initialData?.id
          ? await adminGstService.updateProfile(
              apiUrl,
              token,
              initialData.id,
              payload
            )
          : await adminGstService.createProfile(
              apiUrl,
              token,
              clientId,
              payload
            );
      hapticFeedback.success();
      onSaved(saved);
      closeWithAnimation();
    } catch (err: any) {
      hapticFeedback.error();
      setErrorMsg(err?.message || 'Failed to save GST profile.');
    } finally {
      setSubmitting(false);
    }
  };

  const renderInput = (
    keyName: string,
    label: string,
    value: string,
    onChangeText: (t: string) => void,
    options?: {
      required?: boolean;
      placeholder?: string;
      autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
      keyboardType?: 'default' | 'email-address' | 'phone-pad';
      maxLength?: number;
      editable?: boolean;
    }
  ) => (
    <View
      style={styles.fieldGroup}
      onLayout={(e) => registerFieldY(keyName, e.nativeEvent.layout.y)}
    >
      <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
        {label}
        {options?.required ? <Text style={styles.reqStar}> *</Text> : null}
      </Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        onFocus={() => handleFieldFocus(keyName)}
        placeholder={options?.placeholder || ''}
        placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
        autoCapitalize={options?.autoCapitalize || 'sentences'}
        keyboardType={options?.keyboardType || 'default'}
        maxLength={options?.maxLength}
        editable={options?.editable ?? true}
        style={[
          styles.input,
          {
            backgroundColor: isDark ? '#141414' : '#f8fafc',
            borderColor: isDark ? '#262626' : '#e2e8f0',
            color:
              options?.editable === false
                ? isDark
                  ? '#a3a3a3'
                  : '#64748b'
                : isDark
                  ? '#ffffff'
                  : '#0f172a',
          },
        ]}
      />
    </View>
  );

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={() => {
        if (showCalendar) {
          setShowCalendar(false);
        } else if (pickerKind) {
          setPickerKind(null);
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
          onPress={handleBackdropPress}
        />

        <Animated.View
          style={[
            styles.sheet,
            {
              backgroundColor: isDark ? '#0f0f0f' : '#ffffff',
              transform: [{ translateY }],
            },
          ]}
        >
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={styles.flexSheet}
          >
            {/* Drag Handle */}
            <View {...panResponder.panHandlers} style={styles.handleZone}>
              <View
                style={[
                  styles.handleBar,
                  { backgroundColor: isDark ? '#333333' : '#cbd5e1' },
                ]}
              />
            </View>

            {/* Header */}
            <View
              style={[
                styles.header,
                { borderBottomColor: isDark ? '#262626' : '#f1f5f9' },
              ]}
            >
              <View style={styles.headerCol}>
                <Text
                  style={[
                    styles.headerTitle,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  {isEditing ? 'Update GST Profile' : 'Add New GST Profile'}
                </Text>
                <Text
                  style={[
                    styles.headerSub,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                >
                  {isEditing
                    ? 'Update portal credentials, state, or registration metadata'
                    : 'Link a 15-digit GSTIN registration to a portfolio client'}
                </Text>
              </View>

              <TouchableOpacity
                onPress={closeWithAnimation}
                style={[
                  styles.closeBtn,
                  { backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9' },
                ]}
              >
                <Feather
                  name="x"
                  size={18}
                  color={isDark ? '#d4d4d4' : '#475569'}
                />
              </TouchableOpacity>
            </View>

            {errorMsg ? (
              <View
                style={[
                  styles.errorBanner,
                  {
                    backgroundColor: isDark
                      ? 'rgba(239, 68, 68, 0.14)'
                      : '#fef2f2',
                    borderColor: isDark
                      ? 'rgba(239, 68, 68, 0.35)'
                      : '#fecaca',
                  },
                ]}
              >
                <Feather name="alert-circle" size={14} color="#ef4444" />
                <Text style={styles.errorText}>{errorMsg}</Text>
              </View>
            ) : null}

            <ScrollView
              ref={scrollViewRef}
              onLayout={handleContainerLayout}
              onScroll={handleScroll}
              onScrollEndDrag={handleScrollEndDrag}
              scrollEventThrottle={16}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={[
                styles.scrollContent,
                { paddingBottom: 240 + androidPaddingBottom },
              ]}
            >
              {/* Searchable Client Picker matching Portal GstProfileModal.tsx */}
              <View style={styles.fieldGroup}>
                <Text
                  style={[
                    styles.label,
                    { color: isDark ? '#d4d4d4' : '#334155' },
                  ]}
                >
                  Select Client<Text style={styles.reqStar}> *</Text>
                </Text>
                <TouchableOpacity
                  disabled={isEditing}
                  onPress={() => {
                    hapticFeedback.selection();
                    setPickerSearch('');
                    setPickerKind('client');
                  }}
                  style={[
                    styles.selectBtn,
                    {
                      backgroundColor: isDark ? '#141414' : '#f8fafc',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                      opacity: isEditing ? 0.65 : 1,
                    },
                  ]}
                >
                  <Feather
                    name="user"
                    size={15}
                    color={isDark ? '#737373' : '#64748b'}
                  />
                  <Text
                    style={[
                      styles.selectBtnText,
                      {
                        color: selectedClientLabel
                          ? isDark
                            ? '#ffffff'
                            : '#0f172a'
                          : isDark
                            ? '#525252'
                            : '#94a3b8',
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {selectedClientLabel || 'Search and select client...'}
                  </Text>
                  {!isEditing ? (
                    <Feather
                      name="chevron-down"
                      size={16}
                      color={isDark ? '#737373' : '#64748b'}
                    />
                  ) : (
                    <Feather
                      name="lock"
                      size={13}
                      color={isDark ? '#737373' : '#94a3b8'}
                    />
                  )}
                </TouchableOpacity>
              </View>

              <Text
                style={[
                  styles.sectionHeading,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                GST REGISTRATION
              </Text>

              {renderInput(
                'gstin',
                'GSTIN',
                gstin,
                (v) => setGstin(v.toUpperCase()),
                {
                  required: true,
                  placeholder: 'e.g. 07XXXXX1234X1Z1',
                  autoCapitalize: 'characters',
                  maxLength: 15,
                  editable: !isEditing,
                }
              )}

              <View style={styles.rowTwo}>
                <View style={styles.halfCol}>
                  <View
                    style={styles.fieldGroup}
                    onLayout={(e) =>
                      registerFieldY('state', e.nativeEvent.layout.y)
                    }
                  >
                    <Text
                      style={[
                        styles.label,
                        { color: isDark ? '#d4d4d4' : '#334155' },
                      ]}
                    >
                      State
                    </Text>
                    <View
                      style={[
                        styles.passwordWrap,
                        {
                          backgroundColor: isDark ? '#141414' : '#f8fafc',
                          borderColor: isDark ? '#262626' : '#e2e8f0',
                        },
                      ]}
                    >
                      <TextInput
                        value={stateName}
                        onChangeText={setStateName}
                        onFocus={() => handleFieldFocus('state')}
                        placeholder="State Name"
                        placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                        style={[
                          styles.passwordInput,
                          { color: isDark ? '#ffffff' : '#0f172a' },
                        ]}
                      />
                      <TouchableOpacity
                        style={styles.eyeBtn}
                        onPress={() => {
                          hapticFeedback.selection();
                          setPickerSearch('');
                          setPickerKind('state');
                        }}
                      >
                        <Feather
                          name="chevron-down"
                          size={15}
                          color={isDark ? '#a3a3a3' : '#64748b'}
                        />
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>

                <View style={styles.halfCol}>
                  <View style={styles.fieldGroup}>
                    <Text
                      style={[
                        styles.label,
                        { color: isDark ? '#d4d4d4' : '#334155' },
                      ]}
                    >
                      Reg. Date
                    </Text>
                    <View
                      style={[
                        styles.selectBtn,
                        {
                          backgroundColor: isDark ? '#141414' : '#f8fafc',
                          borderColor: isDark ? '#262626' : '#e2e8f0',
                        },
                      ]}
                    >
                      <TouchableOpacity
                        style={styles.dateTapArea}
                        activeOpacity={0.75}
                        onPress={() => {
                          hapticFeedback.selection();
                          setShowCalendar(true);
                        }}
                      >
                        <Feather
                          name="calendar"
                          size={14}
                          color={isDark ? '#737373' : '#64748b'}
                        />
                        <Text
                          style={[
                            styles.selectBtnText,
                            {
                              color: registrationDate
                                ? isDark
                                  ? '#ffffff'
                                  : '#0f172a'
                                : isDark
                                  ? '#525252'
                                  : '#94a3b8',
                            },
                          ]}
                          numberOfLines={1}
                        >
                          {registrationDate || 'YYYY-MM-DD'}
                        </Text>
                      </TouchableOpacity>
                      {registrationDate ? (
                        <TouchableOpacity
                          onPress={() => {
                            hapticFeedback.selection();
                            setRegistrationDate('');
                          }}
                          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        >
                          <Feather
                            name="x"
                            size={14}
                            color={isDark ? '#737373' : '#64748b'}
                          />
                        </TouchableOpacity>
                      ) : null}
                    </View>
                  </View>
                </View>
              </View>

              {renderInput(
                'tradeName',
                'Trade Name',
                tradeName,
                setTradeName,
                { placeholder: 'Commercial trade name' }
              )}

              <Text
                style={[
                  styles.sectionHeading,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                GST PORTAL CREDENTIALS
              </Text>

              <View style={styles.rowTwo}>
                <View style={styles.halfCol}>
                  {renderInput(
                    'portalUsername',
                    'Portal Username',
                    portalUsername,
                    setPortalUsername,
                    { placeholder: 'Portal Username', autoCapitalize: 'none' }
                  )}
                </View>

                <View style={styles.halfCol}>
                  <View
                    style={styles.fieldGroup}
                    onLayout={(e) =>
                      registerFieldY('portalPassword', e.nativeEvent.layout.y)
                    }
                  >
                    <Text
                      style={[
                        styles.label,
                        { color: isDark ? '#d4d4d4' : '#334155' },
                      ]}
                    >
                      Portal Password
                    </Text>
                    <View
                      style={[
                        styles.passwordWrap,
                        {
                          backgroundColor: isDark ? '#141414' : '#f8fafc',
                          borderColor: isDark ? '#262626' : '#e2e8f0',
                        },
                      ]}
                    >
                      <TextInput
                        value={portalPassword}
                        onChangeText={setPortalPassword}
                        onFocus={() => handleFieldFocus('portalPassword')}
                        placeholder="Password"
                        placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                        secureTextEntry={!showPassword}
                        autoCapitalize="none"
                        style={[
                          styles.passwordInput,
                          { color: isDark ? '#ffffff' : '#0f172a' },
                        ]}
                      />
                      <TouchableOpacity
                        style={styles.eyeBtn}
                        onPress={() => setShowPassword((prev) => !prev)}
                      >
                        <Feather
                          name={showPassword ? 'eye-off' : 'eye'}
                          size={15}
                          color={isDark ? '#a3a3a3' : '#64748b'}
                        />
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              </View>
            </ScrollView>

            {/* Footer */}
            <View
              style={[
                styles.footer,
                {
                  backgroundColor: isDark ? '#0f0f0f' : '#ffffff',
                  borderTopColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <TouchableOpacity
                style={[
                  styles.cancelBtn,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
                onPress={closeWithAnimation}
                disabled={submitting}
              >
                <Text
                  style={[
                    styles.cancelBtnText,
                    { color: isDark ? '#e5e5e5' : '#475569' },
                  ]}
                >
                  Cancel
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.saveBtn,
                  submitting && styles.saveBtnDisabled,
                ]}
                onPress={handleSubmit}
                disabled={submitting}
                activeOpacity={0.85}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Feather name="save" size={15} color="#ffffff" />
                )}
                <Text style={styles.saveBtnText}>
                  {submitting ? 'Saving...' : 'Save GST Profile'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* In-modal Searchable Selector Overlay (Client / State) */}
            {pickerKind ? (
              <View
                style={[
                  styles.pickerOverlay,
                  { backgroundColor: isDark ? '#0f0f0f' : '#ffffff' },
                ]}
              >
                <View
                  style={[
                    styles.pickerHeader,
                    { borderBottomColor: isDark ? '#262626' : '#e2e8f0' },
                  ]}
                >
                  <TouchableOpacity
                    onPress={() => setPickerKind(null)}
                    style={[
                      styles.pickerBackBtn,
                      { backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9' },
                    ]}
                  >
                    <Feather
                      name="arrow-left"
                      size={17}
                      color={isDark ? '#e5e5e5' : '#334155'}
                    />
                  </TouchableOpacity>
                  <Text
                    style={[
                      styles.pickerTitle,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    {pickerKind === 'client'
                      ? 'Select Client'
                      : 'Select Indian State'}
                  </Text>
                </View>

                <View style={styles.pickerSearchWrap}>
                  <View
                    style={[
                      styles.pickerSearchBox,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                        borderColor: isDark ? '#262626' : '#e2e8f0',
                      },
                    ]}
                  >
                    <Feather
                      name="search"
                      size={15}
                      color={isDark ? '#737373' : '#94a3b8'}
                    />
                    <TextInput
                      value={pickerSearch}
                      onChangeText={setPickerSearch}
                      placeholder={
                        pickerKind === 'client'
                          ? 'Search client name, ID or city...'
                          : 'Search state...'
                      }
                      placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                      style={[
                        styles.pickerSearchInput,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                    />
                    {pickerSearch ? (
                      <TouchableOpacity onPress={() => setPickerSearch('')}>
                        <Feather
                          name="x"
                          size={15}
                          color={isDark ? '#737373' : '#64748b'}
                        />
                      </TouchableOpacity>
                    ) : null}
                  </View>
                </View>

                <FlatList
                  data={pickerItems}
                  keyExtractor={(it) => `${pickerKind}-${it.value}`}
                  keyboardShouldPersistTaps="handled"
                  renderItem={({ item }) => (
                    <TouchableOpacity
                      style={[
                        styles.pickerOptionRow,
                        { borderBottomColor: isDark ? '#1f1f1f' : '#f1f5f9' },
                      ]}
                      onPress={() => handleSelectPicker(item)}
                    >
                      <View style={styles.pickerOptionTextCol}>
                        <Text
                          style={[
                            styles.pickerOptionLabel,
                            { color: isDark ? '#f5f5f5' : '#0f172a' },
                          ]}
                        >
                          {item.label}
                        </Text>
                        {item.subtitle ? (
                          <Text
                            style={[
                              styles.pickerOptionSub,
                              { color: isDark ? '#a3a3a3' : '#64748b' },
                            ]}
                          >
                            {item.subtitle}
                          </Text>
                        ) : null}
                      </View>
                      {(pickerKind === 'client' && clientId === item.value) ||
                      (pickerKind === 'state' && stateName === item.label) ? (
                        <Feather
                          name="check"
                          size={16}
                          color={Brand.orange}
                        />
                      ) : null}
                    </TouchableOpacity>
                  )}
                  ListEmptyComponent={
                    <View style={styles.pickerEmpty}>
                      <Text
                        style={[
                          styles.pickerEmptyText,
                          { color: isDark ? '#737373' : '#64748b' },
                        ]}
                      >
                        No matching clients found.
                      </Text>
                    </View>
                  }
                />
              </View>
            ) : null}

            {/* In-modal Calendar Overlay for Reg. Date */}
            {showCalendar ? (
              <View style={styles.calOverlay}>
                <TouchableOpacity
                  style={styles.calBackdrop}
                  activeOpacity={1}
                  onPress={() => setShowCalendar(false)}
                />
                <View
                  style={[
                    styles.calCard,
                    { backgroundColor: isDark ? '#141414' : '#ffffff' },
                  ]}
                >
                  <Calendar
                    title="Select Reg. Date"
                    selectedDate={registrationDate}
                    onSelectDate={(dateStr) => {
                      setRegistrationDate(dateStr);
                      setShowCalendar(false);
                    }}
                    onClose={() => setShowCalendar(false)}
                  />
                </View>
              </View>
            ) : null}
          </KeyboardAvoidingView>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.52)',
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '92%',
    height: '86%',
    overflow: 'hidden',
  },
  flexSheet: {
    flex: 1,
  },
  handleZone: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  handleBar: {
    width: 38,
    height: 4,
    borderRadius: 2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 12,
    borderBottomWidth: 1,
    gap: 10,
  },
  headerCol: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  headerSub: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginTop: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: '#ef4444',
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 14,
  },
  sectionHeading: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.7,
    marginBottom: 10,
    marginTop: 6,
  },
  rowTwo: {
    flexDirection: 'row',
    gap: 10,
  },
  halfCol: {
    flex: 1,
  },
  fieldGroup: {
    marginBottom: 12,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 5,
  },
  reqStar: {
    color: '#ef4444',
  },
  input: {
    height: 44,
    borderRadius: 11,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 13.5,
    fontWeight: '500',
  },
  passwordWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 44,
    borderRadius: 11,
    borderWidth: 1,
    overflow: 'hidden',
  },
  passwordInput: {
    flex: 1,
    paddingHorizontal: 12,
    fontSize: 13.5,
    fontWeight: '500',
  },
  eyeBtn: {
    paddingHorizontal: 10,
    height: '100%',
    justifyContent: 'center',
  },
  selectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 44,
    borderRadius: 11,
    borderWidth: 1,
    paddingHorizontal: 12,
    gap: 8,
  },
  dateTapArea: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: '100%',
  },
  selectBtnText: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderTopWidth: 1,
  },
  cancelBtn: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
  saveBtn: {
    flex: 2,
    height: 46,
    borderRadius: 12,
    backgroundColor: Brand.orange,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  saveBtnDisabled: {
    opacity: 0.65,
  },
  saveBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#ffffff',
  },
  pickerOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 50,
  },
  pickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  pickerBackBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  pickerSearchWrap: {
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  pickerSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 11,
    height: 42,
    paddingHorizontal: 12,
  },
  pickerSearchInput: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '500',
  },
  pickerOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 13,
    borderBottomWidth: 1,
    gap: 10,
  },
  pickerOptionTextCol: {
    flex: 1,
  },
  pickerOptionLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  pickerOptionSub: {
    fontSize: 11.5,
    fontWeight: '500',
    marginTop: 2,
  },
  pickerEmpty: {
    padding: 30,
    alignItems: 'center',
  },
  pickerEmptyText: {
    fontSize: 13,
    fontWeight: '500',
  },
  calOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 60,
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  calBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.52)',
  },
  calCard: {
    borderRadius: 18,
    padding: 12,
    overflow: 'hidden',
  },
});



