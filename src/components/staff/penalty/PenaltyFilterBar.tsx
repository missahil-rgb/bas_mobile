// Breadcrumb: bas_mobile/src/components/staff/penalty/PenaltyFilterBar.tsx

import React from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Platform,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';

export type PenaltyStatusFilter = 'ALL' | 'ISSUED' | 'PAID' | 'DEDUCTED' | 'WAIVED';

interface PenaltyFilterBarProps {
  searchTerm: string;
  onSearchChange: (text: string) => void;
  selectedStatus: PenaltyStatusFilter;
  onStatusChange: (status: PenaltyStatusFilter) => void;
  onReset: () => void;
  isFiltered: boolean;
  statusCounts?: {
    all: number;
    issued: number;
    paid: number;
    deducted: number;
    waived: number;
  };
}

const STATUS_OPTIONS: { label: string; value: PenaltyStatusFilter; key: 'all' | 'issued' | 'paid' | 'deducted' | 'waived'; dotColor: string }[] = [
  { label: 'All', value: 'ALL', key: 'all', dotColor: '#94a3b8' },
  { label: 'Issued', value: 'ISSUED', key: 'issued', dotColor: '#ef4444' },
  { label: 'Paid', value: 'PAID', key: 'paid', dotColor: '#10b981' },
  { label: 'Deducted', value: 'DEDUCTED', key: 'deducted', dotColor: '#3b82f6' },
  { label: 'Waived', value: 'WAIVED', key: 'waived', dotColor: '#64748b' },
];

export const PenaltyFilterBar: React.FC<PenaltyFilterBarProps> = ({
  searchTerm,
  onSearchChange,
  selectedStatus,
  onStatusChange,
  onReset,
  isFiltered,
  statusCounts,
}) => {
  const { theme, isDark } = useTheme();

  return (
    <View style={styles.container}>
      {/* Search Input Row with Reset */}
      <View style={styles.searchRow}>
        <View
          style={[
            styles.searchWrapper,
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
            placeholder="Search reason, ID or employee..."
            placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
            value={searchTerm}
            onChangeText={onSearchChange}
            autoCapitalize="none"
            autoCorrect={false}
          />
          {searchTerm.length > 0 && (
            <TouchableOpacity
              onPress={() => onSearchChange('')}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              style={styles.clearSearchBtn}
            >
              <Feather
                name="x"
                size={14}
                color={isDark ? '#a3a3a3' : '#64748b'}
              />
            </TouchableOpacity>
          )}
        </View>

        {/* Reset Filter Button */}
        {isFiltered && (
          <TouchableOpacity
            style={[
              styles.resetBtn,
              {
                backgroundColor: isDark ? '#222222' : '#f1f5f9',
                borderColor: isDark ? '#333333' : '#e2e8f0',
              },
            ]}
            onPress={onReset}
            activeOpacity={0.7}
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
          >
            <Feather
              name="rotate-ccw"
              size={14}
              color={isDark ? '#ffffff' : '#0f172a'}
            />
          </TouchableOpacity>
        )}
      </View>

      {/* Horizontal Status Chips with Counts */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.statusScroll}
      >
        {STATUS_OPTIONS.map((opt) => {
          const isSelected = selectedStatus === opt.value;
          const count = statusCounts ? statusCounts[opt.key] : undefined;

          return (
            <TouchableOpacity
              key={opt.value}
              style={[
                styles.statusChip,
                {
                  backgroundColor: isSelected
                    ? isDark
                      ? '#ffffff'
                      : '#0f172a'
                    : isDark
                    ? '#141414'
                    : '#ffffff',
                  borderColor: isSelected
                    ? isDark
                      ? '#ffffff'
                      : '#0f172a'
                    : isDark
                    ? '#262626'
                    : '#e2e8f0',
                },
              ]}
              onPress={() => onStatusChange(opt.value)}
              activeOpacity={0.75}
            >
              <View
                style={[
                  styles.statusDot,
                  {
                    backgroundColor: isSelected
                      ? isDark
                        ? '#0f172a'
                        : '#ffffff'
                      : opt.dotColor,
                  },
                ]}
              />
              <Text
                style={[
                  styles.statusChipText,
                  {
                    color: isSelected
                      ? isDark
                        ? '#0f172a'
                        : '#ffffff'
                      : isDark
                      ? '#d4d4d4'
                      : '#475569',
                    fontWeight: isSelected ? '800' : '600',
                  },
                ]}
              >
                {opt.label}
              </Text>

              {count !== undefined && (
                <View
                  style={[
                    styles.countBadge,
                    {
                      backgroundColor: isSelected
                        ? isDark
                          ? 'rgba(0,0,0,0.15)'
                          : 'rgba(255,255,255,0.2)'
                        : isDark
                        ? '#222222'
                        : '#f1f5f9',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.countBadgeText,
                      {
                        color: isSelected
                          ? isDark
                            ? '#0f172a'
                            : '#ffffff'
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
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 14,
    gap: 10,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 44,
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
  clearSearchBtn: {
    padding: 4,
  },
  resetBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusScroll: {
    flexDirection: 'row',
    gap: 7,
    paddingRight: 8,
  },
  statusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingLeft: 10,
    paddingRight: 8,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusChipText: {
    fontSize: 12,
  },
  countBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 8,
    minWidth: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countBadgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
});
