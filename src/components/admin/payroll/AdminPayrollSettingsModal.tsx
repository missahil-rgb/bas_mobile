// Breadcrumb: bas_mobile/src/components/admin/payroll/AdminPayrollSettingsModal.tsx

import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Switch,
  ActivityIndicator,
  Alert,
  Platform,
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import {
  PayrollPolicy,
  PayrollCalculationMode,
  HolidayTreatment,
  adminPayrollService,
} from './adminPayrollService';
import { AdaptiveKeyboardAvoidingView } from '../../common';

export interface AdminPayrollSettingsModalProps {
  visible: boolean;
  onClose: () => void;
  onSaved?: () => void;
  apiUrl: string;
  token: string | null;
}

const DEFAULT_POLICY: PayrollPolicy = {
  standardStartTime: '10:00',
  standardEndTime: '18:00',
  lateGracePeriodMin: 15,
  maxLateAllowedPerMonth: 3,
  latePenaltyDayDeduction: 0.5,
  calculateOnCalendarDays: true,
  overtimeThresholdHours: 9,
  weekendDays: '0',
  holidayTreatment: 'PAID_BY_DEFAULT',
  calculationMode: 'WORKING_DAYS',
  lateCalculationMode: 'ATTENDANCE_STATUS',
  standardFixedDivisor: 30,
  fixedModeIgnoreLates: false,
  fixedModeIgnoreAbsences: false,
  fixedModeIgnoreUnpaidLeaves: false,
  fixedModeIgnoreHalfDays: false,
};

const DAYS_OF_WEEK = [
  { id: 0, label: 'S' },
  { id: 1, label: 'M' },
  { id: 2, label: 'T' },
  { id: 3, label: 'W' },
  { id: 4, label: 'T' },
  { id: 5, label: 'F' },
  { id: 6, label: 'S' },
];

const HOURS_LIST = Array.from({ length: 24 }, (_, i) =>
  String(i).padStart(2, '0')
);
const MINS_LIST = Array.from({ length: 12 }, (_, i) =>
  String(i * 5).padStart(2, '0')
);

export const AdminPayrollSettingsModal: React.FC<
  AdminPayrollSettingsModalProps
> = ({ visible, onClose, onSaved, apiUrl, token }) => {
  const { isDark } = useTheme();
  const [loadingInit, setLoadingInit] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState<PayrollPolicy>(DEFAULT_POLICY);
  const [activeSimulation, setActiveSimulation] =
    useState<PayrollCalculationMode | null>(null);
  const [timePickerField, setTimePickerField] = useState<
    'standardStartTime' | 'standardEndTime' | null
  >(null);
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
    if (visible && apiUrl && token) {
      setActiveSimulation(null);
      setTimePickerField(null);
      setLoadingInit(true);
      adminPayrollService
        .getPayrollPolicy(apiUrl, token)
        .then((policy) => setFormData(policy))
        .catch(() => {})
        .finally(() => setLoadingInit(false));
    }
  }, [visible, apiUrl, token]);

  const toggleWeekendDay = (dayId: number) => {
    const current = formData.weekendDays
      .split(',')
      .filter((d) => d !== '')
      .map(Number);
    const updated = current.includes(dayId)
      ? current.filter((d) => d !== dayId)
      : [...current, dayId];
    setFormData({ ...formData, weekendDays: updated.join(',') });
  };

  const handleSave = async () => {
    if (!apiUrl || !token) return;
    setSaving(true);
    try {
      await adminPayrollService.updatePayrollPolicy(apiUrl, token, formData);
      if (onSaved) onSaved();
      closeWithAnimation();
      Alert.alert('Saved', 'Payroll policy updated successfully.');
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to save payroll settings.');
    } finally {
      setSaving(false);
    }
  };

  const simulationData = activeSimulation
    ? adminPayrollService.calculateSimulation(activeSimulation, formData)
    : null;

  const activeTimeVal = timePickerField
    ? formData[timePickerField] || '10:00'
    : '10:00';
  const [selHour, selMin] = activeTimeVal.split(':');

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
                Payroll Configuration
              </Text>
              <Text
                style={[
                  styles.headerSub,
                  { color: isDark ? '#8c8c8c' : '#64748b' },
                ]}
              >
                Salary calculation, shift timings & penalty rules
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

          {loadingInit ? (
            <ActivityIndicator
              size="large"
              color={Brand.orange}
              style={{ paddingVertical: 50 }}
            />
          ) : (
            <>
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
                {/* 1. Calculation Mode */}
                <Text
                  style={[
                    styles.sectionLabel,
                    { color: isDark ? '#8c8c8c' : '#64748b' },
                  ]}
                >
                  CALCULATION MODE
                </Text>
                <View style={styles.threeColRow}>
                  {(
                    [
                      { key: 'WORKING_DAYS', title: 'Working\nDays' },
                      { key: 'CALENDAR_DAYS', title: 'Calendar\nDays' },
                      { key: 'FULL_MONTH_FIXED', title: 'Fixed\nPay' },
                    ] as const
                  ).map((mode) => {
                    const selected = formData.calculationMode === mode.key;
                    const simOpen = activeSimulation === mode.key;
                    return (
                      <View
                        key={mode.key}
                        style={[
                          styles.modeCard,
                          {
                            backgroundColor: selected
                              ? isDark
                                ? 'rgba(99,102,241,0.12)'
                                : '#eef2ff'
                              : isDark
                              ? '#1a1a1a'
                              : '#f8fafc',
                            borderColor: selected
                              ? '#6366f1'
                              : isDark
                              ? '#262626'
                              : '#e2e8f0',
                          },
                        ]}
                      >
                        <TouchableOpacity
                          style={styles.modeCardTop}
                          onPress={() => {
                            setFormData({
                              ...formData,
                              calculationMode: mode.key,
                            });
                            setActiveSimulation(null);
                          }}
                        >
                          <View
                            style={[
                              styles.radioDot,
                              {
                                borderColor: selected
                                  ? '#6366f1'
                                  : isDark
                                  ? '#525252'
                                  : '#cbd5e1',
                                backgroundColor: selected
                                  ? '#6366f1'
                                  : 'transparent',
                              },
                            ]}
                          >
                            {selected ? (
                              <Feather name="check" size={9} color="#ffffff" />
                            ) : null}
                          </View>
                          <Text
                            style={[
                              styles.modeTitle,
                              { color: isDark ? '#ffffff' : '#0f172a' },
                            ]}
                          >
                            {mode.title}
                          </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={[
                            styles.simTrigger,
                            { borderTopColor: isDark ? '#262626' : '#e2e8f0' },
                          ]}
                          onPress={() =>
                            setActiveSimulation(simOpen ? null : mode.key)
                          }
                        >
                          <Text style={styles.simTriggerText}>
                            {simOpen ? 'Hide' : 'Simulate'}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    );
                  })}
                </View>

                {/* Live Math Simulation Card */}
                {simulationData ? (
                  <View
                    style={[
                      styles.simCard,
                      {
                        backgroundColor: isDark
                          ? 'rgba(59, 130, 246, 0.08)'
                          : '#eff6ff',
                        borderColor: isDark
                          ? 'rgba(59, 130, 246, 0.25)'
                          : '#bfdbfe',
                      },
                    ]}
                  >
                    <Text style={styles.simCardHeader}>
                      LIVE MATH SIMULATION (₹30k • 30d • 2 Absences)
                    </Text>
                    <Text
                      style={[
                        styles.simExplanation,
                        { color: isDark ? '#cbd5e1' : '#334155' },
                      ]}
                    >
                      {simulationData.explanationText}
                    </Text>
                    <View style={styles.simStatsRow}>
                      <View style={styles.simStatCol}>
                        <Text style={styles.simStatLbl}>DIVISOR</Text>
                        <Text
                          style={[
                            styles.simStatVal,
                            { color: isDark ? '#ffffff' : '#0f172a' },
                          ]}
                        >
                          {simulationData.divisor}d
                        </Text>
                      </View>
                      <View style={styles.simStatCol}>
                        <Text style={styles.simStatLbl}>DAILY RATE</Text>
                        <Text
                          style={[
                            styles.simStatVal,
                            { color: isDark ? '#ffffff' : '#0f172a' },
                          ]}
                        >
                          {adminPayrollService.formatInr(simulationData.dailyRate)}
                        </Text>
                      </View>
                      <View style={styles.simStatCol}>
                        <Text style={styles.simStatLbl}>LOSS</Text>
                        <Text style={[styles.simStatVal, { color: '#ef4444' }]}>
                          {adminPayrollService.formatInr(simulationData.deduction)}
                        </Text>
                      </View>
                      <View style={styles.simStatCol}>
                        <Text style={styles.simStatLbl}>NET PAY</Text>
                        <Text style={[styles.simStatVal, { color: '#10b981' }]}>
                          {adminPayrollService.formatInr(simulationData.netPay)}
                        </Text>
                      </View>
                    </View>
                  </View>
                ) : null}

                {/* Exception-Based Fixed Pay Options */}
                {formData.calculationMode === 'FULL_MONTH_FIXED' ? (
                  <View
                    style={[
                      styles.fixedPanel,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#eef2ff',
                        borderColor: isDark
                          ? 'rgba(99,102,241,0.3)'
                          : '#c7d2fe',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.fixedPanelTitle,
                        { color: isDark ? '#ffffff' : '#1e1b4b' },
                      ]}
                    >
                      Exception-Based Fixed Pay
                    </Text>
                    {(
                      [
                        {
                          key: 'fixedModeIgnoreLates',
                          label: 'Forgive Lates',
                          sub: 'Ignore late penalty deductions',
                        },
                        {
                          key: 'fixedModeIgnoreAbsences',
                          label: 'Forgive Absences',
                          sub: 'Do not deduct unapproved absences',
                        },
                        {
                          key: 'fixedModeIgnoreUnpaidLeaves',
                          label: 'Forgive Unpaid Leaves',
                          sub: 'Treat unpaid leaves as paid',
                        },
                        {
                          key: 'fixedModeIgnoreHalfDays',
                          label: 'Forgive Half Days',
                          sub: 'Pay full salary for half-days',
                        },
                      ] as const
                    ).map((opt) => (
                      <View key={opt.key} style={styles.switchRow}>
                        <View style={{ flex: 1 }}>
                          <Text
                            style={[
                              styles.switchLabel,
                              { color: isDark ? '#ffffff' : '#0f172a' },
                            ]}
                          >
                            {opt.label}
                          </Text>
                          <Text
                            style={[
                              styles.switchSub,
                              { color: isDark ? '#8c8c8c' : '#64748b' },
                            ]}
                          >
                            {opt.sub}
                          </Text>
                        </View>
                        <Switch
                          value={!!formData[opt.key]}
                          onValueChange={(v) =>
                            setFormData({ ...formData, [opt.key]: v })
                          }
                          trackColor={{
                            false: isDark ? '#333333' : '#cbd5e1',
                            true: '#6366f1',
                          }}
                          thumbColor="#ffffff"
                        />
                      </View>
                    ))}

                    <View
                      style={[
                        styles.divisorRow,
                        { borderTopColor: isDark ? '#262626' : '#c7d2fe' },
                      ]}
                    >
                      <Text
                        style={[
                          styles.switchLabel,
                          { color: isDark ? '#ffffff' : '#0f172a' },
                        ]}
                      >
                        Standard Divisor (Days)
                      </Text>
                      <TextInput
                        style={[
                          styles.smallInput,
                          {
                            backgroundColor: isDark ? '#141414' : '#ffffff',
                            borderColor: isDark ? '#333333' : '#cbd5e1',
                            color: isDark ? '#ffffff' : '#0f172a',
                          },
                        ]}
                        keyboardType="numeric"
                        value={String(formData.standardFixedDivisor)}
                        onChangeText={(v) =>
                          setFormData({
                            ...formData,
                            standardFixedDivisor: Number(v) || 0,
                          })
                        }
                      />
                    </View>
                  </View>
                ) : null}

                {/* 2. Shift & Overtime */}
                <Text
                  style={[
                    styles.sectionLabel,
                    { color: isDark ? '#8c8c8c' : '#64748b', marginTop: 18 },
                  ]}
                >
                  SHIFT & OVERTIME
                </Text>
                <View style={styles.twoColRow}>
                  <TouchableOpacity
                    style={[
                      styles.timeCard,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                        borderColor: isDark ? '#262626' : '#e2e8f0',
                      },
                    ]}
                    onPress={() => setTimePickerField('standardStartTime')}
                  >
                    <Text
                      style={[
                        styles.timeLabel,
                        { color: isDark ? '#8c8c8c' : '#64748b' },
                      ]}
                    >
                      START TIME
                    </Text>
                    <View style={styles.timeValueRow}>
                      <Feather name="sun" size={14} color={Brand.orange} />
                      <Text
                        style={[
                          styles.timeValue,
                          { color: isDark ? '#ffffff' : '#0f172a' },
                        ]}
                      >
                        {formData.standardStartTime}
                      </Text>
                    </View>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.timeCard,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                        borderColor: isDark ? '#262626' : '#e2e8f0',
                      },
                    ]}
                    onPress={() => setTimePickerField('standardEndTime')}
                  >
                    <Text
                      style={[
                        styles.timeLabel,
                        { color: isDark ? '#8c8c8c' : '#64748b' },
                      ]}
                    >
                      END TIME
                    </Text>
                    <View style={styles.timeValueRow}>
                      <Feather name="moon" size={14} color="#6366f1" />
                      <Text
                        style={[
                          styles.timeValue,
                          { color: isDark ? '#ffffff' : '#0f172a' },
                        ]}
                      >
                        {formData.standardEndTime}
                      </Text>
                    </View>
                  </TouchableOpacity>
                </View>

                <View style={[styles.twoColRow, { marginTop: 10 }]}>
                  <View style={styles.colHalf}>
                    <Text
                      style={[
                        styles.miniLabel,
                        { color: isDark ? '#8c8c8c' : '#64748b' },
                      ]}
                    >
                      OT AFTER (HRS)
                    </Text>
                    <TextInput
                      style={[
                        styles.numField,
                        {
                          backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                          borderColor: isDark ? '#262626' : '#e2e8f0',
                          color: isDark ? '#ffffff' : '#0f172a',
                        },
                      ]}
                      keyboardType="decimal-pad"
                      value={String(formData.overtimeThresholdHours)}
                      onChangeText={(v) =>
                        setFormData({
                          ...formData,
                          overtimeThresholdHours: Number(v) || 0,
                        })
                      }
                    />
                  </View>

                  <View style={styles.colHalf}>
                    <Text
                      style={[
                        styles.miniLabel,
                        { color: isDark ? '#8c8c8c' : '#64748b' },
                      ]}
                    >
                      LATE GRACE (MIN)
                    </Text>
                    <TextInput
                      style={[
                        styles.numField,
                        {
                          backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                          borderColor: isDark ? '#262626' : '#e2e8f0',
                          color: isDark ? '#ffffff' : '#0f172a',
                        },
                      ]}
                      keyboardType="number-pad"
                      value={String(formData.lateGracePeriodMin)}
                      onChangeText={(v) =>
                        setFormData({
                          ...formData,
                          lateGracePeriodMin: Number(v) || 0,
                        })
                      }
                    />
                  </View>
                </View>

                {/* 3. Late Evaluation Basis */}
                <Text
                  style={[
                    styles.sectionLabel,
                    { color: isDark ? '#8c8c8c' : '#64748b', marginTop: 18 },
                  ]}
                >
                  LATE EVALUATION BASIS
                </Text>
                <View style={styles.twoColRow}>
                  {(
                    [
                      {
                        key: 'ATTENDANCE_STATUS',
                        title: 'Log Mode',
                        sub: 'Uses attendance page status',
                      },
                      {
                        key: 'PAYROLL_CONFIG',
                        title: 'Config Mode',
                        sub: 'Uses Start Time + Grace',
                      },
                    ] as const
                  ).map((item) => {
                    const selected = formData.lateCalculationMode === item.key;
                    return (
                      <TouchableOpacity
                        key={item.key}
                        style={[
                          styles.choiceCard,
                          {
                            backgroundColor: selected
                              ? isDark
                                ? primaryAlpha(0.12)
                                : Brand.orangeBg
                              : isDark
                              ? '#1a1a1a'
                              : '#f8fafc',
                            borderColor: selected
                              ? Brand.orange
                              : isDark
                              ? '#262626'
                              : '#e2e8f0',
                          },
                        ]}
                        onPress={() =>
                          setFormData({
                            ...formData,
                            lateCalculationMode: item.key,
                          })
                        }
                      >
                        <Text
                          style={[
                            styles.choiceTitle,
                            {
                              color: selected
                                ? Brand.orange
                                : isDark
                                ? '#ffffff'
                                : '#0f172a',
                            },
                          ]}
                        >
                          {item.title}
                        </Text>
                        <Text
                          style={[
                            styles.choiceSub,
                            { color: isDark ? '#737373' : '#64748b' },
                          ]}
                        >
                          {item.sub}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {/* 4. Weekly Offs */}
                <Text
                  style={[
                    styles.sectionLabel,
                    { color: isDark ? '#8c8c8c' : '#64748b', marginTop: 18 },
                  ]}
                >
                  WEEKLY OFFS
                </Text>
                <View style={styles.weekRow}>
                  {DAYS_OF_WEEK.map((d) => {
                    const selected = formData.weekendDays
                      .split(',')
                      .filter(Boolean)
                      .map(Number)
                      .includes(d.id);
                    return (
                      <TouchableOpacity
                        key={d.id}
                        style={[
                          styles.weekBtn,
                          {
                            backgroundColor: selected
                              ? Brand.orange
                              : isDark
                              ? '#1a1a1a'
                              : '#f8fafc',
                            borderColor: selected
                              ? Brand.orange
                              : isDark
                              ? '#262626'
                              : '#e2e8f0',
                          },
                        ]}
                        onPress={() => toggleWeekendDay(d.id)}
                      >
                        <Text
                          style={[
                            styles.weekBtnText,
                            {
                              color: selected
                                ? '#ffffff'
                                : isDark
                                ? '#d4d4d4'
                                : '#334155',
                            },
                          ]}
                        >
                          {d.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {/* 5. Late Penalties */}
                <Text
                  style={[
                    styles.sectionLabel,
                    { color: isDark ? '#8c8c8c' : '#64748b', marginTop: 18 },
                  ]}
                >
                  LATE PENALTIES
                </Text>
                <View
                  style={[
                    styles.penaltyBox,
                    {
                      backgroundColor: isDark
                        ? 'rgba(245, 158, 11, 0.08)'
                        : Brand.orangeBg,
                      borderColor: isDark
                        ? 'rgba(245, 158, 11, 0.25)'
                        : '#fed7aa',
                    },
                  ]}
                >
                  <View style={styles.twoColRow}>
                    <View style={styles.colHalf}>
                      <Text
                        style={[
                          styles.miniLabel,
                          { color: isDark ? '#fbbf24' : '#9a3412' },
                        ]}
                      >
                        MAX LATES / MO
                      </Text>
                      <TextInput
                        style={[
                          styles.numField,
                          {
                            backgroundColor: isDark ? '#141414' : '#ffffff',
                            borderColor: isDark ? '#333333' : '#fdba74',
                            color: isDark ? '#ffffff' : '#0f172a',
                          },
                        ]}
                        keyboardType="number-pad"
                        value={String(formData.maxLateAllowedPerMonth)}
                        onChangeText={(v) =>
                          setFormData({
                            ...formData,
                            maxLateAllowedPerMonth: Number(v) || 0,
                          })
                        }
                        onFocus={() => {
                          setTimeout(() => {
                            scrollViewRef.current?.scrollToEnd({ animated: true });
                          }, 120);
                        }}
                      />
                    </View>
                    <View style={styles.colHalf}>
                      <Text
                        style={[
                          styles.miniLabel,
                          { color: isDark ? '#fbbf24' : '#9a3412' },
                        ]}
                      >
                        PENALTY IN DAYS
                      </Text>
                      <TextInput
                        style={[
                          styles.numField,
                          {
                            backgroundColor: isDark ? '#141414' : '#ffffff',
                            borderColor: isDark ? '#333333' : '#fdba74',
                            color: isDark ? '#ffffff' : '#0f172a',
                          },
                        ]}
                        keyboardType="decimal-pad"
                        value={String(formData.latePenaltyDayDeduction)}
                        onChangeText={(v) =>
                          setFormData({
                            ...formData,
                            latePenaltyDayDeduction: Number(v) || 0,
                          })
                        }
                        onFocus={() => {
                          setTimeout(() => {
                            scrollViewRef.current?.scrollToEnd({ animated: true });
                          }, 120);
                        }}
                      />
                    </View>
                  </View>
                </View>

                {/* 6. Holiday Treatment */}
                <Text
                  style={[
                    styles.sectionLabel,
                    { color: isDark ? '#8c8c8c' : '#64748b', marginTop: 18 },
                  ]}
                >
                  HOLIDAY TREATMENT
                </Text>
                <View style={styles.threeColRow}>
                  {(
                    [
                      { key: 'PAID_BY_DEFAULT', title: 'Paid' },
                      { key: 'CONDITIONAL_ON_PRESENCE', title: 'Conditional' },
                      { key: 'EXCLUDED', title: 'Excluded' },
                    ] as { key: HolidayTreatment; title: string }[]
                  ).map((h) => {
                    const selected = formData.holidayTreatment === h.key;
                    return (
                      <TouchableOpacity
                        key={h.key}
                        style={[
                          styles.holidayBtn,
                          {
                            backgroundColor: selected
                              ? isDark
                                ? 'rgba(16,185,129,0.14)'
                                : '#ecfdf5'
                              : isDark
                              ? '#1a1a1a'
                              : '#f8fafc',
                            borderColor: selected
                              ? '#10b981'
                              : isDark
                              ? '#262626'
                              : '#e2e8f0',
                          },
                        ]}
                        onPress={() =>
                          setFormData({ ...formData, holidayTreatment: h.key })
                        }
                      >
                        <Text
                          style={[
                            styles.holidayBtnText,
                            {
                              color: selected
                                ? '#10b981'
                                : isDark
                                ? '#d4d4d4'
                                : '#334155',
                            },
                          ]}
                        >
                          {h.title}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <View style={{ height: 26 }} />
              </ScrollView>

              {/* Footer */}
              <View
                style={[
                  styles.footerBar,
                  { borderTopColor: isDark ? '#262626' : '#e2e8f0' },
                ]}
              >
                <TouchableOpacity
                  style={[
                    styles.discardBtn,
                    {
                      borderColor: isDark ? '#333333' : '#cbd5e1',
                    },
                  ]}
                  onPress={closeWithAnimation}
                >
                  <Text
                    style={[
                      styles.discardBtnText,
                      { color: isDark ? '#a3a3a3' : '#64748b' },
                    ]}
                  >
                    Discard
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.saveBtn, { backgroundColor: Brand.orange }]}
                  onPress={handleSave}
                  disabled={saving}
                >
                  {saving ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <>
                      <Feather name="save" size={14} color="#ffffff" />
                      <Text style={styles.saveBtnText}>Save Policy</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </>
          )}

          {/* Time Picker Sub-Modal */}
          <Modal
            visible={!!timePickerField}
            transparent
            animationType="fade"
            onRequestClose={() => setTimePickerField(null)}
          >
            <View style={styles.timeBackdrop}>
              <View
                style={[
                  styles.timeModalCard,
                  {
                    backgroundColor: isDark ? '#141414' : '#ffffff',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <View style={styles.timeModalHeader}>
                  <Text
                    style={[
                      styles.timeModalTitle,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    Select Time ({activeTimeVal})
                  </Text>
                  <TouchableOpacity onPress={() => setTimePickerField(null)}>
                    <Feather
                      name="x"
                      size={18}
                      color={isDark ? '#a3a3a3' : '#64748b'}
                    />
                  </TouchableOpacity>
                </View>

                <View style={styles.timeCols}>
                  <ScrollView style={styles.timeScrollCol}>
                    <Text
                      style={[
                        styles.colHeader,
                        { color: isDark ? '#737373' : '#94a3b8' },
                      ]}
                    >
                      HOUR
                    </Text>
                    {HOURS_LIST.map((h) => (
                      <TouchableOpacity
                        key={h}
                        style={[
                          styles.timeCell,
                          h === selHour && { backgroundColor: Brand.orange },
                        ]}
                        onPress={() => {
                          if (timePickerField) {
                            setFormData({
                              ...formData,
                              [timePickerField]: `${h}:${selMin || '00'}`,
                            });
                          }
                        }}
                      >
                        <Text
                          style={[
                            styles.timeCellText,
                            {
                              color:
                                h === selHour
                                  ? '#ffffff'
                                  : isDark
                                  ? '#e5e5e5'
                                  : '#0f172a',
                            },
                          ]}
                        >
                          {h}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>

                  <ScrollView style={styles.timeScrollCol}>
                    <Text
                      style={[
                        styles.colHeader,
                        { color: isDark ? '#737373' : '#94a3b8' },
                      ]}
                    >
                      MIN
                    </Text>
                    {MINS_LIST.map((m) => (
                      <TouchableOpacity
                        key={m}
                        style={[
                          styles.timeCell,
                          m === selMin && { backgroundColor: Brand.orange },
                        ]}
                        onPress={() => {
                          if (timePickerField) {
                            setFormData({
                              ...formData,
                              [timePickerField]: `${selHour || '10'}:${m}`,
                            });
                            setTimePickerField(null);
                          }
                        }}
                      >
                        <Text
                          style={[
                            styles.timeCellText,
                            {
                              color:
                                m === selMin
                                  ? '#ffffff'
                                  : isDark
                                  ? '#e5e5e5'
                                  : '#0f172a',
                            },
                          ]}
                        >
                          {m}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>
              </View>
            </View>
          </Modal>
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
  sectionLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.6,
    marginBottom: 8,
  },
  threeColRow: {
    flexDirection: 'row',
    gap: 8,
  },
  modeCard: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1.5,
    overflow: 'hidden',
  },
  modeCardTop: {
    padding: 10,
    alignItems: 'center',
    gap: 6,
  },
  radioDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeTitle: {
    fontSize: 11.5,
    fontWeight: '800',
    textAlign: 'center',
    lineHeight: 15,
  },
  simTrigger: {
    borderTopWidth: 1,
    paddingVertical: 6,
    alignItems: 'center',
  },
  simTriggerText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#6366f1',
  },
  simCard: {
    marginTop: 10,
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
  },
  simCardHeader: {
    fontSize: 10,
    fontWeight: '800',
    color: '#3b82f6',
    marginBottom: 6,
  },
  simExplanation: {
    fontSize: 11,
    lineHeight: 16,
    marginBottom: 10,
  },
  simStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  simStatCol: {
    flex: 1,
  },
  simStatLbl: {
    fontSize: 8.5,
    fontWeight: '800',
    color: '#64748b',
  },
  simStatVal: {
    fontSize: 13.5,
    fontWeight: '900',
    marginTop: 2,
  },
  fixedPanel: {
    marginTop: 10,
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
  },
  fixedPanelTitle: {
    fontSize: 12.5,
    fontWeight: '800',
    marginBottom: 8,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  switchLabel: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  switchSub: {
    fontSize: 10.5,
    marginTop: 1,
  },
  divisorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    marginTop: 8,
    paddingTop: 10,
  },
  smallInput: {
    width: 72,
    height: 36,
    borderWidth: 1,
    borderRadius: 9,
    textAlign: 'center',
    fontSize: 13,
    fontWeight: '800',
  },
  twoColRow: {
    flexDirection: 'row',
    gap: 10,
  },
  colHalf: {
    flex: 1,
  },
  timeCard: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    padding: 11,
  },
  timeLabel: {
    fontSize: 9.5,
    fontWeight: '800',
    marginBottom: 4,
  },
  timeValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  timeValue: {
    fontSize: 15,
    fontWeight: '800',
  },
  miniLabel: {
    fontSize: 9.5,
    fontWeight: '800',
    marginBottom: 5,
  },
  numField: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 40,
    fontSize: 13.5,
    fontWeight: '800',
  },
  choiceCard: {
    flex: 1,
    borderWidth: 1.5,
    borderRadius: 12,
    padding: 11,
  },
  choiceTitle: {
    fontSize: 13,
    fontWeight: '800',
  },
  choiceSub: {
    fontSize: 10.5,
    marginTop: 3,
  },
  weekRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
  },
  weekBtn: {
    flex: 1,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekBtnText: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  penaltyBox: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
  },
  holidayBtn: {
    flex: 1,
    borderWidth: 1.5,
    borderRadius: 12,
    paddingVertical: 11,
    alignItems: 'center',
  },
  holidayBtnText: {
    fontSize: 12,
    fontWeight: '800',
  },
  footerBar: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  discardBtn: {
    paddingHorizontal: 18,
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  discardBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  saveBtn: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  saveBtnText: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '800',
  },
  timeBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    padding: 24,
  },
  timeModalCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
  },
  timeModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  timeModalTitle: {
    fontSize: 15.5,
    fontWeight: '800',
  },
  timeCols: {
    flexDirection: 'row',
    gap: 12,
    height: 220,
  },
  timeScrollCol: {
    flex: 1,
  },
  colHeader: {
    fontSize: 10,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 6,
  },
  timeCell: {
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 2,
  },
  timeCellText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
});

