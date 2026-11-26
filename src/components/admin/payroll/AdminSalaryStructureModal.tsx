// Breadcrumb: bas_mobile/src/components/admin/payroll/AdminSalaryStructureModal.tsx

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
  Alert,
  Platform,
  Animated,
  KeyboardAvoidingView,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import {
  SalaryComponent,
  SalaryMaster,
  SelectableEmployee,
  MONTH_NAMES,
  adminPayrollService,
} from './adminPayrollService';

export interface AdminSalaryStructureModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess: () => void;
  initialData?: SalaryMaster | null;
  apiUrl: string;
  token: string | null;
}

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

export const AdminSalaryStructureModal: React.FC<AdminSalaryStructureModalProps> = ({
  visible,
  onClose,
  onSuccess,
  initialData,
  apiUrl,
  token,
}) => {
  const { isDark } = useTheme();

  const [employees, setEmployees] = useState<SelectableEmployee[]>([]);
  const [allComponents, setAllComponents] = useState<SalaryComponent[]>([]);
  const [loadingInit, setLoadingInit] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [selectedEmpId, setSelectedEmpId] = useState('');
  const [ctcText, setCtcText] = useState('');
  const [effectiveDate, setEffectiveDate] = useState<Date>(new Date());
  const [activeComponentIds, setActiveComponentIds] = useState<string[]>([]);
  const [breakdown, setBreakdown] = useState<Record<string, string>>({});

  const [showEmployeePicker, setShowEmployeePicker] = useState(false);
  const [empSearch, setEmpSearch] = useState('');
  const [showComponentPicker, setShowComponentPicker] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [calYear, setCalYear] = useState(new Date().getFullYear());
  const [calMonth, setCalMonth] = useState(new Date().getMonth());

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
    if (!visible || !apiUrl || !token) return;

    setErrorMsg('');
    setShowEmployeePicker(false);
    setShowComponentPicker(false);
    setShowDatePicker(false);
    setEmpSearch('');
    setLoadingInit(true);

    Promise.all([
      adminPayrollService.getSelectableEmployees(apiUrl, token),
      adminPayrollService.getComponents(apiUrl, token),
    ])
      .then(([empList, comps]) => {
        setEmployees(empList);
        setAllComponents(comps);

        if (initialData) {
          setSelectedEmpId(initialData.employeeId || '');
          setCtcText(initialData.ctc ? String(initialData.ctc) : '');
          const eff = initialData.effectiveFrom
            ? new Date(initialData.effectiveFrom)
            : new Date();
          const safeEff = isNaN(eff.getTime()) ? new Date() : eff;
          setEffectiveDate(safeEff);
          setCalYear(safeEff.getFullYear());
          setCalMonth(safeEff.getMonth());

          const nextBreakdown: Record<string, string> = {};
          const nextIds: string[] = [];
          (initialData.details || []).forEach((d) => {
            if (d.component?.id) {
              nextIds.push(d.component.id);
              nextBreakdown[d.component.id] = String(d.amount ?? 0);
            }
          });
          setActiveComponentIds(nextIds);
          setBreakdown(nextBreakdown);
        } else {
          const now = new Date();
          setSelectedEmpId('');
          setCtcText('');
          setEffectiveDate(now);
          setCalYear(now.getFullYear());
          setCalMonth(now.getMonth());
          setBreakdown({});
          const basicComp = comps.find((c) =>
            c.name.toLowerCase().includes('basic')
          );
          setActiveComponentIds(basicComp ? [basicComp.id] : []);
        }
      })
      .catch(() => {
        setErrorMsg('Failed to load employee & salary component data.');
      })
      .finally(() => setLoadingInit(false));
  }, [visible, initialData, apiUrl, token]);

  const selectedEmployee = useMemo(() => {
    return employees.find((e) => e.employeeId === selectedEmpId) || null;
  }, [employees, selectedEmpId]);

  const filteredEmployees = useMemo(() => {
    const q = empSearch.trim().toLowerCase();
    if (!q) return employees;
    return employees.filter(
      (e) =>
        e.fullName.toLowerCase().includes(q) ||
        (e.username && e.username.toLowerCase().includes(q)) ||
        e.badge.toLowerCase().includes(q)
    );
  }, [employees, empSearch]);

  const availableComponents = useMemo(() => {
    return allComponents.filter((c) => !activeComponentIds.includes(c.id));
  }, [allComponents, activeComponentIds]);

  const ctcNum = Number(ctcText) || 0;
  const monthlyCtc = ctcNum > 0 ? ctcNum / 12 : 0;

  const totalMonthlyBreakdown = useMemo(() => {
    return activeComponentIds.reduce(
      (acc, id) => acc + (Number(breakdown[id]) || 0),
      0
    );
  }, [activeComponentIds, breakdown]);

  const variance = monthlyCtc - totalMonthlyBreakdown;
  const isBalanced = ctcNum > 0 && Math.abs(variance) < 1;

  const handleAddComponent = (compId: string) => {
    if (!compId || activeComponentIds.includes(compId)) return;
    setActiveComponentIds((prev) => [...prev, compId]);
    const comp = allComponents.find((c) => c.id === compId);
    if (comp?.calculationType === 'FIXED' && comp.fixedAmount != null) {
      setBreakdown((prev) => ({ ...prev, [compId]: String(comp.fixedAmount) }));
    }
    setShowComponentPicker(false);
  };

  const handleRemoveComponent = (idToRemove: string) => {
    const comp = allComponents.find((c) => c.id === idToRemove);
    if (comp?.isSystem) {
      setErrorMsg('System components cannot be removed.');
      return;
    }
    setActiveComponentIds((prev) => prev.filter((id) => id !== idToRemove));
    setBreakdown((prev) => {
      const next = { ...prev };
      delete next[idToRemove];
      return next;
    });
  };

  const handleSave = async () => {
    if (!apiUrl || !token) return;
    setErrorMsg('');

    if (!selectedEmpId) {
      setErrorMsg('Please select an employee.');
      return;
    }
    if (!ctcNum || ctcNum <= 0) {
      setErrorMsg('Please enter Annual CTC.');
      return;
    }
    if (!isBalanced) {
      setErrorMsg('Cannot save: Unallocated Balance must be 0.');
      return;
    }

    const details = activeComponentIds
      .map((id) => ({
        componentId: id,
        amount: Number(breakdown[id]) || 0,
      }))
      .filter((d) => d.amount > 0);

    const offset = effectiveDate.getTimezoneOffset();
    const localDate = new Date(effectiveDate.getTime() - offset * 60 * 1000);
    const formattedDate = localDate.toISOString().split('T')[0];

    setSaving(true);
    try {
      await adminPayrollService.createSalaryMaster(apiUrl, token, {
        employeeId: selectedEmpId,
        ctc: ctcNum,
        effectiveFrom: formattedDate,
        details,
      });
      onSuccess();
      closeWithAnimation();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to save salary structure.');
    } finally {
      setSaving(false);
    }
  };

  const calendarDays = useMemo(() => {
    const count = new Date(calYear, calMonth + 1, 0).getDate();
    const firstDay = new Date(calYear, calMonth, 1).getDay();
    const arr: (number | null)[] = [];
    for (let i = 0; i < firstDay; i++) arr.push(null);
    for (let d = 1; d <= count; d++) arr.push(d);
    return arr;
  }, [calYear, calMonth]);

  const effectiveFormatted = effectiveDate.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={closeWithAnimation}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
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
          {...panResponder.panHandlers}
        >
          <View style={styles.grabberWrapper}>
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
                {initialData ? 'Revise Structure' : 'Define Structure'}
              </Text>
              <Text
                style={[
                  styles.headerSub,
                  { color: isDark ? '#8c8c8c' : '#64748b' },
                ]}
              >
                Configure Annual CTC & Monthly Components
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
            style={styles.scrollBody}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
          >
            {errorMsg ? (
              <View
                style={[
                  styles.errorBox,
                  {
                    backgroundColor: isDark ? 'rgba(239, 68, 68, 0.12)' : '#fef2f2',
                    borderColor: isDark ? 'rgba(239, 68, 68, 0.3)' : '#fecaca',
                  },
                ]}
              >
                <Feather name="alert-triangle" size={15} color="#ef4444" />
                <Text
                  style={[
                    styles.errorText,
                    { color: isDark ? '#fca5a5' : '#b91c1c' },
                  ]}
                >
                  {errorMsg}
                </Text>
              </View>
            ) : null}

            {loadingInit ? (
              <ActivityIndicator
                size="large"
                color={Brand.orange}
                style={{ paddingVertical: 40 }}
              />
            ) : (
              <>
                {/* Employee Selector */}
                <Text
                  style={[
                    styles.fieldLabel,
                    { color: isDark ? '#8c8c8c' : '#64748b' },
                  ]}
                >
                  SELECT EMPLOYEE *
                </Text>
                <TouchableOpacity
                  style={[
                    styles.selectorField,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                  onPress={() => setShowEmployeePicker(true)}
                  activeOpacity={0.75}
                >
                  <Feather name="user" size={16} color={Brand.orange} />
                  <View style={{ flex: 1 }}>
                    {selectedEmployee ? (
                      <>
                        <Text
                          style={[
                            styles.selectorPrimary,
                            { color: isDark ? '#ffffff' : '#0f172a' },
                          ]}
                        >
                          {selectedEmployee.fullName}
                        </Text>
                        <Text
                          style={[
                            styles.selectorSub,
                            { color: isDark ? '#8c8c8c' : '#64748b' },
                          ]}
                        >
                          {selectedEmployee.designation || 'Employee'} • ID:{' '}
                          {selectedEmployee.badge}
                        </Text>
                      </>
                    ) : initialData?.employee ? (
                      <Text
                        style={[
                          styles.selectorPrimary,
                          { color: isDark ? '#ffffff' : '#0f172a' },
                        ]}
                      >
                        {initialData.employee.firstName}{' '}
                        {initialData.employee.lastName}
                      </Text>
                    ) : (
                      <Text
                        style={[
                          styles.selectorPlaceholder,
                          { color: isDark ? '#666666' : '#94a3b8' },
                        ]}
                      >
                        Search & choose employee...
                      </Text>
                    )}
                  </View>
                  <Feather
                    name="chevron-down"
                    size={16}
                    color={isDark ? '#8c8c8c' : '#64748b'}
                  />
                </TouchableOpacity>

                {/* Annual CTC & Effective Date */}
                <View style={styles.twoColRow}>
                  <View style={styles.colHalf}>
                    <Text
                      style={[
                        styles.fieldLabel,
                        { color: isDark ? '#8c8c8c' : '#64748b' },
                      ]}
                    >
                      ANNUAL CTC (₹) *
                    </Text>
                    <View
                      style={[
                        styles.inputWrap,
                        {
                          backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                          borderColor: isDark ? '#262626' : '#e2e8f0',
                        },
                      ]}
                    >
                      <Text style={styles.rupeeSign}>₹</Text>
                      <TextInput
                        style={[
                          styles.textInput,
                          { color: isDark ? '#ffffff' : '#0f172a' },
                        ]}
                        keyboardType="numeric"
                        placeholder="0"
                        placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                        value={ctcText}
                        onChangeText={setCtcText}
                      />
                    </View>
                  </View>

                  <View style={styles.colHalf}>
                    <Text
                      style={[
                        styles.fieldLabel,
                        { color: isDark ? '#8c8c8c' : '#64748b' },
                      ]}
                    >
                      EFFECTIVE DATE *
                    </Text>
                    <TouchableOpacity
                      style={[
                        styles.inputWrap,
                        {
                          backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                          borderColor: isDark ? '#262626' : '#e2e8f0',
                        },
                      ]}
                      onPress={() => setShowDatePicker(true)}
                    >
                      <Feather
                        name="calendar"
                        size={14}
                        color={Brand.orange}
                        style={{ marginRight: 6 }}
                      />
                      <Text
                        style={[
                          styles.dateValueText,
                          { color: isDark ? '#ffffff' : '#0f172a' },
                        ]}
                        numberOfLines={1}
                      >
                        {effectiveFormatted}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Monthly Components Breakdown */}
                {ctcNum > 0 ? (
                  <View style={styles.componentsSection}>
                    <View style={styles.componentsHeader}>
                      <Text
                        style={[
                          styles.fieldLabel,
                          { color: isDark ? '#ffffff' : '#0f172a', marginBottom: 0 },
                        ]}
                      >
                        MONTHLY COMPONENTS
                      </Text>
                      <View
                        style={[
                          styles.targetPill,
                          { backgroundColor: isDark ? '#1f1f1f' : '#f1f5f9' },
                        ]}
                      >
                        <Text
                          style={[
                            styles.targetPillText,
                            { color: isDark ? '#a3a3a3' : '#475569' },
                          ]}
                        >
                          Target: {adminPayrollService.formatInr(monthlyCtc)}
                        </Text>
                      </View>
                    </View>

                    <TouchableOpacity
                      style={[
                        styles.addCompBtn,
                        {
                          backgroundColor: isDark ? '#1a1a1a' : '#fff7ed',
                          borderColor: isDark
                            ? 'rgba(249, 115, 22, 0.35)'
                            : '#fed7aa',
                        },
                      ]}
                      onPress={() => setShowComponentPicker(true)}
                      disabled={availableComponents.length === 0}
                    >
                      <Feather name="plus-circle" size={14} color={Brand.orange} />
                      <Text style={styles.addCompBtnText}>
                        {availableComponents.length > 0
                          ? `Add Salary Component (${availableComponents.length} available)`
                          : 'All components added'}
                      </Text>
                    </TouchableOpacity>

                    {activeComponentIds.map((id) => {
                      const comp = allComponents.find((c) => c.id === id);
                      if (!comp) return null;
                      const locked = !!comp.isSystem;
                      const isEarning = comp.type === 'EARNING';

                      return (
                        <View
                          key={id}
                          style={[
                            styles.compRowCard,
                            {
                              backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                              borderColor: isDark ? '#262626' : '#e2e8f0',
                            },
                          ]}
                        >
                          <View
                            style={[
                              styles.typeStripe,
                              { backgroundColor: isEarning ? '#10b981' : '#ef4444' },
                            ]}
                          />
                          <View style={{ flex: 1, marginRight: 8 }}>
                            <View style={styles.compNameRow}>
                              <Text
                                style={[
                                  styles.compName,
                                  { color: isDark ? '#ffffff' : '#0f172a' },
                                ]}
                                numberOfLines={1}
                              >
                                {comp.name}
                              </Text>
                              {locked ? (
                                <View
                                  style={[
                                    styles.sysTag,
                                    {
                                      backgroundColor: isDark
                                        ? 'rgba(245, 158, 11, 0.14)'
                                        : '#fffbeb',
                                    },
                                  ]}
                                >
                                  <Text style={styles.sysTagText}>SYSTEM</Text>
                                </View>
                              ) : null}
                            </View>
                            <Text
                              style={[
                                styles.compTypeLabel,
                                { color: isEarning ? '#10b981' : '#ef4444' },
                              ]}
                            >
                              {comp.type}
                            </Text>
                          </View>

                          <View
                            style={[
                              styles.compAmtWrap,
                              {
                                backgroundColor: isDark ? '#141414' : '#ffffff',
                                borderColor: isDark ? '#262626' : '#cbd5e1',
                              },
                            ]}
                          >
                            <Text style={styles.compRupee}>₹</Text>
                            <TextInput
                              style={[
                                styles.compAmtInput,
                                { color: isDark ? '#ffffff' : '#0f172a' },
                              ]}
                              keyboardType="numeric"
                              placeholder="0"
                              placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                              value={breakdown[id] || ''}
                              onChangeText={(val) =>
                                setBreakdown((prev) => ({ ...prev, [id]: val }))
                              }
                            />
                          </View>

                          <TouchableOpacity
                            style={styles.removeBtn}
                            onPress={() => handleRemoveComponent(id)}
                            disabled={locked}
                          >
                            <Feather
                              name="trash-2"
                              size={15}
                              color={
                                locked
                                  ? isDark
                                    ? '#333333'
                                    : '#cbd5e1'
                                  : '#ef4444'
                              }
                            />
                          </TouchableOpacity>
                        </View>
                      );
                    })}

                    {/* Balance Indicator */}
                    <View
                      style={[
                        styles.balanceBanner,
                        {
                          backgroundColor: isBalanced
                            ? isDark
                              ? 'rgba(16, 185, 129, 0.12)'
                              : '#ecfdf5'
                            : isDark
                            ? 'rgba(245, 158, 11, 0.12)'
                            : '#fffbeb',
                          borderColor: isBalanced
                            ? isDark
                              ? 'rgba(16, 185, 129, 0.3)'
                              : '#a7f3d0'
                            : isDark
                            ? 'rgba(245, 158, 11, 0.3)'
                            : '#fde68a',
                        },
                      ]}
                    >
                      <View style={styles.balanceLeft}>
                        <Feather
                          name={isBalanced ? 'check-circle' : 'alert-circle'}
                          size={15}
                          color={isBalanced ? '#10b981' : '#f59e0b'}
                        />
                        <Text
                          style={[
                            styles.balanceLabel,
                            { color: isBalanced ? '#10b981' : '#d97706' },
                          ]}
                        >
                          {isBalanced
                            ? 'Structure Balanced'
                            : 'Unallocated Balance'}
                        </Text>
                      </View>
                      <Text
                        style={[
                          styles.balanceAmt,
                          { color: isBalanced ? '#10b981' : '#d97706' },
                        ]}
                      >
                        {isBalanced
                          ? '✓'
                          : adminPayrollService.formatInr(variance)}
                      </Text>
                    </View>
                  </View>
                ) : (
                  <View
                    style={[
                      styles.enterCtcPlaceholder,
                      {
                        borderColor: isDark ? '#262626' : '#cbd5e1',
                        backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      },
                    ]}
                  >
                    <Feather
                      name="pie-chart"
                      size={24}
                      color={isDark ? '#525252' : '#94a3b8'}
                    />
                    <Text
                      style={[
                        styles.enterCtcText,
                        { color: isDark ? '#8c8c8c' : '#64748b' },
                      ]}
                    >
                      Enter Annual CTC above to allocate monthly salary components
                    </Text>
                  </View>
                )}

                <TouchableOpacity
                  style={[
                    styles.saveBtn,
                    {
                      backgroundColor: Brand.orange,
                      opacity:
                        saving || !selectedEmpId || !ctcNum || !isBalanced
                          ? 0.5
                          : 1,
                    },
                  ]}
                  onPress={handleSave}
                  disabled={saving || !selectedEmpId || !ctcNum || !isBalanced}
                  activeOpacity={0.85}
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
                      <Text style={styles.saveBtnText}>Save Structure</Text>
                    </>
                  )}
                </TouchableOpacity>
              </>
            )}

            <View style={{ height: 34 }} />
          </ScrollView>

          {/* Employee Picker Sub-Modal */}
          <Modal
            visible={showEmployeePicker}
            transparent
            animationType="fade"
            onRequestClose={() => setShowEmployeePicker(false)}
          >
            <View style={styles.subBackdrop}>
              <View
                style={[
                  styles.subCard,
                  {
                    backgroundColor: isDark ? '#141414' : '#ffffff',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <View style={styles.subHeader}>
                  <Text
                    style={[
                      styles.subTitle,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    Select Employee
                  </Text>
                  <TouchableOpacity onPress={() => setShowEmployeePicker(false)}>
                    <Feather
                      name="x"
                      size={18}
                      color={isDark ? '#a3a3a3' : '#64748b'}
                    />
                  </TouchableOpacity>
                </View>

                <View
                  style={[
                    styles.subSearchBar,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                >
                  <Feather
                    name="search"
                    size={14}
                    color={isDark ? '#737373' : '#94a3b8'}
                  />
                  <TextInput
                    style={[
                      styles.subSearchInput,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                    placeholder="Type name, @username, ID..."
                    placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
                    value={empSearch}
                    onChangeText={setEmpSearch}
                    autoFocus
                  />
                </View>

                <ScrollView style={{ maxHeight: 340 }}>
                  {filteredEmployees.map((emp) => {
                    const isSel = emp.employeeId === selectedEmpId;
                    return (
                      <TouchableOpacity
                        key={emp.employeeId}
                        style={[
                          styles.subItemRow,
                          {
                            backgroundColor: isSel
                              ? isDark
                                ? 'rgba(249,115,22,0.12)'
                                : '#fff7ed'
                              : 'transparent',
                            borderBottomColor: isDark ? '#262626' : '#f1f5f9',
                          },
                        ]}
                        onPress={() => {
                          setSelectedEmpId(emp.employeeId);
                          setShowEmployeePicker(false);
                        }}
                      >
                        <View style={{ flex: 1 }}>
                          <Text
                            style={[
                              styles.subItemName,
                              {
                                color: isSel
                                  ? Brand.orange
                                  : isDark
                                  ? '#ffffff'
                                  : '#0f172a',
                              },
                            ]}
                          >
                            {emp.fullName}
                          </Text>
                          <Text
                            style={[
                              styles.subItemMeta,
                              { color: isDark ? '#8c8c8c' : '#64748b' },
                            ]}
                          >
                            {emp.username ? `@${emp.username} • ` : ''}
                            {emp.designation} • {emp.badge}
                          </Text>
                        </View>
                        {isSel ? (
                          <Feather name="check" size={16} color={Brand.orange} />
                        ) : null}
                      </TouchableOpacity>
                    );
                  })}
                  {filteredEmployees.length === 0 ? (
                    <Text
                      style={[
                        styles.subEmptyText,
                        { color: isDark ? '#737373' : '#94a3b8' },
                      ]}
                    >
                      No employees found
                    </Text>
                  ) : null}
                </ScrollView>
              </View>
            </View>
          </Modal>

          {/* Add Component Picker Sub-Modal */}
          <Modal
            visible={showComponentPicker}
            transparent
            animationType="fade"
            onRequestClose={() => setShowComponentPicker(false)}
          >
            <View style={styles.subBackdrop}>
              <View
                style={[
                  styles.subCard,
                  {
                    backgroundColor: isDark ? '#141414' : '#ffffff',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <View style={styles.subHeader}>
                  <Text
                    style={[
                      styles.subTitle,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    Add Salary Component
                  </Text>
                  <TouchableOpacity onPress={() => setShowComponentPicker(false)}>
                    <Feather
                      name="x"
                      size={18}
                      color={isDark ? '#a3a3a3' : '#64748b'}
                    />
                  </TouchableOpacity>
                </View>

                <ScrollView style={{ maxHeight: 340 }}>
                  {availableComponents.map((comp) => {
                    const isEarning = comp.type === 'EARNING';
                    return (
                      <TouchableOpacity
                        key={comp.id}
                        style={[
                          styles.subItemRow,
                          { borderBottomColor: isDark ? '#262626' : '#f1f5f9' },
                        ]}
                        onPress={() => handleAddComponent(comp.id)}
                      >
                        <View
                          style={[
                            styles.dotIndicator,
                            {
                              backgroundColor: isEarning
                                ? '#10b981'
                                : '#ef4444',
                            },
                          ]}
                        />
                        <Text
                          style={[
                            styles.subItemName,
                            { color: isDark ? '#ffffff' : '#0f172a', flex: 1 },
                          ]}
                        >
                          {comp.name}
                        </Text>
                        <View
                          style={[
                            styles.compPill,
                            {
                              backgroundColor: isEarning
                                ? 'rgba(16,185,129,0.14)'
                                : 'rgba(239,68,68,0.14)',
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.compPillText,
                              { color: isEarning ? '#10b981' : '#ef4444' },
                            ]}
                          >
                            {comp.type}
                          </Text>
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                  {availableComponents.length === 0 ? (
                    <Text
                      style={[
                        styles.subEmptyText,
                        { color: isDark ? '#737373' : '#94a3b8' },
                      ]}
                    >
                      No more components available
                    </Text>
                  ) : null}
                </ScrollView>
              </View>
            </View>
          </Modal>

          {/* Effective Date Calendar Picker Sub-Modal */}
          <Modal
            visible={showDatePicker}
            transparent
            animationType="fade"
            onRequestClose={() => setShowDatePicker(false)}
          >
            <View style={styles.subBackdrop}>
              <View
                style={[
                  styles.subCard,
                  {
                    backgroundColor: isDark ? '#141414' : '#ffffff',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <View style={styles.subHeader}>
                  <TouchableOpacity
                    onPress={() => {
                      if (calMonth === 0) {
                        setCalMonth(11);
                        setCalYear((y) => y - 1);
                      } else {
                        setCalMonth((m) => m - 1);
                      }
                    }}
                  >
                    <Feather
                      name="chevron-left"
                      size={20}
                      color={isDark ? '#d4d4d4' : '#334155'}
                    />
                  </TouchableOpacity>
                  <Text
                    style={[
                      styles.subTitle,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    {MONTH_NAMES[calMonth]} {calYear}
                  </Text>
                  <TouchableOpacity
                    onPress={() => {
                      if (calMonth === 11) {
                        setCalMonth(0);
                        setCalYear((y) => y + 1);
                      } else {
                        setCalMonth((m) => m + 1);
                      }
                    }}
                  >
                    <Feather
                      name="chevron-right"
                      size={20}
                      color={isDark ? '#d4d4d4' : '#334155'}
                    />
                  </TouchableOpacity>
                </View>

                <View style={styles.calWeekRow}>
                  {WEEKDAYS.map((w) => (
                    <Text
                      key={w}
                      style={[
                        styles.calWeekDay,
                        { color: isDark ? '#737373' : '#94a3b8' },
                      ]}
                    >
                      {w}
                    </Text>
                  ))}
                </View>

                <View style={styles.calDaysGrid}>
                  {calendarDays.map((dayNum, idx) => {
                    if (!dayNum) {
                      return <View key={`e_${idx}`} style={styles.calCell} />;
                    }
                    const isSelected =
                      effectiveDate.getFullYear() === calYear &&
                      effectiveDate.getMonth() === calMonth &&
                      effectiveDate.getDate() === dayNum;
                    return (
                      <TouchableOpacity
                        key={`d_${dayNum}`}
                        style={[
                          styles.calCell,
                          isSelected && { backgroundColor: Brand.orange },
                        ]}
                        onPress={() => {
                          setEffectiveDate(new Date(calYear, calMonth, dayNum));
                          setShowDatePicker(false);
                        }}
                      >
                        <Text
                          style={[
                            styles.calCellText,
                            {
                              color: isSelected
                                ? '#ffffff'
                                : isDark
                                ? '#e5e5e5'
                                : '#0f172a',
                            },
                          ]}
                        >
                          {dayNum}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <TouchableOpacity
                  style={styles.calCloseBtn}
                  onPress={() => setShowDatePicker(false)}
                >
                  <Text style={styles.calCloseText}>Close</Text>
                </TouchableOpacity>
              </View>
            </View>
          </Modal>
        </Animated.View>
      </KeyboardAvoidingView>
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
    maxHeight: '92%',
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
  fieldLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
    marginBottom: 6,
  },
  selectorField: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 14,
  },
  selectorPrimary: {
    fontSize: 14,
    fontWeight: '700',
  },
  selectorSub: {
    fontSize: 11,
    marginTop: 2,
  },
  selectorPlaceholder: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  twoColRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  colHalf: {
    flex: 1,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
  },
  rupeeSign: {
    fontSize: 14,
    fontWeight: '800',
    color: '#10b981',
    marginRight: 6,
  },
  textInput: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    paddingVertical: 0,
  },
  dateValueText: {
    fontSize: 13,
    fontWeight: '700',
    flex: 1,
  },
  componentsSection: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(148,163,184,0.2)',
    paddingTop: 14,
  },
  componentsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  targetPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  targetPillText: {
    fontSize: 11,
    fontWeight: '800',
  },
  addCompBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 10,
    marginBottom: 10,
  },
  addCompBtnText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: Brand.orange,
  },
  compRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
    marginBottom: 8,
  },
  typeStripe: {
    width: 4,
    height: 30,
    borderRadius: 2,
    marginRight: 10,
  },
  compNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  compName: {
    fontSize: 13,
    fontWeight: '700',
    flexShrink: 1,
  },
  sysTag: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 5,
  },
  sysTagText: {
    fontSize: 8.5,
    fontWeight: '800',
    color: '#d97706',
  },
  compTypeLabel: {
    fontSize: 9.5,
    fontWeight: '800',
    marginTop: 2,
  },
  compAmtWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 9,
    paddingHorizontal: 8,
    width: 96,
    height: 36,
  },
  compRupee: {
    fontSize: 12,
    fontWeight: '700',
    color: '#94a3b8',
    marginRight: 3,
  },
  compAmtInput: {
    flex: 1,
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'right',
    paddingVertical: 0,
  },
  removeBtn: {
    padding: 8,
    marginLeft: 2,
  },
  balanceBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 11,
    marginTop: 6,
  },
  balanceLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  balanceLabel: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  balanceAmt: {
    fontSize: 14,
    fontWeight: '900',
  },
  enterCtcPlaceholder: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 14,
    padding: 24,
    alignItems: 'center',
    gap: 8,
  },
  enterCtcText: {
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  saveBtn: {
    marginTop: 18,
    height: 48,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: {
    color: '#ffffff',
    fontSize: 14.5,
    fontWeight: '800',
  },
  subBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'center',
    padding: 18,
  },
  subCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
  },
  subHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  subTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  subSearchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 40,
    marginBottom: 10,
  },
  subSearchInput: {
    flex: 1,
    fontSize: 13,
    paddingVertical: 0,
  },
  subItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    paddingHorizontal: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderRadius: 8,
  },
  subItemName: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  subItemMeta: {
    fontSize: 11,
    marginTop: 2,
  },
  subEmptyText: {
    textAlign: 'center',
    paddingVertical: 20,
    fontSize: 12.5,
  },
  dotIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 10,
  },
  compPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  compPillText: {
    fontSize: 9.5,
    fontWeight: '800',
  },
  calWeekRow: {
    flexDirection: 'row',
    marginBottom: 6,
  },
  calWeekDay: {
    width: '14.28%',
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '700',
  },
  calDaysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  calCell: {
    width: '14.28%',
    height: 36,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calCellText: {
    fontSize: 13,
    fontWeight: '700',
  },
  calCloseBtn: {
    marginTop: 12,
    alignSelf: 'center',
    paddingHorizontal: 18,
    paddingVertical: 8,
  },
  calCloseText: {
    fontSize: 13,
    fontWeight: '800',
    color: Brand.orange,
  },
});

