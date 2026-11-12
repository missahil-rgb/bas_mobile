// Breadcrumb: bas_mobile/src/components/staff/officedoc/OfficeDocFilterBar.tsx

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
import { FLOW_OPTIONS, DocFlow } from './officeDocConstants';

interface OfficeDocFilterBarProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  activeFlow: 'ALL' | DocFlow;
  onFlowChange: (flow: 'ALL' | DocFlow) => void;
  isConfidentialOnly: boolean;
  onToggleConfidential: () => void;
  counts?: {
    all: number;
    inward: number;
    outward: number;
    confidential: number;
  };
}

export const OfficeDocFilterBar: React.FC<OfficeDocFilterBarProps> = ({
  searchQuery,
  onSearchChange,
  activeFlow,
  onFlowChange,
  isConfidentialOnly,
  onToggleConfidential,
  counts,
}) => {
  const { theme, isDark } = useTheme();

  return (
    <View style={styles.container}>
      {/* Search Input Box */}
      <View
        style={[
          styles.searchBox,
          {
            backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
            borderColor: searchQuery ? Brand.orange : isDark ? '#262626' : '#e2e8f0',
          },
        ]}
      >
        <Feather
          name="search"
          size={16}
          color={searchQuery ? Brand.orange : theme.textMuted}
          style={{ marginRight: 8 }}
        />
        <TextInput
          style={[styles.searchInput, { color: theme.text }]}
          placeholder="Search by title, party or location..."
          placeholderTextColor={theme.textMuted}
          value={searchQuery}
          onChangeText={onSearchChange}
          autoCapitalize="none"
          autoCorrect={false}
          clearButtonMode="while-editing"
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity
            onPress={() => onSearchChange('')}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Feather name="x" size={16} color={theme.textMuted} />
          </TouchableOpacity>
        )}
      </View>

      {/* Horizontal Pills Row */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.pillsScroll}
      >
        {FLOW_OPTIONS.map((item) => {
          const isActive = activeFlow === item.id;
          const count =
            item.id === 'ALL'
              ? counts?.all
              : item.id === 'INWARD'
              ? counts?.inward
              : counts?.outward;

          return (
            <TouchableOpacity
              key={item.id}
              style={[
                styles.pillBtn,
                {
                  backgroundColor: isActive
                    ? Brand.orange
                    : isDark
                    ? '#1a1a1a'
                    : '#ffffff',
                  borderColor: isActive
                    ? Brand.orange
                    : isDark
                    ? '#262626'
                    : '#e2e8f0',
                },
              ]}
              onPress={() => onFlowChange(item.id)}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.pillText,
                  {
                    color: isActive ? '#ffffff' : theme.textSecondary,
                    fontWeight: isActive ? '800' : '600',
                  },
                ]}
              >
                {item.label}
              </Text>
              {count !== undefined && (
                <View
                  style={[
                    styles.pillBadge,
                    {
                      backgroundColor: isActive
                        ? 'rgba(255, 255, 255, 0.25)'
                        : isDark
                        ? '#262626'
                        : '#f1f5f9',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.pillBadgeText,
                      { color: isActive ? '#ffffff' : theme.textMuted },
                    ]}
                  >
                    {count}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          );
        })}

        {/* Confidential Filter Toggle Pill */}
        <TouchableOpacity
          style={[
            styles.pillBtn,
            {
              backgroundColor: isConfidentialOnly
                ? '#ef4444'
                : isDark
                ? '#1a1a1a'
                : '#ffffff',
              borderColor: isConfidentialOnly
                ? '#ef4444'
                : isDark
                ? '#262626'
                : '#e2e8f0',
            },
          ]}
          onPress={onToggleConfidential}
          activeOpacity={0.7}
        >
          <Feather
            name="lock"
            size={12}
            color={isConfidentialOnly ? '#ffffff' : theme.textSecondary}
          />
          <Text
            style={[
              styles.pillText,
              {
                color: isConfidentialOnly ? '#ffffff' : theme.textSecondary,
                fontWeight: isConfidentialOnly ? '800' : '600',
              },
            ]}
          >
            Confidential
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 8,
    gap: 10,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
    paddingVertical: 0,
  },
  pillsScroll: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
  },
  pillText: {
    fontSize: 12,
  },
  pillBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 10,
  },
  pillBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
});

