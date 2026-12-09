// Breadcrumb: bas_mobile/src/components/admin/memo/AdminMemoFiltersModal.tsx

import React, { useState } from 'react';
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
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { useKeyboardOffset } from '../../../hooks/useKeyboardOffset';
import { hapticFeedback } from '../../../utils/haptics';
import { DateRangeCalendar, DateRange } from '../../common/DateRangeCalendar';
import {
  AdminFmsTemplateOption,
  AdminMemoDepartmentOption,
  AdminMemoEmployeeOption,
  AdminWorkTypeOption,
  getMemoPersonName,
} from './adminMemoService';

export interface AdminMemoFiltersModalProps {
  visible: boolean;
  onClose: () => void;
  selectedPriorities: string[];
  onTogglePriority: (p: string) => void;
  selectedWorkTypes: string[];
  onToggleWorkType: (wt: string) => void;
  selectedWorkflows: string[];
  onToggleWorkflow: (id: string) => void;
  departmentFilter: string;
  setDepartmentFilter: (id: string) => void;
  primaryInChargeFilter: string;
  setPrimaryInChargeFilter: (id: string) => void;
  startDate: string;
  setStartDate: (val: string) => void;
  endDate: string;
  setEndDate: (val: string) => void;
  workTypes: AdminWorkTypeOption[];
  workflows: AdminFmsTemplateOption[];
  departments: AdminMemoDepartmentOption[];
  employees: AdminMemoEmployeeOption[];
  onResetAll: () => void;
}

const PRIORITIES = ['HIGH', 'MEDIUM', 'LOW'];

export const AdminMemoFiltersModal: React.FC<AdminMemoFiltersModalProps> = ({
  visible,
  onClose,
  selectedPriorities,
  onTogglePriority,
  selectedWorkTypes,
  onToggleWorkType,
  selectedWorkflows,
  onToggleWorkflow,
  departmentFilter,
  setDepartmentFilter,
  primaryInChargeFilter,
  setPrimaryInChargeFilter,
  startDate,
  setStartDate,
  endDate,
  setEndDate,
  workTypes,
  workflows,
  departments,
  employees,
  onResetAll,
}) => {
  const { isDark } = useTheme();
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
    registerFieldY,
    handleFieldFocus,
  } = useKeyboardOffset(visible);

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

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={closeWithAnimation}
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
          <View {...panResponder.panHandlers} style={styles.handleZone}>
            <View
              style={[
                styles.handleBar,
                { backgroundColor: isDark ? '#333333' : '#cbd5e1' },
              ]}
            />
          </View>

          <View
            style={[
              styles.header,
              { borderBottomColor: isDark ? '#262626' : '#f1f5f9' },
            ]}
          >
            <View>
              <Text
                style={[
                  styles.headerTitle,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                Filter Work Memos
              </Text>
              <Text
                style={[
                  styles.headerSub,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                Filter by priority, work type, workflow, department, staff & date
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

          <ScrollView
            ref={scrollViewRef}
            style={styles.scrollBody}
            onLayout={handleContainerLayout}
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[
              styles.scrollContent,
              { paddingBottom: 28 + androidPaddingBottom },
            ]}
          >
              {/* Priority */}
              <Text style={styles.sectionTitle}>PRIORITY</Text>
              <View style={styles.chipsWrap}>
                {PRIORITIES.map((p) => {
                  const selected = selectedPriorities.includes(p);
                  return (
                    <TouchableOpacity
                      key={p}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: selected
                            ? Brand.orange
                            : isDark
                              ? '#141414'
                              : '#f8fafc',
                          borderColor: selected
                            ? Brand.orange
                            : isDark
                              ? '#262626'
                              : '#e2e8f0',
                        },
                      ]}
                      onPress={() => {
                        hapticFeedback.selection();
                        onTogglePriority(p);
                      }}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          {
                            color: selected
                              ? '#ffffff'
                              : isDark
                                ? '#d4d4d4'
                                : '#334155',
                          },
                        ]}
                      >
                        {p}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Work Types */}
              {workTypes.length > 0 ? (
                <>
                  <Text style={[styles.sectionTitle, { marginTop: 16 }]}>
                    WORK TYPES ({selectedWorkTypes.length} selected)
                  </Text>
                  <View style={styles.chipsWrap}>
                    {workTypes
                      .filter((w) => w.isActive !== false)
                      .slice(0, 24)
                      .map((wt) => {
                        const selected = selectedWorkTypes.includes(wt.name);
                        return (
                          <TouchableOpacity
                            key={wt.id}
                            style={[
                              styles.chip,
                              {
                                backgroundColor: selected
                                  ? Brand.orange
                                  : isDark
                                    ? '#141414'
                                    : '#f8fafc',
                                borderColor: selected
                                  ? Brand.orange
                                  : isDark
                                    ? '#262626'
                                    : '#e2e8f0',
                              },
                            ]}
                            onPress={() => {
                              hapticFeedback.selection();
                              onToggleWorkType(wt.name);
                            }}
                          >
                            <Text
                              style={[
                                styles.chipText,
                                {
                                  color: selected
                                    ? '#ffffff'
                                    : isDark
                                      ? '#d4d4d4'
                                      : '#334155',
                                },
                              ]}
                            >
                              {wt.name}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                  </View>
                </>
              ) : null}

              {/* By Workflow */}
              {workflows.length > 0 ? (
                <>
                  <Text style={[styles.sectionTitle, { marginTop: 16 }]}>
                    BY WORKFLOW ({selectedWorkflows.length} selected)
                  </Text>
                  <View style={styles.chipsWrap}>
                    {workflows.map((wf) => {
                      const selected = selectedWorkflows.includes(wf.id);
                      return (
                        <TouchableOpacity
                          key={wf.id}
                          style={[
                            styles.chip,
                            {
                              backgroundColor: selected
                                ? Brand.orange
                                : isDark
                                  ? '#141414'
                                  : '#f8fafc',
                              borderColor: selected
                                ? Brand.orange
                                : isDark
                                  ? '#262626'
                                  : '#e2e8f0',
                            },
                          ]}
                          onPress={() => {
                            hapticFeedback.selection();
                            onToggleWorkflow(wf.id);
                          }}
                        >
                          <Text
                            style={[
                              styles.chipText,
                              {
                                color: selected
                                  ? '#ffffff'
                                  : isDark
                                    ? '#d4d4d4'
                                    : '#334155',
                              },
                            ]}
                          >
                            {wf.name}
                            {wf.version ? ` v${wf.version}` : ''}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </>
              ) : null}

              {/* Department */}
              {departments.length > 0 ? (
                <>
                  <Text style={[styles.sectionTitle, { marginTop: 16 }]}>
                    DEPARTMENT
                  </Text>
                  <View style={styles.chipsWrap}>
                    <TouchableOpacity
                      style={[
                        styles.chip,
                        {
                          backgroundColor: !departmentFilter
                            ? Brand.orange
                            : isDark
                              ? '#141414'
                              : '#f8fafc',
                          borderColor: !departmentFilter
                            ? Brand.orange
                            : isDark
                              ? '#262626'
                              : '#e2e8f0',
                        },
                      ]}
                      onPress={() => setDepartmentFilter('')}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          {
                            color: !departmentFilter
                              ? '#ffffff'
                              : isDark
                                ? '#d4d4d4'
                                : '#334155',
                          },
                        ]}
                      >
                        All Departments
                      </Text>
                    </TouchableOpacity>
                    {departments.map((d) => {
                      const selected = departmentFilter === d.id;
                      return (
                        <TouchableOpacity
                          key={d.id}
                          style={[
                            styles.chip,
                            {
                              backgroundColor: selected
                                ? Brand.orange
                                : isDark
                                  ? '#141414'
                                  : '#f8fafc',
                              borderColor: selected
                                ? Brand.orange
                                : isDark
                                  ? '#262626'
                                  : '#e2e8f0',
                            },
                          ]}
                          onPress={() => setDepartmentFilter(d.id)}
                        >
                          <Text
                            style={[
                              styles.chipText,
                              {
                                color: selected
                                  ? '#ffffff'
                                  : isDark
                                    ? '#d4d4d4'
                                    : '#334155',
                              },
                            ]}
                          >
                            {d.name}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </>
              ) : null}

              {/* Primary In-Charge */}
              {employees.length > 0 ? (
                <>
                  <Text style={[styles.sectionTitle, { marginTop: 16 }]}>
                    PRIMARY IN-CHARGE
                  </Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.horizChips}
                  >
                    <TouchableOpacity
                      style={[
                        styles.chip,
                        {
                          backgroundColor: !primaryInChargeFilter
                            ? Brand.orange
                            : isDark
                              ? '#141414'
                              : '#f8fafc',
                          borderColor: !primaryInChargeFilter
                            ? Brand.orange
                            : isDark
                              ? '#262626'
                              : '#e2e8f0',
                        },
                      ]}
                      onPress={() => setPrimaryInChargeFilter('')}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          {
                            color: !primaryInChargeFilter
                              ? '#ffffff'
                              : isDark
                                ? '#d4d4d4'
                                : '#334155',
                          },
                        ]}
                      >
                        All Staff
                      </Text>
                    </TouchableOpacity>
                    {employees.map((emp) => {
                      const selected = primaryInChargeFilter === emp.id;
                      return (
                        <TouchableOpacity
                          key={emp.id}
                          style={[
                            styles.chip,
                            {
                              backgroundColor: selected
                                ? Brand.orange
                                : isDark
                                  ? '#141414'
                                  : '#f8fafc',
                              borderColor: selected
                                ? Brand.orange
                                : isDark
                                  ? '#262626'
                                  : '#e2e8f0',
                            },
                          ]}
                          onPress={() => setPrimaryInChargeFilter(emp.id)}
                        >
                          <Text
                            style={[
                              styles.chipText,
                              {
                                color: selected
                                  ? '#ffffff'
                                  : isDark
                                    ? '#d4d4d4'
                                    : '#334155',
                              },
                            ]}
                          >
                            {getMemoPersonName(emp)}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </>
              ) : null}

              {/* Created Date Presets */}
              <Text style={[styles.sectionTitle, { marginTop: 18 }]}>
                CREATED DATE RANGE
              </Text>
              <View style={styles.presetsRow}>
                {[
                  { label: 'All Time', days: null },
                  { label: 'Today', days: 0 },
                  { label: 'Last 7d', days: 7 },
                  { label: 'Last 30d', days: 30 },
                ].map((preset) => (
                  <TouchableOpacity
                    key={preset.label}
                    style={[
                      styles.presetBtn,
                      {
                        backgroundColor: isDark ? '#141414' : '#f1f5f9',
                        borderColor: isDark ? '#262626' : '#e2e8f0',
                      },
                    ]}
                    onPress={() => applyDatePreset(preset.days)}
                  >
                    <Text
                      style={[
                        styles.presetText,
                        { color: isDark ? '#e5e5e5' : '#334155' },
                      ]}
                    >
                      {preset.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View
                style={{ marginTop: 4 }}
                onLayout={(e) =>
                  registerFieldY('dateRange', e.nativeEvent.layout.y)
                }
              >
                <View style={styles.sectionHeaderRow}>
                  <Text
                    style={[
                      styles.sectionTitle,
                      { color: isDark ? '#a3a3a3' : '#64748b', marginBottom: 6 },
                    ]}
                  >
                    DATE RANGE
                  </Text>
                  {(startDate || endDate) ? (
                    <TouchableOpacity
                      onPress={() => {
                        hapticFeedback.selection();
                        setStartDate('');
                        setEndDate('');
                      }}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      <Text style={[styles.clearText, { color: Brand.orange }]}>Clear Date</Text>
                    </TouchableOpacity>
                  ) : null}
                </View>

                <TouchableOpacity
                  style={[
                    styles.datePickerBtn,
                    {
                      backgroundColor: isDark ? '#141414' : '#f8fafc',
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
                  <View style={styles.datePickerLeft}>
                    <Feather
                      name="calendar"
                      size={15}
                      color={Brand.orange}
                      style={{ marginRight: 8 }}
                    />
                    <Text
                      style={[
                        styles.datePickerValueText,
                        {
                          color:
                            startDate || endDate
                              ? isDark
                                ? '#ffffff'
                                : '#0f172a'
                              : isDark
                              ? '#64748b'
                              : '#94a3b8',
                        },
                      ]}
                    >
                      {startDate && endDate
                        ? `${startDate}  ➔  ${endDate}`
                        : startDate
                        ? `From: ${startDate}`
                        : endDate
                        ? `Until: ${endDate}`
                        : 'Select Date Range (All Time)'}
                    </Text>
                  </View>

                  <Feather
                    name="chevron-right"
                    size={16}
                    color={isDark ? '#64748b' : '#94a3b8'}
                  />
                </TouchableOpacity>
              </View>
            </ScrollView>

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
                  styles.resetBtn,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
                onPress={() => {
                  hapticFeedback.selection();
                  onResetAll();
                }}
              >
                <Text
                  style={[
                    styles.resetBtnText,
                    { color: isDark ? '#e5e5e5' : '#475569' },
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
              >
                <Text style={styles.applyBtnText}>Apply Filters</Text>
              </TouchableOpacity>
            </View>
        </Animated.View>
      </View>

      <DateRangeCalendar
        visible={calendarOpen}
        onClose={() => setCalendarOpen(false)}
        startDate={startDate}
        endDate={endDate}
        onApply={(range: DateRange) => {
          setStartDate(range.startDate);
          setEndDate(range.endDate);
          setCalendarOpen(false);
        }}
      />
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
    maxHeight: '88%',
    flexDirection: 'column',
    overflow: 'hidden',
  },
  scrollBody: {
    flexShrink: 1,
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
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 14,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.7,
    color: '#64748b',
    marginBottom: 9,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  horizChips: {
    gap: 8,
    paddingBottom: 4,
  },
  chip: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  presetsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  presetBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 9,
    borderWidth: 1,
  },
  presetText: {
    fontSize: 12,
    fontWeight: '700',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  clearText: {
    fontSize: 12,
    fontWeight: '700',
  },
  datePickerBtn: {
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  datePickerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  datePickerValueText: {
    fontSize: 13,
    fontWeight: '600',
  },
  dateRow: {
    flexDirection: 'row',
    gap: 10,
  },
  dateCol: {
    flex: 1,
  },
  dateLabel: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#64748b',
    marginBottom: 5,
  },
  dateInput: {
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 13,
  },
  footer: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderTopWidth: 1,
  },
  resetBtn: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resetBtnText: {
    fontSize: 14,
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
    fontSize: 14,
    fontWeight: '800',
    color: '#ffffff',
  },
});

