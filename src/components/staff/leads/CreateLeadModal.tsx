// Breadcrumb: bas_mobile/src/components/staff/leads/CreateLeadModal.tsx

import React, { useState, useEffect, useMemo, useCallback } from 'react';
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
import { Country, State, City } from 'country-state-city';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import {
  CrmLead,
  LeadSource,
  LeadStatus,
  crmLeadService,
  FALLBACK_LEAD_SOURCES,
} from '../../../services/crmLeadService';

export interface CreateLeadModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (payload: Partial<CrmLead>) => Promise<void>;
  initialLead: CrmLead | null;
  apiUrl: string;
  token: string;
  currentUserEmployeeId?: string;
  currentUserName?: string;
  currentUserDesignation?: string;
}

type PickerType = 'source' | 'country' | 'state' | 'city' | null;

interface PickerItem {
  label: string;
  value: string;
  extra?: string;
  flag?: string;
}

export const CreateLeadModal: React.FC<CreateLeadModalProps> = ({
  visible,
  onClose,
  onSubmit,
  initialLead,
  apiUrl,
  token,
  currentUserEmployeeId,
  currentUserName,
  currentUserDesignation,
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

  const isEditing = Boolean(initialLead && initialLead.id);

  // Form Fields State
  const [name, setName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [emailId, setEmailId] = useState('');
  const [sourceId, setSourceId] = useState('');
  const [country, setCountry] = useState('India');
  const [countryCode, setCountryCode] = useState('IN');
  const [stateName, setStateName] = useState('');
  const [stateCode, setStateCode] = useState('');
  const [city, setCity] = useState('');
  const [status, setStatus] = useState<LeadStatus>('NEW');
  const [notes, setNotes] = useState('');

  // Sources dropdown
  const [sources, setSources] = useState<LeadSource[]>(FALLBACK_LEAD_SOURCES);
  const [submitting, setSubmitting] = useState(false);

  // Active Picker Modal State (Source / Country / State / City)
  const [activePicker, setActivePicker] = useState<PickerType>(null);
  const [pickerSearch, setPickerSearch] = useState('');

  // Fetch lead sources on open
  useEffect(() => {
    if (visible && apiUrl && token) {
      crmLeadService
        .fetchLeadSources(apiUrl, token)
        .then((list) => {
          if (list && list.length > 0) {
            setSources(list);
            if (!initialLead && !sourceId) {
              setSourceId(list[0].id);
            }
          }
        })
        .catch(() => {});
    }
  }, [visible, apiUrl, token, initialLead]);

  // Initialize or reset form values
  useEffect(() => {
    if (visible) {
      setActivePicker(null);
      setPickerSearch('');

      if (initialLead) {
        setName(initialLead.name || '');
        setCompanyName(initialLead.companyName || '');
        setPhoneNumber(initialLead.phoneNumber || '');
        setEmailId(initialLead.emailId || '');
        setSourceId(initialLead.crmLeadSourceId || initialLead.sourceId || '');

        const initCountry = initialLead.country || 'India';
        const allCountries = Country.getAllCountries();
        const foundC = allCountries.find(
          (c) => c.name.toLowerCase() === initCountry.toLowerCase()
        );
        const cCode = foundC ? foundC.isoCode : 'IN';

        const initState = initialLead.state || '';
        let sCode = '';
        if (cCode && initState) {
          const allStates = State.getStatesOfCountry(cCode);
          const foundS = allStates.find(
            (s) => s.name.toLowerCase() === initState.toLowerCase()
          );
          if (foundS) sCode = foundS.isoCode;
        }

        setCountry(initCountry);
        setCountryCode(cCode);
        setStateName(initState);
        setStateCode(sCode);
        setCity(initialLead.city || '');
        setStatus(initialLead.status || 'NEW');
        setNotes(initialLead.notes || '');
      } else {
        setName('');
        setCompanyName('');
        setPhoneNumber('');
        setEmailId('');
        setSourceId(sources[0]?.id || '');
        setCountry('India');
        setCountryCode('IN');
        setStateName('');
        setStateCode('');
        setCity('');
        setStatus('NEW');
        setNotes('');
      }
    }
  }, [visible, initialLead, sources]);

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

  // -------------------------------------------------------------
  // Pickers Options Computation
  // -------------------------------------------------------------
  const allCountryOptions = useMemo<PickerItem[]>(() => {
    try {
      return Country.getAllCountries().map((c) => ({
        label: c.name,
        value: c.isoCode,
        flag: c.flag,
        extra: `+${c.phonecode}`,
      }));
    } catch {
      return [{ label: 'India', value: 'IN', flag: '🇮🇳', extra: '+91' }];
    }
  }, []);

  const allStateOptions = useMemo<PickerItem[]>(() => {
    if (!countryCode) return [];
    try {
      return State.getStatesOfCountry(countryCode).map((s) => ({
        label: s.name,
        value: s.isoCode,
      }));
    } catch {
      return [];
    }
  }, [countryCode]);

  const allCityOptions = useMemo<PickerItem[]>(() => {
    if (!countryCode || !stateCode) return [];
    try {
      return City.getCitiesOfState(countryCode, stateCode).map((c) => ({
        label: c.name,
        value: c.name,
      }));
    } catch {
      return [];
    }
  }, [countryCode, stateCode]);

  const allSourceOptions = useMemo<PickerItem[]>(() => {
    return sources.map((s) => ({
      label: s.name,
      value: s.id,
      extra: (s as any).code || (s as any).description,
    }));
  }, [sources]);

  // Filtered Picker Options based on Search Term
  const filteredPickerItems = useMemo<PickerItem[]>(() => {
    const q = pickerSearch.trim().toLowerCase();

    if (activePicker === 'country') {
      if (!q) return allCountryOptions;
      return allCountryOptions.filter(
        (c) =>
          c.label.toLowerCase().includes(q) ||
          c.value.toLowerCase().includes(q) ||
          (c.extra && c.extra.includes(q))
      );
    }

    if (activePicker === 'state') {
      if (!q) return allStateOptions;
      return allStateOptions.filter(
        (s) =>
          s.label.toLowerCase().includes(q) || s.value.toLowerCase().includes(q)
      );
    }

    if (activePicker === 'city') {
      if (!q) return allCityOptions;
      return allCityOptions.filter((c) => c.label.toLowerCase().includes(q));
    }

    if (activePicker === 'source') {
      if (!q) return allSourceOptions;
      return allSourceOptions.filter(
        (s) =>
          s.label.toLowerCase().includes(q) ||
          (s.extra && s.extra.toLowerCase().includes(q))
      );
    }

    return [];
  }, [
    activePicker,
    pickerSearch,
    allCountryOptions,
    allStateOptions,
    allCityOptions,
    allSourceOptions,
  ]);

  // Open Pickers with Validation Checks
  const handleOpenCountryPicker = () => {
    setPickerSearch('');
    setActivePicker('country');
  };

  const handleOpenStatePicker = () => {
    if (!countryCode) {
      Alert.alert('Notice', 'Please select a Country first.');
      return;
    }
    setPickerSearch('');
    setActivePicker('state');
  };

  const handleOpenCityPicker = () => {
    if (!countryCode) {
      Alert.alert('Notice', 'Please select a Country first.');
      return;
    }
    if (!stateCode) {
      Alert.alert('Notice', 'Please select a State first to view matching cities.');
      return;
    }
    setPickerSearch('');
    setActivePicker('city');
  };

  const handleOpenSourcePicker = () => {
    setPickerSearch('');
    setActivePicker('source');
  };

  const handleSelectPickerItem = (item: PickerItem) => {
    if (activePicker === 'country') {
      setCountry(item.label);
      setCountryCode(item.value);
      setStateName('');
      setStateCode('');
      setCity('');
    } else if (activePicker === 'state') {
      setStateName(item.label);
      setStateCode(item.value);
      setCity('');
    } else if (activePicker === 'city') {
      setCity(item.label);
    } else if (activePicker === 'source') {
      setSourceId(item.value);
    }

    setActivePicker(null);
    setPickerSearch('');
  };

  // Form Submission
  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Validation Error', 'Please enter a Lead Name.');
      return;
    }

    const rawPhone = phoneNumber.replace(/\D/g, '');
    if (!rawPhone || rawPhone.length < 10) {
      Alert.alert('Validation Error', 'Please enter a valid phone number (min 10 digits).');
      return;
    }

    if (emailId && emailId.trim()) {
      const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
      if (!emailRegex.test(emailId.trim())) {
        Alert.alert(
          'Validation Error',
          'Please enter a valid email address (e.g. name@domain.com).'
        );
        return;
      }
    }

    if (!sourceId) {
      Alert.alert('Validation Error', 'Please select a Source Type.');
      return;
    }

    setSubmitting(true);
    try {
      const payload: Partial<CrmLead> = {
        name: name.trim(),
        companyName: companyName.trim() || undefined,
        phoneNumber: phoneNumber.trim(),
        emailId: emailId.trim() || undefined,
        sourceId,
        crmLeadSourceId: sourceId,
        country: country.trim() || 'India',
        state: stateName.trim() || undefined,
        city: city.trim() || undefined,
        status,
        notes: notes.trim() || undefined,
      };

      if (!isEditing && currentUserEmployeeId) {
        payload.ownerEmployeeId = currentUserEmployeeId;
      }

      await onSubmit(payload);
      closeWithAnimation();
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Operation failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const selectedSourceObj = sources.find((s) => s.id === sourceId) || sources[0];

  const getPickerMeta = () => {
    switch (activePicker) {
      case 'country':
        return {
          title: 'Select Country',
          subtitle: `${allCountryOptions.length} countries available`,
          placeholder: 'Search countries or code...',
        };
      case 'state':
        return {
          title: 'Select State',
          subtitle: `${allStateOptions.length} states/UTs in ${country}`,
          placeholder: 'Search states...',
        };
      case 'city':
        return {
          title: 'Select City',
          subtitle: `${allCityOptions.length} cities in ${stateName || country}`,
          placeholder: 'Search cities or type custom...',
        };
      case 'source':
      default:
        return {
          title: 'Select Lead Source',
          subtitle: `${allSourceOptions.length} active channels`,
          placeholder: 'Search lead sources...',
        };
    }
  };

  const pickerMeta = getPickerMeta();

  return (
    <Modal visible={visible} animationType="none" transparent onRequestClose={closeWithAnimation}>
      <View style={styles.overlay}>
        <TouchableOpacity
          style={styles.dismissArea}
          activeOpacity={1}
          onPress={() => {
            if (activePicker) {
              setActivePicker(null);
            } else {
              handleBackdropPress();
            }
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

          {/* Sheet Header */}
          <View style={[styles.headerRow, { borderBottomColor: isDark ? '#262626' : '#f1f5f9' }]}>
            <View>
              <Text style={[styles.title, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                {isEditing ? 'Edit Lead Details' : 'Add New Lead'}
              </Text>
              <Text style={[styles.subtitle, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
                {isEditing
                  ? 'Update prospect contact and pipeline details'
                  : 'Enter the prospect contact and location details below.'}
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
            {/* Generated By & Designation (Reference from bas_frontend CrmLeadsForm) */}
            {!isEditing && (
              <View
                style={[
                  styles.autoFillSection,
                  {
                    backgroundColor: isDark ? '#181818' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={[styles.autoFillLabel, { color: isDark ? '#8c8c8c' : '#64748b' }]}>
                    GENERATED BY (AUTO-FILLED)
                  </Text>
                  <View style={styles.autoFillRow}>
                    <Feather name="user" size={12} color={Brand.orange} />
                    <Text
                      style={[styles.autoFillVal, { color: isDark ? '#f1f5f9' : '#0f172a' }]}
                      numberOfLines={1}
                    >
                      {currentUserName || 'Staff Member'}
                    </Text>
                  </View>
                </View>

                <View
                  style={[
                    styles.autoFillDivider,
                    { backgroundColor: isDark ? '#262626' : '#e2e8f0' },
                  ]}
                />

                <View style={{ flex: 1 }}>
                  <Text style={[styles.autoFillLabel, { color: isDark ? '#8c8c8c' : '#64748b' }]}>
                    DESIGNATION
                  </Text>
                  <View style={styles.autoFillRow}>
                    <Feather name="briefcase" size={12} color={Brand.orange} />
                    <Text
                      style={[styles.autoFillVal, { color: isDark ? '#f1f5f9' : '#0f172a' }]}
                      numberOfLines={1}
                    >
                      {currentUserDesignation || 'Staff'}
                    </Text>
                  </View>
                </View>
              </View>
            )}

            {/* Lead Name * */}
            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                Lead Name <Text style={{ color: '#ef4444' }}>*</Text>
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
                placeholder="e.g. Rahul Sharma"
                placeholderTextColor={isDark ? '#64748b' : '#94a3b8'}
                value={name}
                onChangeText={setName}
              />
            </View>

            {/* Company Name */}
            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                Company / Firm Name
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
                placeholder="e.g. Apex Tech Solutions"
                placeholderTextColor={isDark ? '#64748b' : '#94a3b8'}
                value={companyName}
                onChangeText={setCompanyName}
              />
            </View>

            {/* Phone Number * & Email ID */}
            <View style={styles.rowTwoCol}>
              <View style={[styles.formGroup, { flex: 1 }]}>
                <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                  Phone Number <Text style={{ color: '#ef4444' }}>*</Text>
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

            {/* Lead Source * Dropdown Selector */}
            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                Source Type <Text style={{ color: '#ef4444' }}>*</Text>
              </Text>
              <TouchableOpacity
                style={[
                  styles.dropdownSelect,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                  },
                ]}
                onPress={handleOpenSourcePicker}
                activeOpacity={0.7}
              >
                <View style={styles.dropdownValueRow}>
                  <Feather
                    name="target"
                    size={14}
                    color={Brand.orange}
                    style={{ marginRight: 8 }}
                  />
                  <Text
                    style={[
                      styles.dropdownSelectText,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    {selectedSourceObj?.name || 'Select Source...'}
                  </Text>
                </View>
                <Feather
                  name="chevron-down"
                  size={16}
                  color={isDark ? '#a3a3a3' : '#64748b'}
                />
              </TouchableOpacity>
            </View>

            {/* Country Section Dropdown */}
            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                Country <Text style={{ color: '#ef4444' }}>*</Text>
              </Text>
              <TouchableOpacity
                style={[
                  styles.dropdownSelect,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                  },
                ]}
                onPress={handleOpenCountryPicker}
                activeOpacity={0.7}
              >
                <View style={styles.dropdownValueRow}>
                  <Feather
                    name="globe"
                    size={14}
                    color={Brand.orange}
                    style={{ marginRight: 8 }}
                  />
                  <Text
                    style={[
                      styles.dropdownSelectText,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    {country || 'Select Country...'}
                  </Text>
                </View>
                <Feather
                  name="chevron-down"
                  size={16}
                  color={isDark ? '#a3a3a3' : '#64748b'}
                />
              </TouchableOpacity>
            </View>

            {/* State & City Dropdowns in 2 Columns */}
            <View style={styles.rowTwoCol}>
              {/* State Dropdown */}
              <View style={[styles.formGroup, { flex: 1 }]}>
                <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                  State
                </Text>
                <TouchableOpacity
                  style={[
                    styles.dropdownSelect,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                      opacity: countryCode ? 1 : 0.6,
                    },
                  ]}
                  onPress={handleOpenStatePicker}
                  activeOpacity={0.7}
                >
                  <View style={styles.dropdownValueRow}>
                    <Feather
                      name="map"
                      size={13}
                      color={Brand.orange}
                      style={{ marginRight: 6 }}
                    />
                    <Text
                      style={[
                        styles.dropdownSelectText,
                        {
                          color: stateName
                            ? isDark
                              ? '#ffffff'
                              : '#0f172a'
                            : isDark
                            ? '#737373'
                            : '#94a3b8',
                        },
                      ]}
                      numberOfLines={1}
                    >
                      {stateName || (countryCode ? 'Select State' : 'Select Country')}
                    </Text>
                  </View>
                  <Feather
                    name="chevron-down"
                    size={15}
                    color={isDark ? '#a3a3a3' : '#64748b'}
                  />
                </TouchableOpacity>
              </View>

              {/* City Dropdown */}
              <View style={[styles.formGroup, { flex: 1 }]}>
                <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                  City
                </Text>
                <TouchableOpacity
                  style={[
                    styles.dropdownSelect,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                      opacity: stateCode ? 1 : 0.6,
                    },
                  ]}
                  onPress={handleOpenCityPicker}
                  activeOpacity={0.7}
                >
                  <View style={styles.dropdownValueRow}>
                    <Feather
                      name="map-pin"
                      size={13}
                      color={Brand.orange}
                      style={{ marginRight: 6 }}
                    />
                    <Text
                      style={[
                        styles.dropdownSelectText,
                        {
                          color: city
                            ? isDark
                              ? '#ffffff'
                              : '#0f172a'
                            : isDark
                            ? '#737373'
                            : '#94a3b8',
                        },
                      ]}
                      numberOfLines={1}
                    >
                      {city || (stateCode ? 'Select City' : 'Select State')}
                    </Text>
                  </View>
                  <Feather
                    name="chevron-down"
                    size={15}
                    color={isDark ? '#a3a3a3' : '#64748b'}
                  />
                </TouchableOpacity>
              </View>
            </View>

            {/* Status Selector */}
            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                Initial Pipeline Status
              </Text>
              <View style={styles.statusPillsRow}>
                {(['NEW', 'CONTACTED', 'QUALIFIED'] as LeadStatus[]).map((st) => {
                  const isSel = status === st;
                  const themeObj = crmLeadService.getStatusTheme(st);
                  return (
                    <TouchableOpacity
                      key={st}
                      style={[
                        styles.statusPill,
                        {
                          backgroundColor: isSel
                            ? themeObj.bg
                            : isDark
                            ? '#1a1a1a'
                            : '#f8fafc',
                          borderColor: isSel
                            ? themeObj.color
                            : isDark
                            ? '#2e2e2e'
                            : '#e2e8f0',
                        },
                      ]}
                      onPress={() => setStatus(st)}
                      activeOpacity={0.7}
                    >
                      <Text
                        style={[
                          styles.statusPillText,
                          {
                            color: isSel
                              ? themeObj.color
                              : isDark
                              ? '#a3a3a3'
                              : '#64748b',
                            fontWeight: isSel ? '800' : '600',
                          },
                        ]}
                      >
                        {themeObj.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Lead Query / Requirement / Reason (Notes) */}
            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                Lead Query / Requirement / Reason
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
                placeholder="Enter client inquiry details, service requirements, or reason for lead (e.g., GST Registration, ITR filing, Tax advisory)..."
                placeholderTextColor={isDark ? '#64748b' : '#94a3b8'}
                multiline
                numberOfLines={3}
                value={notes}
                onChangeText={setNotes}
              />
            </View>
          </ScrollView>

          {/* Submit Action Footer */}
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
                    {isEditing ? 'Save Changes' : 'Create Lead'}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          {/* ========================================================= */}
          {/* SEARCHABLE FULL PICKER OVERLAY (Country / State / City / Source) */}
          {/* ========================================================= */}
          {activePicker && (
            <View
              style={[
                styles.pickerContainer,
                { backgroundColor: isDark ? '#121212' : '#ffffff' },
              ]}
            >
              {/* Picker Header */}
              <View
                style={[
                  styles.pickerHeader,
                  { borderBottomColor: isDark ? '#262626' : '#f1f5f9' },
                ]}
              >
                <TouchableOpacity
                  onPress={() => {
                    setActivePicker(null);
                    setPickerSearch('');
                  }}
                  style={styles.pickerBackBtn}
                >
                  <Feather
                    name="arrow-left"
                    size={20}
                    color={isDark ? '#ffffff' : '#0f172a'}
                  />
                </TouchableOpacity>

                <View style={{ flex: 1, marginLeft: 8 }}>
                  <Text
                    style={[
                      styles.pickerHeaderTitle,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    {pickerMeta.title}
                  </Text>
                  <Text
                    style={[
                      styles.pickerHeaderSubtitle,
                      { color: isDark ? '#a3a3a3' : '#64748b' },
                    ]}
                  >
                    {pickerMeta.subtitle}
                  </Text>
                </View>

                <TouchableOpacity
                  onPress={() => {
                    setActivePicker(null);
                    setPickerSearch('');
                  }}
                  style={[
                    styles.closeBtn,
                    { backgroundColor: isDark ? '#1e1e1e' : '#f1f5f9' },
                  ]}
                >
                  <Feather
                    name="x"
                    size={16}
                    color={isDark ? '#d4d4d4' : '#64748b'}
                  />
                </TouchableOpacity>
              </View>

              {/* Search Bar Input */}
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
                  placeholder={pickerMeta.placeholder}
                  placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                  value={pickerSearch}
                  onChangeText={setPickerSearch}
                  autoFocus
                  autoCorrect={false}
                />
                {pickerSearch.length > 0 && (
                  <TouchableOpacity
                    onPress={() => setPickerSearch('')}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    <Feather
                      name="x-circle"
                      size={16}
                      color={isDark ? '#737373' : '#94a3b8'}
                    />
                  </TouchableOpacity>
                )}
              </View>

              {/* Custom City Entry Shortcut */}
              {activePicker === 'city' && pickerSearch.trim().length > 0 && (
                <TouchableOpacity
                  style={[
                    styles.customCityOption,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#fff7ed',
                      borderColor: Brand.orange,
                    },
                  ]}
                  onPress={() => {
                    setCity(pickerSearch.trim());
                    setActivePicker(null);
                    setPickerSearch('');
                  }}
                >
                  <Feather
                    name="plus-circle"
                    size={16}
                    color={Brand.orange}
                    style={{ marginRight: 8 }}
                  />
                  <Text style={[styles.customCityText, { color: Brand.orange }]}>
                    Use "{pickerSearch.trim()}" as custom city
                  </Text>
                </TouchableOpacity>
              )}

              {/* Options FlatList */}
              <FlatList
                data={filteredPickerItems}
                keyExtractor={(item, index) => `${item.value}-${index}`}
                initialNumToRender={20}
                maxToRenderPerBatch={25}
                windowSize={10}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={styles.pickerListContent}
                renderItem={({ item }) => {
                  const isSelected =
                    (activePicker === 'source' && sourceId === item.value) ||
                    (activePicker === 'country' &&
                      (countryCode === item.value ||
                        country.toLowerCase() === item.label.toLowerCase())) ||
                    (activePicker === 'state' &&
                      (stateCode === item.value ||
                        stateName.toLowerCase() === item.label.toLowerCase())) ||
                    (activePicker === 'city' &&
                      city.toLowerCase() === item.label.toLowerCase());

                  return (
                    <TouchableOpacity
                      style={[
                        styles.pickerItemRow,
                        {
                          borderBottomColor: isDark ? '#1f1f1f' : '#f1f5f9',
                          backgroundColor: isSelected
                            ? isDark
                              ? 'rgba(249, 115, 22, 0.12)'
                              : '#fff7ed'
                            : 'transparent',
                        },
                      ]}
                      onPress={() => handleSelectPickerItem(item)}
                      activeOpacity={0.7}
                    >
                      <View style={styles.pickerItemLabelRow}>
                        {item.flag ? (
                          <Text style={styles.pickerItemFlag}>{item.flag}</Text>
                        ) : null}
                        <View style={{ flex: 1 }}>
                          <Text
                            style={[
                              styles.pickerItemLabel,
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
                            {item.label}
                          </Text>
                          {item.extra ? (
                            <Text
                              style={[
                                styles.pickerItemExtra,
                                { color: isDark ? '#737373' : '#94a3b8' },
                              ]}
                            >
                              {item.extra}
                            </Text>
                          ) : null}
                        </View>
                      </View>

                      {isSelected && (
                        <Feather name="check" size={18} color={Brand.orange} />
                      )}
                    </TouchableOpacity>
                  );
                }}
                ListEmptyComponent={
                  <View style={styles.pickerEmpty}>
                    <Feather
                      name="inbox"
                      size={32}
                      color={isDark ? '#404040' : '#cbd5e1'}
                    />
                    <Text
                      style={[
                        styles.pickerEmptyText,
                        { color: isDark ? '#737373' : '#94a3b8' },
                      ]}
                    >
                      No matching options found
                    </Text>
                  </View>
                }
              />
            </View>
          )}
        </Animated.View>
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
  autoFillSection: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 4,
  },
  autoFillLabel: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginBottom: 3,
  },
  autoFillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  autoFillVal: {
    fontSize: 12,
    fontWeight: '700',
  },
  autoFillDivider: {
    width: 1,
    height: 24,
    marginHorizontal: 12,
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
  statusPillsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  statusPill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  statusPillText: {
    fontSize: 11,
    textTransform: 'uppercase',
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

  /* Searchable Picker Overlay Styles */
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
  customCityOption: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginBottom: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
  },
  customCityText: {
    fontSize: 12.5,
    fontWeight: '700',
    flex: 1,
  },
  pickerListContent: {
    paddingHorizontal: 16,
    paddingBottom: 30,
  },
  pickerItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  pickerItemLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 10,
  },
  pickerItemFlag: {
    fontSize: 18,
    marginRight: 10,
  },
  pickerItemLabel: {
    fontSize: 13.5,
  },
  pickerItemExtra: {
    fontSize: 11,
    marginTop: 2,
  },
  pickerEmpty: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 50,
    gap: 8,
  },
  pickerEmptyText: {
    fontSize: 13,
    fontWeight: '500',
  },
});
