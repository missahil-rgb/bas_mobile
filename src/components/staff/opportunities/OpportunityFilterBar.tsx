// Breadcrumb: bas_mobile/src/components/staff/opportunities/OpportunityFilterBar.tsx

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
import { OpportunityStatus } from '../../../services/crmOpportunityService';

interface OpportunityFilterBarProps {
  searchTerm: string;
  onSearchChange: (text: string) => void;
  selectedStatus: string;
  onStatusChange: (status: string) => void;
  statusCounts: {
    ALL: number;
    OPEN: number;
    WON: number;
    LOST: number;
  };
}

export const OpportunityFilterBar: React.FC<OpportunityFilterBarProps> = ({
  searchTerm,
  onSearchChange,
  selectedStatus,
  onStatusChange,
  statusCounts,
}) => {
  const { isDark } = useTheme();

  const statusPills: { key: string; label: string; count: number }[] = [
    { key: 'ALL', label: 'All Deals', count: statusCounts.ALL },
    { key: 'OPEN', label: 'Open', count: statusCounts.OPEN },
    { key: 'WON', label: 'Won', count: statusCounts.WON },
    { key: 'LOST', label: 'Lost', count: statusCounts.LOST },
  ];

  return (
    <View style={styles.container}>
      {/* Search Input Bar (No reset button) */}
      <View
        style={[
          styles.searchBox,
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
          style={[styles.input, { color: isDark ? '#ffffff' : '#0f172a' }]}
          placeholder="Search deals, company, amount..."
          placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
          value={searchTerm}
          onChangeText={onSearchChange}
          autoCapitalize="none"
          autoCorrect={false}
        />
        {searchTerm.length > 0 && (
          <TouchableOpacity
            onPress={() => onSearchChange('')}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Feather
              name="x-circle"
              size={15}
              color={isDark ? '#737373' : '#94a3b8'}
            />
          </TouchableOpacity>
        )}
      </View>

      {/* Horizontal Status Filter Pills */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.pillsScroll}
      >
        {statusPills.map((pill) => {
          const isSelected = selectedStatus === pill.key;
          return (
            <TouchableOpacity
              key={pill.key}
              style={[
                styles.pill,
                {
                  backgroundColor: isSelected
                    ? isDark
                      ? '#27272a'
                      : '#1e1b4b'
                    : isDark
                    ? '#141414'
                    : '#ffffff',
                  borderColor: isSelected
                    ? isDark
                      ? '#52525b'
                      : '#312e81'
                    : isDark
                    ? '#262626'
                    : '#e2e8f0',
                },
              ]}
              onPress={() => onStatusChange(pill.key)}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.pillText,
                  {
                    color: isSelected
                      ? '#ffffff'
                      : isDark
                      ? '#a1a1aa'
                      : '#64748b',
                    fontWeight: isSelected ? '700' : '500',
                  },
                ]}
              >
                {pill.label}
              </Text>
              <View
                style={[
                  styles.countBadge,
                  {
                    backgroundColor: isSelected
                      ? Brand.orange
                      : isDark
                      ? '#27272a'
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
                        ? '#d4d4d8'
                        : '#475569',
                    },
                  ]}
                >
                  {pill.count}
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
    paddingBottom: 8,
    gap: 10,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 42,
    borderRadius: 11,
    borderWidth: 1,
    paddingHorizontal: 12,
  },
  searchIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    fontSize: 13,
    height: '100%',
  },
  pillsScroll: {
    gap: 8,
    paddingVertical: 2,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  pillText: {
    fontSize: 12,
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
    fontSize: 10.5,
    fontWeight: '700',
  },
});

