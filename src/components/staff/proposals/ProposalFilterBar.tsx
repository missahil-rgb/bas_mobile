// Breadcrumb: bas_mobile/src/components/staff/proposals/ProposalFilterBar.tsx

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
import { ProposalTabKey, ProposalTabCounts } from '../../../services/crmProposalService';

interface ProposalFilterBarProps {
  searchTerm: string;
  onSearchChange: (text: string) => void;
  activeTab: ProposalTabKey;
  onTabChange: (tab: ProposalTabKey) => void;
  stats?: ProposalTabCounts;
  startDate?: string;
  endDate?: string;
  onOpenCalendar?: () => void;
  onClearDateRange?: () => void;
}

export const ProposalFilterBar: React.FC<ProposalFilterBarProps> = ({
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

  const tabs: { key: ProposalTabKey; label: string; count?: number }[] = [
    { key: 'ACTIVE', label: 'Active & Rework', count: stats?.ACTIVE },
    { key: 'PENDING_REVIEW', label: 'Awaiting Approval', count: stats?.PENDING_REVIEW },
    { key: 'MY_REQUESTS', label: 'Requested By Me', count: stats?.MY_REQUESTS },
    { key: 'COMPLETED', label: 'Completed', count: stats?.COMPLETED },
    { key: 'ALL', label: 'All Records', count: stats?.ALL },
  ];

  const hasDateFilter = Boolean(startDate && endDate);

  return (
    <View style={styles.container}>
      {/* Search & Date Filter Row */}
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
            size={15}
            color={isDark ? '#737373' : '#94a3b8'}
            style={styles.searchIcon}
          />
          <TextInput
            style={[styles.searchInput, { color: isDark ? '#ffffff' : '#0f172a' }]}
            placeholder="Search proposals, leads, opps..."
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
                size={14}
                color={isDark ? '#737373' : '#94a3b8'}
              />
            </TouchableOpacity>
          )}
        </View>

        {/* Date Filter Button */}
        {onOpenCalendar && (
          <TouchableOpacity
            style={[
              styles.dateFilterBtn,
              hasDateFilter && styles.dateFilterBtnActive,
              {
                backgroundColor: hasDateFilter
                  ? isDark
                    ? '#312e81'
                    : '#ede9fe'
                  : isDark
                  ? '#1a1a1a'
                  : '#ffffff',
                borderColor: hasDateFilter
                  ? '#8b5cf6'
                  : isDark
                  ? '#262626'
                  : '#e2e8f0',
              },
            ]}
            onPress={onOpenCalendar}
            activeOpacity={0.7}
          >
            <Feather
              name="calendar"
              size={14}
              color={hasDateFilter ? '#8b5cf6' : isDark ? '#a3a3a3' : '#64748b'}
            />
            {hasDateFilter ? (
              <View style={styles.dateFilterTextWrapper}>
                <Text
                  style={[styles.dateFilterText, { color: '#8b5cf6', fontWeight: '700' }]}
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
                    <Feather name="x" size={12} color="#8b5cf6" />
                  </TouchableOpacity>
                )}
              </View>
            ) : null}
          </TouchableOpacity>
        )}
      </View>

      {/* Horizontal Tabs Scroll */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.tabsScrollContent}
        style={styles.tabsScrollView}
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.key;
          const count = tab.count ?? 0;

          return (
            <TouchableOpacity
              key={tab.key}
              style={[
                styles.tabPill,
                {
                  backgroundColor: isActive
                    ? isDark
                      ? '#2e1065'
                      : '#f5f3ff'
                    : isDark
                    ? '#1a1a1a'
                    : '#ffffff',
                  borderColor: isActive
                    ? '#8b5cf6'
                    : isDark
                    ? '#262626'
                    : '#e2e8f0',
                },
              ]}
              onPress={() => onTabChange(tab.key)}
              activeOpacity={0.75}
            >
              <Text
                style={[
                  styles.tabLabel,
                  {
                    color: isActive
                      ? isDark
                        ? '#c4b5fd'
                        : '#7c3aed'
                      : isDark
                      ? '#a3a3a3'
                      : '#64748b',
                    fontWeight: isActive ? '800' : '600',
                  },
                ]}
              >
                {tab.label}
              </Text>

              <View
                style={[
                  styles.countBadge,
                  {
                    backgroundColor: isActive
                      ? isDark
                        ? '#5b21b6'
                        : '#ddd6fe'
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
                      color: isActive
                        ? isDark
                          ? '#ffffff'
                          : '#6d28d9'
                        : isDark
                        ? '#a3a3a3'
                        : '#64748b',
                    },
                  ]}
                >
                  {count}
                </Text>
              </View>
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
    marginBottom: 8,
  },
  topFilterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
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
    fontSize: 13,
    fontWeight: '500',
    paddingVertical: 0,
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
  tabsScrollView: {
    flexGrow: 0,
  },
  tabsScrollContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 2,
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
  tabLabel: {
    fontSize: 12,
  },
  countBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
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

