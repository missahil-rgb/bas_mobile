// Breadcrumb: bas_mobile/src/components/staff/leads/LeadFilterBar.tsx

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

export interface LeadFilterBarProps {
  searchTerm: string;
  onSearchChange: (text: string) => void;
  selectedStatus: string;
  onSelectStatus: (status: string) => void;
  statusCounts: Record<string, number>;
}

const STATUS_TABS = [
  { key: 'ALL', label: 'All' },
  { key: 'NEW', label: 'New' },
  { key: 'CONTACTED', label: 'Contacted' },
  { key: 'QUALIFIED', label: 'Qualified' },
  { key: 'DISQUALIFIED', label: 'Disqualified' },
  { key: 'CONVERTED', label: 'Converted' },
];

export const LeadFilterBar: React.FC<LeadFilterBarProps> = ({
  searchTerm,
  onSearchChange,
  selectedStatus,
  onSelectStatus,
  statusCounts,
}) => {
  const { isDark } = useTheme();

  return (
    <View style={styles.container}>
      {/* Clean Search Bar */}
      <View style={styles.searchRow}>
        <View
          style={[
            styles.searchBar,
            {
              backgroundColor: isDark ? '#141414' : '#f8fafc',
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
            style={[
              styles.input,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
            placeholder="Search leads by name, company, email, phone..."
            placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
            value={searchTerm}
            onChangeText={onSearchChange}
            returnKeyType="search"
            autoCorrect={false}
          />
          {searchTerm.length > 0 && (
            <TouchableOpacity
              onPress={() => onSearchChange('')}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather
                name="x"
                size={16}
                color={isDark ? '#737373' : '#94a3b8'}
              />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Horizontal Status Filter Pills */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterScroll}
      >
        {STATUS_TABS.map((tab) => {
          const isActive = selectedStatus === tab.key;
          const count = statusCounts[tab.key] ?? 0;

          return (
            <TouchableOpacity
              key={tab.key}
              onPress={() => onSelectStatus(tab.key)}
              activeOpacity={0.7}
              style={[
                styles.filterPill,
                {
                  backgroundColor: isActive
                    ? isDark
                      ? primaryAlpha(0.12)
                      : Brand.orangeBg
                    : isDark
                    ? '#141414'
                    : '#ffffff',
                  borderColor: isActive
                    ? Brand.orange
                    : isDark
                    ? '#262626'
                    : '#e2e8f0',
                },
              ]}
            >
              <Text
                style={[
                  styles.filterPillText,
                  {
                    color: isActive
                      ? Brand.orange
                      : isDark
                      ? '#a3a3a3'
                      : '#64748b',
                    fontWeight: isActive ? '700' : '600',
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
                      ? Brand.orange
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
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingBottom: 6,
  },
  searchRow: {
    paddingHorizontal: 16,
    marginBottom: 10,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 42,
    borderRadius: 12,
    paddingHorizontal: 12,
    borderWidth: 1,
  },
  searchIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    fontSize: 13,
    paddingVertical: 0,
  },
  filterScroll: {
    paddingHorizontal: 16,
    paddingRight: 24,
    gap: 8,
  },
  filterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    flexShrink: 0,
  },
  filterPillText: {
    fontSize: 12,
    includeFontPadding: false,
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
    fontWeight: '700',
    includeFontPadding: false,
  },
});

