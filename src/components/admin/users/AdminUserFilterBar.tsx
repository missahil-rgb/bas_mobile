// Breadcrumb: bas_mobile/src/components/admin/users/AdminUserFilterBar.tsx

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
import { hapticFeedback } from '../../../utils/haptics';

export type UserStatusFilter = 'ALL' | 'ACTIVE' | 'INACTIVE';

export interface AdminUserFilterBarProps {
  usersCount: number;

  // Search
  searchQuery: string;
  onSearchChange: (q: string) => void;

  // Users Filters
  statusFilter: UserStatusFilter;
  onStatusFilterChange: (s: UserStatusFilter) => void;
  roleFilter: string;
  onRoleFilterChange: (r: string) => void;
  availableRoles: string[];
}

export const AdminUserFilterBar: React.FC<AdminUserFilterBarProps> = ({
  usersCount,
  searchQuery,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  roleFilter,
  onRoleFilterChange,
  availableRoles,
}) => {
  const { isDark } = useTheme();

  return (
    <View style={styles.container}>
      {/* Search Input Bar with Result Count */}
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
          placeholder="Search user, name, email or role..."
          placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
          value={searchQuery}
          onChangeText={onSearchChange}
          autoCapitalize="none"
          clearButtonMode="while-editing"
        />
        {searchQuery ? (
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
            {usersCount} Users
          </Text>
        </View>
      </View>

      {/* Filter Horizontal Scroll List */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterScroll}
      >
        {/* Status Filters: ALL */}
        <TouchableOpacity
          style={[
            styles.chip,
            statusFilter === 'ALL' && [
              styles.chipActive,
              { backgroundColor: Brand.orange, borderColor: Brand.orange },
            ],
            statusFilter !== 'ALL' && {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
          onPress={() => {
            hapticFeedback.selection();
            onStatusFilterChange('ALL');
          }}
          activeOpacity={0.7}
        >
          <Text
            style={[
              styles.chipText,
              {
                color:
                  statusFilter === 'ALL'
                    ? '#ffffff'
                    : isDark
                      ? '#d4d4d4'
                      : '#475569',
                fontWeight: statusFilter === 'ALL' ? '700' : '500',
              },
            ]}
          >
            All Status
          </Text>
        </TouchableOpacity>

        {/* Status Filters: ACTIVE */}
        <TouchableOpacity
          style={[
            styles.chip,
            statusFilter === 'ACTIVE' && [
              styles.chipActive,
              { backgroundColor: '#10b981', borderColor: '#10b981' },
            ],
            statusFilter !== 'ACTIVE' && {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
          onPress={() => {
            hapticFeedback.selection();
            onStatusFilterChange('ACTIVE');
          }}
          activeOpacity={0.7}
        >
          <View
            style={[
              styles.dot,
              {
                backgroundColor:
                  statusFilter === 'ACTIVE' ? '#ffffff' : '#10b981',
              },
            ]}
          />
          <Text
            style={[
              styles.chipText,
              {
                color:
                  statusFilter === 'ACTIVE'
                    ? '#ffffff'
                    : isDark
                      ? '#d4d4d4'
                      : '#475569',
                fontWeight: statusFilter === 'ACTIVE' ? '700' : '500',
              },
            ]}
          >
            Active Only
          </Text>
        </TouchableOpacity>

        {/* Status Filters: INACTIVE */}
        <TouchableOpacity
          style={[
            styles.chip,
            statusFilter === 'INACTIVE' && [
              styles.chipActive,
              { backgroundColor: '#ef4444', borderColor: '#ef4444' },
            ],
            statusFilter !== 'INACTIVE' && {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
          onPress={() => {
            hapticFeedback.selection();
            onStatusFilterChange('INACTIVE');
          }}
          activeOpacity={0.7}
        >
          <View
            style={[
              styles.dot,
              {
                backgroundColor:
                  statusFilter === 'INACTIVE' ? '#ffffff' : '#ef4444',
              },
            ]}
          />
          <Text
            style={[
              styles.chipText,
              {
                color:
                  statusFilter === 'INACTIVE'
                    ? '#ffffff'
                    : isDark
                      ? '#d4d4d4'
                      : '#475569',
                fontWeight: statusFilter === 'INACTIVE' ? '700' : '500',
              },
            ]}
          >
            Suspended
          </Text>
        </TouchableOpacity>

        <View
          style={[
            styles.verticalDivider,
            { backgroundColor: isDark ? '#262626' : '#e2e8f0' },
          ]}
        />

        {/* Role Filters */}
        {availableRoles.map((roleName) => {
          const isSelected = roleFilter.toLowerCase() === roleName.toLowerCase();
          return (
            <TouchableOpacity
              key={roleName}
              style={[
                styles.chip,
                isSelected && [
                  styles.chipActive,
                  { backgroundColor: '#6366f1', borderColor: '#6366f1' },
                ],
                !isSelected && {
                  backgroundColor: isDark ? '#141414' : '#ffffff',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
              onPress={() => {
                hapticFeedback.selection();
                onRoleFilterChange(roleName);
              }}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.chipText,
                  {
                    color:
                      isSelected
                        ? '#ffffff'
                        : isDark
                          ? '#d4d4d4'
                          : '#475569',
                    fontWeight: isSelected ? '700' : '500',
                  },
                ]}
              >
                {roleName === 'ALL' ? 'All Roles' : roleName}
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
    marginBottom: 8,
  },
  searchBarWrapper: {
    marginHorizontal: 16,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
    paddingVertical: 4,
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
    fontSize: 11,
    fontWeight: '700',
  },
  filterScroll: {
    paddingHorizontal: 16,
    gap: 8,
    alignItems: 'center',
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
  },
  chipActive: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  chipText: {
    fontSize: 12,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  verticalDivider: {
    width: 1,
    height: 20,
    marginHorizontal: 4,
  },
});
