// Breadcrumb: bas_mobile/src/components/admin/department/AdminDepartmentFilterBar.tsx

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

export type DepartmentFilterType = 'ALL' | 'WITH_MEMBERS';

export interface AdminDepartmentFilterBarProps {
  departmentsCount: number;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  activeFilter: DepartmentFilterType;
  onFilterChange: (f: DepartmentFilterType) => void;
}

export const AdminDepartmentFilterBar: React.FC<AdminDepartmentFilterBarProps> = ({
  departmentsCount,
  searchQuery,
  onSearchChange,
  activeFilter,
  onFilterChange,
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
          color={isDark ? '#a3a3a3' : '#64748b'}
          style={styles.searchIcon}
        />

        <TextInput
          style={[
            styles.searchInput,
            { color: isDark ? '#ffffff' : '#0f172a' },
          ]}
          placeholder="Search by department name..."
          placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
          value={searchQuery}
          onChangeText={onSearchChange}
          returnKeyType="search"
          clearButtonMode="while-editing"
          autoCapitalize="none"
          autoCorrect={false}
        />

        {searchQuery.length > 0 && (
          <TouchableOpacity
            onPress={() => onSearchChange('')}
            style={styles.clearBtn}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Feather
              name="x"
              size={14}
              color={isDark ? '#a3a3a3' : '#64748b'}
            />
          </TouchableOpacity>
        )}

        <View
          style={[
            styles.countPill,
            {
              backgroundColor: isDark ? '#262626' : '#f1f5f9',
            },
          ]}
        >
          <Text style={[styles.countPillText, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
            {departmentsCount} Depts
          </Text>
        </View>
      </View>

      {/* Filter Horizontal Scroll List */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterScroll}
      >
        {/* All Departments */}
        <TouchableOpacity
          style={[
            styles.chip,
            activeFilter === 'ALL' && [
              styles.chipActive,
              { backgroundColor: Brand.orange, borderColor: Brand.orange },
            ],
            activeFilter !== 'ALL' && {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
          onPress={() => {
            hapticFeedback.selection();
            onFilterChange('ALL');
          }}
          activeOpacity={0.7}
        >
          <Text
            style={[
              styles.chipText,
              {
                color:
                  activeFilter === 'ALL'
                    ? '#ffffff'
                    : isDark
                      ? '#d4d4d4'
                      : '#475569',
                fontWeight: activeFilter === 'ALL' ? '700' : '500',
              },
            ]}
          >
            All Departments
          </Text>
        </TouchableOpacity>

        {/* With Members */}
        <TouchableOpacity
          style={[
            styles.chip,
            activeFilter === 'WITH_MEMBERS' && [
              styles.chipActive,
              { backgroundColor: '#10b981', borderColor: '#10b981' },
            ],
            activeFilter !== 'WITH_MEMBERS' && {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
          onPress={() => {
            hapticFeedback.selection();
            onFilterChange('WITH_MEMBERS');
          }}
          activeOpacity={0.7}
        >
          <View
            style={[
              styles.dot,
              {
                backgroundColor:
                  activeFilter === 'WITH_MEMBERS' ? '#ffffff' : '#10b981',
              },
            ]}
          />
          <Text
            style={[
              styles.chipText,
              {
                color:
                  activeFilter === 'WITH_MEMBERS'
                    ? '#ffffff'
                    : isDark
                      ? '#d4d4d4'
                      : '#475569',
                fontWeight: activeFilter === 'WITH_MEMBERS' ? '700' : '500',
              },
            ]}
          >
            With Members
          </Text>
        </TouchableOpacity>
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
});
