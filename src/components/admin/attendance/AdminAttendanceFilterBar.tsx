// Breadcrumb: bas_mobile/src/components/admin/attendance/AdminAttendanceFilterBar.tsx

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
import { AttendanceStatus } from './adminAttendanceService';
import { hapticFeedback } from '../../../utils/haptics';

export interface AdminAttendanceFilterBarProps {
  searchQuery: string;
  onSearchChange: (text: string) => void;
  selectedStatus: string;
  onSelectStatus: (status: string) => void;
  statusCounts: Record<string, number>;
  onScrollDragStart?: () => void;
  onScrollDragEnd?: () => void;
}

const FILTER_STATUSES: { key: string; label: string; icon: string }[] = [
  { key: 'ALL', label: 'All', icon: 'grid' },
  { key: 'PRESENT', label: 'Present', icon: 'check-circle' },
  { key: 'LATE', label: 'Late', icon: 'clock' },
  { key: 'HALF_DAY', label: 'Half Day', icon: 'pie-chart' },
  { key: 'ON_LEAVE', label: 'On Leave', icon: 'calendar' },
  { key: 'ABSENT', label: 'Absent', icon: 'x-circle' },
  { key: 'WFH', label: 'WFH', icon: 'home' },
];

export const AdminAttendanceFilterBar: React.FC<AdminAttendanceFilterBarProps> = ({
  searchQuery,
  onSearchChange,
  selectedStatus,
  onSelectStatus,
  statusCounts,
  onScrollDragStart,
  onScrollDragEnd,
}) => {
  const { isDark } = useTheme();

  const handleChipPress = (key: string) => {
    hapticFeedback.selection();
    onSelectStatus(key);
  };

  return (
    <View style={styles.container}>
      {/* Search Input Bar */}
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
          value={searchQuery}
          onChangeText={onSearchChange}
          placeholder="Search by staff name, ID or dept..."
          placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
          style={[
            styles.input,
            { color: isDark ? '#ffffff' : '#0f172a' },
          ]}
          autoCapitalize="none"
          autoCorrect={false}
          clearButtonMode="while-editing"
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity
            onPress={() => {
              hapticFeedback.selection();
              onSearchChange('');
            }}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Feather
              name="x"
              size={16}
              color={isDark ? '#a3a3a3' : '#64748b'}
            />
          </TouchableOpacity>
        )}
      </View>

      {/* Touch-Isolated Horizontal Filter Chips */}
      <View
        style={styles.chipsOuterContainer}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderTerminationRequest={() => false}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          nestedScrollEnabled={true}
          scrollEventThrottle={16}
          onScrollBeginDrag={() => {
            onScrollDragStart?.();
          }}
          onScrollEndDrag={() => {
            onScrollDragEnd?.();
          }}
          onMomentumScrollEnd={() => {
            onScrollDragEnd?.();
          }}
          contentContainerStyle={styles.chipsScrollContent}
        >
          {FILTER_STATUSES.map((item) => {
            const isSelected = selectedStatus === item.key;
            const count = statusCounts[item.key] ?? 0;

            return (
              <TouchableOpacity
                key={item.key}
                onPress={() => handleChipPress(item.key)}
                activeOpacity={0.75}
                style={[
                  styles.chip,
                  {
                    backgroundColor: isSelected
                      ? Brand.orange
                      : isDark
                      ? '#1c1c1c'
                      : '#f1f5f9',
                    borderColor: isSelected
                      ? Brand.orange
                      : isDark
                      ? '#2e2e2e'
                      : '#e2e8f0',
                  },
                ]}
              >
                <Feather
                  name={item.icon as any}
                  size={12}
                  color={
                    isSelected
                      ? '#ffffff'
                      : isDark
                      ? '#a3a3a3'
                      : '#64748b'
                  }
                  style={styles.chipIcon}
                />
                <Text
                  style={[
                    styles.chipText,
                    {
                      color: isSelected
                        ? '#ffffff'
                        : isDark
                        ? '#e2e8f0'
                        : '#334155',
                      fontWeight: isSelected ? '700' : '500',
                    },
                  ]}
                >
                  {item.label}
                </Text>

                <View
                  style={[
                    styles.countBadge,
                    {
                      backgroundColor: isSelected
                        ? 'rgba(255, 255, 255, 0.25)'
                        : isDark
                        ? 'rgba(255, 255, 255, 0.08)'
                        : 'rgba(0, 0, 0, 0.06)',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.countText,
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
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 10,
  },
  searchIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    fontSize: 13,
    paddingVertical: 0,
  },
  chipsOuterContainer: {
    paddingVertical: 2,
  },
  chipsScrollContent: {
    flexDirection: 'row',
    gap: 8,
    paddingRight: 16,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  chipIcon: {
    marginRight: 5,
  },
  chipText: {
    fontSize: 12,
  },
  countBadge: {
    marginLeft: 6,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 10,
    minWidth: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countText: {
    fontSize: 10,
    fontWeight: '700',
  },
});
