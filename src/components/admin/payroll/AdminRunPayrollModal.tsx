// Breadcrumb: bas_mobile/src/components/admin/payroll/AdminRunPayrollModal.tsx

import React, { useState, useEffect, useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  FlatList,
  Switch,
  ActivityIndicator,
  Platform,
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import {
  adminPayrollService,
  MONTH_NAMES,
  MONTH_SHORT,
} from './adminPayrollService';
import { AdaptiveKeyboardAvoidingView } from '../../common';

interface EmployeeMin {
  id: string;
  firstName: string;
  lastName: string;
}

export interface AdminRunPayrollModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess: (year: number, month: number) => void;
  apiUrl: string;
  token: string | null;
  initialYear?: number;
  initialMonth?: number;
}

export const AdminRunPayrollModal: React.FC<AdminRunPayrollModalProps> = ({
  visible,
  onClose,
  onSuccess,
  apiUrl,
  token,
  initialYear,
  initialMonth,
}) => {
  const { isDark } = useTheme();
  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth() + 1;

  const [year, setYear] = useState(initialYear || currentYear);
  const [month, setMonth] = useState(initialMonth || currentMonth);
  const [loading, setLoading] = useState(false);

  const [fetchingEmployees, setFetchingEmployees] = useState(false);
  const [employees, setEmployees] = useState<EmployeeMin[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isScopeExpanded, setIsScopeExpanded] = useState(false);
  const [empSearch, setEmpSearch] = useState('');

  const [useCustomDates, setUseCustomDates] = useState(false);
  const [startDay, setStartDay] = useState('');
  const [endDay, setEndDay] = useState('');

  const [result, setResult] = useState<{ count: number } | null>(null);
  const [error, setError] = useState('');
  const scrollViewRef = React.useRef<any>(null);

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

  useEffect(() => {
    if (visible) {
      if (initialYear) setYear(initialYear);
      if (initialMonth) setMonth(initialMonth);
      setUseCustomDates(false);
      setStartDay('');
      setEndDay('');
      setResult(null);
      setError('');
      setIsScopeExpanded(false);
      setEmpSearch('');

      if (apiUrl && token) {
        setFetchingEmployees(true);
        adminPayrollService
          .getAllSalaryMasters(apiUrl, token)
          .then((masters) => {
            const uniqueEmps: EmployeeMin[] = [];
            const seen = new Set<string>();
            masters.forEach((m) => {
              if (m.employee && !seen.has(m.employee.id)) {
                seen.add(m.employee.id);
                uniqueEmps.push({
                  id: m.employee.id,
                  firstName: m.employee.firstName,
                  lastName: m.employee.lastName,
                });
              }
            });
            setEmployees(uniqueEmps);
            setSelectedIds(uniqueEmps.map((e) => e.id));
          })
          .catch(() => {
            setError('Failed to load eligible employees. Please check your connection.');
          })
          .finally(() => setFetchingEmployees(false));
      }
    }
  }, [visible, apiUrl, token, initialYear, initialMonth]);

  const isAllSelected =
    employees.length > 0 && selectedIds.length === employees.length;

  const filteredEmployees = useMemo(() => {
    const q = empSearch.trim().toLowerCase();
    if (!q) return employees;
    return employees.filter((e) => {
      const name = `${e.firstName} ${e.lastName}`.toLowerCase();
      return name.includes(q) || e.id.toLowerCase().includes(q);
    });
  }, [employees, empSearch]);

  const maxDaysInSelectedMonth = new Date(year, month, 0).getDate();

  const handleToggleAll = () => {
    if (isAllSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(employees.map((e) => e.id));
    }
  };

  const handleToggleEmployee = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleRun = async () => {
    if (!apiUrl || !token) return;
    if (selectedIds.length === 0) {
      setError('Please select at least one eligible employee.');
      return;
    }

    let formattedStartDate: string | undefined;
    let formattedEndDate: string | undefined;

    if (useCustomDates) {
      const sDay = parseInt(startDay, 10);
      const eDay = parseInt(endDay, 10);

      if (!startDay || !endDay || Number.isNaN(sDay) || Number.isNaN(eDay)) {
        setError('Please enter both a start day and an end day.');
        return;
      }

      if (sDay < 1 || eDay > maxDaysInSelectedMonth || sDay > eDay) {
        setError(`Please enter a valid day range (1 to ${maxDaysInSelectedMonth}).`);
        return;
      }

      formattedStartDate = `${year}-${String(month).padStart(2, '0')}-${String(
        sDay
      ).padStart(2, '0')}`;
      formattedEndDate = `${year}-${String(month).padStart(2, '0')}-${String(
        eDay
      ).padStart(2, '0')}`;
    }

    setLoading(true);
    setError('');

    try {
      const targetIds = isAllSelected ? undefined : selectedIds;
      const res = await adminPayrollService.runPayroll(apiUrl, token, year, month, {
        includeEmployeeIds: targetIds,
        ...(useCustomDates
          ? { startDate: formattedStartDate, endDate: formattedEndDate }
          : {}),
      });

      setResult({ count: Array.isArray(res) ? res.length : selectedIds.length });
      setTimeout(() => {
        onSuccess(year, month);
        closeWithAnimation();
      }, 1300);
    } catch (err: any) {
      setError(err?.message || 'Failed to process payroll.');
    } finally {
      setLoading(false);
    }
  };

  const yearOptions = [currentYear - 1, currentYear, currentYear + 1];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={closeWithAnimation}
    >
      <AdaptiveKeyboardAvoidingView
        style={styles.backdrop}
      >
        <TouchableOpacity
          style={styles.dismissOverlay}
          activeOpacity={1}
          onPress={handleBackdropPress}
        />

        <Animated.View
          style={[
            styles.sheet,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              transform: [{ translateY }],
            },
          ]}
        >
          <View style={styles.grabberWrapper} {...panResponder.panHandlers}>
            <View
              style={[
                styles.grabber,
                { backgroundColor: isDark ? '#404040' : '#cbd5e1' },
              ]}
            />
          </View>

          <View
            style={[
              styles.headerRow,
              { borderBottomColor: isDark ? '#262626' : '#e2e8f0' },
            ]}
          >
            <View style={{ flex: 1 }}>
              <Text
                style={[
                  styles.headerTitle,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                Run Payroll
              </Text>
              <Text
                style={[
                  styles.headerSub,
                  { color: isDark ? '#8c8c8c' : '#64748b' },
                ]}
              >
                Calculate monthly salaries for eligible employees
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
                color={isDark ? '#d4d4d4' : '#64748b'}
              />
            </TouchableOpacity>
          </View>

          <ScrollView
            ref={scrollViewRef}
            style={styles.scrollBody}
            contentContainerStyle={{ paddingBottom: 240 }}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
          >
            {error ? (
              <View
                style={[
                  styles.errorBox,
                  {
                    backgroundColor: isDark ? 'rgba(239, 68, 68, 0.12)' : '#fef2f2',
                    borderColor: isDark ? 'rgba(239, 68, 68, 0.3)' : '#fecaca',
                  },
                ]}
              >
                <Feather name="alert-circle" size={16} color="#ef4444" />
                <Text
                  style={[
                    styles.errorText,
                    { color: isDark ? '#fca5a5' : '#b91c1c' },
                  ]}
                >
                  {error}
                </Text>
              </View>
            ) : null}

            {result ? (
              <View style={styles.successBox}>
                <View
                  style={[
                    styles.successIconCircle,
                    {
                      backgroundColor: isDark
                        ? 'rgba(16, 185, 129, 0.15)'
                        : '#ecfdf5',
                      borderColor: isDark
                        ? 'rgba(16, 185, 129, 0.35)'
                        : '#a7f3d0',
                    },
                  ]}
                >
                  <Feather name="check-circle" size={32} color="#10b981" />
                </View>
                <Text
                  style={[
                    styles.successTitle,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  Payroll Calculated Successfully
                </Text>
                <Text
                  style={[
                    styles.successSub,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                >
                  {result.count} payslip(s) generated for {MONTH_NAMES[month - 1]}{' '}
                  {year}.
                </Text>
                <View
                  style={[
                    styles.draftBadge,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                >
                  <Feather name="shield" size={13} color={Brand.orange} />
                  <Text
                    style={[
                      styles.draftBadgeText,
                      { color: isDark ? '#d4d4d4' : '#334155' },
                    ]}
                  >
                    Initial status: DRAFT
                  </Text>
                </View>
              </View>
            ) : (
              <>
                {/* Year Selection */}
                <Text
                  style={[
                    styles.sectionLabel,
                    { color: isDark ? '#8c8c8c' : '#64748b' },
                  ]}
                >
                  SELECT YEAR
                </Text>
                <View style={styles.yearRow}>
                  {yearOptions.map((y) => {
                    const active = year === y;
                    return (
                      <TouchableOpacity
                        key={y}
                        style={[
                          styles.yearChip,
                          {
                            backgroundColor: active
                              ? Brand.orange
                              : isDark
                              ? '#1a1a1a'
                              : '#f8fafc',
                            borderColor: active
                              ? Brand.orange
                              : isDark
                              ? '#262626'
                              : '#e2e8f0',
                          },
                        ]}
                        onPress={() => setYear(y)}
                      >
                        <Text
                          style={[
                            styles.yearChipText,
                            {
                              color: active
                                ? '#ffffff'
                                : isDark
                                ? '#e5e5e5'
                                : '#0f172a',
                            },
                          ]}
                        >
                          {y}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {/* Month Selection */}
                <Text
                  style={[
                    styles.sectionLabel,
                    { color: isDark ? '#8c8c8c' : '#64748b', marginTop: 14 },
                  ]}
                >
                  SELECT MONTH
                </Text>
                <View style={styles.monthGrid}>
                  {MONTH_SHORT.map((mLabel, idx) => {
                    const mVal = idx + 1;
                    const active = month === mVal;
                    return (
                      <TouchableOpacity
                        key={mLabel}
                        style={[
                          styles.monthPill,
                          {
                            backgroundColor: active
                              ? Brand.orange
                              : isDark
                              ? '#1a1a1a'
                              : '#f8fafc',
                            borderColor: active
                              ? Brand.orange
                              : isDark
                              ? '#262626'
                              : '#e2e8f0',
                          },
                        ]}
                        onPress={() => setMonth(mVal)}
                      >
                        <Text
                          style={[
                            styles.monthPillText,
                            {
                              color: active
                                ? '#ffffff'
                                : isDark
                                ? '#e5e5e5'
                                : '#0f172a',
                            },
                          ]}
                        >
                          {mLabel}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {/* Calculation Target Scope Multi-select */}
                <Text
                  style={[
                    styles.sectionLabel,
                    { color: isDark ? '#8c8c8c' : '#64748b', marginTop: 16 },
                  ]}
                >
                  CALCULATION TARGET SCOPE
                </Text>
                <TouchableOpacity
                  style={[
                    styles.scopeSelector,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                  onPress={() => {
                    setEmpSearch('');
                    setIsScopeExpanded(true);
                  }}
                  disabled={fetchingEmployees || employees.length === 0}
                  activeOpacity={0.75}
                >
                  <Feather name="users" size={15} color={Brand.orange} />
                  <Text
                    style={[
                      styles.scopeSelectorText,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                    numberOfLines={1}
                  >
                    {fetchingEmployees
                      ? 'Loading eligible employees...'
                      : employees.length === 0
                      ? 'No configured employees found'
                      : isAllSelected
                      ? `All Eligible Employees (${employees.length})`
                      : `${selectedIds.length} Employee(s) Selected`}
                  </Text>
                  <Feather
                    name="chevron-right"
                    size={16}
                    color={isDark ? '#8c8c8c' : '#64748b'}
                  />
                </TouchableOpacity>

                {/* Custom Date Range Toggle */}
                <View
                  style={[
                    styles.toggleCard,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                >
                  <View style={{ flex: 1, paddingRight: 10 }}>
                    <Text
                      style={[
                        styles.toggleTitle,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                    >
                      Run for specific dates
                    </Text>
                    <Text
                      style={[
                        styles.toggleSub,
                        { color: isDark ? '#8c8c8c' : '#64748b' },
                      ]}
                    >
                      Mid-month joiners / Full & Final (F&F) prorating
                    </Text>
                  </View>
                  <Switch
                    value={useCustomDates}
                    onValueChange={setUseCustomDates}
                    trackColor={{
                      false: isDark ? '#333333' : '#cbd5e1',
                      true: Brand.orange,
                    }}
                    thumbColor="#ffffff"
                  />
                </View>

                {useCustomDates ? (
                  <View
                    style={[
                      styles.customDaysBox,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                        borderColor: isDark ? '#262626' : '#e2e8f0',
                      },
                    ]}
                  >
                    <View style={styles.dayInputsRow}>
                      <View style={styles.dayInputCol}>
                        <Text
                          style={[
                            styles.dayLabel,
                            { color: isDark ? '#8c8c8c' : '#64748b' },
                          ]}
                        >
                          START DAY (1-{maxDaysInSelectedMonth})
                        </Text>
                        <TextInput
                          style={[
                            styles.dayInput,
                            {
                              backgroundColor: isDark ? '#141414' : '#ffffff',
                              borderColor: isDark ? '#262626' : '#e2e8f0',
                              color: isDark ? '#ffffff' : '#0f172a',
                            },
                          ]}
                          keyboardType="number-pad"
                          value={startDay}
                          onChangeText={setStartDay}
                          placeholder="e.g. 1"
                          placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                          onFocus={() => {
                            setTimeout(() => {
                              scrollViewRef.current?.scrollToEnd({ animated: true });
                            }, 120);
                          }}
                        />
                      </View>

                      <View style={styles.dayInputCol}>
                        <Text
                          style={[
                            styles.dayLabel,
                            { color: isDark ? '#8c8c8c' : '#64748b' },
                          ]}
                        >
                          END DAY (1-{maxDaysInSelectedMonth})
                        </Text>
                        <TextInput
                          style={[
                            styles.dayInput,
                            {
                              backgroundColor: isDark ? '#141414' : '#ffffff',
                              borderColor: isDark ? '#262626' : '#e2e8f0',
                              color: isDark ? '#ffffff' : '#0f172a',
                            },
                          ]}
                          keyboardType="number-pad"
                          value={endDay}
                          onChangeText={setEndDay}
                          placeholder={`e.g. ${maxDaysInSelectedMonth}`}
                          placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                          onFocus={() => {
                            setTimeout(() => {
                              scrollViewRef.current?.scrollToEnd({ animated: true });
                            }, 120);
                          }}
                        />
                      </View>
                    </View>

                    <View style={styles.prorationHint}>
                      <Feather
                        name="clock"
                        size={12}
                        color={Brand.orange}
                        style={{ marginTop: 1 }}
                      />
                      <Text
                        style={[
                          styles.prorationHintText,
                          { color: isDark ? '#a3a3a3' : '#64748b' },
                        ]}
                      >
                        Salary will be precisely prorated from day{' '}
                        <Text style={{ fontWeight: '800' }}>{startDay || 'X'}</Text>{' '}
                        to <Text style={{ fontWeight: '800' }}>{endDay || 'Y'}</Text>{' '}
                        of {MONTH_NAMES[month - 1]} {year}.
                      </Text>
                    </View>
                  </View>
                ) : null}

                {/* Submit CTA */}
                <TouchableOpacity
                  style={[
                    styles.submitBtn,
                    {
                      backgroundColor: Brand.orange,
                      opacity:
                        loading ||
                        selectedIds.length === 0 ||
                        fetchingEmployees ||
                        (useCustomDates && (!startDay || !endDay))
                          ? 0.55
                          : 1,
                    },
                  ]}
                  onPress={handleRun}
                  disabled={
                    loading ||
                    selectedIds.length === 0 ||
                    fetchingEmployees ||
                    (useCustomDates && (!startDay || !endDay))
                  }
                  activeOpacity={0.85}
                >
                  {loading ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <>
                      <Feather
                        name="play"
                        size={15}
                        color="#ffffff"
                        style={{ marginRight: 6 }}
                      />
                      <Text style={styles.submitBtnText}>Calculate Salary</Text>
                    </>
                  )}
                </TouchableOpacity>
              </>
            )}

            <View style={{ height: 34 }} />
          </ScrollView>

          {/* In-modal Searchable Employee List Overlay (matching Work Memos) */}
          {isScopeExpanded && !fetchingEmployees && employees.length > 0 ? (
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
                  onPress={() => setIsScopeExpanded(false)}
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
                  Select Employees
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
                    value={empSearch}
                    onChangeText={setEmpSearch}
                    placeholder="Filter employee..."
                    placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                    style={[
                      styles.pickerSearchInput,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  />
                  {empSearch ? (
                    <TouchableOpacity onPress={() => setEmpSearch('')}>
                      <Feather
                        name="x"
                        size={15}
                        color={isDark ? '#737373' : '#64748b'}
                      />
                    </TouchableOpacity>
                  ) : null}
                </View>
              </View>

              <TouchableOpacity
                style={[
                  styles.pickerOptionRow,
                  {
                    borderBottomColor: isDark ? '#262626' : '#e2e8f0',
                    backgroundColor: isDark ? '#141414' : '#f8fafc',
                  },
                ]}
                onPress={handleToggleAll}
              >
                <View
                  style={[
                    styles.checkbox,
                    {
                      borderColor: isAllSelected
                        ? Brand.orange
                        : isDark
                        ? '#525252'
                        : '#cbd5e1',
                      backgroundColor: isAllSelected
                        ? Brand.orange
                        : 'transparent',
                    },
                  ]}
                >
                  {isAllSelected ? (
                    <Feather name="check" size={11} color="#ffffff" />
                  ) : null}
                </View>
                <Text
                  style={[
                    styles.pickerOptionLabel,
                    {
                      fontWeight: '800',
                      color: isDark ? '#ffffff' : '#0f172a',
                    },
                  ]}
                >
                  {isAllSelected ? 'Deselect All' : 'Select All'} ({employees.length})
                </Text>
              </TouchableOpacity>

              <FlatList
                data={filteredEmployees}
                keyExtractor={(item) => item.id}
                keyboardShouldPersistTaps="handled"
                renderItem={({ item: emp }) => {
                  const checked = selectedIds.includes(emp.id);
                  return (
                    <TouchableOpacity
                      style={[
                        styles.pickerOptionRow,
                        { borderBottomColor: isDark ? '#1f1f1f' : '#f1f5f9' },
                      ]}
                      onPress={() => handleToggleEmployee(emp.id)}
                    >
                      <View
                        style={[
                          styles.checkbox,
                          {
                            borderColor: checked
                              ? Brand.orange
                              : isDark
                              ? '#525252'
                              : '#cbd5e1',
                            backgroundColor: checked
                              ? Brand.orange
                              : 'transparent',
                          },
                        ]}
                      >
                        {checked ? (
                          <Feather name="check" size={11} color="#ffffff" />
                        ) : null}
                      </View>
                      <View style={styles.pickerOptionCol}>
                        <Text
                          style={[
                            styles.pickerOptionLabel,
                            { color: isDark ? '#f5f5f5' : '#0f172a' },
                          ]}
                        >
                          {emp.firstName} {emp.lastName}
                        </Text>
                        <Text
                          style={[
                            styles.pickerOptionSub,
                            { color: isDark ? '#a3a3a3' : '#64748b' },
                          ]}
                        >
                          ID: {emp.id.slice(-6).toUpperCase()}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  );
                }}
                ListEmptyComponent={
                  <View style={styles.pickerEmpty}>
                    <Text
                      style={[
                        styles.pickerEmptyText,
                        { color: isDark ? '#737373' : '#64748b' },
                      ]}
                    >
                      No employees found.
                    </Text>
                  </View>
                }
              />

              <View
                style={[
                  styles.pickerFooter,
                  {
                    backgroundColor: isDark ? '#0f0f0f' : '#ffffff',
                    borderTopColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <TouchableOpacity
                  style={styles.pickerDoneBtn}
                  onPress={() => setIsScopeExpanded(false)}
                >
                  <Text style={styles.pickerDoneBtnText}>
                    Done ({selectedIds.length} Selected)
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : null}
        </Animated.View>
      </AdaptiveKeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'flex-end',
  },
  dismissOverlay: {
    flex: 1,
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
    overflow: 'hidden',
    paddingBottom: Platform.OS === 'ios' ? 24 : 12,
  },
  grabberWrapper: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  grabber: {
    width: 36,
    height: 4,
    borderRadius: 2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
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
  scrollBody: {
    paddingHorizontal: 20,
    paddingTop: 14,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 14,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
  },
  successBox: {
    alignItems: 'center',
    paddingVertical: 28,
  },
  successIconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  successTitle: {
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 6,
  },
  successSub: {
    fontSize: 13,
    marginBottom: 14,
  },
  draftBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  draftBadgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  sectionLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.6,
    marginBottom: 8,
  },
  yearRow: {
    flexDirection: 'row',
    gap: 8,
  },
  yearChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  yearChipText: {
    fontSize: 13,
    fontWeight: '800',
  },
  monthGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  monthPill: {
    width: '23%',
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  monthPillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  scopeSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  scopeSelectorText: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '700',
  },
  scopeDropdown: {
    marginTop: 8,
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
  },
  scopeSearchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  scopeSearchInput: {
    flex: 1,
    fontSize: 12.5,
    paddingVertical: 2,
  },
  empCheckRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 5,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  empNameText: {
    fontSize: 13,
    fontWeight: '600',
  },
  empIdSub: {
    fontSize: 10,
    fontWeight: '600',
    marginTop: 1,
  },
  toggleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 16,
    padding: 13,
    borderRadius: 14,
    borderWidth: 1,
  },
  toggleTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  toggleSub: {
    fontSize: 11,
    marginTop: 2,
  },
  customDaysBox: {
    marginTop: 10,
    padding: 13,
    borderRadius: 14,
    borderWidth: 1,
  },
  dayInputsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  dayInputCol: {
    flex: 1,
  },
  dayLabel: {
    fontSize: 9.5,
    fontWeight: '800',
    marginBottom: 6,
  },
  dayInput: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    fontWeight: '700',
  },
  prorationHint: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    marginTop: 10,
  },
  prorationHintText: {
    flex: 1,
    fontSize: 11,
    lineHeight: 16,
  },
  submitBtn: {
    marginTop: 20,
    height: 48,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '800',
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
    gap: 12,
    paddingHorizontal: 18,
    paddingVertical: 13,
    borderBottomWidth: 1,
  },
  pickerOptionCol: {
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
  pickerFooter: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
  },
  pickerDoneBtn: {
    height: 44,
    borderRadius: 12,
    backgroundColor: Brand.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerDoneBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#ffffff',
  },
});

