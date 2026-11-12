// Breadcrumb: bas_mobile/src/components/staff/payment/PaymentFilterBar.tsx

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

export interface PaymentFilterBarProps {
  searchTerm: string;
  onSearchChange: (text: string) => void;
  selectedFilter: string;
  onSelectFilter: (filter: string) => void;
  filterCounts: Record<string, number>;
  onReset: () => void;
}

const FILTER_TABS = [
  { key: 'ALL', label: 'All' },
  { key: 'CASH', label: 'Cash' },
  { key: 'UPI', label: 'UPI' },
  { key: 'CHEQUE', label: 'Cheque' },
  { key: 'NEFT', label: 'NEFT' },
  { key: 'CANCELLED', label: 'Cancelled' },
];

export const PaymentFilterBar: React.FC<PaymentFilterBarProps> = ({
  searchTerm,
  onSearchChange,
  selectedFilter,
  onSelectFilter,
  filterCounts,
  onReset,
}) => {
  const { isDark } = useTheme();

  const isFiltered = Boolean(searchTerm.trim() || selectedFilter !== 'ALL');

  return (
    <View style={styles.container}>
      {/* Search Bar */}
      <View
        style={[
          styles.searchContainer,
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
          style={[
            styles.searchInput,
            { color: isDark ? '#ffffff' : '#0f172a' },
          ]}
          placeholder="Search by receipt no, client, account or amount..."
          placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
          value={searchTerm}
          onChangeText={onSearchChange}
          returnKeyType="search"
          autoCapitalize="none"
        />
        {searchTerm.length > 0 && (
          <TouchableOpacity
            onPress={() => onSearchChange('')}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Feather
              name="x-circle"
              size={16}
              color={isDark ? '#737373' : '#94a3b8'}
            />
          </TouchableOpacity>
        )}
      </View>

      {/* Filter Horizontal Pills with Count Badges */}
      <View style={styles.filterRow}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsScroll}
        >
          {FILTER_TABS.map((tab) => {
            const isSelected = selectedFilter === tab.key;
            const count = filterCounts[tab.key] || 0;

            return (
              <TouchableOpacity
                key={tab.key}
                style={[
                  styles.chip,
                  {
                    backgroundColor: isSelected
                      ? Brand.orange
                      : isDark
                      ? '#1a1a1a'
                      : '#f1f5f9',
                    borderColor: isSelected
                      ? Brand.orange
                      : isDark
                      ? '#262626'
                      : '#e2e8f0',
                  },
                ]}
                onPress={() => onSelectFilter(tab.key)}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.chipText,
                    {
                      color: isSelected
                        ? '#ffffff'
                        : isDark
                        ? '#d4d4d4'
                        : '#475569',
                      fontWeight: isSelected ? '700' : '600',
                    },
                  ]}
                >
                  {tab.label}
                </Text>
                <View
                  style={[
                    styles.countBadge,
                    {
                      backgroundColor: isSelected
                        ? 'rgba(255,255,255,0.25)'
                        : isDark
                        ? '#2a2a2a'
                        : '#e2e8f0',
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
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {isFiltered && (
          <TouchableOpacity
            style={[
              styles.resetBtn,
              {
                backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9',
                borderColor: isDark ? '#262626' : '#e2e8f0',
              },
            ]}
            onPress={onReset}
            activeOpacity={0.7}
          >
            <Feather
              name="rotate-ccw"
              size={12}
              color={isDark ? '#a3a3a3' : '#64748b'}
            />
            <Text
              style={[
                styles.resetBtnText,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
            >
              Reset
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    marginBottom: 8,
    gap: 8,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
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
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  chipsScroll: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingRight: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    gap: 6,
  },
  chipText: {
    fontSize: 12,
  },
  countBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 10,
  },
  countBadgeText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  resetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    gap: 4,
  },
  resetBtnText: {
    fontSize: 11,
    fontWeight: '600',
  },
});

