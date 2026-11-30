// Breadcrumb: bas_mobile/src/components/admin/payroll/AdminPayrollFilterBar.tsx

import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Modal,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { MONTH_NAMES, MONTH_SHORT } from './adminPayrollService';

export interface AdminPayrollFilterBarProps {
  mode: 'runs' | 'structures';
  searchTerm: string;
  onSearchChange: (text: string) => void;
  selectedStatus: string;
  onSelectStatus: (status: string) => void;
  statusCounts: Record<string, number>;
  selectedMonth: number;
  selectedYear: number;
  onChangeMonth: (month: number) => void;
  onChangeYear: (year: number) => void;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onOpenComponents?: () => void;
  onOpenSettings?: () => void;
  onInteractionStart?: () => void;
  onInteractionEnd?: () => void;
}

const RUN_STATUS_FILTERS: { key: string; label: string }[] = [
  { key: 'ALL', label: 'All' },
  { key: 'DRAFT', label: 'Draft' },
  { key: 'LOCKED', label: 'Locked' },
  { key: 'PAYMENT_CONFIRMED', label: 'Paid' },
  { key: 'RELEASED', label: 'Released' },
  { key: 'GENERATED', label: 'Generated' },
];

const STRUCTURE_FILTERS: { key: string; label: string }[] = [
  { key: 'ALL', label: 'All' },
  { key: 'ACTIVE', label: 'Active' },
  { key: 'INACTIVE', label: 'Inactive' },
];

export const AdminPayrollFilterBar: React.FC<AdminPayrollFilterBarProps> = ({
  mode,
  searchTerm,
  onSearchChange,
  selectedStatus,
  onSelectStatus,
  statusCounts,
  selectedMonth,
  selectedYear,
  onChangeMonth,
  onChangeYear,
  onPrevMonth,
  onNextMonth,
  onOpenComponents,
  onOpenSettings,
  onInteractionStart,
  onInteractionEnd,
}) => {
  const { isDark } = useTheme();
  const [showPeriodPicker, setShowPeriodPicker] = useState(false);

  const yearsList = useMemo(() => {
    const cur = new Date().getFullYear();
    const base = [2023, 2024, 2025, 2026, 2027, cur - 1, cur, cur + 1];
    if (!base.includes(selectedYear)) base.push(selectedYear);
    return Array.from(new Set(base)).sort((a, b) => a - b);
  }, [selectedYear]);

  const chips = mode === 'runs' ? RUN_STATUS_FILTERS : STRUCTURE_FILTERS;

  return (
    <View style={styles.container}>
      {/* Search Row */}
      <View style={styles.searchRow}>
        <View
          style={[
            styles.searchBar,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
        >
          <Feather
            name="search"
            size={14}
            color={isDark ? '#737373' : '#94a3b8'}
            style={styles.searchIcon}
          />
          <TextInput
            style={[
              styles.searchInput,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
            placeholder={
              mode === 'runs'
                ? 'Search employee name, dept, ID...'
                : 'Search employee structure...'
            }
            placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
            value={searchTerm}
            onChangeText={onSearchChange}
            clearButtonMode="while-editing"
          />
          {Boolean(searchTerm) && (
            <TouchableOpacity
              onPress={() => onSearchChange('')}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Feather
                name="x-circle"
                size={14}
                color={isDark ? '#737373' : '#94a3b8'}
              />
            </TouchableOpacity>
          )}
        </View>

        {mode === 'structures' && onOpenComponents ? (
          <TouchableOpacity
            style={[
              styles.componentsBtn,
              {
                backgroundColor: isDark ? '#141414' : '#ffffff',
                borderColor: isDark ? '#262626' : '#e2e8f0',
              },
            ]}
            onPress={onOpenComponents}
            activeOpacity={0.75}
          >
            <Feather name="grid" size={14} color={Brand.orange} />
            <Text
              style={[
                styles.componentsBtnText,
                { color: isDark ? '#e5e5e5' : '#0f172a' },
              ]}
            >
              Components
            </Text>
          </TouchableOpacity>
        ) : null}

        {onOpenSettings ? (
          <TouchableOpacity
            style={[
              styles.componentsBtn,
              {
                backgroundColor: isDark ? '#141414' : '#ffffff',
                borderColor: isDark ? '#262626' : '#e2e8f0',
              },
            ]}
            onPress={onOpenSettings}
            activeOpacity={0.75}
          >
            <Feather name="settings" size={14} color={Brand.orange} />
            <Text
              style={[
                styles.componentsBtnText,
                { color: isDark ? '#e5e5e5' : '#0f172a' },
              ]}
            >
              Config
            </Text>
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Month & Year Navigator for Payroll Runs */}
      {mode === 'runs' ? (
        <View
          style={[
            styles.periodBar,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
        >
          <TouchableOpacity
            style={[
              styles.periodArrowBtn,
              { backgroundColor: isDark ? '#1a1a1a' : '#f8fafc' },
            ]}
            onPress={onPrevMonth}
            activeOpacity={0.7}
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
          >
            <Feather
              name="chevron-left"
              size={16}
              color={isDark ? '#d4d4d4' : '#334155'}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.periodCenterBtn}
            onPress={() => setShowPeriodPicker(true)}
            activeOpacity={0.75}
          >
            <Feather name="calendar" size={13} color={Brand.orange} />
            <Text
              style={[
                styles.periodText,
                { color: isDark ? '#ffffff' : '#0f172a' },
              ]}
            >
              {MONTH_NAMES[selectedMonth - 1]} {selectedYear}
            </Text>
            <Feather
              name="chevron-down"
              size={13}
              color={isDark ? '#737373' : '#64748b'}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.periodArrowBtn,
              { backgroundColor: isDark ? '#1a1a1a' : '#f8fafc' },
            ]}
            onPress={onNextMonth}
            activeOpacity={0.7}
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
          >
            <Feather
              name="chevron-right"
              size={16}
              color={isDark ? '#d4d4d4' : '#334155'}
            />
          </TouchableOpacity>
        </View>
      ) : null}

      {/* Horizontal Filter Chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipsScroll}
        onTouchStart={onInteractionStart}
        onTouchEnd={onInteractionEnd}
        onScrollBeginDrag={onInteractionStart}
        onScrollEndDrag={onInteractionEnd}
        onMomentumScrollEnd={onInteractionEnd}
      >
        {chips.map((item) => {
          const isSelected = selectedStatus === item.key;
          const count = statusCounts[item.key] || 0;

          return (
            <TouchableOpacity
              key={item.key}
              style={[
                styles.chip,
                {
                  backgroundColor: isSelected
                    ? Brand.orange
                    : isDark
                    ? '#1a1a1a'
                    : '#ffffff',
                  borderColor: isSelected
                    ? Brand.orange
                    : isDark
                    ? '#262626'
                    : '#e2e8f0',
                },
              ]}
              onPress={() => onSelectStatus(item.key)}
              activeOpacity={0.75}
            >
              <Text
                style={[
                  styles.chipLabel,
                  {
                    color: isSelected
                      ? '#ffffff'
                      : isDark
                      ? '#a3a3a3'
                      : '#64748b',
                    fontWeight: isSelected ? '700' : '600',
                  },
                ]}
              >
                {item.label}
              </Text>
              {count > 0 ? (
                <View
                  style={[
                    styles.countBadge,
                    {
                      backgroundColor: isSelected
                        ? 'rgba(255, 255, 255, 0.25)'
                        : isDark
                        ? '#262626'
                        : '#f1f5f9',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.countText,
                      {
                        color: isSelected
                          ? '#ffffff'
                          : isDark
                          ? '#737373'
                          : '#94a3b8',
                      },
                    ]}
                  >
                    {count}
                  </Text>
                </View>
              ) : null}
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Month & Year Picker Modal */}
      <Modal
        visible={showPeriodPicker}
        transparent
        animationType="fade"
        onRequestClose={() => setShowPeriodPicker(false)}
      >
        <View style={styles.pickerBackdrop}>
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={() => setShowPeriodPicker(false)}
          />
          <View
            style={[
              styles.pickerCard,
              {
                backgroundColor: isDark ? '#141414' : '#ffffff',
                borderColor: isDark ? '#262626' : '#e2e8f0',
              },
            ]}
          >
            <View style={styles.pickerHeader}>
              <Text
                style={[
                  styles.pickerTitle,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                Select Payroll Period
              </Text>
              <TouchableOpacity onPress={() => setShowPeriodPicker(false)}>
                <Feather
                  name="x"
                  size={18}
                  color={isDark ? '#a3a3a3' : '#64748b'}
                />
              </TouchableOpacity>
            </View>

            <Text
              style={[
                styles.pickerSectionLabel,
                { color: isDark ? '#737373' : '#94a3b8' },
              ]}
            >
              YEAR
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.yearsRow}
            >
              {yearsList.map((yr) => {
                const active = selectedYear === yr;
                return (
                  <TouchableOpacity
                    key={yr}
                    style={[
                      styles.yearPill,
                      {
                        backgroundColor: active
                          ? Brand.orange
                          : isDark
                          ? '#1f1f1f'
                          : '#f8fafc',
                        borderColor: active
                          ? Brand.orange
                          : isDark
                          ? '#262626'
                          : '#e2e8f0',
                      },
                    ]}
                    onPress={() => onChangeYear(yr)}
                  >
                    <Text
                      style={[
                        styles.yearPillText,
                        { color: active ? '#ffffff' : isDark ? '#d4d4d4' : '#334155' },
                      ]}
                    >
                      {yr}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <Text
              style={[
                styles.pickerSectionLabel,
                { color: isDark ? '#737373' : '#94a3b8', marginTop: 14 },
              ]}
            >
              MONTH
            </Text>
            <View style={styles.monthsGrid}>
              {MONTH_SHORT.map((mLabel, idx) => {
                const monthVal = idx + 1;
                const active = selectedMonth === monthVal;
                return (
                  <TouchableOpacity
                    key={mLabel}
                    style={[
                      styles.monthCell,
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
                    onPress={() => {
                      onChangeMonth(monthVal);
                      setShowPeriodPicker(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.monthCellText,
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
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginBottom: 10,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 42,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    paddingVertical: 0,
  },
  componentsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 42,
    paddingHorizontal: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  componentsBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  periodBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 14,
    borderWidth: 1,
    padding: 5,
    marginBottom: 10,
  },
  periodArrowBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  periodCenterBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 6,
  },
  periodText: {
    fontSize: 13.5,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  chipsScroll: {
    flexDirection: 'row',
    gap: 8,
    paddingBottom: 4,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
    borderWidth: 1,
  },
  chipLabel: {
    fontSize: 12,
  },
  countBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 8,
  },
  countText: {
    fontSize: 10,
    fontWeight: '700',
  },
  pickerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    padding: 20,
  },
  pickerCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 18,
  },
  pickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  pickerTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  pickerSectionLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.7,
    marginBottom: 8,
  },
  yearsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  yearPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  yearPillText: {
    fontSize: 13,
    fontWeight: '700',
  },
  monthsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  monthCell: {
    width: '23%',
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthCellText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
});

