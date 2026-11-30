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
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { useKeyboardOffset } from '../../../hooks/useKeyboardOffset';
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

  // New Profile Extra Fields (when creating brand new profile)
  const [companyName, setCompanyName] = useState('');
  const [designation, setDesignation] = useState('');
  const [department, setDepartment] = useState('');

  // Identity Details
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');

  // Access Credentials
  const [username, setUsername] = useState('');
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
    ])
      .then(([empList, clientList]) => {
        if (mounted) {
          setEmployees(empList);
          setClients(clientList);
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
    setShowPassword(false);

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
      setDesignation('');
      setDepartment('');
      setSelectedEmployeeId('');
      setSelectedClientId('');
      setIsCreatingNewProfile(false);
      setLinkType('employee');

      // Default role to Employee if available
      const empRole = availableRoles.find(
        (r) => r.name.toLowerCase() === 'employee' || r.name.toLowerCase() === 'staff'
      );
      setSelectedRoles(empRole ? [empRole.name] : []);
    }
  }, [visible, user, availableRoles]);

  // Selected Employee object
  const selectedEmployee = useMemo(() => {
    return employees.find((e) => e.id === selectedEmployeeId) || null;
  }, [employees, selectedEmployeeId]);

  // Selected Client object
  const selectedClient = useMemo(() => {
    return clients.find((c) => c.id === selectedClientId) || null;
  }, [clients, selectedClientId]);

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

    // Validation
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
        const createPayload: CreateUserPayload = {
          username: username.trim(),
          email: email.trim(),
          password: password.trim(),
          firstName: firstName.trim() || undefined,
          lastName: lastName.trim() || undefined,
          roles: selectedRoles,
          employeeId: !isCreatingNewProfile && linkType === 'employee' ? selectedEmployeeId : undefined,
          clientId: !isCreatingNewProfile && linkType === 'client' ? selectedClientId : undefined,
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

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={closeWithAnimation}>
      <KeyboardAvoidingView
        style={styles.modalOverlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <TouchableOpacity style={StyleSheet.absoluteFill} activeOpacity={1} onPress={handleBackdropPress} />

        <Animated.View
          style={[
            styles.sheetContainer,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              transform: [{ translateY }],
            },
          ]}
          onLayout={handleContainerLayout}
          {...panResponder.panHandlers}
        >
          {/* Top Pill Handle */}
          <View style={styles.handleContainer}>
            <View style={[styles.handleBar, { backgroundColor: isDark ? '#333333' : '#d1d5db' }]} />
          </View>

          {/* Modal Header matching Screenshot 1 */}
          <View style={[styles.headerRow, { borderBottomColor: isDark ? '#262626' : '#f3f4f6' }]}>
            <View style={styles.headerLeft}>
              <Text style={[styles.modalTitle, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                {isEdit ? 'Edit System User' : 'Create System User'}
              </Text>
              <Text style={[styles.modalSubtitle, { color: isDark ? '#9ca3af' : '#64748b' }]}>
                STEP 1: LINK PROFILE • STEP 2: SET CREDENTIALS
              </Text>
            </View>

            <TouchableOpacity
              onPress={closeWithAnimation}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              style={[styles.closeBtn, { backgroundColor: isDark ? '#1f1f1f' : '#f1f5f9' }]}
            >
              <Feather name="x" size={18} color={isDark ? '#9ca3af' : '#64748b'} />
            </TouchableOpacity>
          </View>

          {/* Scrollable Content */}
          <ScrollView
            ref={scrollViewRef}
            style={styles.scrollArea}
            contentContainerStyle={[styles.scrollContent, { paddingBottom: 240 + androidPaddingBottom }]}
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {/* Error Banner */}
            {errorMsg ? (
              <View
                style={[
                  styles.alertBanner,
                  {
                    backgroundColor: isDark ? 'rgba(239, 68, 68, 0.12)' : '#fef2f2',
                    borderColor: '#ef4444',
                  },
                ]}
              >
                <Feather name="alert-circle" size={16} color="#ef4444" />
                <Text style={[styles.alertText, { color: '#ef4444' }]}>{errorMsg}</Text>
              </View>
            ) : null}

            {/* STEP 1: LINK PROFILE - Segmented Tabs (Create Mode) */}
            {!isEdit && (
              <View
                style={[
                  styles.segmentedWrapper,
                  {
                    backgroundColor: isDark ? '#1f1f1f' : '#f1f5f9',
                    borderColor: isDark ? '#333333' : '#e2e8f0',
                  },
                ]}
              >
                <TouchableOpacity
                  style={[
                    styles.segmentedTab,
                    !isCreatingNewProfile && [
                      styles.segmentedTabActive,
                      {
                        backgroundColor: isDark ? '#262626' : '#ffffff',
                        shadowColor: '#000',
                      },
                    ],
                  ]}
                  activeOpacity={0.8}
                  onPress={() => {
                    hapticFeedback.selection();
                    setIsCreatingNewProfile(false);
                  }}
                >
                  <Text
                    style={[
                      styles.segmentedTabText,
                      {
                        color: !isCreatingNewProfile
                          ? (isDark ? '#ffffff' : '#0f172a')
                          : (isDark ? '#9ca3af' : '#64748b'),
                        fontWeight: !isCreatingNewProfile ? '700' : '600',
                      },
                    ]}
                  >
                    LINK EXISTING PROFILE
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.segmentedTab,
                    isCreatingNewProfile && [
                      styles.segmentedTabActive,
                      {
                        backgroundColor: isDark ? '#262626' : '#ffffff',
                        shadowColor: '#000',
                      },
                    ],
                  ]}
                  activeOpacity={0.8}
                  onPress={() => {
                    hapticFeedback.selection();
                    setIsCreatingNewProfile(true);
                  }}
                >
                  <Text
                    style={[
                      styles.segmentedTabText,
                      {
                        color: isCreatingNewProfile
                          ? (isDark ? '#ffffff' : '#0f172a')
                          : (isDark ? '#9ca3af' : '#64748b'),
                        fontWeight: isCreatingNewProfile ? '700' : '600',
                      },
                    ]}
                  >
                    CREATE NEW PROFILE
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Profile Type Big Cards (EMPLOYEE vs CLIENT) matching Screenshot 1 */}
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
                onPress={() => {
                  hapticFeedback.selection();
                  setLinkType('employee');
                  setDropdownOpen(false);
                }}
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
                onPress={() => {
                  hapticFeedback.selection();
                  setLinkType('client');
                  setDropdownOpen(false);
                }}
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

            {/* SCENARIO B: CREATE NEW PROFILE FIELDS */}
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

                {linkType === 'employee' && (
                  <View style={styles.formRow}>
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
                          placeholder="e.g. Senior Associate"
                          placeholderTextColor={isDark ? '#6b7280' : '#94a3b8'}
                          value={designation}
                          onChangeText={setDesignation}
                        />
                      </View>
                    </View>

                    <View style={[styles.inputGroup, { flex: 1 }]}>
                      <Text style={[styles.inputLabel, { color: isDark ? '#9ca3af' : '#475569' }]}>
                        DEPARTMENT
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
                        <Feather name="layers" size={16} color={isDark ? '#9ca3af' : '#64748b'} />
                        <TextInput
                          style={[styles.inputField, { color: isDark ? '#ffffff' : '#0f172a' }]}
                          placeholder="e.g. Audit & Tax"
                          placeholderTextColor={isDark ? '#6b7280' : '#94a3b8'}
                          value={department}
                          onChangeText={setDepartment}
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
                    onChangeText={setUsername}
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
                        },
                      ]}
                      activeOpacity={0.8}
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
                    </TouchableOpacity>
                  );
                })}
              </View>
              <Text style={[styles.fieldHint, { color: isDark ? '#6b7280' : '#94a3b8' }]}>
                Select all roles that apply to this user account.
              </Text>
            </View>
          </ScrollView>

          {/* Bottom Action Bar matching Screenshot 1 */}
          <View
            style={[
              styles.footerBar,
              {
                borderTopColor: isDark ? '#262626' : '#f3f4f6',
                backgroundColor: isDark ? '#141414' : '#ffffff',
              },
            ]}
          >
            <TouchableOpacity
              style={[styles.cancelBtn, { borderColor: isDark ? '#333333' : '#d1d5db' }]}
              onPress={closeWithAnimation}
              disabled={submitting}
            >
              <Text style={[styles.cancelBtnText, { color: isDark ? '#9ca3af' : '#4b5563' }]}>
                CANCEL
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.submitBtn,
                { backgroundColor: Brand.orange, opacity: submitting ? 0.7 : 1 },
              ]}
              onPress={handleSubmit}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <>
                  <Feather name="check" size={16} color="#ffffff" style={{ marginRight: 6 }} />
                  <Text style={styles.submitBtnText}>
                    {isEdit ? 'SAVE CHANGES' : 'CREATE USER'}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '92%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 20,
  },
  handleContainer: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  handleBar: {
    width: 44,
    height: 5,
    borderRadius: 2.5,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flex: 1,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  modalSubtitle: {
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 0.6,
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollArea: {
    maxHeight: 560,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 24,
  },
  alertBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 14,
  },
  alertText: {
    fontSize: 13,
    fontWeight: '500',
    flex: 1,
  },
  segmentedWrapper: {
    flexDirection: 'row',
    borderRadius: 12,
    borderWidth: 1,
    padding: 4,
    marginBottom: 16,
  },
  segmentedTab: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
  },
  segmentedTabActive: {
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  segmentedTabText: {
    fontSize: 11,
    letterSpacing: 0.4,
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
  footerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 10,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderTopWidth: 1,
  },
  cancelBtn: {
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 8,
    borderWidth: 1,
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 22,
    borderRadius: 8,
  },
  submitBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
});
