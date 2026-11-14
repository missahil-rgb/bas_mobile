// Breadcrumb: bas_mobile/src/components/staff/clientDelegation/ClientDelegationFilterBar.tsx

import React, { useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';

export interface ClientDelegationFilterBarProps {
  activeTab: 'TASKS' | 'TEMPLATES';
  onTabChange: (tab: 'TASKS' | 'TEMPLATES') => void;
  taskCount: number;
  templateCount: number;
  searchTerm: string;
  onSearchChange: (text: string) => void;
  selectedStatus: string;
  onSelectStatus: (status: string) => void;
  statusCounts: Record<string, number>;
}

export const ClientDelegationFilterBar: React.FC<ClientDelegationFilterBarProps> = ({
  activeTab,
  onTabChange,
  taskCount,
  templateCount,
  searchTerm,
  onSearchChange,
  selectedStatus,
  onSelectStatus,
  statusCounts,
}) => {
  const { isDark } = useTheme();

  // Sliding underline tab animation
  const tabAnim = useRef(new Animated.Value(activeTab === 'TASKS' ? 0 : 1)).current;

  useEffect(() => {
    Animated.spring(tabAnim, {
      toValue: activeTab === 'TASKS' ? 0 : 1,
      bounciness: 3,
      speed: 16,
      useNativeDriver: false,
    }).start();
  }, [activeTab, tabAnim]);

  const indicatorLeft = tabAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '50%'],
  });

  const statuses = [
    { key: 'ALL', label: 'All' },
    { key: 'SUBMITTED', label: 'Needs Review' },
    { key: 'PENDING', label: 'Pending' },
    { key: 'IN_PROGRESS', label: 'In Progress' },
    { key: 'COMPLETED', label: 'Completed' },
    { key: 'RETURNED', label: 'Returned' },
  ];

  return (
    <View style={styles.container}>
      {/* 1. Underline Tabs (Tasks vs Templates) */}
      <View
        style={[
          styles.textTabsContainer,
          {
            borderBottomColor: isDark
              ? 'rgba(255, 255, 255, 0.08)'
              : 'rgba(0, 0, 0, 0.06)',
          },
        ]}
      >
        <TouchableOpacity
          style={styles.textTabBtn}
          onPress={() => onTabChange('TASKS')}
          activeOpacity={0.7}
        >
          <Text
            style={[
              styles.textTabLabel,
              {
                color:
                  activeTab === 'TASKS'
                    ? Brand.orange
                    : isDark
                    ? '#a3a3a3'
                    : '#64748b',
                fontWeight: activeTab === 'TASKS' ? '800' : '600',
              },
            ]}
          >
            Client Tasks ({taskCount})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.textTabBtn}
          onPress={() => onTabChange('TEMPLATES')}
          activeOpacity={0.7}
        >
          <Text
            style={[
              styles.textTabLabel,
              {
                color:
                  activeTab === 'TEMPLATES'
                    ? Brand.orange
                    : isDark
                    ? '#a3a3a3'
                    : '#64748b',
                fontWeight: activeTab === 'TEMPLATES' ? '800' : '600',
              },
            ]}
          >
            Form Templates ({templateCount})
          </Text>
        </TouchableOpacity>

        {/* Sliding Indicator */}
        <Animated.View
          style={[
            styles.tabIndicator,
            {
              left: indicatorLeft,
              backgroundColor: Brand.orange,
            },
          ]}
        />
      </View>

      {/* 2. Search Box */}
      <View style={styles.searchRow}>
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
            size={15}
            color={isDark ? '#737373' : '#94a3b8'}
            style={styles.searchIcon}
          />
          <TextInput
            style={[
              styles.searchInput,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
            placeholder={
              activeTab === 'TASKS'
                ? 'Search tasks, clients, descriptions...'
                : 'Search template sheets...'
            }
            placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
            value={searchTerm}
            onChangeText={onSearchChange}
            returnKeyType="search"
            autoCapitalize="none"
            autoCorrect={false}
          />
          {searchTerm.length > 0 && (
            <TouchableOpacity
              onPress={() => onSearchChange('')}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              style={styles.clearBtn}
            >
              <Feather
                name="x-circle"
                size={14}
                color={isDark ? '#737373' : '#94a3b8'}
              />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* 3. Horizontal Status Filter Chips (For Tasks Tab) */}
      {activeTab === 'TASKS' && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsScroll}
        >
          {statuses.map((item) => {
            const isSelected = selectedStatus === item.key;
            const count = statusCounts[item.key] ?? 0;

            return (
              <TouchableOpacity
                key={item.key}
                style={[
                  styles.chip,
                  {
                    backgroundColor: isSelected
                      ? Brand.orange
                      : isDark
                      ? '#141414'
                      : '#ffffff',
                    borderColor: isSelected
                      ? Brand.orange
                      : isDark
                      ? '#262626'
                      : '#e2e8f0',
                  },
                ]}
                onPress={() => onSelectStatus(item.key)}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.chipLabel,
                    {
                      color: isSelected
                        ? '#ffffff'
                        : isDark
                        ? '#d4d4d4'
                        : '#475569',
                      fontWeight: isSelected ? '700' : '500',
                    },
                  ]}
                >
                  {item.label}
                </Text>
                <View
                  style={[
                    styles.chipCountBadge,
                    {
                      backgroundColor: isSelected
                        ? 'rgba(255, 255, 255, 0.25)'
                        : isDark
                        ? '#222222'
                        : '#f1f5f9',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.chipCountText,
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
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    marginBottom: 6,
  },
  textTabsContainer: {
    flexDirection: 'row',
    position: 'relative',
    borderBottomWidth: 1,
    marginBottom: 12,
  },
  textTabBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textTabLabel: {
    fontSize: 13,
    letterSpacing: 0.2,
  },
  tabIndicator: {
    position: 'absolute',
    bottom: -1,
    width: '50%',
    height: 2.5,
    borderRadius: 2,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  searchBox: {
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
    paddingVertical: 0,
  },
  clearBtn: {
    padding: 2,
  },
  chipsScroll: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingBottom: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 20,
    borderWidth: 1,
    gap: 6,
  },
  chipLabel: {
    fontSize: 11.5,
  },
  chipCountBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 10,
  },
  chipCountText: {
    fontSize: 10,
    fontWeight: '700',
  },
});

