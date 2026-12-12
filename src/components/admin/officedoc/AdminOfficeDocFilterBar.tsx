// Breadcrumb: bas_mobile/src/components/admin/officedoc/AdminOfficeDocFilterBar.tsx

import React from 'react';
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
import { OfficeDocFlowFilter } from './adminOfficeDocService';

export interface AdminOfficeDocFilterBarProps {
  docsCount: number;
  searchTerm: string;
  onSearchChange: (text: string) => void;
  flowFilter: OfficeDocFlowFilter;
  onFlowChange: (flow: OfficeDocFlowFilter) => void;
  flowCounts: Record<OfficeDocFlowFilter, number>;
  isConfidentialOnly: boolean;
  onToggleConfidential: () => void;
  confidentialCount: number;
  sortLabel: string;
  onCycleSort: () => void;
  startDate: string;
  endDate: string;
  onOpenDateFilter: () => void;
  onClearDateFilter?: () => void;
}

export const AdminOfficeDocFilterBar: React.FC<AdminOfficeDocFilterBarProps> = ({
  docsCount,
  searchTerm,
  onSearchChange,
  flowFilter,
  onFlowChange,
  flowCounts,
  isConfidentialOnly,
  onToggleConfidential,
  confidentialCount,
  sortLabel,
  onCycleSort,
  startDate,
  endDate,
  onOpenDateFilter,
  onClearDateFilter,
}) => {
  const { isDark } = useTheme();
  const hasDateFilter = Boolean(startDate || endDate);

  const formatShortDate = (dateStr: string) => {
    const parts = dateStr.split('-');
    if (parts.length !== 3) return dateStr;
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const mIdx = parseInt(parts[1], 10) - 1;
    const day = parseInt(parts[2], 10);
    if (mIdx < 0 || mIdx > 11 || Number.isNaN(day)) return dateStr;
    return `${day} ${months[mIdx]}`;
  };

  const dateRangeLabel =
    startDate && endDate && startDate !== endDate
      ? `${formatShortDate(startDate)} - ${formatShortDate(endDate)}`
      : formatShortDate(startDate || endDate);

  return (
    <View style={styles.container}>
      {/* Search Bar & Date Range Filter Row */}
      <View style={styles.searchRow}>
        <View
          style={[
            styles.searchBarWrapper,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
        >
          <Feather
            name="search"
            size={16}
            color={isDark ? '#737373' : '#94a3b8'}
            style={styles.searchIcon}
          />
          <TextInput
            style={[styles.searchInput, { color: isDark ? '#ffffff' : '#0f172a' }]}
            placeholder="Search document title, party, staff..."
            placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
            value={searchTerm}
            onChangeText={onSearchChange}
            autoCapitalize="none"
            clearButtonMode="while-editing"
          />
          {searchTerm ? (
            <TouchableOpacity
              onPress={() => onSearchChange('')}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              style={styles.clearBtn}
            >
              <Feather name="x-circle" size={15} color={isDark ? '#737373' : '#94a3b8'} />
            </TouchableOpacity>
          ) : null}

          <View
            style={[
              styles.countPill,
              {
                backgroundColor: isDark ? '#1f1f1f' : '#f1f5f9',
              },
            ]}
          >
            <Text style={[styles.countPillText, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
              {docsCount} Docs
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={[
            styles.dateFilterBtn,
            {
              backgroundColor: hasDateFilter
                ? isDark
                  ? primaryAlpha(0.16)
                  : Brand.orangeBg
                : isDark
                  ? '#141414'
                  : '#ffffff',
              borderColor: hasDateFilter
                ? Brand.orange
                : isDark
                  ? '#262626'
                  : '#e2e8f0',
            },
          ]}
          onPress={() => {
            hapticFeedback.selection();
            onOpenDateFilter();
          }}
          activeOpacity={0.75}
        >
          <Feather
            name="calendar"
            size={17}
            color={hasDateFilter ? Brand.orange : isDark ? '#a3a3a3' : '#64748b'}
          />
          {hasDateFilter ? <View style={styles.activeDot} /> : null}
        </TouchableOpacity>
      </View>

      {/* Horizontal Filter Chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterScroll}
      >
        {hasDateFilter && onClearDateFilter ? (
          <TouchableOpacity
            style={[
              styles.chip,
              {
                backgroundColor: isDark ? primaryAlpha(0.16) : Brand.orangeBg,
                borderColor: Brand.orange,
              },
            ]}
            onPress={() => {
              hapticFeedback.selection();
              onClearDateFilter();
            }}
            activeOpacity={0.75}
          >
            <Feather
              name="calendar"
              size={12}
              color={Brand.orange}
              style={{ marginRight: 5 }}
            />
            <Text style={[styles.chipText, { color: Brand.orange }]}>
              {dateRangeLabel}
            </Text>
            <Feather
              name="x"
              size={13}
              color={Brand.orange}
              style={{ marginLeft: 5 }}
            />
          </TouchableOpacity>
        ) : null}
        {/* ALL Filter */}
        <TouchableOpacity
          style={[
            styles.chip,
            flowFilter === 'ALL' && [
              styles.chipActive,
              { backgroundColor: Brand.orange, borderColor: Brand.orange },
            ],
            flowFilter !== 'ALL' && {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
          onPress={() => {
            hapticFeedback.selection();
            onFlowChange('ALL');
          }}
          activeOpacity={0.7}
        >
          <Text
            style={[
              styles.chipText,
              flowFilter === 'ALL'
                ? styles.chipTextActive
                : { color: isDark ? '#a3a3a3' : '#64748b' },
            ]}
          >
            All ({flowCounts.ALL})
          </Text>
        </TouchableOpacity>

        {/* INWARD Filter */}
        <TouchableOpacity
          style={[
            styles.chip,
            flowFilter === 'INWARD' && [
              styles.chipActive,
              { backgroundColor: Brand.orange, borderColor: Brand.orange },
            ],
            flowFilter !== 'INWARD' && {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
          onPress={() => {
            hapticFeedback.selection();
            onFlowChange('INWARD');
          }}
          activeOpacity={0.7}
        >
          <Feather
            name="arrow-down-left"
            size={12}
            color={flowFilter === 'INWARD' ? '#ffffff' : '#10b981'}
            style={{ marginRight: 4 }}
          />
          <Text
            style={[
              styles.chipText,
              flowFilter === 'INWARD'
                ? styles.chipTextActive
                : { color: isDark ? '#a3a3a3' : '#64748b' },
            ]}
          >
            Inward ({flowCounts.INWARD})
          </Text>
        </TouchableOpacity>

        {/* OUTWARD Filter */}
        <TouchableOpacity
          style={[
            styles.chip,
            flowFilter === 'OUTWARD' && [
              styles.chipActive,
              { backgroundColor: Brand.orange, borderColor: Brand.orange },
            ],
            flowFilter !== 'OUTWARD' && {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
          onPress={() => {
            hapticFeedback.selection();
            onFlowChange('OUTWARD');
          }}
          activeOpacity={0.7}
        >
          <Feather
            name="arrow-up-right"
            size={12}
            color={flowFilter === 'OUTWARD' ? '#ffffff' : '#3b82f6'}
            style={{ marginRight: 4 }}
          />
          <Text
            style={[
              styles.chipText,
              flowFilter === 'OUTWARD'
                ? styles.chipTextActive
                : { color: isDark ? '#a3a3a3' : '#64748b' },
            ]}
          >
            Outward ({flowCounts.OUTWARD})
          </Text>
        </TouchableOpacity>

        {/* Confidential Filter Chip */}
        <TouchableOpacity
          style={[
            styles.chip,
            isConfidentialOnly && [
              styles.chipActive,
              { backgroundColor: Brand.orange, borderColor: Brand.orange },
            ],
            !isConfidentialOnly && {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
          onPress={() => {
            hapticFeedback.selection();
            onToggleConfidential();
          }}
          activeOpacity={0.7}
        >
          <Feather
            name="lock"
            size={12}
            color={isConfidentialOnly ? '#ffffff' : '#ef4444'}
            style={{ marginRight: 4 }}
          />
          <Text
            style={[
              styles.chipText,
              isConfidentialOnly
                ? styles.chipTextActive
                : { color: isDark ? '#a3a3a3' : '#64748b' },
            ]}
          >
            Confidential ({confidentialCount})
          </Text>
        </TouchableOpacity>

        {/* Sort Chip */}
        <TouchableOpacity
          style={[
            styles.chip,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
          onPress={() => {
            hapticFeedback.selection();
            onCycleSort();
          }}
          activeOpacity={0.7}
        >
          <Feather
            name="sliders"
            size={12}
            color={isDark ? '#a3a3a3' : '#64748b'}
            style={{ marginRight: 4 }}
          />
          <Text style={[styles.chipText, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
            Sort: {sortLabel}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    marginTop: 2,
    marginBottom: 8,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchBarWrapper: {
    flex: 1,
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  dateFilterBtn: {
    width: 42,
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeDot: {
    position: 'absolute',
    top: 7,
    right: 7,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: Brand.orange,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
    paddingVertical: 0,
  },
  clearBtn: {
    padding: 4,
    marginRight: 6,
  },
  countPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  countPillText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  filterScroll: {
    gap: 6,
    paddingVertical: 8,
    alignItems: 'center',
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  chipActive: {
    shadowColor: Brand.orange,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 2,
    elevation: 2,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  chipTextActive: {
    color: '#ffffff',
    fontWeight: '700',
  },
});
