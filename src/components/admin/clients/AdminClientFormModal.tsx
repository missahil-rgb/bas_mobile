// Breadcrumb: bas_mobile/src/components/admin/clients/AdminClientFormModal.tsx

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
  Alert,
  FlatList,
  Keyboard,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Country, State, City } from 'country-state-city';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { useKeyboardOffset } from '../../../hooks/useKeyboardOffset';
import { Calendar } from '../../common/Calendar';
import { hapticFeedback } from '../../../utils/haptics';
import {
  CLIENT_LEVEL_OPTIONS,
  CLIENT_TYPE_OPTIONS,
  ClientGstProfile,
  ClientRecord,
  ClientStatusType,
  ClientUpsertPayload,
  adminClientService,
  formatClientTypeLabel,
} from './adminClientService';

export interface AdminClientFormModalProps {
  visible: boolean;
  onClose: () => void;
  apiUrl: string;
  token: string;
  initialData?: ClientRecord | null;
  onSaved: (saved: ClientRecord) => void;
}

type FormTab = 'basic' | 'gst';
type PickerKind = 'clientType' | 'clientlevel' | 'country' | 'state' | 'city' | 'gstState' | null;

interface PickerItem {
  label: string;
  value: string;
  subtitle?: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const ALL_COUNTRIES = Country.getAllCountries();

const createEmptyGstProfile = (): ClientGstProfile => ({
  gstin: '',
  legalName: '',
  tradeName: '',
  state: '',
  registrationDate: '',
  portalUsername: '',
  portalPassword: '',
  contactNumber: '',
  contactEmail: '',
});

const stripDialPrefix = (rawPhone?: string | null, dialCode?: string): string => {
  const cleaned = (rawPhone || '').trim();
  if (!cleaned) return '';
  if (dialCode) {
    const prefix = `+${dialCode}`;
    if (cleaned.startsWith(prefix)) {
      return cleaned.slice(prefix.length).replace(/^[\s-]+/, '');
    }
  }
  return cleaned;
};

const formatPhoneWithDial = (rawPhone: string, dialCode: string): string => {
  const trimmed = rawPhone.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('+')) return trimmed;
  const digits = trimmed.replace(/\s+/g, '');
  if (!dialCode) return digits;
  return `+${dialCode}${digits}`;
};

const toIsoDateInput = (val?: string | null): string => {
  if (!val) return '';
  if (DATE_RE.test(val.trim())) return val.trim();
  const d = new Date(val);
  if (isNaN(d.getTime())) return '';
  return d.toISOString().split('T')[0];
};

export const AdminClientFormModal: React.FC<AdminClientFormModalProps> = ({
  visible,
  onClose,
  apiUrl,
  token,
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

  const [activeTab, setActiveTab] = useState<FormTab>('basic');
  const [submitting, setSubmitting] = useState(false);
  const [loadingGst, setLoadingGst] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Picker overlay state (in-modal overlay avoids nested React Native Modal bugs)
  const [pickerKind, setPickerKind] = useState<PickerKind>(null);
  const [pickerSearch, setPickerSearch] = useState('');
  const [activeGstStateIndex, setActiveGstStateIndex] = useState<number | null>(null);
  const [activeGstDateIndex, setActiveGstDateIndex] = useState<number | null>(null);

  // Basic Info State
  const [clientType, setClientType] = useState<string>('INDIVIDUAL');
  const [clientlevel, setClientlevel] = useState<string>('SILVER');
  const [clientStatus, setClientStatus] = useState<ClientStatusType>('ACTIVE');
  const [fileNo, setFileNo] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [emailId, setEmailId] = useState('');
  const [alternateEmailId, setAlternateEmailId] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [alternatePhoneNumber, setAlternatePhoneNumber] = useState('');
  const [website, setWebsite] = useState('');
  const [address, setAddress] = useState('');
  const [countryName, setCountryName] = useState('India');
  const [countryCode, setCountryCode] = useState('IN');
  const [dialCode, setDialCode] = useState('91');
  const [stateName, setStateName] = useState('');
  const [stateCode, setStateCode] = useState('');
  const [cityName, setCityName] = useState('');
  const [pinCode, setPinCode] = useState('');

  // GST Profiles State
  const [gstProfiles, setGstProfiles] = useState<ClientGstProfile[]>([]);
  const [deletedGstIds, setDeletedGstIds] = useState<string[]>([]);
  const [revealedGstIndices, setRevealedGstIndices] = useState<Record<number, boolean>>({});

  // Hydrate initial values on open
  useEffect(() => {
    if (!visible) return;
    setActiveTab('basic');
    setPickerKind(null);
    setPickerSearch('');
    setActiveGstStateIndex(null);
    setActiveGstDateIndex(null);
    setErrorMsg(null);
    setDeletedGstIds([]);
    setRevealedGstIndices({});

    if (initialData) {
      const matchedCountry =
        ALL_COUNTRIES.find(
          (c) =>
            c.name.toLowerCase() === (initialData.country || 'India').trim().toLowerCase() ||
            c.isoCode.toLowerCase() === (initialData.country || '').trim().toLowerCase()
        ) || ALL_COUNTRIES.find((c) => c.isoCode === 'IN');

      const cCode = matchedCountry?.isoCode || 'IN';
      const cDial = matchedCountry?.phonecode || '91';
      const statesForCountry = State.getStatesOfCountry(cCode);
      const matchedState = statesForCountry.find(
        (s) =>
          s.name.toLowerCase() === (initialData.state || '').trim().toLowerCase() ||
          s.isoCode.toLowerCase() === (initialData.state || '').trim().toLowerCase()
      );

      setClientType(initialData.clientType || 'INDIVIDUAL');
      setClientlevel(initialData.clientlevel || 'SILVER');
      setClientStatus(
        (initialData.clientStatus || '').toUpperCase() === 'INACTIVE'
          ? 'INACTIVE'
          : 'ACTIVE'
      );
      setFileNo(initialData.fileNo || '');
      setCompanyName(initialData.companyName || '');
      setFirstName(initialData.firstName || '');
      setLastName(initialData.lastName || '');
      setEmailId(initialData.emailId || '');
      setAlternateEmailId(initialData.alternateEmailId || '');
      setPhoneNumber(stripDialPrefix(initialData.phoneNumber, cDial));
      setAlternatePhoneNumber(
        stripDialPrefix(initialData.alternatePhoneNumber, cDial)
      );
      setWebsite(initialData.website || '');
      setAddress(initialData.address || '');
      setCountryName(initialData.country || matchedCountry?.name || 'India');
      setCountryCode(cCode);
      setDialCode(cDial);
      setStateName(initialData.state || '');
      setStateCode(matchedState?.isoCode || '');
      setCityName(initialData.city || '');
      setPinCode(initialData.pinCode || '');

      const seedGst = (initialData.gstProfiles || []).map((g) => ({
        ...g,
        registrationDate: toIsoDateInput(g.registrationDate),
        portalPassword: g.portalPassword || '',
      }));
      setGstProfiles(seedGst.length > 0 ? seedGst : [createEmptyGstProfile()]);

      // Hydrate decrypted GST profiles from /api/gst-portal/client/:id
      if (apiUrl && token && initialData.id) {
        setLoadingGst(true);
        adminClientService
          .getGstProfiles(apiUrl, token, initialData.id)
          .then((list) => {
            if (Array.isArray(list)) {
              setGstProfiles(
                list.length > 0
                  ? list.map((g) => ({
                      ...g,
                      registrationDate: toIsoDateInput(g.registrationDate),
                      portalPassword: g.portalPassword || '',
                    }))
                  : [createEmptyGstProfile()]
              );
            }
          })
          .catch(() => {
            // Keep seeded GST profiles on fallback
          })
          .finally(() => setLoadingGst(false));
      }
    } else {
      const india = ALL_COUNTRIES.find((c) => c.isoCode === 'IN');
      setClientType('INDIVIDUAL');
      setClientlevel('SILVER');
      setClientStatus('ACTIVE');
      setFileNo('');
      setCompanyName('');
      setFirstName('');
      setLastName('');
      setEmailId('');
      setAlternateEmailId('');
      setPhoneNumber('');
      setAlternatePhoneNumber('');
      setWebsite('');
      setAddress('');
      setCountryName(india?.name || 'India');
      setCountryCode('IN');
      setDialCode(india?.phonecode || '91');
      setStateName('');
      setStateCode('');
      setCityName('');
      setPinCode('');
      setGstProfiles([createEmptyGstProfile()]);
      setLoadingGst(false);
    }
  }, [visible, initialData, apiUrl, token]);

  const statesList = useMemo(
    () => (countryCode ? State.getStatesOfCountry(countryCode) : []),
    [countryCode]
  );

  const citiesList = useMemo(
    () =>
      countryCode && stateCode
        ? City.getCitiesOfState(countryCode, stateCode)
        : [],
    [countryCode, stateCode]
  );

  const pickerOptions = useMemo<PickerItem[]>(() => {
    const q = pickerSearch.trim().toLowerCase();
    let items: PickerItem[] = [];

    if (pickerKind === 'clientType') {
      items = CLIENT_TYPE_OPTIONS.map((t) => ({
        label: formatClientTypeLabel(t),
        value: t,
      }));
    } else if (pickerKind === 'clientlevel') {
      items = CLIENT_LEVEL_OPTIONS.map((l) => ({
        label: l,
        value: l,
      }));
    } else if (pickerKind === 'country') {
      items = ALL_COUNTRIES.map((c) => ({
        label: c.name,
        value: c.isoCode,
        subtitle: c.phonecode ? `+${c.phonecode}` : undefined,
      }));
    } else if (pickerKind === 'state') {
      items = statesList.map((s) => ({
        label: s.name,
        value: s.isoCode,
      }));
    } else if (pickerKind === 'gstState') {
      const gstCountryStates =
        statesList.length > 0 ? statesList : State.getStatesOfCountry('IN');
      items = gstCountryStates.map((s) => ({
        label: s.name,
        value: s.isoCode,
      }));
    } else if (pickerKind === 'city') {
      items = citiesList.map((c) => ({
        label: c.name,
        value: c.name,
      }));
    }

    if (!q) return items;
    return items.filter(
      (it) =>
        it.label.toLowerCase().includes(q) ||
        it.value.toLowerCase().includes(q) ||
        (it.subtitle || '').toLowerCase().includes(q)
    );
  }, [pickerKind, pickerSearch, statesList, citiesList]);

  const handleSelectPickerItem = (item: PickerItem) => {
    hapticFeedback.selection();
    if (pickerKind === 'clientType') {
      setClientType(item.value);
      if (item.value === 'INDIVIDUAL') {
        setCompanyName('');
      }
    } else if (pickerKind === 'clientlevel') {
      setClientlevel(item.value);
    } else if (pickerKind === 'country') {
      const matched = ALL_COUNTRIES.find((c) => c.isoCode === item.value);
      setCountryName(item.label);
      setCountryCode(item.value);
      setDialCode(matched?.phonecode || '');
      setStateName('');
      setStateCode('');
      setCityName('');
    } else if (pickerKind === 'state') {
      setStateName(item.label);
      setStateCode(item.value);
      setCityName('');
    } else if (pickerKind === 'city') {
      setCityName(item.label);
    } else if (pickerKind === 'gstState' && activeGstStateIndex !== null) {
      handleUpdateGstField(activeGstStateIndex, 'state', item.label);
      setActiveGstStateIndex(null);
    }
    setPickerKind(null);
    setPickerSearch('');
  };

  const handleUpdateGstField = (
    idx: number,
    field: keyof ClientGstProfile,
    value: string
  ) => {
    setGstProfiles((prev) =>
      prev.map((item, i) =>
        i === idx
          ? {
              ...item,
              [field]: field === 'gstin' ? value.toUpperCase() : value,
            }
          : item
      )
    );
  };

  const handleRemoveGstRow = (idx: number) => {
    hapticFeedback.selection();
    const target = gstProfiles[idx];
    if (target?.id) {
      Alert.alert(
        'Remove GST Profile',
        `Remove GSTIN ${target.gstin} when saving?`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Remove',
            style: 'destructive',
            onPress: () => {
              setDeletedGstIds((prev) =>
                target.id ? [...prev, target.id] : prev
              );
              setGstProfiles((prev) => prev.filter((_, i) => i !== idx));
            },
          },
        ]
      );
      return;
    }
    setGstProfiles((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async () => {
    setErrorMsg(null);

    const trimmedFirst = firstName.trim();
    const trimmedCompany = companyName.trim();
    const trimmedPhone = phoneNumber.trim();
    const trimmedAltPhone = alternatePhoneNumber.trim();
    const trimmedEmail = emailId.trim();
    const trimmedAltEmail = alternateEmailId.trim();
    let trimmedWebsite = website.trim();
    const trimmedCountry = countryName.trim();
    const trimmedState = stateName.trim();
    const trimmedCity = cityName.trim();
    const trimmedPin = pinCode.trim();

    if (!trimmedFirst) {
      setActiveTab('basic');
      setErrorMsg('First name is required.');
      return;
    }

    if (clientType !== 'INDIVIDUAL' && !trimmedCompany) {
      setActiveTab('basic');
      setErrorMsg('Firm / Company name is required for non-individual clients.');
      return;
    }

    const formattedPhone = formatPhoneWithDial(trimmedPhone, dialCode);
    const digitsOnly = formattedPhone.replace(/\D/g, '');
    if (!trimmedPhone || digitsOnly.length < 10) {
      setActiveTab('basic');
      setErrorMsg('Primary phone must contain at least 10 digits.');
      return;
    }

    if (trimmedAltPhone) {
      const altFormatted = formatPhoneWithDial(trimmedAltPhone, dialCode);
      if (altFormatted.replace(/\D/g, '').length < 10) {
        setActiveTab('basic');
        setErrorMsg('Alternate phone must be at least 10 digits when provided.');
        return;
      }
    }

    if (trimmedEmail && !EMAIL_RE.test(trimmedEmail)) {
      setActiveTab('basic');
      setErrorMsg('Please enter a valid primary email address.');
      return;
    }

    if (trimmedAltEmail && !EMAIL_RE.test(trimmedAltEmail)) {
      setActiveTab('basic');
      setErrorMsg('Please enter a valid alternate email address.');
      return;
    }

    if (trimmedWebsite) {
      if (!/^https?:\/\//i.test(trimmedWebsite)) {
        trimmedWebsite = `https://${trimmedWebsite}`;
      }
      try {
        const parsed = new URL(trimmedWebsite);
        if (!parsed.hostname || !parsed.hostname.includes('.')) {
          throw new Error('Invalid host');
        }
      } catch {
        setActiveTab('basic');
        setErrorMsg('Please enter a valid website URL (e.g. https://acme.com).');
        return;
      }
    }

    if (!trimmedCountry || !trimmedState || !trimmedCity) {
      setActiveTab('basic');
      setErrorMsg('Country, State, and City are all required.');
      return;
    }

    // Validate non-empty GST profiles
    for (let i = 0; i < gstProfiles.length; i++) {
      const g = gstProfiles[i];
      const gstin = (g.gstin || '').trim().toUpperCase();
      const hasAnySecondary = Boolean(
        g.legalName?.trim() ||
          g.tradeName?.trim() ||
          g.state?.trim() ||
          g.portalUsername?.trim() ||
          g.portalPassword?.trim() ||
          g.registrationDate?.trim() ||
          g.contactNumber?.trim() ||
          g.contactEmail?.trim()
      );
      if ((hasAnySecondary || g.id) && !gstin) {
        setActiveTab('gst');
        setErrorMsg(`GST Profile #${i + 1}: GSTIN cannot be empty.`);
        return;
      }
      if (gstin && !/^[0-9A-Z]{15}$/.test(gstin)) {
        setActiveTab('gst');
        setErrorMsg(
          `GST Profile #${i + 1}: GSTIN must be 15 uppercase alphanumeric characters.`
        );
        return;
      }
      if (g.registrationDate?.trim() && !DATE_RE.test(g.registrationDate.trim())) {
        setActiveTab('gst');
        setErrorMsg(
          `GST Profile #${i + 1}: Registration Date must follow YYYY-MM-DD.`
        );
        return;
      }
      if (g.contactEmail?.trim() && !EMAIL_RE.test(g.contactEmail.trim())) {
        setActiveTab('gst');
        setErrorMsg(`GST Profile #${i + 1}: Invalid contact email.`);
        return;
      }
    }

    const payload: ClientUpsertPayload = {
      firstName: trimmedFirst,
      clientType,
      clientlevel,
      clientStatus,
      phoneNumber: formattedPhone,
      country: trimmedCountry,
      state: trimmedState,
      city: trimmedCity,
    };

    if (lastName.trim()) payload.lastName = lastName.trim();
    if (clientType !== 'INDIVIDUAL' && trimmedCompany) {
      payload.companyName = trimmedCompany;
    } else if (isEditing && clientType === 'INDIVIDUAL') {
      payload.companyName = '';
    }
    if (fileNo.trim()) payload.fileNo = fileNo.trim();
    if (trimmedEmail) payload.emailId = trimmedEmail;
    else if (isEditing) payload.emailId = '';
    if (trimmedAltEmail) payload.alternateEmailId = trimmedAltEmail;
    else if (isEditing) payload.alternateEmailId = '';

    if (trimmedAltPhone) {
      payload.alternatePhoneNumber = formatPhoneWithDial(trimmedAltPhone, dialCode);
    } else if (isEditing) {
      payload.alternatePhoneNumber = null;
    }

    if (trimmedWebsite) payload.website = trimmedWebsite;
    else if (isEditing) payload.website = '';

    if (address.trim()) payload.address = address.trim();
    if (trimmedPin) payload.pinCode = trimmedPin;

    setSubmitting(true);
    try {
      const savedClient =
        isEditing && initialData?.id
          ? await adminClientService.updateClient(
              apiUrl,
              token,
              initialData.id,
              payload
            )
          : await adminClientService.createClient(apiUrl, token, payload);

      const clientId = savedClient?.id || initialData?.id;
      if (clientId) {
        for (const delId of deletedGstIds) {
          await adminClientService.deleteGstProfile(apiUrl, token, delId);
        }

        const activeGst = gstProfiles.filter((g) => (g.gstin || '').trim());
        for (const g of activeGst) {
          const gstBody: ClientGstProfile = {
            gstin: g.gstin.trim().toUpperCase(),
            legalName: g.legalName?.trim() || undefined,
            tradeName: g.tradeName?.trim() || undefined,
            state: g.state?.trim() || trimmedState || undefined,
            registrationDate: g.registrationDate?.trim() || undefined,
            portalUsername: g.portalUsername?.trim() || undefined,
            portalPassword: g.portalPassword?.trim() || undefined,
            contactNumber: g.contactNumber?.trim() || undefined,
            contactEmail: g.contactEmail?.trim() || undefined,
          };

          if (g.id) {
            await adminClientService.updateGstProfile(apiUrl, token, g.id, gstBody);
          } else {
            await adminClientService.createGstProfile(
              apiUrl,
              token,
              clientId,
              gstBody
            );
          }
        }
      }

      hapticFeedback.success();
      onSaved(savedClient);
      closeWithAnimation();
    } catch (err: any) {
      hapticFeedback.error();
      setErrorMsg(err?.message || 'Failed to save client.');
    } finally {
      setSubmitting(false);
    }
  };

  const renderFieldInput = (
    keyName: string,
    label: string,
    value: string,
    onChangeText: (t: string) => void,
    options?: {
      required?: boolean;
      placeholder?: string;
      keyboardType?: 'default' | 'email-address' | 'phone-pad' | 'url' | 'numeric';
      autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
      multiline?: boolean;
      prefix?: string;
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
      <View
        style={[
          styles.inputWrap,
          options?.multiline ? styles.inputWrapMultiline : null,
          {
            backgroundColor: isDark ? '#141414' : '#f8fafc',
            borderColor: isDark ? '#262626' : '#e2e8f0',
          },
        ]}
      >
        {options?.prefix ? (
          <View
            style={[
              styles.prefixBadge,
              {
                backgroundColor: isDark ? '#1e1e1e' : '#e2e8f0',
                borderRightColor: isDark ? '#262626' : '#cbd5e1',
              },
            ]}
          >
            <Text
              style={[
                styles.prefixText,
                { color: isDark ? '#e5e5e5' : '#334155' },
              ]}
            >
              {options.prefix}
            </Text>
          </View>
        ) : null}
        <TextInput
          value={value}
          onChangeText={onChangeText}
          onFocus={() => handleFieldFocus(keyName)}
          placeholder={options?.placeholder || ''}
          placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
          keyboardType={options?.keyboardType || 'default'}
          autoCapitalize={options?.autoCapitalize || 'sentences'}
          multiline={options?.multiline}
          textAlignVertical={options?.multiline ? 'top' : 'center'}
          style={[
            styles.input,
            options?.multiline ? styles.inputMultiline : null,
            { color: isDark ? '#ffffff' : '#0f172a' },
          ]}
        />
      </View>
    </View>
  );

  const renderSelectButton = (
    label: string,
    displayValue: string,
    placeholder: string,
    onPress: () => void,
    options?: { required?: boolean; disabled?: boolean }
  ) => (
    <View style={styles.fieldGroup}>
      <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
        {label}
        {options?.required ? <Text style={styles.reqStar}> *</Text> : null}
      </Text>
      <TouchableOpacity
        disabled={options?.disabled}
        onPress={() => {
          hapticFeedback.selection();
          setPickerSearch('');
          onPress();
        }}
        activeOpacity={0.75}
        style={[
          styles.selectBtn,
          {
            backgroundColor: isDark ? '#141414' : '#f8fafc',
            borderColor: isDark ? '#262626' : '#e2e8f0',
            opacity: options?.disabled ? 0.55 : 1,
          },
        ]}
      >
        <Text
          style={[
            styles.selectBtnText,
            {
              color: displayValue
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
          {displayValue || placeholder}
        </Text>
        <Feather
          name="chevron-down"
          size={16}
          color={isDark ? '#737373' : '#64748b'}
        />
      </TouchableOpacity>
    </View>
  );

  const pickerTitle =
    pickerKind === 'clientType'
      ? 'Select Client Type'
      : pickerKind === 'clientlevel'
        ? 'Select Tier Level'
        : pickerKind === 'country'
          ? 'Select Country'
          : pickerKind === 'state' || pickerKind === 'gstState'
            ? 'Select State / Province'
            : pickerKind === 'city'
              ? 'Select City'
              : '';

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={() => {
        if (activeGstDateIndex !== null) {
          setActiveGstDateIndex(null);
        } else if (pickerKind) {
          setPickerKind(null);
          setActiveGstStateIndex(null);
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
              <View style={styles.headerTitleCol}>
                <Text
                  style={[
                    styles.headerTitle,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  {isEditing ? 'Edit Client Profile' : 'Add New Client'}
                </Text>
                <Text
                  style={[
                    styles.headerSubtitle,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                >
                  {isEditing
                    ? `${initialData?.displayId || ''} • Update contact & GST records`
                    : 'Register a new client in the portfolio'}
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

            {/* 2-Tab Selector matching ClientModal.tsx */}
            <View
              style={[
                styles.tabBar,
                {
                  backgroundColor: isDark ? '#141414' : '#f8fafc',
                  borderBottomColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <TouchableOpacity
                style={[
                  styles.tabBtn,
                  activeTab === 'basic' && styles.tabBtnActive,
                  activeTab === 'basic' && {
                    borderBottomColor: Brand.orange,
                  },
                ]}
                onPress={() => {
                  hapticFeedback.selection();
                  setActiveTab('basic');
                }}
              >
                <Feather
                  name="user"
                  size={14}
                  color={
                    activeTab === 'basic'
                      ? Brand.orange
                      : isDark
                        ? '#a3a3a3'
                        : '#64748b'
                  }
                />
                <Text
                  style={[
                    styles.tabBtnText,
                    {
                      color:
                        activeTab === 'basic'
                          ? Brand.orange
                          : isDark
                            ? '#a3a3a3'
                            : '#64748b',
                    },
                  ]}
                >
                  Basic Info
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.tabBtn,
                  activeTab === 'gst' && styles.tabBtnActive,
                  activeTab === 'gst' && {
                    borderBottomColor: Brand.orange,
                  },
                ]}
                onPress={() => {
                  hapticFeedback.selection();
                  setActiveTab('gst');
                }}
              >
                <Feather
                  name="file-text"
                  size={14}
                  color={
                    activeTab === 'gst'
                      ? Brand.orange
                      : isDark
                        ? '#a3a3a3'
                        : '#64748b'
                  }
                />
                <Text
                  style={[
                    styles.tabBtnText,
                    {
                      color:
                        activeTab === 'gst'
                          ? Brand.orange
                          : isDark
                            ? '#a3a3a3'
                            : '#64748b',
                    },
                  ]}
                >
                  GST Profile ({gstProfiles.length})
                </Text>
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
              {activeTab === 'basic' ? (
                <>
                  {/* Section: Classification */}
                  <Text
                    style={[
                      styles.sectionHeading,
                      { color: isDark ? '#a3a3a3' : '#64748b' },
                    ]}
                  >
                    CLASSIFICATION & TIER
                  </Text>

                  <View style={styles.rowTwo}>
                    <View style={styles.halfCol}>
                      {renderSelectButton(
                        'Client Type',
                        formatClientTypeLabel(clientType),
                        'Select type',
                        () => setPickerKind('clientType'),
                        { required: true }
                      )}
                    </View>
                    <View style={styles.halfCol}>
                      {renderSelectButton(
                        'Tier Level',
                        clientlevel,
                        'Select tier',
                        () => setPickerKind('clientlevel')
                      )}
                    </View>
                  </View>

                  <View style={styles.rowTwo}>
                    <View style={styles.halfCol}>
                      {renderFieldInput('fileNo', 'File No.', fileNo, setFileNo, {
                        placeholder: 'e.g. FILE-102',
                        autoCapitalize: 'characters',
                      })}
                    </View>
                    <View style={styles.halfCol}>
                      <View style={styles.fieldGroup}>
                        <Text
                          style={[
                            styles.label,
                            { color: isDark ? '#d4d4d4' : '#334155' },
                          ]}
                        >
                          Status
                        </Text>
                        <View style={styles.statusPillRow}>
                          {(['ACTIVE', 'INACTIVE'] as ClientStatusType[]).map(
                            (st) => {
                              const selected = clientStatus === st;
                              const accent =
                                st === 'ACTIVE' ? '#10b981' : '#ef4444';
                              return (
                                <TouchableOpacity
                                  key={st}
                                  style={[
                                    styles.statusOptionPill,
                                    {
                                      backgroundColor: selected
                                        ? accent
                                        : isDark
                                          ? '#141414'
                                          : '#f8fafc',
                                      borderColor: selected
                                        ? accent
                                        : isDark
                                          ? '#262626'
                                          : '#e2e8f0',
                                    },
                                  ]}
                                  onPress={() => {
                                    hapticFeedback.selection();
                                    setClientStatus(st);
                                  }}
                                >
                                  <Text
                                    style={[
                                      styles.statusOptionText,
                                      {
                                        color: selected
                                          ? '#ffffff'
                                          : isDark
                                            ? '#a3a3a3'
                                            : '#64748b',
                                      },
                                    ]}
                                  >
                                    {st === 'ACTIVE' ? 'Active' : 'Inactive'}
                                  </Text>
                                </TouchableOpacity>
                              );
                            }
                          )}
                        </View>
                      </View>
                    </View>
                  </View>

                  {/* Section: Identity */}
                  <Text
                    style={[
                      styles.sectionHeading,
                      { color: isDark ? '#a3a3a3' : '#64748b' },
                    ]}
                  >
                    IDENTITY & CONTACT PERSON
                  </Text>

                  {clientType !== 'INDIVIDUAL'
                    ? renderFieldInput(
                        'companyName',
                        'Company / Firm Name',
                        companyName,
                        setCompanyName,
                        {
                          required: true,
                          placeholder: 'e.g. Acme Advisory LLP',
                          autoCapitalize: 'words',
                        }
                      )
                    : null}

                  <View style={styles.rowTwo}>
                    <View style={styles.halfCol}>
                      {renderFieldInput(
                        'firstName',
                        'First Name',
                        firstName,
                        setFirstName,
                        {
                          required: true,
                          placeholder: 'First name',
                          autoCapitalize: 'words',
                        }
                      )}
                    </View>
                    <View style={styles.halfCol}>
                      {renderFieldInput(
                        'lastName',
                        'Last Name',
                        lastName,
                        setLastName,
                        {
                          placeholder: 'Last name',
                          autoCapitalize: 'words',
                        }
                      )}
                    </View>
                  </View>

                  {renderFieldInput(
                    'phoneNumber',
                    'Primary Phone',
                    phoneNumber,
                    setPhoneNumber,
                    {
                      required: true,
                      placeholder: '10-digit mobile number',
                      keyboardType: 'phone-pad',
                      prefix: dialCode ? `+${dialCode}` : undefined,
                    }
                  )}

                  {renderFieldInput(
                    'alternatePhoneNumber',
                    'Alternate Phone',
                    alternatePhoneNumber,
                    setAlternatePhoneNumber,
                    {
                      placeholder: 'Optional secondary phone',
                      keyboardType: 'phone-pad',
                      prefix: dialCode ? `+${dialCode}` : undefined,
                    }
                  )}

                  {renderFieldInput('emailId', 'Primary Email', emailId, setEmailId, {
                    placeholder: 'client@company.com',
                    keyboardType: 'email-address',
                    autoCapitalize: 'none',
                  })}

                  {renderFieldInput(
                    'alternateEmailId',
                    'Alternate Email',
                    alternateEmailId,
                    setAlternateEmailId,
                    {
                      placeholder: 'accounts@company.com',
                      keyboardType: 'email-address',
                      autoCapitalize: 'none',
                    }
                  )}

                  {renderFieldInput('website', 'Website', website, setWebsite, {
                    placeholder: 'https://company.com',
                    keyboardType: 'url',
                    autoCapitalize: 'none',
                  })}

                  {/* Section: Location */}
                  <Text
                    style={[
                      styles.sectionHeading,
                      { color: isDark ? '#a3a3a3' : '#64748b' },
                    ]}
                  >
                    LOCATION & ADDRESS
                  </Text>

                  {renderSelectButton(
                    'Country',
                    countryName,
                    'Select country',
                    () => setPickerKind('country'),
                    { required: true }
                  )}

                  <View style={styles.rowTwo}>
                    <View style={styles.halfCol}>
                      {statesList.length > 0
                        ? renderSelectButton(
                            'State',
                            stateName,
                            'Select state',
                            () => setPickerKind('state'),
                            { required: true }
                          )
                        : renderFieldInput(
                            'stateName',
                            'State',
                            stateName,
                            setStateName,
                            { required: true, placeholder: 'State' }
                          )}
                    </View>
                    <View style={styles.halfCol}>
                      {citiesList.length > 0
                        ? renderSelectButton(
                            'City',
                            cityName,
                            stateName ? 'Select city' : 'Pick state first',
                            () => setPickerKind('city'),
                            { required: true, disabled: !stateCode }
                          )
                        : renderFieldInput('cityName', 'City', cityName, setCityName, {
                            required: true,
                            placeholder: 'City',
                            autoCapitalize: 'words',
                          })}
                    </View>
                  </View>

                  {renderFieldInput('pinCode', 'PIN / Postal Code', pinCode, setPinCode, {
                    placeholder: 'e.g. 380009',
                    keyboardType: 'numeric',
                  })}

                  {renderFieldInput('address', 'Street Address', address, setAddress, {
                    placeholder: 'Office number, building, landmark...',
                    multiline: true,
                  })}
                </>
              ) : (
                <>
                  {/* GST Tab matching Portal ClientModal.tsx */}
                  <View
                    style={[
                      styles.gstNoteBox,
                      {
                        backgroundColor: isDark
                          ? 'rgba(59, 130, 246, 0.10)'
                          : '#eff6ff',
                        borderColor: isDark
                          ? 'rgba(59, 130, 246, 0.28)'
                          : '#dbeafe',
                      },
                    ]}
                  >
                    <Feather name="info" size={14} color="#3b82f6" />
                    <Text
                      style={[
                        styles.gstNoteText,
                        { color: isDark ? '#93c5fd' : '#1e40af' },
                      ]}
                    >
                      Note: Filling out this section will automatically generate GST Profiles linked to this client upon saving.
                    </Text>
                  </View>

                  {loadingGst ? (
                    <View style={styles.loadingGstBox}>
                      <ActivityIndicator size="small" color={Brand.orange} />
                      <Text
                        style={[
                          styles.loadingGstText,
                          { color: isDark ? '#a3a3a3' : '#64748b' },
                        ]}
                      >
                        Loading saved GST registrations...
                      </Text>
                    </View>
                  ) : null}

                  {gstProfiles.map((gst, idx) => {
                    const pwVisible = Boolean(revealedGstIndices[idx]);
                    const canRemoveRow = gstProfiles.length > 1 || Boolean(gst.id);
                    return (
                      <View
                        key={gst.id || `gst-new-${idx}`}
                        style={[
                          styles.gstCard,
                          {
                            backgroundColor: isDark ? '#141414' : '#f8fafc',
                            borderColor: isDark ? '#262626' : '#e2e8f0',
                          },
                        ]}
                      >
                        <View style={styles.gstCardHeader}>
                          <View style={styles.gstCardTitleRow}>
                            <Feather name="file-text" size={14} color={Brand.orange} />
                            <Text
                              style={[
                                styles.gstCardTitle,
                                { color: isDark ? '#ffffff' : '#0f172a' },
                              ]}
                            >
                              Profile {idx + 1}
                            </Text>
                          </View>

                          {canRemoveRow ? (
                            <TouchableOpacity
                              onPress={() => handleRemoveGstRow(idx)}
                              style={[
                                styles.removeGstBtn,
                                {
                                  backgroundColor: isDark
                                    ? 'rgba(239, 68, 68, 0.14)'
                                    : '#fef2f2',
                                },
                              ]}
                            >
                              <Feather name="trash-2" size={13} color="#ef4444" />
                              <Text style={styles.removeGstText}>Remove</Text>
                            </TouchableOpacity>
                          ) : null}
                        </View>

                        {/* Identity & Registration Fields matching Portal */}
                        {renderFieldInput(
                          `gst_gstin_${idx}`,
                          'GSTIN',
                          gst.gstin || '',
                          (v) => handleUpdateGstField(idx, 'gstin', v),
                          {
                            placeholder: '15 Character GSTIN',
                            autoCapitalize: 'characters',
                          }
                        )}

                        <View style={styles.rowTwo}>
                          <View style={styles.halfCol}>
                            {renderSelectButton(
                              'State',
                              gst.state || '',
                              'Registration State',
                              () => {
                                Keyboard.dismiss();
                                setActiveGstStateIndex(idx);
                                setPickerSearch('');
                                setPickerKind('gstState');
                              }
                            )}
                          </View>
                          <View style={styles.halfCol}>
                            {renderFieldInput(
                              `gst_trade_${idx}`,
                              'Trade Name',
                              gst.tradeName || '',
                              (v) => handleUpdateGstField(idx, 'tradeName', v),
                              { placeholder: 'Trade Name (Optional)' }
                            )}
                          </View>
                        </View>

                        {/* Registration Date Calendar Picker */}
                        <View style={styles.fieldGroup}>
                          <Text
                            style={[
                              styles.label,
                              { color: isDark ? '#d4d4d4' : '#334155' },
                            ]}
                          >
                            Registration Date
                          </Text>
                          <TouchableOpacity
                            style={[
                              styles.selectBtn,
                              {
                                backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                                borderColor: isDark ? '#2e2e2e' : '#cbd5e1',
                              },
                            ]}
                            activeOpacity={0.75}
                            onPress={() => {
                              hapticFeedback.selection();
                              Keyboard.dismiss();
                              setActiveGstDateIndex(idx);
                            }}
                          >
                            <View style={styles.dateTriggerLeft}>
                              <Feather
                                name="calendar"
                                size={15}
                                color={Brand.orange}
                              />
                              <Text
                                style={[
                                  styles.selectBtnText,
                                  {
                                    color: gst.registrationDate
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
                                {gst.registrationDate || 'Select Registration Date'}
                              </Text>
                            </View>
                            {gst.registrationDate ? (
                              <TouchableOpacity
                                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                                onPress={(e) => {
                                  e.stopPropagation();
                                  handleUpdateGstField(idx, 'registrationDate', '');
                                }}
                              >
                                <Feather
                                  name="x"
                                  size={14}
                                  color={isDark ? '#737373' : '#64748b'}
                                />
                              </TouchableOpacity>
                            ) : (
                              <Feather
                                name="chevron-down"
                                size={16}
                                color={isDark ? '#737373' : '#64748b'}
                              />
                            )}
                          </TouchableOpacity>
                        </View>

                        {/* Portal Credentials Divider Section */}
                        <View
                          style={[
                            styles.gstSubDivider,
                            { borderTopColor: isDark ? '#262626' : '#e2e8f0' },
                          ]}
                        >
                          <View style={styles.rowTwo}>
                            <View style={styles.halfCol}>
                              {renderFieldInput(
                                `gst_user_${idx}`,
                                'Portal Username',
                                gst.portalUsername || '',
                                (v) =>
                                  handleUpdateGstField(idx, 'portalUsername', v),
                                {
                                  placeholder: 'GST Portal ID',
                                  autoCapitalize: 'none',
                                }
                              )}
                            </View>
                            <View style={styles.halfCol}>
                              <View style={styles.fieldGroup}>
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
                                    styles.inputWrap,
                                    {
                                      backgroundColor: isDark
                                        ? '#1a1a1a'
                                        : '#ffffff',
                                      borderColor: isDark
                                        ? '#2e2e2e'
                                        : '#cbd5e1',
                                    },
                                  ]}
                                >
                                  <TextInput
                                    value={gst.portalPassword || ''}
                                    onChangeText={(v) =>
                                      handleUpdateGstField(idx, 'portalPassword', v)
                                    }
                                    placeholder="Enter password"
                                    placeholderTextColor={
                                      isDark ? '#525252' : '#94a3b8'
                                    }
                                    secureTextEntry={!pwVisible}
                                    autoCapitalize="none"
                                    style={[
                                      styles.input,
                                      { color: isDark ? '#ffffff' : '#0f172a' },
                                    ]}
                                  />
                                  <TouchableOpacity
                                    style={styles.eyeBtn}
                                    onPress={() =>
                                      setRevealedGstIndices((prev) => ({
                                        ...prev,
                                        [idx]: !prev[idx],
                                      }))
                                    }
                                  >
                                    <Feather
                                      name={pwVisible ? 'eye-off' : 'eye'}
                                      size={15}
                                      color={isDark ? '#a3a3a3' : '#64748b'}
                                    />
                                  </TouchableOpacity>
                                </View>
                              </View>
                            </View>
                          </View>
                        </View>

                        {/* OTP Contact Details Divider Section */}
                        <View
                          style={[
                            styles.gstSubDivider,
                            { borderTopColor: isDark ? '#262626' : '#e2e8f0' },
                          ]}
                        >
                          <View style={styles.rowTwo}>
                            <View style={styles.halfCol}>
                              {renderFieldInput(
                                `gst_cphone_${idx}`,
                                'OTP Contact Number',
                                gst.contactNumber || '',
                                (v) =>
                                  handleUpdateGstField(idx, 'contactNumber', v),
                                {
                                  placeholder: 'Phone for OTPs',
                                  keyboardType: 'phone-pad',
                                }
                              )}
                            </View>
                            <View style={styles.halfCol}>
                              {renderFieldInput(
                                `gst_cemail_${idx}`,
                                'OTP Contact Email',
                                gst.contactEmail || '',
                                (v) =>
                                  handleUpdateGstField(idx, 'contactEmail', v),
                                {
                                  placeholder: 'Email for OTPs',
                                  keyboardType: 'email-address',
                                  autoCapitalize: 'none',
                                }
                              )}
                            </View>
                          </View>
                        </View>
                      </View>
                    );
                  })}
                </>
              )}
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
                  <Feather name="check" size={16} color="#ffffff" />
                )}
                <Text style={styles.saveBtnText}>
                  {submitting
                    ? 'Saving...'
                    : isEditing
                      ? 'Save Changes'
                      : 'Create Client'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* In-modal Searchable Selector Overlay (Country / State / City / Type / Tier) */}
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
                    {pickerTitle}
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
                      placeholder="Search options..."
                      placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                      autoFocus={false}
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
                  data={pickerOptions}
                  keyExtractor={(it) => `${pickerKind}-${it.value}-${it.label}`}
                  keyboardShouldPersistTaps="handled"
                  renderItem={({ item }) => (
                    <TouchableOpacity
                      style={[
                        styles.pickerOptionRow,
                        { borderBottomColor: isDark ? '#1f1f1f' : '#f1f5f9' },
                      ]}
                      onPress={() => handleSelectPickerItem(item)}
                    >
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
                        No matches found.
                      </Text>
                    </View>
                  }
                />
              </View>
            ) : null}

            {/* In-modal Calendar Overlay for GST Registration Date */}
            {activeGstDateIndex !== null ? (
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
                    onPress={() => setActiveGstDateIndex(null)}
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
                    Select Registration Date
                  </Text>
                </View>

                <ScrollView
                  contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
                  showsVerticalScrollIndicator={false}
                >
                  <Calendar
                    selectedDate={
                      gstProfiles[activeGstDateIndex]?.registrationDate || ''
                    }
                    onSelectDate={(selectedDate) => {
                      hapticFeedback.selection();
                      handleUpdateGstField(
                        activeGstDateIndex,
                        'registrationDate',
                        selectedDate
                      );
                      setActiveGstDateIndex(null);
                    }}
                  />
                </ScrollView>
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
    height: '90%',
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
  headerTitleCol: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  headerSubtitle: {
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
  tabBar: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    paddingHorizontal: 16,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabBtnActive: {
    borderBottomWidth: 2,
  },
  tabBtnText: {
    fontSize: 13,
    fontWeight: '700',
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
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 11,
    borderWidth: 1,
    height: 44,
    overflow: 'hidden',
  },
  inputWrapMultiline: {
    height: 82,
    alignItems: 'flex-start',
  },
  prefixBadge: {
    height: '100%',
    justifyContent: 'center',
    paddingHorizontal: 10,
    borderRightWidth: 1,
  },
  prefixText: {
    fontSize: 13,
    fontWeight: '700',
  },
  input: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '500',
    paddingHorizontal: 12,
    height: '100%',
  },
  inputMultiline: {
    paddingTop: 10,
    paddingBottom: 10,
  },
  eyeBtn: {
    paddingHorizontal: 10,
    height: '100%',
    justifyContent: 'center',
  },
  selectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 44,
    borderRadius: 11,
    borderWidth: 1,
    paddingHorizontal: 12,
    gap: 8,
  },
  selectBtnText: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '600',
  },
  statusPillRow: {
    flexDirection: 'row',
    gap: 6,
    height: 44,
  },
  statusOptionPill: {
    flex: 1,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusOptionText: {
    fontSize: 12,
    fontWeight: '700',
  },
  gstNoteBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 14,
  },
  gstNoteText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '500',
    lineHeight: 17,
  },
  gstCardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  dateTriggerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  gstSubDivider: {
    borderTopWidth: 1,
    marginTop: 6,
    paddingTop: 12,
  },
  gstTabIntro: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
    gap: 10,
  },
  gstTabIntroTextCol: {
    flex: 1,
  },
  gstTabHeading: {
    fontSize: 15,
    fontWeight: '800',
  },
  gstTabSubtext: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },
  addGstBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Brand.orange,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
  },
  addGstBtnText: {
    color: '#ffffff',
    fontSize: 12.5,
    fontWeight: '700',
  },
  loadingGstBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  loadingGstText: {
    fontSize: 12,
    fontWeight: '600',
  },
  emptyGstBox: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyGstTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginTop: 10,
  },
  emptyGstSub: {
    fontSize: 12,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 17,
  },
  gstCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    marginBottom: 14,
  },
  gstCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  gstCardTitle: {
    fontSize: 13,
    fontWeight: '800',
  },
  removeGstBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
  },
  removeGstText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#ef4444',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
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
  },
  pickerOptionLabel: {
    fontSize: 14,
    fontWeight: '600',
    flex: 1,
  },
  pickerOptionSub: {
    fontSize: 12.5,
    fontWeight: '600',
    marginLeft: 8,
  },
  pickerEmpty: {
    padding: 30,
    alignItems: 'center',
  },
  pickerEmptyText: {
    fontSize: 13,
    fontWeight: '500',
  },
});

