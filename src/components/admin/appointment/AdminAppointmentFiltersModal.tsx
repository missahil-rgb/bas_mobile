// Breadcrumb: bas_mobile/src/components/admin/appointment/AdminAppointmentFiltersModal.tsx

import React, { useState, useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Platform,
  KeyboardAvoidingView,
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { useKeyboardOffset } from '../../../hooks/useKeyboardOffset';
import { hapticFeedback } from '../../../utils/haptics';
import { AdminEmployee } from '../../../services/adminEmployeeService';
import { DateRangeCalendar, DateRange } from '../../common/DateRangeCalendar';
import { AppointmentStatusFilter } from './adminAppointmentService';

export interface AdminAppointmentFiltersModalProps {
  visible: boolean;
  onClose: () => void;
  employees: AdminEmployee[];
  statusFilter: AppointmentStatusFilter;
  setStatusFilter: (val: AppointmentStatusFilter) => void;
  employeeFilter: string;
  setEmployeeFilter: (val: string) => void;
  startDate: string;
  setStartDate: (val: string) => void;
  endDate: string;
  setEndDate: (val: string) => void;
  onResetAll: () => void;
}

const STATUS_OPTIONS: { value: AppointmentStatusFilter; label: string }[] = [
  { value: 'ALL', label: 'All Status' },
  { value: 'SCHEDULED', label: 'Scheduled' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

const formatYmdReadable = (ymd: string): string => {
  if (!ymd) return '';
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  if (isNaN(dt.getTime())) return ymd;
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

export const AdminAppointmentFiltersModal: React.FC<
  AdminAppointmentFiltersModalProps
> = ({
  visible,
  onClose,
  employees,
  statusFilter,
  setStatusFilter,
  employeeFilter,
  setEmployeeFilter,
  startDate,
  setStartDate,
  endDate,
  setEndDate,
  onResetAll,
}) => {
  const { isDark } = useTheme();
  const [employeeSearch, setEmployeeSearch] = useState('');
  const [calendarOpen, setCalendarOpen] = useState(false);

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
  } = useKeyboardOffset(visible);

  const filteredEmployees = useMemo(() => {
    const q = employeeSearch.trim().toLowerCase();
    const list = employees.filter(
      (e) => (e.status || '').toUpperCase() === 'ACTIVE' || e.id === employeeFilter
    );
    if (!q) return list;
    return list.filter((e) => {
      const full = `${e.firstName || ''} ${e.lastName || ''}`.toLowerCase();
      const desig = (e.designation || '').toLowerCase();
      return full.includes(q) || desig.includes(q);
    });
  }, [employees, employeeSearch, employeeFilter]);

  const applyDatePreset = (daysBack: number | null) => {
    hapticFeedback.selection();
    if (daysBack === null) {
      setStartDate('');
      setEndDate('');
      return;
    }
    const end = new Date();
    const start = new Date();
    start.setDate(start.getDate() - daysBack);
    const fmt = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
    setStartDate(fmt(start));
    setEndDate(fmt(end));
  };

  const dateRangeDisplay = useMemo(() => {
    if (!startDate && !endDate) return 'All Dates';
    if (startDate && endDate && startDate === endDate) {
      return formatYmdReadable(startDate);
    }
    return `${formatYmdReadable(startDate) || 'Start'} - ${
      formatYmdReadable(endDate) || 'End'
    }`;
  }, [startDate, endDate]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={closeWithAnimation}
      statusBarTranslucent
    >
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        onLayout={handleContainerLayout}
      >
        <TouchableOpacity
          style={styles.backdropDismiss}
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
            {...panResponder.panHandlers}
            style={[
              styles.headerRow,
              { borderBottomColor: isDark ? '#262626' : '#e2e8f0' },
            ]}
          >
            <View>
              <Text
                style={[
                  styles.title,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                Filter Appointments
              </Text>
              <Text
                style={[
                  styles.subtitle,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                Refine by date range, staff, and status
              </Text>
            </View>

            <TouchableOpacity
              onPress={closeWithAnimation}
              style={[
                styles.closeBtn,
                { backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9' },
              ]}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather
                name="x"
                size={16}
                color={isDark ? '#d4d4d4' : '#475569'}
              />
            </TouchableOpacity>
          </View>

          <ScrollView
            ref={scrollViewRef}
            style={styles.bodyScroll}
            contentContainerStyle={[
              styles.bodyContent,
              { paddingBottom: 24 + androidPaddingBottom },
            ]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
          >
            {/* 1. Date Range Section (Portal parity) */}
            <Text
              style={[
                styles.sectionLabel,
                { color: isDark ? '#a3a3a3' : '#475569' },
              ]}
            >
              DATE RANGE
            </Text>

            <View style={styles.dateTriggerRow}>
              <TouchableOpacity
                style={[
                  styles.dateTriggerBtn,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor:
                      startDate || endDate
                        ? Brand.orange
                        : isDark
                          ? '#262626'
                          : '#e2e8f0',
                  },
                ]}
                onPress={() => {
                  hapticFeedback.selection();
                  setCalendarOpen(true);
                }}
                activeOpacity={0.8}
              >
                <Feather
                  name="calendar"
                  size={15}
                  color={startDate || endDate ? Brand.orange : isDark ? '#737373' : '#64748b'}
                />
                <Text
                  style={[
                    styles.dateTriggerText,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                  numberOfLines={1}
                >
                  {dateRangeDisplay}
                </Text>
                <Feather
                  name="chevron-down"
                  size={15}
                  color={isDark ? '#737373' : '#94a3b8'}
                />
              </TouchableOpacity>

              {startDate || endDate ? (
                <TouchableOpacity
                  style={[
                    styles.dateClearBtn,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                  onPress={() => applyDatePreset(null)}
                >
                  <Feather
                    name="x"
                    size={15}
                    color={isDark ? '#d4d4d4' : '#475569'}
                  />
                </TouchableOpacity>
              ) : null}
            </View>

            <View style={styles.presetRow}>
              {[
                { label: 'All Dates', days: null },
                { label: 'Today', days: 0 },
                { label: 'Last 7 Days', days: 6 },
                { label: 'Last 30 Days', days: 29 },
              ].map((preset) => (
                <TouchableOpacity
                  key={preset.label}
                  style={[
                    styles.presetChip,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                  onPress={() => applyDatePreset(preset.days)}
                  activeOpacity={0.75}
                >
                  <Text
                    style={[
                      styles.presetChipText,
                      { color: isDark ? '#d4d4d4' : '#475569' },
                    ]}
                  >
                    {preset.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* 2. Status Filter */}
            <Text
              style={[
                styles.sectionLabel,
                { color: isDark ? '#a3a3a3' : '#475569', marginTop: 16 },
              ]}
            >
              STATUS
            </Text>
            <View style={styles.chipsWrap}>
              {STATUS_OPTIONS.map((opt) => {
                const selected = statusFilter === opt.value;
                return (
                  <TouchableOpacity
                    key={opt.value}
                    style={[
                      styles.statusChip,
                      selected
                        ? {
                            backgroundColor: Brand.orange,
                            borderColor: Brand.orange,
                          }
                        : {
                            backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                            borderColor: isDark ? '#262626' : '#e2e8f0',
                          },
                    ]}
                    onPress={() => {
                      hapticFeedback.selection();
                      setStatusFilter(opt.value);
                    }}
                    activeOpacity={0.75}
                  >
                    <Text
                      style={[
                        styles.statusChipText,
                        {
                          color: selected
                            ? '#ffffff'
                            : isDark
                              ? '#d4d4d4'
                              : '#475569',
                        },
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* 3. Assigned Employee Filter (Portal parity) */}
            <Text
              style={[
                styles.sectionLabel,
                { color: isDark ? '#a3a3a3' : '#475569', marginTop: 16 },
              ]}
            >
              ASSIGNED STAFF
            </Text>

            <View
              style={[
                styles.searchInputWrap,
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
                  styles.searchInput,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
                placeholder="Search employee..."
                placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                value={employeeSearch}
                onChangeText={setEmployeeSearch}
                autoCapitalize="none"
              />
              {employeeSearch ? (
                <TouchableOpacity onPress={() => setEmployeeSearch('')}>
                  <Feather
                    name="x"
                    size={14}
                    color={isDark ? '#737373' : '#94a3b8'}
                  />
                </TouchableOpacity>
              ) : null}
            </View>

            <View
              style={[
                styles.empListCard,
                {
                  backgroundColor: isDark ? '#141414' : '#ffffff',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <ScrollView nestedScrollEnabled style={{ maxHeight: 190 }}>
                <TouchableOpacity
                  style={[
                    styles.empRow,
                    { borderBottomColor: isDark ? '#1f1f1f' : '#f1f5f9' },
                    employeeFilter === 'ALL' && {
                      backgroundColor: isDark
                        ? primaryAlpha(0.12)
                        : Brand.orangeBg,
                    },
                  ]}
                  onPress={() => {
                    hapticFeedback.selection();
                    setEmployeeFilter('ALL');
                  }}
                >
                  <Text
                    style={[
                      styles.empRowText,
                      {
                        color:
                          employeeFilter === 'ALL'
                            ? Brand.orange
                            : isDark
                              ? '#ffffff'
                              : '#0f172a',
                        fontWeight: employeeFilter === 'ALL' ? '700' : '500',
                      },
                    ]}
                  >
                    All Employees
                  </Text>
                  {employeeFilter === 'ALL' ? (
                    <Feather name="check" size={15} color={Brand.orange} />
                  ) : null}
                </TouchableOpacity>

                {filteredEmployees.map((emp) => {
                  const selected = employeeFilter === emp.id;
                  const full = `${emp.firstName || ''} ${emp.lastName || ''}`.trim();
                  return (
                    <TouchableOpacity
                      key={emp.id}
                      style={[
                        styles.empRow,
                        { borderBottomColor: isDark ? '#1f1f1f' : '#f1f5f9' },
                        selected && {
                          backgroundColor: isDark
                            ? primaryAlpha(0.12)
                            : Brand.orangeBg,
                        },
                      ]}
                      onPress={() => {
                        hapticFeedback.selection();
                        setEmployeeFilter(emp.id);
                      }}
                    >
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[
                            styles.empRowText,
                            {
                              color: selected
                                ? Brand.orange
                                : isDark
                                  ? '#ffffff'
                                  : '#0f172a',
                              fontWeight: selected ? '700' : '500',
                            },
                          ]}
                        >
                          {full}
                        </Text>
                        {emp.designation ? (
                          <Text
                            style={[
                              styles.empRowSub,
                              { color: isDark ? '#a3a3a3' : '#64748b' },
                            ]}
                          >
                            {emp.designation}
                          </Text>
                        ) : null}
                      </View>
                      {selected ? (
                        <Feather name="check" size={15} color={Brand.orange} />
                      ) : null}
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          </ScrollView>

          {/* Footer Buttons */}
          <View
            style={[
              styles.footerBar,
              {
                backgroundColor: isDark ? '#0f0f0f' : '#ffffff',
                borderTopColor: isDark ? '#262626' : '#e2e8f0',
              },
            ]}
          >
            <TouchableOpacity
              style={[
                styles.resetAllBtn,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9',
                  borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                },
              ]}
              onPress={() => {
                hapticFeedback.medium();
                onResetAll();
                closeWithAnimation();
              }}
              activeOpacity={0.8}
            >
              <Feather
                name="rotate-ccw"
                size={14}
                color={isDark ? '#d4d4d4' : '#475569'}
              />
              <Text
                style={[
                  styles.resetAllBtnText,
                  { color: isDark ? '#d4d4d4' : '#475569' },
                ]}
              >
                Reset
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.applyBtn}
              onPress={() => {
                hapticFeedback.selection();
                closeWithAnimation();
              }}
              activeOpacity={0.85}
            >
              <Text style={styles.applyBtnText}>Apply Filters</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </KeyboardAvoidingView>

      <DateRangeCalendar
        visible={calendarOpen}
        onClose={() => setCalendarOpen(false)}
        startDate={startDate}
        endDate={endDate}
        onApply={(range: DateRange) => {
          setStartDate(range.startDate);
          setEndDate(range.endDate);
        }}
        title="Select Appointment Date Range"
      />
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
  },
  backdropDismiss: {
    flex: 1,
  },
  sheet: {
    maxHeight: '88%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingBottom: Platform.OS === 'ios' ? 24 : 12,
  },
  handleZone: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  handleBar: {
    width: 38,
    height: 4.5,
    borderRadius: 3,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  title: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  subtitle: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bodyScroll: {
    flexGrow: 0,
  },
  bodyContent: {
    paddingHorizontal: 18,
    paddingTop: 14,
  },
  sectionLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.6,
    marginBottom: 8,
  },
  dateTriggerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  dateTriggerBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  dateTriggerText: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '600',
  },
  dateClearBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  presetRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  presetChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  presetChipText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  statusChip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
  },
  statusChipText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  searchInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 40,
    borderRadius: 11,
    borderWidth: 1,
    paddingHorizontal: 12,
    gap: 8,
    marginBottom: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    paddingVertical: 0,
    height: '100%',
  },
  empListCard: {
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
  },
  empRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderBottomWidth: 1,
  },
  empRowText: {
    fontSize: 13.5,
  },
  empRowSub: {
    fontSize: 11,
    marginTop: 1,
  },
  footerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 12,
    borderTopWidth: 1,
    gap: 10,
  },
  resetAllBtn: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  resetAllBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  applyBtn: {
    flex: 2,
    height: 46,
    borderRadius: 12,
    backgroundColor: Brand.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '800',
  },
});
