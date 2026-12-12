// Breadcrumb: bas_mobile/src/components/staff/followups/FollowupFilterBar.tsx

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
import { Brand } from '../../../constants/theme';
import { FollowupStatsSummary } from '../../../services/crmFollowupService';

export type FollowupTabKey = 'PENDING' | 'OVERDUE' | 'ALL' | 'COMPLETED';

interface FollowupFilterBarProps {
  searchTerm: string;
  onSearchChange: (text: string) => void;
  activeTab: FollowupTabKey;
  onTabChange: (tab: FollowupTabKey) => void;
  stats?: FollowupStatsSummary;
  startDate?: string;
  endDate?: string;
  onOpenCalendar?: () => void;
  onClearDateRange?: () => void;
}

export const FollowupFilterBar: React.FC<FollowupFilterBarProps> = ({
  searchTerm,
  onSearchChange,
  activeTab,
  onTabChange,
  stats,
  startDate,
  endDate,
  onOpenCalendar,
  onClearDateRange,
}) => {
  const { isDark } = useTheme();

  const tabs: { key: FollowupTabKey; label: string; count?: number }[] = [
    { key: 'PENDING', label: 'Pending & Future', count: stats?.pendingCount },
    { key: 'OVERDUE', label: 'Overdue', count: stats?.overdueCount },
    { key: 'ALL', label: 'All Records', count: stats?.allCount },
    { key: 'COMPLETED', label: 'Completed', count: stats?.completedCount },
  ];

  const hasDateFilter = Boolean(startDate);

  return (
    <View style={styles.container}>
      {/* Search Input Bar & Calendar Button in a Single Row */}
      <View style={styles.topFilterRow}>
        <View
          style={[
            styles.searchBar,
            {
              backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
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
            placeholder="Search by contact, company, deal..."
            placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
            value={searchTerm}
            onChangeText={onSearchChange}
            returnKeyType="search"
            autoCapitalize="none"
          />
          {searchTerm.length > 0 && (
            <TouchableOpacity
              onPress={() => onSearchChange('')}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather
                name="x-circle"
                size={15}
                color={isDark ? '#737373' : '#94a3b8'}
              />
            </TouchableOpacity>
          )}
        </View>

        {/* Date Filter Calendar Button Beside Search Bar */}
        {onOpenCalendar && (
          <TouchableOpacity
            style={[
              styles.dateFilterBtn,
              hasDateFilter && styles.dateFilterBtnActive,
              {
                backgroundColor: hasDateFilter
                  ? isDark
                    ? '#2a170d'
                    : Brand.orangeBg
                  : isDark
                  ? '#1a1a1a'
                  : '#ffffff',
                borderColor: hasDateFilter
                  ? Brand.orange
                  : isDark
                  ? '#262626'
                  : '#e2e8f0',
              },
            ]}
            onPress={onOpenCalendar}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Filter by date"
          >
            <Feather
              name="calendar"
              size={15}
              color={hasDateFilter ? Brand.orange : isDark ? '#a3a3a3' : '#64748b'}
            />
            {hasDateFilter ? (
              <View style={styles.dateFilterTextWrapper}>
                <Text
                  style={[styles.dateFilterText, { color: Brand.orange, fontWeight: '700' }]}
                  numberOfLines={1}
                >
                  {startDate}
                </Text>
                {onClearDateRange && (
                  <TouchableOpacity
                    onPress={(e) => {
                      e.stopPropagation();
                      onClearDateRange();
                    }}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Feather name="x" size={12} color={Brand.orange} />
                  </TouchableOpacity>
                )}
              </View>
            ) : null}
          </TouchableOpacity>
        )}
      </View>

      {/* Horizontal Tabs Filter Row */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.tabsScrollContent}
        style={styles.tabsScroll}
      >
        {tabs.map((tab) => {
          const isSelected = activeTab === tab.key;
          const isOverdue = tab.key === 'OVERDUE' && (tab.count ?? 0) > 0;

          return (
            <TouchableOpacity
              key={tab.key}
              style={[
                styles.tabPill,
                {
                  backgroundColor: isSelected
                    ? isDark
                      ? '#312e81'
                      : '#e0e7ff'
                    : isDark
                    ? '#1a1a1a'
                    : '#f1f5f9',
                  borderColor: isSelected
                    ? isDark
                      ? '#6366f1'
                      : '#4f46e5'
                    : isDark
                    ? '#262626'
                    : '#e2e8f0',
                },
              ]}
              onPress={() => onTabChange(tab.key)}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.tabPillText,
                  {
                    color: isSelected
                      ? isDark
                        ? '#c7d2fe'
                        : '#3730a3'
                      : isDark
                      ? '#a3a3a3'
                      : '#64748b',
                    fontWeight: isSelected ? '800' : '600',
                  },
                ]}
              >
                {tab.label}
              </Text>

              {tab.count !== undefined && (
                <View
                  style={[
                    styles.countBadge,
                    {
                      backgroundColor: isSelected
                        ? isDark
                          ? '#4f46e5'
                          : '#4338ca'
                        : isOverdue
                        ? '#ef4444'
                        : isDark
                        ? '#262626'
                        : '#e2e8f0',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.countBadgeText,
                      {
                        color: isSelected || isOverdue
                          ? '#ffffff'
                          : isDark
                          ? '#a3a3a3'
                          : '#64748b',
                      },
                    ]}
                  >
                    {tab.count}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingBottom: 8,
    gap: 10,
  },
  topFilterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    height: '100%',
    fontSize: 13,
    padding: 0,
  },
  dateFilterBtn: {
    height: 42,
    minWidth: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 10,
    gap: 6,
  },
  dateFilterBtnActive: {
    paddingHorizontal: 10,
  },
  dateFilterTextWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dateFilterText: {
    fontSize: 11,
  },
  tabsScroll: {
    flexGrow: 0,
  },
  tabsScrollContent: {
    gap: 8,
    paddingRight: 8,
  },
  tabPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
    gap: 6,
  },
  tabPillText: {
    fontSize: 11.5,
  },
  countBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    minWidth: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countBadgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
});
