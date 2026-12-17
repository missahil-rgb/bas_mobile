import React, { useState } from 'react';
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
import { Brand, primaryAlpha } from '../../../constants/theme';
import { hapticFeedback } from '../../../utils/haptics';
import { DateRangeCalendar } from '../../common/DateRangeCalendar';

export interface ClientChallanFilterBarProps {
  searchTerm: string;
  onSearchChange: (text: string) => void;
  selectedType: string;
  onSelectType: (type: string) => void;
  typeCounts: Record<string, number>;
  selectedMonth: string;
  onSelectMonth: (month: string) => void;
  selectedYear: string;
  onSelectYear: (year: string) => void;
  startDate: Date | null;
  endDate: Date | null;
  onChangeDateRange: (start: Date | null, end: Date | null) => void;
  onReset: () => void;
  isFiltered: boolean;
}

const TYPE_OPTIONS = [
  { key: 'ALL', label: 'All Types' },
  { key: 'GST', label: 'GST' },
  { key: 'TDS', label: 'TDS' },
  { key: 'INCOME TAX', label: 'Income Tax' },
  { key: 'PT', label: 'PT' },
  { key: 'OTHER', label: 'Other' },
];

const MONTHS = [
  'All Months',
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const currentYear = new Date().getFullYear();
const YEARS = [
  'All Years',
  ...Array.from({ length: currentYear - 1999 }, (_, i) => String(currentYear - i)),
];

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

export const ClientChallanFilterBar: React.FC<ClientChallanFilterBarProps> = ({
  searchTerm,
  onSearchChange,
  selectedType,
  onSelectType,
  typeCounts,
  selectedMonth,
  onSelectMonth,
  selectedYear,
  onSelectYear,
  startDate,
  endDate,
  onChangeDateRange,
  onReset,
  isFiltered,
}) => {
  const { isDark } = useTheme();
  const [dateModalOpen, setDateModalOpen] = useState(false);
  const [periodModal, setPeriodModal] = useState<'MONTH' | 'YEAR' | null>(null);

  return (
    <View style={styles.container}>
      {/* Search + Calendar + Conditional Reset */}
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
          <Feather name="search" size={14} color={isDark ? '#737373' : '#94a3b8'} />
          <TextInput
            style={[styles.searchInput, { color: isDark ? '#ffffff' : '#0f172a' }]}
            placeholder="Search Firm, File No, Ref No..."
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
              <Feather name="x-circle" size={14} color={isDark ? '#737373' : '#94a3b8'} />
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
            color={startDate || endDate ? Brand.orange : isDark ? '#a3a3a3' : '#64748b'}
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

      {/* Month & Year + Type Filter Chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipsRow}
      >
        <TouchableOpacity
          style={[
            styles.periodChip,
            {
              backgroundColor: selectedMonth
                ? isDark
                  ? primaryAlpha(0.16)
                  : Brand.orangeBg
                : isDark
                  ? '#141414'
                  : '#ffffff',
              borderColor: selectedMonth
                ? Brand.orange
                : isDark
                  ? '#262626'
                  : '#e2e8f0',
            },
          ]}
          onPress={() => {
            hapticFeedback.selection();
            setPeriodModal('MONTH');
          }}
        >
          <Text
            style={[
              styles.chipText,
              { color: selectedMonth ? Brand.orange : isDark ? '#d4d4d4' : '#475569' },
            ]}
          >
            {selectedMonth || 'All Months'}
          </Text>
          <Feather
            name="chevron-down"
            size={12}
            color={selectedMonth ? Brand.orange : isDark ? '#a3a3a3' : '#64748b'}
          />
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.periodChip,
            {
              backgroundColor: selectedYear
                ? isDark
                  ? primaryAlpha(0.16)
                  : Brand.orangeBg
                : isDark
                  ? '#141414'
                  : '#ffffff',
              borderColor: selectedYear
                ? Brand.orange
                : isDark
                  ? '#262626'
                  : '#e2e8f0',
            },
          ]}
          onPress={() => {
            hapticFeedback.selection();
            setPeriodModal('YEAR');
          }}
        >
          <Text
            style={[
              styles.chipText,
              { color: selectedYear ? Brand.orange : isDark ? '#d4d4d4' : '#475569' },
            ]}
          >
            {selectedYear || 'All Years'}
          </Text>
          <Feather
            name="chevron-down"
            size={12}
            color={selectedYear ? Brand.orange : isDark ? '#a3a3a3' : '#64748b'}
          />
        </TouchableOpacity>

        {TYPE_OPTIONS.map((opt) => {
          const active = selectedType === opt.key;
          return (
            <TouchableOpacity
              key={opt.key}
              style={[
                styles.typeChip,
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
                onSelectType(opt.key);
              }}
              activeOpacity={0.78}
            >
              <Text
                style={[
                  styles.chipText,
                  { color: active ? '#ffffff' : isDark ? '#d4d4d4' : '#475569' },
                ]}
              >
                {opt.label} ({typeCounts[opt.key] ?? 0})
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
        title="Filter Challans by Date"
        onApply={(range) => {
          hapticFeedback.selection();
          onChangeDateRange(
            parseYmd(range.startDate, false),
            parseYmd(range.endDate, true)
          );
          setDateModalOpen(false);
        }}
      />

      {/* Month / Year Picker Modal */}
      <Modal
        visible={!!periodModal}
        transparent
        animationType="fade"
        onRequestClose={() => setPeriodModal(null)}
      >
        <TouchableOpacity
          style={styles.modalBackdrop}
          activeOpacity={1}
          onPress={() => setPeriodModal(null)}
        >
          <View
            style={[
              styles.pickerCard,
              {
                backgroundColor: isDark ? '#18181b' : '#ffffff',
                borderColor: isDark ? '#27272a' : '#e2e8f0',
              },
            ]}
          >
            <Text style={[styles.pickerTitle, { color: isDark ? '#ffffff' : '#0f172a' }]}>
              {periodModal === 'MONTH' ? 'Select Month' : 'Select Year'}
            </Text>
            <ScrollView style={{ maxHeight: 320 }}>
              {(periodModal === 'MONTH' ? MONTHS : YEARS).map((val) => {
                const isAll = val === 'All Months' || val === 'All Years';
                const current = periodModal === 'MONTH' ? selectedMonth : selectedYear;
                const active = isAll ? !current : current === val;
                return (
                  <TouchableOpacity
                    key={val}
                    style={[
                      styles.pickerRow,
                      { borderTopColor: isDark ? '#27272a' : '#f1f5f9' },
                    ]}
                    onPress={() => {
                      hapticFeedback.selection();
                      if (periodModal === 'MONTH') onSelectMonth(isAll ? '' : val);
                      else onSelectYear(isAll ? '' : val);
                      setPeriodModal(null);
                    }}
                  >
                    <Text
                      style={[
                        styles.pickerRowText,
                        { color: active ? Brand.orange : isDark ? '#e4e4e7' : '#1e293b' },
                      ]}
                    >
                      {val}
                    </Text>
                    {active ? <Feather name="check" size={16} color={Brand.orange} /> : null}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { marginBottom: 12, gap: 10 },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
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
  searchInput: { flex: 1, fontSize: 13.5 },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipsRow: { gap: 8, paddingVertical: 2 },
  periodChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  typeChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  chipText: { fontSize: 12, fontWeight: '700' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    padding: 24,
  },
  pickerCard: { borderRadius: 18, borderWidth: 1, overflow: 'hidden' },
  pickerTitle: { fontSize: 16, fontWeight: '800', padding: 16 },
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  pickerRowText: { fontSize: 14, fontWeight: '600' },
});
