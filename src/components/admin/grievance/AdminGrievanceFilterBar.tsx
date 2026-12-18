// Breadcrumb: bas_mobile/src/components/admin/grievance/AdminGrievanceFilterBar.tsx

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

export interface AdminGrievanceFilterBarProps {
  searchTerm: string;
  onSearchChange: (text: string) => void;
  selectedStatus: string;
  onSelectStatus: (status: string) => void;
  statusCounts: {
    ALL: number;
    OPEN: number;
    IN_PROGRESS: number;
    RESOLVED: number;
    CLOSED: number;
    REJECTED: number;
  };
  selectedCategory: string;
  onSelectCategory: (cat: string) => void;
  activeFilterCount?: number;
  onOpenFilters?: () => void;
  onResetFilters?: () => void;
  isFiltered?: boolean;
}

const STATUS_TABS = [
  { key: 'ALL', label: 'All' },
  { key: 'OPEN', label: 'Open' },
  { key: 'IN_PROGRESS', label: 'In Progress' },
  { key: 'RESOLVED', label: 'Resolved' },
  { key: 'CLOSED', label: 'Closed' },
  { key: 'REJECTED', label: 'Rejected' },
];

const CATEGORIES = [
  { key: 'ALL', label: 'All Categories', icon: 'grid' },
  { key: 'HR', label: 'HR & People', icon: 'users' },
  { key: 'PAYROLL', label: 'Payroll', icon: 'dollar-sign' },
  { key: 'FINANCE', label: 'Finance', icon: 'credit-card' },
  { key: 'IT', label: 'IT & Tech', icon: 'monitor' },
  { key: 'WORKPLACE', label: 'Workplace', icon: 'briefcase' },
  { key: 'OTHER', label: 'Other', icon: 'help-circle' },
];

export const AdminGrievanceFilterBar: React.FC<AdminGrievanceFilterBarProps> = ({
  searchTerm,
  onSearchChange,
  selectedStatus,
  onSelectStatus,
  statusCounts,
  selectedCategory,
  onSelectCategory,
  activeFilterCount = 0,
  onOpenFilters,
  onResetFilters,
  isFiltered,
}) => {
  const { isDark } = useTheme();

  return (
    <View style={styles.container}>
      {/* Search Bar Row */}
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
            placeholder="Search by ticket #TK, staff, category, title..."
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

        {onOpenFilters && (
          <TouchableOpacity
            style={[
              styles.filterBtn,
              {
                backgroundColor:
                  activeFilterCount > 0
                    ? isDark
                      ? primaryAlpha(0.16)
                      : Brand.orangeBg
                    : isDark
                      ? '#141414'
                      : '#ffffff',
                borderColor:
                  activeFilterCount > 0
                    ? Brand.orange
                    : isDark
                      ? '#262626'
                      : '#e2e8f0',
              },
            ]}
            onPress={() => {
              hapticFeedback.selection();
              onOpenFilters();
            }}
            activeOpacity={0.75}
          >
            <Feather
              name="sliders"
              size={15}
              color={
                activeFilterCount > 0
                  ? Brand.orange
                  : isDark
                    ? '#a3a3a3'
                    : '#475569'
              }
            />
            {activeFilterCount > 0 && (
              <View style={styles.filterBadge}>
                <Text style={styles.filterBadgeText}>{activeFilterCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        )}

        {onResetFilters &&
          Boolean(
            isFiltered ||
              activeFilterCount > 0 ||
              Boolean(searchTerm.trim()) ||
              selectedStatus !== 'ALL' ||
              selectedCategory !== 'ALL'
          ) ? (
          <TouchableOpacity
            style={[
              styles.resetBtn,
              {
                backgroundColor: isDark
                  ? primaryAlpha(0.16)
                  : Brand.orangeBg,
                borderColor: Brand.orange,
              },
            ]}
            onPress={() => {
              hapticFeedback.medium();
              onResetFilters();
            }}
            activeOpacity={0.75}
            accessibilityLabel="Reset all filters"
          >
            <Feather name="rotate-ccw" size={14} color={Brand.orange} />
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Horizontal Status Chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipsScroll}
      >
        {STATUS_TABS.map((item) => {
          const isSelected = selectedStatus === item.key;
          const count =
            statusCounts[item.key as keyof typeof statusCounts] ?? 0;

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
              onPress={() => {
                hapticFeedback.selection();
                onSelectStatus(item.key);
              }}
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
              {count > 0 && (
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
                      styles.countBadgeText,
                      {
                        color: isSelected
                          ? '#ffffff'
                          : isDark
                            ? '#a3a3a3'
                            : '#64748b',
                      },
                    ]}
                  >
                    {count}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Horizontal Category Chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categoryScroll}
      >
        {CATEGORIES.map((cat) => {
          const isCatSelected = selectedCategory === cat.key;
          return (
            <TouchableOpacity
              key={cat.key}
              style={[
                styles.catPill,
                {
                  backgroundColor: isCatSelected
                    ? isDark
                      ? 'rgba(99, 102, 241, 0.2)'
                      : '#eef2ff'
                    : isDark
                      ? '#1a1a1a'
                      : '#f8fafc',
                  borderColor: isCatSelected
                    ? '#6366f1'
                    : isDark
                      ? '#2a2a2a'
                      : '#e2e8f0',
                },
              ]}
              onPress={() => {
                hapticFeedback.selection();
                onSelectCategory(cat.key);
              }}
              activeOpacity={0.7}
            >
              <Feather
                name={cat.icon as any}
                size={11}
                color={
                  isCatSelected
                    ? '#6366f1'
                    : isDark
                      ? '#737373'
                      : '#94a3b8'
                }
              />
              <Text
                style={[
                  styles.catPillText,
                  {
                    color: isCatSelected
                      ? isDark
                        ? '#ffffff'
                        : '#4f46e5'
                      : isDark
                        ? '#a3a3a3'
                        : '#64748b',
                    fontWeight: isCatSelected ? '700' : '500',
                  },
                ]}
              >
                {cat.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 6,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    height: 42,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
  },
  filterBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  filterBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: Brand.orange,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  filterBadgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#ffffff',
  },
  resetBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    paddingVertical: 0,
  },
  chipsScroll: {
    paddingHorizontal: 16,
    gap: 8,
    paddingBottom: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 1,
  },
  chipLabel: {
    fontSize: 12,
  },
  countBadge: {
    marginLeft: 6,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 10,
  },
  countBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  categoryScroll: {
    paddingHorizontal: 16,
    gap: 6,
    paddingBottom: 4,
  },
  catPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  catPillText: {
    fontSize: 11,
  },
});
