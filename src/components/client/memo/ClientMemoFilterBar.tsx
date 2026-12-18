import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { hapticFeedback } from '../../../utils/haptics';
import { DateRangeCalendar } from '../../common/DateRangeCalendar';

export interface ClientMemoFilterBarProps {
  searchTerm: string;
  onSearchChange: (text: string) => void;
  selectedStatus: string;
  onSelectStatus: (status: string) => void;
  startDate: Date | null;
  endDate: Date | null;
  onChangeDateRange: (start: Date | null, end: Date | null) => void;
  onReset: () => void;
  isFiltered?: boolean;
  statusCounts: Record<string, number>;
}

const STATUS_OPTIONS: Array<{
  key: string;
  label: string;
  dotColor?: string;
}> = [
  { key: 'ALL', label: 'All Status' },
  { key: 'PENDING', label: 'Pending', dotColor: '#f97316' },
  { key: 'IN_PROGRESS', label: 'In Progress', dotColor: '#3b82f6' },
  { key: 'COMPLETED', label: 'Completed', dotColor: '#10b981' },
  { key: 'OVERDUE', label: 'Overdue', dotColor: '#ef4444' },
];

const formatShortDate = (d: Date) =>
  d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });

const toYmd = (d: Date | null): string => {
  if (!d) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const parseYmd = (ymd: string, endOfDay = false): Date | null => {
  if (!ymd) return null;
  const [y, m, d] = ymd.split('-').map(Number);
  if (!y || !m || !d) return null;
  return endOfDay
    ? new Date(y, m - 1, d, 23, 59, 59, 999)
    : new Date(y, m - 1, d, 0, 0, 0, 0);
};

export const ClientMemoFilterBar: React.FC<ClientMemoFilterBarProps> = ({
  searchTerm,
  onSearchChange,
  selectedStatus,
  onSelectStatus,
  startDate,
  endDate,
  onChangeDateRange,
  onReset,
  isFiltered = false,
  statusCounts,
}) => {
  const { isDark } = useTheme();
  const [dateModalOpen, setDateModalOpen] = useState(false);

  const dateLabel =
    startDate && endDate
      ? `${formatShortDate(startDate)} – ${formatShortDate(endDate)}`
      : startDate
        ? `From ${formatShortDate(startDate)}`
        : 'Select date range';

  return (
    <View style={styles.container}>
      {/* Search + Date Range + Reset + Refresh */}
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
          />
          <TextInput
            style={[
              styles.searchInput,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
            placeholder="Search memos..."
            placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
            value={searchTerm}
            onChangeText={onSearchChange}
            clearButtonMode="while-editing"
          />
          {Boolean(searchTerm) && (
            <TouchableOpacity
              onPress={() => {
                hapticFeedback.selection();
                onSearchChange('');
              }}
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

        <TouchableOpacity
          style={[
            styles.iconBtn,
            {
              backgroundColor:
                startDate || endDate
                  ? isDark
                    ? primaryAlpha(0.16)
                    : Brand.orangeBg
                  : isDark
                    ? '#141414'
                    : '#ffffff',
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
            setDateModalOpen(true);
          }}
          activeOpacity={0.78}
        >
          <Feather
            name="calendar"
            size={15}
            color={
              startDate || endDate
                ? Brand.orange
                : isDark
                  ? '#a3a3a3'
                  : '#64748b'
            }
          />
        </TouchableOpacity>

        {isFiltered ? (
          <TouchableOpacity
            style={[
              styles.iconBtn,
              {
                backgroundColor: isDark ? primaryAlpha(0.16) : Brand.orangeBg,
                borderColor: Brand.orange,
              },
            ]}
            onPress={() => {
              hapticFeedback.selection();
              onReset();
            }}
            activeOpacity={0.78}
          >
            <Feather name="rotate-ccw" size={15} color={Brand.orange} />
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Status Filter Chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipsRow}
      >

        {STATUS_OPTIONS.map((opt) => {
          const active = selectedStatus === opt.key;
          return (
            <TouchableOpacity
              key={opt.key}
              style={[
                styles.statusChip,
                {
                  backgroundColor: active
                    ? Brand.orange
                    : isDark
                      ? '#141414'
                      : '#ffffff',
                  borderColor: active
                    ? Brand.orange
                    : isDark
                      ? '#262626'
                      : '#e2e8f0',
                },
              ]}
              onPress={() => {
                hapticFeedback.selection();
                onSelectStatus(opt.key);
              }}
              activeOpacity={0.78}
            >
              {opt.dotColor ? (
                <View
                  style={[
                    styles.statusDot,
                    { backgroundColor: active ? '#ffffff' : opt.dotColor },
                  ]}
                />
              ) : null}
              <Text
                style={[
                  styles.chipText,
                  {
                    color: active
                      ? '#ffffff'
                      : isDark
                        ? '#d4d4d4'
                        : '#475569',
                  },
                ]}
              >
                {opt.label} ({statusCounts[opt.key] ?? 0})
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Date Range Calendar */}
      <DateRangeCalendar
        visible={dateModalOpen}
        onClose={() => setDateModalOpen(false)}
        startDate={toYmd(startDate)}
        endDate={toYmd(endDate)}
        title="Select Date Range"
        onApply={(range) => {
          hapticFeedback.selection();
          onChangeDateRange(
            parseYmd(range.startDate, false),
            parseYmd(range.endDate, true)
          );
          setDateModalOpen(false);
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 12,
    gap: 10,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
  },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipsRow: {
    gap: 8,
    paddingVertical: 2,
  },
  dateChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  statusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    padding: 24,
  },
  dateSheet: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
  dateSheetTitle: {
    fontSize: 16,
    fontWeight: '800',
    padding: 16,
  },
  presetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  presetText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
