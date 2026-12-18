// Breadcrumb: bas_mobile/src/components/admin/users/UserFormModal.tsx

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
  Animated,
  KeyboardAvoidingView,
  FlatList,
  Keyboard,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Country, State, City } from 'country-state-city';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { useKeyboardOffset } from '../../../hooks/useKeyboardOffset';
import {
  adminEmployeeService,
  AdminDepartment,
} from '../../../services/adminEmployeeService';
import {
  adminClientService,
  CLIENT_TYPE_OPTIONS,
  formatClientTypeLabel,
} from '../clients/adminClientService';
import {
  AdminUser,
  CreateUserPayload,
  UpdateUserPayload,
  RoleDefinition,
  LinkableEmployee,
  LinkableClient,
  adminUserService,
} from './adminUserService';
import { hapticFeedback } from '../../../utils/haptics';

type NewProfilePickerKind =
  | 'department'
  | 'clientType'
  | 'country'
  | 'state'
  | 'city'
  | null;

interface PickerOption {
  label: string;
  value: string;
  subtitle?: string;
}

const ALL_COUNTRIES = Country.getAllCountries();

const getProfileRoleType = (roleName: string = ''): 'employee' | 'client' | 'other' => {
  const lower = roleName.toLowerCase();
  if (lower.includes('staff') || lower.includes('employee')) return 'employee';
  if (lower.includes('client') || lower.includes('consumer')) return 'client';
  return 'other';
};

export interface UserFormModalProps {
  visible: boolean;
  user: AdminUser | null;
  onClose: () => void;
  apiUrl: string;
  token: string | null;
  availableRoles: RoleDefinition[];
  onSuccess: () => void;
}

export const UserFormModal: React.FC<UserFormModalProps> = ({
  visible,
  user,
  onClose,
  apiUrl,
  token,
  availableRoles,
  onSuccess,
}) => {
  const { isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const isEdit = !!user;

  // Segmented Tab: Link Existing Profile vs Create New Profile
  const [isCreatingNewProfile, setIsCreatingNewProfile] = useState(false);

  // Profile Type: Employee vs Client
  const [linkType, setLinkType] = useState<'employee' | 'client'>('employee');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>('');
  const [selectedClientId, setSelectedClientId] = useState<string>('');

  // Dropdown & Search state
  const [employees, setEmployees] = useState<LinkableEmployee[]>([]);
  const [clients, setClients] = useState<LinkableClient[]>([]);
  const [loadingEntities, setLoadingEntities] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [dropdownSearch, setDropdownSearch] = useState('');

  // New Profile Extra Fields (when creating brand new profile — matching Portal)
  const [companyName, setCompanyName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [designation, setDesignation] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [departments, setDepartments] = useState<AdminDepartment[]>([]);
  const [clientType, setClientType] = useState('INDIVIDUAL');
  const [countryName, setCountryName] = useState('');
  const [countryCode, setCountryCode] = useState('');
  const [stateName, setStateName] = useState('');
  const [stateCode, setStateCode] = useState('');
  const [cityName, setCityName] = useState('');
  const [activePicker, setActivePicker] = useState<NewProfilePickerKind>(null);
  const [pickerSearch, setPickerSearch] = useState('');

  // Identity Details
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');

  // Access Credentials
  const [username, setUsername] = useState('');
  const [usernameEditedManually, setUsernameEditedManually] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Role Assignments
  const [selectedRoles, setSelectedRoles] = useState<string[]>([]);

  // Submission state
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const {
    androidPaddingBottom,
    scrollViewRef,
    handleContainerLayout,
    registerFieldY,
    handleFieldFocus,
  } = useKeyboardOffset(visible);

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

  // Fetch linkable employees & clients
  useEffect(() => {
    if (!visible || !apiUrl || !token) return;

    let mounted = true;
    setLoadingEntities(true);

    Promise.all([
      adminUserService.fetchLinkableEmployees(apiUrl, token),
      adminUserService.fetchLinkableClients(apiUrl, token),
      adminEmployeeService.getDepartments(apiUrl, token),
    ])
      .then(([empList, clientList, deptList]) => {
        if (mounted) {
          setEmployees(empList);
          setClients(clientList);
          setDepartments(deptList);
        }
      })
      .catch((err) => {
        console.warn('Failed to fetch linkable entities:', err);
      })
      .finally(() => {
        if (mounted) setLoadingEntities(false);
      });

    return () => {
      mounted = false;
    };
  }, [visible, apiUrl, token]);

  // Reset or initialize form data
  useEffect(() => {
    if (!visible) return;

    setErrorMsg('');
    setDropdownOpen(false);
    setDropdownSearch('');
    setActivePicker(null);
    setPickerSearch('');
    setPhoneError('');
    setShowPassword(false);
    setUsernameEditedManually(false);

    if (user) {
      // Edit mode
      setUsername(user.username || '');
      setEmail(user.email || '');
      setPassword('');
      setFirstName(user.firstName || user.employee?.firstName || '');
      setLastName(user.lastName || user.employee?.lastName || '');

      const initialRoles = (user.roles || []).map((r) => r);
      if (initialRoles.length === 0 && user.role) {
        initialRoles.push(user.role);
      }
      setSelectedRoles(initialRoles);

      if (user.employeeId) {
        setLinkType('employee');
        setSelectedEmployeeId(user.employeeId);
        setSelectedClientId('');
      } else if (user.clientId) {
        setLinkType('client');
        setSelectedClientId(user.clientId);
        setSelectedEmployeeId('');
      } else {
        setLinkType('employee');
        setSelectedEmployeeId('');
        setSelectedClientId('');
      }
      setIsCreatingNewProfile(false);
    } else {
      // Create mode
      setUsername('');
      setEmail('');
      setPassword('');
      setFirstName('');
      setLastName('');
      setCompanyName('');
      setPhoneNumber('');
      setDesignation('');
      setDepartmentId('');
      setClientType('INDIVIDUAL');
      setCountryName('');
      setCountryCode('');
      setStateName('');
      setStateCode('');
      setCityName('');
      setSelectedEmployeeId('');
      setSelectedClientId('');
      setIsCreatingNewProfile(false);
      setLinkType('employee');

      // Default role matching profile type (Employee)
      const empRole = availableRoles.find(
        (r) => getProfileRoleType(r.name) === 'employee'
      );
      setSelectedRoles(empRole ? [empRole.name] : []);
    }
  }, [visible, user, availableRoles]);

  // Auto-sync username when typing New Profile fields (matching Portal)
  useEffect(() => {
    if (isEdit || !isCreatingNewProfile || usernameEditedManually) return;
    if (linkType === 'employee') {
      const base = firstName.toLowerCase().replace(/\s/g, '');
      const suff = lastName.trim()
        ? `.${lastName.toLowerCase().replace(/\s/g, '')}`
        : '';
      setUsername(`${base}${suff}`);
    } else {
      const base = companyName.trim()
        ? companyName.trim().replace(/\s+/g, '.').toLowerCase()
        : firstName.trim().toLowerCase().replace(/\s+/g, '.');
      setUsername(base);
    }
  }, [
    isEdit,
    isCreatingNewProfile,
    usernameEditedManually,
    linkType,
    firstName,
    lastName,
    companyName,
  ]);

  // Auto-locked role matching current profile type in Create mode
  const lockedRoleName = useMemo(() => {
    if (isEdit) return '';
    const match = availableRoles.find((r) => getProfileRoleType(r.name) === linkType);
    return match ? match.name : '';
  }, [isEdit, availableRoles, linkType]);

  // Switch profile type ('employee' | 'client') cleanly
  const handleSelectProfileType = (nextType: 'employee' | 'client') => {
    hapticFeedback.selection();
    setLinkType(nextType);
    setDropdownOpen(false);
    setActivePicker(null);
    if (!isEdit) {
      setSelectedEmployeeId('');
      setSelectedClientId('');
      setUsernameEditedManually(false);
      const prevOppositeType = nextType === 'employee' ? 'client' : 'employee';
      const targetRole = availableRoles.find(
        (r) => getProfileRoleType(r.name) === nextType
      );
      setSelectedRoles((prev) => {
        const filtered = prev.filter(
          (r) => getProfileRoleType(r) !== prevOppositeType
        );
        if (
          targetRole &&
          !filtered.some((r) => r.toLowerCase() === targetRole.name.toLowerCase())
        ) {
          return [...filtered, targetRole.name];
        }
        return filtered;
      });
    }
  };

  // Phone validation handler (10 digits, matching Portal)
  const handlePhoneChange = (val: string) => {
    const numericVal = val.replace(/\D/g, '').slice(0, 10);
    setPhoneNumber(numericVal);
    if (numericVal.length > 0 && numericVal.length !== 10) {
      setPhoneError('Must be exactly 10 digits');
    } else {
      setPhoneError('');
    }
  };

  // Selected Employee object
  const selectedEmployee = useMemo(() => {
    return employees.find((e) => e.id === selectedEmployeeId) || null;
  }, [employees, selectedEmployeeId]);

  // Selected Client object
  const selectedClient = useMemo(() => {
    return clients.find((c) => c.id === selectedClientId) || null;
  }, [clients, selectedClientId]);

  // Selected Department & Location lists for New Profile
  const selectedDepartment = useMemo(() => {
    return departments.find((d) => d.id === departmentId) || null;
  }, [departments, departmentId]);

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

  const pickerTitle =
    activePicker === 'department'
      ? 'Select Department'
      : activePicker === 'clientType'
        ? 'Select Client Type'
        : activePicker === 'country'
          ? 'Select Country'
          : activePicker === 'state'
            ? 'Select State / Province'
            : activePicker === 'city'
              ? 'Select City'
              : '';

  const pickerOptions = useMemo<PickerOption[]>(() => {
    const q = pickerSearch.trim().toLowerCase();
    let items: PickerOption[] = [];

    if (activePicker === 'department') {
      items = departments.map((d) => ({
        label: d.name,
        value: d.id,
      }));
    } else if (activePicker === 'clientType') {
      items = CLIENT_TYPE_OPTIONS.map((t) => ({
        label: formatClientTypeLabel(t),
        value: t,
      }));
    } else if (activePicker === 'country') {
      items = ALL_COUNTRIES.map((c) => ({
        label: c.name,
        value: c.isoCode,
        subtitle: c.phonecode ? `+${c.phonecode}` : undefined,
      }));
    } else if (activePicker === 'state') {
      items = statesList.map((s) => ({
        label: s.name,
        value: s.isoCode,
      }));
    } else if (activePicker === 'city') {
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
  }, [activePicker, pickerSearch, departments, statesList, citiesList]);

  const openFullPicker = (kind: Exclude<NewProfilePickerKind, null>) => {
    if (kind === 'state' && !countryCode) {
      setErrorMsg('Please select a Country first.');
      hapticFeedback.error();
      return;
    }
    if (kind === 'city' && (!countryCode || !stateCode)) {
      setErrorMsg('Please select a State first.');
      hapticFeedback.error();
      return;
    }
    hapticFeedback.selection();
    Keyboard.dismiss();
    setErrorMsg('');
    setPickerSearch('');
    setActivePicker(kind);
  };

  const handleSelectPickerOption = (item: PickerOption) => {
    hapticFeedback.selection();
    if (activePicker === 'department') {
      setDepartmentId(item.value);
    } else if (activePicker === 'clientType') {
      setClientType(item.value);
    } else if (activePicker === 'country') {
      setCountryName(item.label);
      setCountryCode(item.value);
      setStateName('');
      setStateCode('');
      setCityName('');
    } else if (activePicker === 'state') {
      setStateName(item.label);
      setStateCode(item.value);
      setCityName('');
    } else if (activePicker === 'city') {
      setCityName(item.label);
    }
    setActivePicker(null);
    setPickerSearch('');
  };

  // Filtered dropdown list
  const filteredEmployees = useMemo(() => {
    if (!dropdownSearch.trim()) return employees;
    const q = dropdownSearch.toLowerCase().trim();
    return employees.filter(
      (e) =>
        `${e.firstName} ${e.lastName}`.toLowerCase().includes(q) ||
        (e.email || '').toLowerCase().includes(q) ||
        (e.designation || '').toLowerCase().includes(q)
    );
  }, [employees, dropdownSearch]);

  const filteredClients = useMemo(() => {
    if (!dropdownSearch.trim()) return clients;
    const q = dropdownSearch.toLowerCase().trim();
    return clients.filter(
      (c) =>
        (c.name || '').toLowerCase().includes(q) ||
        (c.companyName || '').toLowerCase().includes(q)
    );
  }, [clients, dropdownSearch]);

  // Handle selecting an employee from dropdown
  const handleSelectEmployee = (emp: LinkableEmployee) => {
    hapticFeedback.selection();
    setSelectedEmployeeId(emp.id);
    setSelectedClientId('');
    setDropdownOpen(false);
    setDropdownSearch('');

    // Auto-fill Identity & Credentials
    setFirstName(emp.firstName || '');
    setLastName(emp.lastName || '');

    const baseName = emp.firstName ? emp.firstName.toLowerCase().replace(/\s/g, '') : 'user';
    const suffix = emp.lastName ? `.${emp.lastName.toLowerCase().replace(/\s/g, '')}` : '';
    if (!username || username.startsWith('client.')) {
      setUsername(`${baseName}${suffix}`);
    }
    if (emp.email && !email) {
      setEmail(emp.email);
    }

    // Ensure Employee role is selected
    const empRole = availableRoles.find(
      (r) => r.name.toLowerCase() === 'employee' || r.name.toLowerCase() === 'staff'
    );
    if (empRole && !selectedRoles.some((r) => r.toLowerCase() === empRole.name.toLowerCase())) {
      setSelectedRoles((prev) => [...prev, empRole.name]);
    }
  };

  // Handle selecting a client from dropdown
  const handleSelectClient = (cli: LinkableClient) => {
    hapticFeedback.selection();
    setSelectedClientId(cli.id);
    setSelectedEmployeeId('');
    setDropdownOpen(false);
    setDropdownSearch('');

    // Auto-fill Identity & Credentials
    setFirstName(cli.name || '');
    setLastName(cli.companyName || '');

    const base = cli.companyName
      ? cli.companyName.replace(/\s+/g, '.').toLowerCase()
      : (cli.name ? cli.name.toLowerCase().replace(/\s+/g, '.') : 'client.user');
    if (!username) {
      setUsername(base);
    }

    // Ensure Client role is selected
    const clientRole = availableRoles.find(
      (r) => r.name.toLowerCase() === 'client' || r.name.toLowerCase() === 'consumer'
    );
    if (clientRole && !selectedRoles.some((r) => r.toLowerCase() === clientRole.name.toLowerCase())) {
      setSelectedRoles((prev) => [...prev, clientRole.name]);
    }
  };

  // Toggle role selection
  const handleToggleRole = (roleName: string) => {
    if (
      !isEdit &&
      lockedRoleName &&
      roleName.toLowerCase() === lockedRoleName.toLowerCase()
    ) {
      return;
    }
    hapticFeedback.selection();
    setSelectedRoles((prev) => {
      const exists = prev.some((r) => r.toLowerCase() === roleName.toLowerCase());
      if (exists) {
        return prev.filter((r) => r.toLowerCase() !== roleName.toLowerCase());
      } else {
        return [...prev, roleName];
      }
    });
  };

  // Submit Handler
  const handleSubmit = async () => {
    if (!apiUrl || !token) return;

    setErrorMsg('');

    // Profile validation first when creating user
    if (!isEdit) {
      if (isCreatingNewProfile) {
        if (!firstName.trim()) {
          setErrorMsg('First Name is required to create a new profile.');
          hapticFeedback.error();
          return;
        }
        if (!lastName.trim()) {
          setErrorMsg('Last Name is required to create a new profile.');
          hapticFeedback.error();
          return;
        }
        if (!/^\d{10}$/.test(phoneNumber)) {
          setPhoneError('Must be exactly 10 digits');
          setErrorMsg('Invalid 10-digit Phone Number.');
          hapticFeedback.error();
          return;
        }
        if (linkType === 'client') {
          if (!countryName.trim() || !stateName.trim() || !cityName.trim()) {
            setErrorMsg('Country, State, and City are required to create a new Client.');
            hapticFeedback.error();
            return;
          }
        }
      } else {
        if (linkType === 'employee' && !selectedEmployeeId) {
          setErrorMsg('Please select an employee profile.');
          hapticFeedback.error();
          return;
        }
        if (linkType === 'client' && !selectedClientId) {
          setErrorMsg('Please select a client profile.');
          hapticFeedback.error();
          return;
        }
      }
    }

    // Credentials & Role Validation
    if (!username.trim()) {
      setErrorMsg('System username is required.');
      hapticFeedback.error();
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setErrorMsg('A valid login email address is required.');
      hapticFeedback.error();
      return;
    }
    if (!isEdit && (!password || password.trim().length < 6)) {
      setErrorMsg('Initial password must be at least 6 characters long.');
      hapticFeedback.error();
      return;
    }
    if (selectedRoles.length === 0) {
      setErrorMsg('Please select at least one role permission.');
      hapticFeedback.error();
      return;
    }

    setSubmitting(true);
    hapticFeedback.medium();

    try {
      if (isEdit && user) {
        const updatePayload: UpdateUserPayload = {
          username: username.trim(),
          email: email.trim(),
          firstName: firstName.trim() || undefined,
          lastName: lastName.trim() || undefined,
          roles: selectedRoles,
          employeeId: selectedEmployeeId || undefined,
          clientId: selectedClientId || undefined,
          password: password.trim() ? password.trim() : undefined,
        };

        await adminUserService.updateUser(apiUrl, token, user.id, updatePayload);
      } else {
        let finalEmployeeId =
          !isCreatingNewProfile && linkType === 'employee' ? selectedEmployeeId : undefined;
        let finalClientId =
          !isCreatingNewProfile && linkType === 'client' ? selectedClientId : undefined;

        if (isCreatingNewProfile && linkType === 'employee') {
          const createdEmployee = await adminEmployeeService.createEmployee(apiUrl, token, {
            firstName: firstName.trim(),
            lastName: lastName.trim(),
            phoneNumber,
            dateOfJoining: new Date().toISOString(),
            designation: designation.trim() || undefined,
            departmentId: departmentId || undefined,
          });
          finalEmployeeId = createdEmployee.id;
        } else if (isCreatingNewProfile && linkType === 'client') {
          const createdClient = await adminClientService.createClient(apiUrl, token, {
            firstName: firstName.trim(),
            lastName: lastName.trim(),
            companyName: companyName.trim() || undefined,
            clientType: clientType || 'INDIVIDUAL',
            emailId: email.trim(),
            phoneNumber,
            city: cityName.trim(),
            state: stateName.trim(),
            country: countryName.trim(),
            clientStatus: 'ACTIVE',
          });
          finalClientId = createdClient.id;
        }

        const createPayload: CreateUserPayload = {
          username: username.trim(),
          email: email.trim(),
          password: password.trim(),
          firstName: firstName.trim() || undefined,
          lastName: lastName.trim() || undefined,
          roles: selectedRoles,
          employeeId: finalEmployeeId,
          clientId: finalClientId,
        };

        await adminUserService.createUser(apiUrl, token, createPayload);
      }

      hapticFeedback.success();
      onSuccess();
      onClose();
    } catch (err: any) {
      hapticFeedback.error();
      setErrorMsg(err.message || `Failed to ${isEdit ? 'update' : 'create'} user.`);
    } finally {
      setSubmitting(false);
    }
  };

  if (!visible) return null;

  const linkedEntityText = user?.employee
    ? `Staff • ${user.employee.firstName} ${user.employee.lastName}`
    : user?.client
      ? `Client • ${user.client.companyName || user.client.name}`
      : 'Standalone System Account';

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={() => {
        if (activePicker) {
          setActivePicker(null);
        } else if (dropdownOpen) {
          setDropdownOpen(false);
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

            {/* Standard Admin Modal Header */}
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
                  {isEdit ? 'Edit User Account' : 'Add New User'}
                </Text>
                <Text
                  style={[
                    styles.headerSubtitle,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                  numberOfLines={1}
                >
                  {isEdit
                    ? `@${user?.username || 'user'} • Update identity, credentials & roles`
                    : 'Register a system login & assign role permissions'}
                </Text>
              </View>

              <TouchableOpacity
                onPress={closeWithAnimation}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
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

            {/* Underline Tab Bar (Create Mode) matching AdminClientFormModal */}
            {!isEdit && (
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
                    !isCreatingNewProfile && styles.tabBtnActive,
                    !isCreatingNewProfile && {
                      borderBottomColor: Brand.orange,
                    },
                  ]}
                  activeOpacity={0.8}
                  onPress={() => {
                    hapticFeedback.selection();
                    setIsCreatingNewProfile(false);
                  }}
                >
                  <Feather
                    name="link"
                    size={13}
                    color={
                      !isCreatingNewProfile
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
                        color: !isCreatingNewProfile
                          ? Brand.orange
                          : isDark
                            ? '#a3a3a3'
                            : '#64748b',
                      },
                    ]}
                  >
                    Link Existing
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.tabBtn,
                    isCreatingNewProfile && styles.tabBtnActive,
                    isCreatingNewProfile && {
                      borderBottomColor: Brand.orange,
                    },
                  ]}
                  activeOpacity={0.8}
                  onPress={() => {
                    hapticFeedback.selection();
                    setIsCreatingNewProfile(true);
                  }}
                >
                  <Feather
                    name="user-plus"
                    size={13}
                    color={
                      isCreatingNewProfile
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
                        color: isCreatingNewProfile
                          ? Brand.orange
                          : isDark
                            ? '#a3a3a3'
                            : '#64748b',
                      },
                    ]}
                  >
                    New Profile
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Error Banner */}
            {errorMsg ? (
              <View
                style={[
                  styles.alertBanner,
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
                <Text style={styles.alertText}>{errorMsg}</Text>
              </View>
            ) : null}

            {/* Scrollable Form Content */}
            <ScrollView
              ref={scrollViewRef}
              onLayout={handleContainerLayout}
              style={styles.flexSheet}
              contentContainerStyle={[
                styles.scrollContent,
                { paddingBottom: 180 + androidPaddingBottom },
              ]}
              onScroll={handleScroll}
              onScrollEndDrag={handleScrollEndDrag}
              scrollEventThrottle={16}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {/* Edit Mode: Compact Linked Profile Summary Strip */}
              {isEdit && (
                <View
                  style={[
                    styles.linkedSummaryPill,
                    {
                      backgroundColor: isDark ? '#141414' : '#f8fafc',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                >
                  <Feather
                    name={
                      user?.employee
                        ? 'users'
                        : user?.client
                          ? 'briefcase'
                          : 'shield'
                    }
                    size={14}
                    color={Brand.orange}
                  />
                  <Text
                    style={[
                      styles.linkedSummaryText,
                      { color: isDark ? '#e5e5e5' : '#334155' },
                    ]}
                    numberOfLines={1}
                  >
                    {linkedEntityText}
                  </Text>
                </View>
              )}

              {/* Create Mode: Profile Type Cards (Employee vs Client) */}
              {!isEdit && (
                <View style={styles.cardsRow}>
              {/* EMPLOYEE CARD */}
              <TouchableOpacity
                style={[
                  styles.profileTypeCard,
                  {
                    backgroundColor: linkType === 'employee'
                      ? (isDark ? 'rgba(59, 130, 246, 0.12)' : '#eff6ff')
                      : (isDark ? '#1a1a1a' : '#ffffff'),
                    borderColor: linkType === 'employee'
                      ? '#3b82f6'
                      : (isDark ? '#262626' : '#e2e8f0'),
                  },
                ]}
                activeOpacity={0.75}
                onPress={() => handleSelectProfileType('employee')}
                disabled={isEdit}
              >
                <View
                  style={[
                    styles.profileCardIcon,
                    {
                      backgroundColor: linkType === 'employee'
                        ? '#3b82f6'
                        : (isDark ? '#262626' : '#f1f5f9'),
                    },
                  ]}
                >
                  <Feather
                    name="users"
                    size={16}
                    color={linkType === 'employee' ? '#ffffff' : (isDark ? '#9ca3af' : '#64748b')}
                  />
                </View>

                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.profileCardTitle,
                      {
                        color: linkType === 'employee'
                          ? (isDark ? '#60a5fa' : '#1d4ed8')
                          : (isDark ? '#d1d5db' : '#334155'),
                      },
                    ]}
                  >
                    EMPLOYEE
                  </Text>
                  <Text style={[styles.profileCardSub, { color: isDark ? '#9ca3af' : '#64748b' }]}>
                    Internal Staff
                  </Text>
                </View>

                {linkType === 'employee' && (
                  <Feather name="check" size={16} color="#3b82f6" />
                )}
              </TouchableOpacity>

              {/* CLIENT CARD */}
              <TouchableOpacity
                style={[
                  styles.profileTypeCard,
                  {
                    backgroundColor: linkType === 'client'
                      ? (isDark ? 'rgba(16, 185, 129, 0.12)' : '#ecfdf5')
                      : (isDark ? '#1a1a1a' : '#ffffff'),
                    borderColor: linkType === 'client'
                      ? '#10b981'
                      : (isDark ? '#262626' : '#e2e8f0'),
                  },
                ]}
                activeOpacity={0.75}
                onPress={() => handleSelectProfileType('client')}
                disabled={isEdit}
              >
                <View
                  style={[
                    styles.profileCardIcon,
                    {
                      backgroundColor: linkType === 'client'
                        ? '#10b981'
                        : (isDark ? '#262626' : '#f1f5f9'),
                    },
                  ]}
                >
                  <Feather
                    name="briefcase"
                    size={16}
                    color={linkType === 'client' ? '#ffffff' : (isDark ? '#9ca3af' : '#64748b')}
                  />
                </View>

                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.profileCardTitle,
                      {
                        color: linkType === 'client'
                          ? (isDark ? '#34d399' : '#047857')
                          : (isDark ? '#d1d5db' : '#334155'),
                      },
                    ]}
                  >
                    CLIENT
                  </Text>
                  <Text style={[styles.profileCardSub, { color: isDark ? '#9ca3af' : '#64748b' }]}>
                    External Customer
                  </Text>
                </View>

                {linkType === 'client' && (
                  <Feather name="check" size={16} color="#10b981" />
                )}
              </TouchableOpacity>
              </View>
              )}

              {/* SCENARIO A: LINK EXISTING PROFILE DROPDOWN */}
            {!isCreatingNewProfile && !isEdit && (
              <View style={styles.dropdownSection}>
                <Text style={[styles.inputLabel, { color: isDark ? '#9ca3af' : '#475569' }]}>
                  {linkType === 'employee' ? 'SELECT EMPLOYEE' : 'SELECT CLIENT'}
                </Text>

                <TouchableOpacity
                  style={[
                    styles.customSelectBox,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                      borderColor: dropdownOpen ? Brand.orange : (isDark ? '#333333' : '#e2e8f0'),
                    },
                  ]}
                  activeOpacity={0.8}
                  onPress={() => setDropdownOpen(!dropdownOpen)}
                >
                  <Text
                    style={[
                      styles.selectBoxText,
                      {
                        color: linkType === 'employee'
                          ? selectedEmployee
                            ? (isDark ? '#ffffff' : '#0f172a')
                            : (isDark ? '#6b7280' : '#94a3b8')
                          : selectedClient
                            ? (isDark ? '#ffffff' : '#0f172a')
                            : (isDark ? '#6b7280' : '#94a3b8'),
                        fontWeight: (selectedEmployee || selectedClient) ? '600' : '400',
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {linkType === 'employee'
                      ? selectedEmployee
                        ? `${selectedEmployee.firstName} ${selectedEmployee.lastName} (${selectedEmployee.designation || 'Staff'})`
                        : 'Search by name, email or designation...'
                      : selectedClient
                        ? `${selectedClient.name} ${selectedClient.companyName ? `• ${selectedClient.companyName}` : ''}`
                        : 'Search by company, name or ID...'}
                  </Text>
                  <Feather
                    name={dropdownOpen ? 'chevron-up' : 'chevron-down'}
                    size={18}
                    color={dropdownOpen ? Brand.orange : (isDark ? '#9ca3af' : '#64748b')}
                  />
                </TouchableOpacity>

                {/* Dropdown Options Popup List */}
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
                    {/* Search inside dropdown */}
                    <View
                      style={[
                        styles.dropdownSearchWrapper,
                        {
                          backgroundColor: isDark ? '#141414' : '#f8fafc',
                          borderColor: isDark ? '#262626' : '#e2e8f0',
                        },
                      ]}
                    >
                      <Feather name="search" size={14} color={isDark ? '#9ca3af' : '#64748b'} />
                      <TextInput
                        style={[styles.dropdownSearchInput, { color: isDark ? '#ffffff' : '#0f172a' }]}
                        placeholder="Type to filter list..."
                        placeholderTextColor={isDark ? '#6b7280' : '#94a3b8'}
                        value={dropdownSearch}
                        onChangeText={setDropdownSearch}
                        autoFocus
                      />
                    </View>

                    {/* Scrollable Items */}
                    <ScrollView style={styles.dropdownScroll} nestedScrollEnabled>
                      {linkType === 'employee' ? (
                        filteredEmployees.length > 0 ? (
                          filteredEmployees.map((emp) => {
                            const isSelected = emp.id === selectedEmployeeId;
                            return (
                              <TouchableOpacity
                                key={emp.id}
                                style={[
                                  styles.dropdownItem,
                                  isSelected && {
                                    backgroundColor: isDark
                                      ? 'rgba(59, 130, 246, 0.15)'
                                      : '#eff6ff',
                                  },
                                ]}
                                onPress={() => handleSelectEmployee(emp)}
                              >
                                <View style={{ flex: 1 }}>
                                  <Text
                                    style={[
                                      styles.dropdownItemTitle,
                                      {
                                        color: isSelected
                                          ? '#3b82f6'
                                          : (isDark ? '#ffffff' : '#0f172a'),
                                      },
                                    ]}
                                  >
                                    {emp.firstName} {emp.lastName}
                                  </Text>
                                  <Text
                                    style={[
                                      styles.dropdownItemSub,
                                      { color: isDark ? '#9ca3af' : '#64748b' },
                                    ]}
                                  >
                                    {emp.designation || 'Staff'} • {emp.email || 'No email'}
                                  </Text>
                                </View>
                                {isSelected && (
                                  <Feather name="check" size={16} color="#3b82f6" />
                                )}
                              </TouchableOpacity>
                            );
                          })
                        ) : (
                          <View style={styles.dropdownEmpty}>
                            <Text style={{ color: isDark ? '#9ca3af' : '#64748b', fontSize: 12 }}>
                              No employees found
                            </Text>
                          </View>
                        )
                      ) : filteredClients.length > 0 ? (
                        filteredClients.map((cli) => {
                          const isSelected = cli.id === selectedClientId;
                          return (
                            <TouchableOpacity
                              key={cli.id}
                              style={[
                                styles.dropdownItem,
                                isSelected && {
                                  backgroundColor: isDark
                                    ? 'rgba(16, 185, 129, 0.15)'
                                    : '#ecfdf5',
                                },
                              ]}
                              onPress={() => handleSelectClient(cli)}
                            >
                              <View style={{ flex: 1 }}>
                                <Text
                                  style={[
                                    styles.dropdownItemTitle,
                                    {
                                      color: isSelected
                                        ? '#10b981'
                                        : (isDark ? '#ffffff' : '#0f172a'),
                                    },
                                  ]}
                                >
                                  {cli.name}
                                </Text>
                                <Text
                                  style={[
                                    styles.dropdownItemSub,
                                    { color: isDark ? '#9ca3af' : '#64748b' },
                                  ]}
                                >
                                  {cli.companyName || 'Corporate Client'}
                                </Text>
                              </View>
                              {isSelected && (
                                <Feather name="check" size={16} color="#10b981" />
                              )}
                            </TouchableOpacity>
                          );
                        })
                      ) : (
                        <View style={styles.dropdownEmpty}>
                          <Text style={{ color: isDark ? '#9ca3af' : '#64748b', fontSize: 12 }}>
                            No clients found
                          </Text>
                        </View>
                      )}
                    </ScrollView>
                  </View>
                )}

                {/* "Why Link a Profile?" Info Box matching Screenshot 1 */}
                <View
                  style={[
                    styles.infoCalloutBox,
                    {
                      backgroundColor: isDark ? 'rgba(59, 130, 246, 0.08)' : '#eff6ff',
                      borderColor: isDark ? 'rgba(59, 130, 246, 0.2)' : '#dbeafe',
                    },
                  ]}
                >
                  <View style={[styles.infoIconCircle, { backgroundColor: isDark ? '#1e3a8a' : '#dbeafe' }]}>
                    <Feather name="layers" size={14} color="#3b82f6" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.infoCalloutTitle, { color: isDark ? '#93c5fd' : '#1e40af' }]}>
                      Why Link a Profile?
                    </Text>
                    <Text style={[styles.infoCalloutBody, { color: isDark ? '#cbd5e1' : '#475569' }]}>
                      Linking connects this login account to a specific personnel or client record. This ensures that when they log in, they see their specific data (like attendance, payroll, or projects).
                    </Text>
                  </View>
                </View>
              </View>
            )}

            {/* SCENARIO B: CREATE NEW PROFILE FIELDS (Matching Portal) */}
            {isCreatingNewProfile && !isEdit && (
              <View style={styles.newProfileBox}>
                {linkType === 'client' && (
                  <View style={styles.inputGroup}>
                    <Text style={[styles.inputLabel, { color: isDark ? '#9ca3af' : '#475569' }]}>
                      COMPANY NAME
                    </Text>
                    <View
                      style={[
                        styles.inputWithIcon,
                        {
                          backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                          borderColor: isDark ? '#333333' : '#e2e8f0',
                        },
                      ]}
                    >
                      <Feather name="briefcase" size={16} color={isDark ? '#9ca3af' : '#64748b'} />
                      <TextInput
                        style={[styles.inputField, { color: isDark ? '#ffffff' : '#0f172a' }]}
                        placeholder="Business Name"
                        placeholderTextColor={isDark ? '#6b7280' : '#94a3b8'}
                        value={companyName}
                        onChangeText={setCompanyName}
                      />
                    </View>
                  </View>
                )}

                {/* First Name & Last Name */}
                <View style={styles.formRow}>
                  <View style={[styles.inputGroup, { flex: 1 }]}>
                    <Text style={[styles.inputLabel, { color: isDark ? '#9ca3af' : '#475569' }]}>
                      FIRST NAME <Text style={{ color: '#ef4444' }}>*</Text>
                    </Text>
                    <View
                      style={[
                        styles.inputWithIcon,
                        {
                          backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                          borderColor: isDark ? '#333333' : '#e2e8f0',
                        },
                      ]}
                    >
                      <Feather name="user" size={15} color={isDark ? '#9ca3af' : '#64748b'} />
                      <TextInput
                        style={[styles.inputField, { color: isDark ? '#ffffff' : '#0f172a' }]}
                        placeholder="First name"
                        placeholderTextColor={isDark ? '#6b7280' : '#94a3b8'}
                        value={firstName}
                        onChangeText={setFirstName}
                      />
                    </View>
                  </View>

                  <View style={[styles.inputGroup, { flex: 1 }]}>
                    <Text style={[styles.inputLabel, { color: isDark ? '#9ca3af' : '#475569' }]}>
                      LAST NAME <Text style={{ color: '#ef4444' }}>*</Text>
                    </Text>
                    <View
                      style={[
                        styles.inputWithIcon,
                        {
                          backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                          borderColor: isDark ? '#333333' : '#e2e8f0',
                        },
                      ]}
                    >
                      <Feather name="user" size={15} color={isDark ? '#9ca3af' : '#64748b'} />
                      <TextInput
                        style={[styles.inputField, { color: isDark ? '#ffffff' : '#0f172a' }]}
                        placeholder="Last name"
                        placeholderTextColor={isDark ? '#6b7280' : '#94a3b8'}
                        value={lastName}
                        onChangeText={setLastName}
                      />
                    </View>
                  </View>
                </View>

                {/* Phone Number */}
                <View style={styles.inputGroup}>
                  <Text style={[styles.inputLabel, { color: isDark ? '#9ca3af' : '#475569' }]}>
                    PHONE NUMBER <Text style={{ color: '#ef4444' }}>*</Text>
                  </Text>
                  <View
                    style={[
                      styles.inputWithIcon,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                        borderColor: phoneError
                          ? '#ef4444'
                          : isDark
                            ? '#333333'
                            : '#e2e8f0',
                      },
                    ]}
                  >
                    <Feather name="phone" size={15} color={isDark ? '#9ca3af' : '#64748b'} />
                    <TextInput
                      style={[styles.inputField, { color: isDark ? '#ffffff' : '#0f172a' }]}
                      placeholder="10-digit mobile number"
                      placeholderTextColor={isDark ? '#6b7280' : '#94a3b8'}
                      value={phoneNumber}
                      onChangeText={handlePhoneChange}
                      keyboardType="phone-pad"
                      maxLength={10}
                    />
                  </View>
                  {phoneError ? (
                    <Text style={styles.inlineErrorText}>{phoneError}</Text>
                  ) : null}
                </View>

                {linkType === 'client' && (
                  <>
                    <View style={styles.formRow}>
                      <View style={[styles.inputGroup, { flex: 1 }]}>
                        <Text style={[styles.inputLabel, { color: isDark ? '#9ca3af' : '#475569' }]}>
                          CLIENT TYPE
                        </Text>
                        <TouchableOpacity
                          style={[
                            styles.inputWithIcon,
                            {
                              backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                              borderColor:
                                activePicker === 'clientType'
                                  ? Brand.orange
                                  : isDark
                                    ? '#333333'
                                    : '#e2e8f0',
                            },
                          ]}
                          activeOpacity={0.75}
                          onPress={() => openFullPicker('clientType')}
                        >
                          <Text
                            style={[
                              styles.selectTriggerText,
                              {
                                color: isDark ? '#ffffff' : '#0f172a',
                                fontWeight: '600',
                              },
                            ]}
                            numberOfLines={1}
                          >
                            {formatClientTypeLabel(clientType)}
                          </Text>
                          <Feather
                            name="chevron-down"
                            size={15}
                            color={isDark ? '#9ca3af' : '#64748b'}
                          />
                        </TouchableOpacity>
                      </View>

                      <View style={[styles.inputGroup, { flex: 1 }]}>
                        <Text style={[styles.inputLabel, { color: isDark ? '#9ca3af' : '#475569' }]}>
                          COUNTRY <Text style={{ color: '#ef4444' }}>*</Text>
                        </Text>
                        <TouchableOpacity
                          style={[
                            styles.inputWithIcon,
                            {
                              backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                              borderColor:
                                activePicker === 'country'
                                  ? Brand.orange
                                  : isDark
                                    ? '#333333'
                                    : '#e2e8f0',
                            },
                          ]}
                          activeOpacity={0.75}
                          onPress={() => openFullPicker('country')}
                        >
                          <Feather name="map-pin" size={15} color={isDark ? '#9ca3af' : '#64748b'} />
                          <Text
                            style={[
                              styles.selectTriggerText,
                              {
                                color: countryName
                                  ? isDark
                                    ? '#ffffff'
                                    : '#0f172a'
                                  : isDark
                                    ? '#6b7280'
                                    : '#94a3b8',
                                fontWeight: countryName ? '600' : '400',
                              },
                            ]}
                            numberOfLines={1}
                          >
                            {countryName || 'Select Country'}
                          </Text>
                          <Feather
                            name="chevron-down"
                            size={15}
                            color={isDark ? '#9ca3af' : '#64748b'}
                          />
                        </TouchableOpacity>
                      </View>
                    </View>

                    <View style={styles.formRow}>
                      <View style={[styles.inputGroup, { flex: 1 }]}>
                        <Text style={[styles.inputLabel, { color: isDark ? '#9ca3af' : '#475569' }]}>
                          STATE <Text style={{ color: '#ef4444' }}>*</Text>
                        </Text>
                        <TouchableOpacity
                          style={[
                            styles.inputWithIcon,
                            {
                              backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                              borderColor:
                                activePicker === 'state'
                                  ? Brand.orange
                                  : isDark
                                    ? '#333333'
                                    : '#e2e8f0',
                            },
                          ]}
                          activeOpacity={0.75}
                          onPress={() => openFullPicker('state')}
                        >
                          <Feather name="map-pin" size={15} color={isDark ? '#9ca3af' : '#64748b'} />
                          <Text
                            style={[
                              styles.selectTriggerText,
                              {
                                color: stateName
                                  ? isDark
                                    ? '#ffffff'
                                    : '#0f172a'
                                  : isDark
                                    ? '#6b7280'
                                    : '#94a3b8',
                                fontWeight: stateName ? '600' : '400',
                              },
                            ]}
                            numberOfLines={1}
                          >
                            {stateName || 'Select State'}
                          </Text>
                          <Feather
                            name="chevron-down"
                            size={15}
                            color={isDark ? '#9ca3af' : '#64748b'}
                          />
                        </TouchableOpacity>
                      </View>

                      <View style={[styles.inputGroup, { flex: 1 }]}>
                        <Text style={[styles.inputLabel, { color: isDark ? '#9ca3af' : '#475569' }]}>
                          CITY <Text style={{ color: '#ef4444' }}>*</Text>
                        </Text>
                        <TouchableOpacity
                          style={[
                            styles.inputWithIcon,
                            {
                              backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                              borderColor:
                                activePicker === 'city'
                                  ? Brand.orange
                                  : isDark
                                    ? '#333333'
                                    : '#e2e8f0',
                            },
                          ]}
                          activeOpacity={0.75}
                          onPress={() => openFullPicker('city')}
                        >
                          <Feather name="map-pin" size={15} color={isDark ? '#9ca3af' : '#64748b'} />
                          <Text
                            style={[
                              styles.selectTriggerText,
                              {
                                color: cityName
                                  ? isDark
                                    ? '#ffffff'
                                    : '#0f172a'
                                  : isDark
                                    ? '#6b7280'
                                    : '#94a3b8',
                                fontWeight: cityName ? '600' : '400',
                              },
                            ]}
                            numberOfLines={1}
                          >
                            {cityName || 'Select City'}
                          </Text>
                          <Feather
                            name="chevron-down"
                            size={15}
                            color={isDark ? '#9ca3af' : '#64748b'}
                          />
                        </TouchableOpacity>
                      </View>
                    </View>
                  </>
                )}

                {linkType === 'employee' && (
                  <View style={styles.formRow}>
                    <View style={[styles.inputGroup, { flex: 1 }]}>
                      <Text style={[styles.inputLabel, { color: isDark ? '#9ca3af' : '#475569' }]}>
                        DEPARTMENT
                      </Text>
                      <TouchableOpacity
                        style={[
                          styles.inputWithIcon,
                          {
                            backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                            borderColor:
                              activePicker === 'department'
                                ? Brand.orange
                                : isDark
                                  ? '#333333'
                                  : '#e2e8f0',
                          },
                        ]}
                        activeOpacity={0.75}
                        onPress={() => openFullPicker('department')}
                      >
                        <Feather name="layers" size={16} color={isDark ? '#9ca3af' : '#64748b'} />
                        <Text
                          style={[
                            styles.selectTriggerText,
                            {
                              color: selectedDepartment
                                ? isDark
                                  ? '#ffffff'
                                  : '#0f172a'
                                : isDark
                                  ? '#6b7280'
                                  : '#94a3b8',
                              fontWeight: selectedDepartment ? '600' : '400',
                            },
                          ]}
                          numberOfLines={1}
                        >
                          {selectedDepartment ? selectedDepartment.name : 'Select Dept'}
                        </Text>
                        <Feather
                          name="chevron-down"
                          size={15}
                          color={isDark ? '#9ca3af' : '#64748b'}
                        />
                      </TouchableOpacity>
                    </View>

                    <View style={[styles.inputGroup, { flex: 1 }]}>
                      <Text style={[styles.inputLabel, { color: isDark ? '#9ca3af' : '#475569' }]}>
                        DESIGNATION
                      </Text>
                      <View
                        style={[
                          styles.inputWithIcon,
                          {
                            backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                            borderColor: isDark ? '#333333' : '#e2e8f0',
                          },
                        ]}
                      >
                        <Feather name="award" size={16} color={isDark ? '#9ca3af' : '#64748b'} />
                        <TextInput
                          style={[styles.inputField, { color: isDark ? '#ffffff' : '#0f172a' }]}
                          placeholder="e.g. Senior Dev"
                          placeholderTextColor={isDark ? '#6b7280' : '#94a3b8'}
                          value={designation}
                          onChangeText={setDesignation}
                        />
                      </View>
                    </View>
                  </View>
                )}
              </View>
            )}

            {/* SECTION DIVIDER: SECURITY SETTINGS */}
            <View style={styles.sectionDividerRow}>
              <View style={[styles.dividerLine, { backgroundColor: isDark ? '#262626' : '#e2e8f0' }]} />
              <Text style={[styles.dividerLabel, { color: isDark ? '#6b7280' : '#94a3b8' }]}>
                SECURITY SETTINGS
              </Text>
              <View style={[styles.dividerLine, { backgroundColor: isDark ? '#262626' : '#e2e8f0' }]} />
            </View>

            {/* SUB-SECTION 1: IDENTITY DETAILS */}
            <View
              style={[
                styles.formCardBlock,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#f1f5f9',
                },
              ]}
            >
              <View style={styles.cardSectionHeader}>
                <Feather name="user" size={16} color={isDark ? '#9ca3af' : '#64748b'} />
                <Text style={[styles.cardSectionTitle, { color: isDark ? '#d1d5db' : '#334155' }]}>
                  IDENTITY DETAILS
                </Text>
              </View>

              <View style={styles.formRow}>
                {/* First Name */}
                <View style={[styles.inputGroup, { flex: 1 }]}>
                  <Text style={[styles.inputLabel, { color: isDark ? '#9ca3af' : '#475569' }]}>
                    FIRST NAME
                  </Text>
                  <View
                    style={[
                      styles.inputWithIcon,
                      {
                        backgroundColor: isDark ? '#141414' : '#ffffff',
                        borderColor: isDark ? '#333333' : '#e2e8f0',
                      },
                    ]}
                  >
                    <Feather name="user" size={15} color={isDark ? '#6b7280' : '#94a3b8'} />
                    <TextInput
                      style={[styles.inputField, { color: isDark ? '#ffffff' : '#0f172a' }]}
                      placeholder="e.g. Yash"
                      placeholderTextColor={isDark ? '#6b7280' : '#94a3b8'}
                      value={firstName}
                      onChangeText={setFirstName}
                    />
                  </View>
                </View>

                {/* Last Name */}
                <View style={[styles.inputGroup, { flex: 1 }]}>
                  <Text style={[styles.inputLabel, { color: isDark ? '#9ca3af' : '#475569' }]}>
                    LAST NAME
                  </Text>
                  <View
                    style={[
                      styles.inputWithIcon,
                      {
                        backgroundColor: isDark ? '#141414' : '#ffffff',
                        borderColor: isDark ? '#333333' : '#e2e8f0',
                      },
                    ]}
                  >
                    <Feather name="user" size={15} color={isDark ? '#6b7280' : '#94a3b8'} />
                    <TextInput
                      style={[styles.inputField, { color: isDark ? '#ffffff' : '#0f172a' }]}
                      placeholder="e.g. Gupta"
                      placeholderTextColor={isDark ? '#6b7280' : '#94a3b8'}
                      value={lastName}
                      onChangeText={setLastName}
                    />
                  </View>
                </View>
              </View>
            </View>

            {/* SUB-SECTION 2: ACCESS CREDENTIALS */}
            <View style={styles.sectionBlock}>
              <View style={styles.cardSectionHeader}>
                <Feather name="shield" size={16} color={Brand.orange} />
                <Text style={[styles.cardSectionTitle, { color: isDark ? '#d1d5db' : '#334155' }]}>
                  ACCESS CREDENTIALS
                </Text>
              </View>

              {/* Username */}
              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: isDark ? '#9ca3af' : '#475569' }]}>
                  SYSTEM USERNAME <Text style={{ color: '#ef4444' }}>*</Text>
                </Text>
                <View
                  style={[
                    styles.inputWithIcon,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                      borderColor: isDark ? '#333333' : '#e2e8f0',
                    },
                  ]}
                >
                    <Feather name="briefcase" size={16} color={isDark ? '#6b7280' : '#94a3b8'} />
                    <TextInput
                      style={[styles.inputField, { color: isDark ? '#ffffff' : '#0f172a' }]}
                      placeholder="Auto-generated or custom"
                      placeholderTextColor={isDark ? '#6b7280' : '#94a3b8'}
                      value={username}
                      onChangeText={(val) => {
                        setUsernameEditedManually(true);
                        setUsername(val);
                      }}
                      autoCapitalize="none"
                    />
                  </View>
              </View>

              {/* Login Email */}
              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: isDark ? '#9ca3af' : '#475569' }]}>
                  LOGIN EMAIL <Text style={{ color: '#ef4444' }}>*</Text>
                </Text>
                <View
                  style={[
                    styles.inputWithIcon,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                      borderColor: isDark ? '#333333' : '#e2e8f0',
                    },
                  ]}
                >
                  <Feather name="mail" size={16} color={isDark ? '#6b7280' : '#94a3b8'} />
                  <TextInput
                    style={[styles.inputField, { color: isDark ? '#ffffff' : '#0f172a' }]}
                    placeholder="Required for login access"
                    placeholderTextColor={isDark ? '#6b7280' : '#94a3b8'}
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />
                </View>
                <Text style={[styles.fieldHint, { color: isDark ? '#6b7280' : '#94a3b8' }]}>
                  This email will be used for 2FA and password recovery.
                </Text>
              </View>

              {/* Password */}
              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: isDark ? '#9ca3af' : '#475569' }]}>
                  {isEdit ? 'NEW PASSWORD (OPTIONAL)' : 'INITIAL PASSWORD'}{' '}
                  {!isEdit && <Text style={{ color: '#ef4444' }}>*</Text>}
                </Text>
                <View
                  style={[
                    styles.inputWithIcon,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                      borderColor: isDark ? '#333333' : '#e2e8f0',
                    },
                  ]}
                >
                  <Feather name="lock" size={16} color={isDark ? '#6b7280' : '#94a3b8'} />
                  <TextInput
                    style={[styles.inputField, { color: isDark ? '#ffffff' : '#0f172a' }]}
                    placeholder={isEdit ? 'Leave blank to keep unchanged' : 'Min 6 characters'}
                    placeholderTextColor={isDark ? '#6b7280' : '#94a3b8'}
                    secureTextEntry={!showPassword}
                    value={password}
                    onChangeText={setPassword}
                    autoCapitalize="none"
                  />
                  <TouchableOpacity
                    onPress={() => setShowPassword(!showPassword)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Feather
                      name={showPassword ? 'eye-off' : 'eye'}
                      size={16}
                      color={isDark ? '#9ca3af' : '#64748b'}
                    />
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            {/* SUB-SECTION 3: ROLE ASSIGNMENTS */}
            <View
              style={[
                styles.formCardBlock,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#f1f5f9',
                },
              ]}
            >
              <View style={styles.cardSectionHeader}>
                <Feather name="key" size={16} color={Brand.orange} />
                <Text style={[styles.cardSectionTitle, { color: isDark ? '#d1d5db' : '#334155' }]}>
                  ROLE ASSIGNMENTS <Text style={{ color: '#ef4444' }}>*</Text>
                </Text>
              </View>

              <View style={styles.rolesChipContainer}>
                {availableRoles.map((role) => {
                  const isSelected = selectedRoles.some(
                    (r) => r.toLowerCase() === role.name.toLowerCase()
                  );
                  const isLocked = Boolean(
                    !isEdit &&
                      lockedRoleName &&
                      role.name.toLowerCase() === lockedRoleName.toLowerCase()
                  );
                  return (
                    <TouchableOpacity
                      key={role.id || role.name}
                      style={[
                        styles.roleChip,
                        {
                          backgroundColor: isSelected
                            ? Brand.orange
                            : (isDark ? '#141414' : '#ffffff'),
                          borderColor: isSelected
                            ? Brand.orange
                            : (isDark ? '#333333' : '#e2e8f0'),
                          opacity: isLocked ? 0.88 : 1,
                        },
                      ]}
                      activeOpacity={isLocked ? 1 : 0.8}
                      onPress={() => handleToggleRole(role.name)}
                    >
                      <View
                        style={[
                          styles.roleChipCheckCircle,
                          {
                            backgroundColor: isSelected
                              ? 'rgba(255, 255, 255, 0.25)'
                              : (isDark ? '#262626' : '#f1f5f9'),
                          },
                        ]}
                      >
                        <Feather
                          name="check"
                          size={11}
                          color={isSelected ? '#ffffff' : (isDark ? '#6b7280' : '#94a3b8')}
                        />
                      </View>
                      <Text
                        style={[
                          styles.roleChipText,
                          {
                            color: isSelected
                              ? '#ffffff'
                              : (isDark ? '#d1d5db' : '#334155'),
                            fontWeight: isSelected ? '700' : '600',
                          },
                        ]}
                      >
                        {role.name}
                      </Text>
                      {isLocked ? (
                        <View style={styles.fixedBadge}>
                          <Text style={styles.fixedBadgeText}>FIXED</Text>
                        </View>
                      ) : null}
                    </TouchableOpacity>
                  );
                })}
              </View>
              <Text style={[styles.fieldHint, { color: isDark ? '#6b7280' : '#94a3b8' }]}>
                Select all roles that apply to this user account.
              </Text>
            </View>
          </ScrollView>

            {/* Footer matching standard Admin Modals */}
            <View
              style={[
                styles.footer,
                {
                  backgroundColor: isDark ? '#0f0f0f' : '#ffffff',
                  borderTopColor: isDark ? '#262626' : '#e2e8f0',
                  paddingBottom: Math.max(insets.bottom, 14),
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
                    : isEdit
                      ? 'Save Changes'
                      : isCreatingNewProfile
                        ? 'Create All'
                        : 'Create User'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Unified Full-Sheet Searchable Selector Overlay (Department, Client Type, Country, State, City) */}
            {activePicker ? (
              <View
                style={[
                  styles.deptOverlay,
                  { backgroundColor: isDark ? '#0f0f0f' : '#ffffff' },
                ]}
              >
                <View
                  style={[
                    styles.deptOverlayHeader,
                    { borderBottomColor: isDark ? '#262626' : '#f1f5f9' },
                  ]}
                >
                  <TouchableOpacity
                    onPress={() => setActivePicker(null)}
                    style={[
                      styles.deptOverlayBackBtn,
                      { backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9' },
                    ]}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Feather
                      name="arrow-left"
                      size={17}
                      color={isDark ? '#e5e5e5' : '#334155'}
                    />
                  </TouchableOpacity>
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[
                        styles.deptOverlayTitle,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                    >
                      {pickerTitle}
                    </Text>
                  </View>
                  {activePicker === 'department' && departmentId ? (
                    <TouchableOpacity
                      onPress={() => {
                        hapticFeedback.selection();
                        setDepartmentId('');
                        setActivePicker(null);
                      }}
                      style={[
                        styles.deptClearBtn,
                        { backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9' },
                      ]}
                      activeOpacity={0.75}
                    >
                      <Text
                        style={[
                          styles.deptClearBtnText,
                          { color: isDark ? '#d1d5db' : '#475569' },
                        ]}
                      >
                        Clear
                      </Text>
                    </TouchableOpacity>
                  ) : null}
                </View>

                <View style={styles.deptSearchWrap}>
                  <View
                    style={[
                      styles.deptSearchBox,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                        borderColor: isDark ? '#262626' : '#e2e8f0',
                      },
                    ]}
                  >
                    <Feather
                      name="search"
                      size={15}
                      color={isDark ? '#9ca3af' : '#64748b'}
                    />
                    <TextInput
                      value={pickerSearch}
                      onChangeText={setPickerSearch}
                      placeholder="Type to search..."
                      placeholderTextColor={isDark ? '#6b7280' : '#94a3b8'}
                      style={[
                        styles.deptSearchInput,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                      autoCapitalize="none"
                    />
                    {pickerSearch ? (
                      <TouchableOpacity onPress={() => setPickerSearch('')}>
                        <Feather
                          name="x"
                          size={15}
                          color={isDark ? '#9ca3af' : '#64748b'}
                        />
                      </TouchableOpacity>
                    ) : null}
                  </View>
                </View>

                <FlatList
                  data={pickerOptions}
                  keyExtractor={(item, idx) => `${item.value}-${idx}`}
                  keyboardShouldPersistTaps="handled"
                  contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 20) }}
                  renderItem={({ item }) => {
                    const isSelected =
                      activePicker === 'department'
                        ? item.value === departmentId
                        : activePicker === 'clientType'
                          ? item.value === clientType
                          : activePicker === 'country'
                            ? item.value === countryCode
                            : activePicker === 'state'
                              ? item.value === stateCode
                              : activePicker === 'city'
                                ? item.label === cityName
                                : false;
                    return (
                      <TouchableOpacity
                        style={[
                          styles.deptOverlayRow,
                          {
                            borderBottomColor: isDark ? '#1f1f1f' : '#f1f5f9',
                            backgroundColor: isSelected
                              ? isDark
                                ? primaryAlpha(0.12)
                                : Brand.orangeBg
                              : 'transparent',
                          },
                        ]}
                        onPress={() => handleSelectPickerOption(item)}
                      >
                        <View style={{ flex: 1 }}>
                          <Text
                            style={[
                              styles.deptOverlayRowLabel,
                              {
                                color: isSelected
                                  ? Brand.orange
                                  : isDark
                                    ? '#ffffff'
                                    : '#0f172a',
                                fontWeight: isSelected ? '700' : '600',
                              },
                            ]}
                          >
                            {item.label}
                          </Text>
                          {item.subtitle ? (
                            <Text
                              style={[
                                styles.deptOverlayRowSub,
                                { color: isDark ? '#9ca3af' : '#64748b' },
                              ]}
                            >
                              {item.subtitle}
                            </Text>
                          ) : null}
                        </View>
                        {isSelected ? (
                          <Feather name="check" size={17} color={Brand.orange} />
                        ) : null}
                      </TouchableOpacity>
                    );
                  }}
                  ListEmptyComponent={
                    <View style={styles.deptOverlayEmpty}>
                      {activePicker === 'department' && loadingEntities ? (
                        <ActivityIndicator size="small" color={Brand.orange} />
                      ) : activePicker === 'city' && pickerSearch.trim() ? (
                        <TouchableOpacity
                          style={[
                            styles.customCityBtn,
                            { borderColor: Brand.orange },
                          ]}
                          onPress={() => {
                            hapticFeedback.selection();
                            setCityName(pickerSearch.trim());
                            setActivePicker(null);
                            setPickerSearch('');
                          }}
                        >
                          <Text
                            style={[
                              styles.customCityBtnText,
                              { color: Brand.orange },
                            ]}
                          >
                            Use "{pickerSearch.trim()}"
                          </Text>
                        </TouchableOpacity>
                      ) : (
                        <Text
                          style={[
                            styles.deptOverlayEmptyText,
                            { color: isDark ? '#9ca3af' : '#64748b' },
                          ]}
                        >
                          No options found
                        </Text>
                      )}
                    </View>
                  }
                />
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
    paddingVertical: 12,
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
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 14,
  },
  linkedSummaryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 14,
  },
  linkedSummaryText: {
    fontSize: 13,
    fontWeight: '700',
    flex: 1,
  },
  alertBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 18,
    marginTop: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  alertText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#ef4444',
    flex: 1,
  },
  cardsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  profileTypeCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  profileCardIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileCardTitle: {
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  profileCardSub: {
    fontSize: 10,
    marginTop: 1,
  },
  dropdownSection: {
    marginBottom: 16,
  },
  customSelectBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 46,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    marginTop: 6,
  },
  selectBoxText: {
    fontSize: 13.5,
    flex: 1,
    marginRight: 8,
  },
  dropdownMenu: {
    borderWidth: 1,
    borderRadius: 12,
    marginTop: 6,
    padding: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
  },
  dropdownSearchWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    height: 38,
    marginBottom: 6,
  },
  dropdownSearchInput: {
    flex: 1,
    fontSize: 13,
    paddingVertical: 4,
  },
  dropdownScroll: {
    maxHeight: 180,
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 8,
  },
  dropdownItemTitle: {
    fontSize: 13,
    fontWeight: '600',
  },
  dropdownItemSub: {
    fontSize: 11,
    marginTop: 2,
  },
  dropdownEmpty: {
    padding: 16,
    alignItems: 'center',
  },
  infoCalloutBox: {
    flexDirection: 'row',
    gap: 12,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    marginTop: 12,
  },
  infoIconCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  infoCalloutTitle: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 2,
  },
  infoCalloutBody: {
    fontSize: 11,
    lineHeight: 16,
  },
  newProfileBox: {
    marginBottom: 16,
  },
  sectionDividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginVertical: 16,
  },
  dividerLine: {
    flex: 1,
    height: 1,
  },
  dividerLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  formCardBlock: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    marginBottom: 16,
  },
  cardSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  cardSectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  sectionBlock: {
    marginBottom: 16,
  },
  formRow: {
    flexDirection: 'row',
    gap: 12,
  },
  inputGroup: {
    marginBottom: 12,
  },
  inputLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  inputWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 46,
  },
  inputField: {
    flex: 1,
    fontSize: 13.5,
    paddingVertical: Platform.OS === 'ios' ? 8 : 4,
  },
  fieldHint: {
    fontSize: 10.5,
    marginTop: 4,
    marginLeft: 2,
  },
  rolesChipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
    marginBottom: 6,
  },
  roleChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
  },
  roleChipCheckCircle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleChipText: {
    fontSize: 12,
  },
  footer: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 18,
    paddingTop: 12,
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
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '800',
  },
  selectTriggerText: {
    flex: 1,
    fontSize: 13.5,
  },
  deptOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 50,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
  },
  deptOverlayHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  deptOverlayBackBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deptOverlayTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  deptClearBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  deptClearBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  deptSearchWrap: {
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  deptSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 11,
    height: 42,
    paddingHorizontal: 12,
  },
  deptSearchInput: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '500',
  },
  deptOverlayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  deptOverlayRowLabel: {
    fontSize: 14,
  },
  deptOverlayRowSub: {
    fontSize: 11.5,
    marginTop: 2,
  },
  deptOverlayEmpty: {
    padding: 30,
    alignItems: 'center',
  },
  deptOverlayEmptyText: {
    fontSize: 13,
    fontWeight: '500',
  },
  inlineErrorText: {
    color: '#ef4444',
    fontSize: 11,
    fontWeight: '700',
    marginTop: 4,
    marginLeft: 2,
  },
  fixedBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 4,
    marginLeft: 2,
  },
  fixedBadgeText: {
    color: '#ffffff',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  customCityBtn: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  customCityBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
});
