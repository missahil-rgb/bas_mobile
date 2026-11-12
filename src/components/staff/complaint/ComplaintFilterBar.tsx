// Breadcrumb: bas_mobile/src/components/staff/complaint/ComplaintFilterBar.tsx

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

export interface ComplaintFilterBarProps {
  viewMode: 'assigned' | 'raised';
  onViewModeChange: (mode: 'assigned' | 'raised') => void;
  searchTerm: string;
  onSearchChange: (text: string) => void;
  selectedStatus: string;
  onSelectStatus: (status: string) => void;
  statusCounts: Record<string, number>;
  onReset: () => void;
}

const STATUS_OPTIONS = [
  { key: 'ALL', label: 'All' },
  { key: 'OPEN', label: 'Open' },
  { key: 'IN_PROGRESS', label: 'In Progress' },
  { key: 'RESOLVED', label: 'Resolved' },
  { key: 'CLOSED', label: 'Closed' },
];

export const ComplaintFilterBar: React.FC<ComplaintFilterBarProps> = ({
  viewMode,
  onViewModeChange,
  searchTerm,
  onSearchChange,
  selectedStatus,
  onSelectStatus,
  statusCounts,
  onReset,
}) => {
  const { isDark } = useTheme();

  const isFiltered = Boolean(searchTerm.trim() || selectedStatus !== 'ALL');

  return (
    <View style={styles.container}>
      {/* 1. View Mode Switcher: "Assigned to Me" vs "Raised by Me" */}
      <View
        style={[
          styles.viewModeContainer,
          {
            backgroundColor: isDark ? '#141414' : '#ffffff',
            borderColor: isDark ? '#262626' : '#e2e8f0',
          },
        ]}
      >
        <TouchableOpacity
          style={styles.viewModeTab}
          onPress={() => onViewModeChange('assigned')}
          activeOpacity={0.75}
        >
          <View style={styles.tabContent}>
            <Feather
              name="inbox"
              size={14}
              color={
                viewMode === 'assigned'
                  ? Brand.orange
                  : isDark
                  ? '#737373'
                  : '#94a3b8'
              }
            />
            <Text
              style={[
                styles.viewModeTabText,
                {
                  color:
                    viewMode === 'assigned'
                      ? Brand.orange
                      : isDark
                      ? '#737373'
                      : '#64748b',
                  fontWeight: viewMode === 'assigned' ? '800' : '600',
                },
              ]}
            >
              Assigned to Me
            </Text>
          </View>
          {viewMode === 'assigned' && <View style={styles.tabActiveBar} />}
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.viewModeTab}
          onPress={() => onViewModeChange('raised')}
          activeOpacity={0.75}
        >
          <View style={styles.tabContent}>
            <Feather
              name="send"
              size={13}
              color={
                viewMode === 'raised'
                  ? Brand.orange
                  : isDark
                  ? '#737373'
                  : '#94a3b8'
              }
            />
            <Text
              style={[
                styles.viewModeTabText,
                {
                  color:
                    viewMode === 'raised'
                      ? Brand.orange
                      : isDark
                      ? '#737373'
                      : '#64748b',
                  fontWeight: viewMode === 'raised' ? '800' : '600',
                },
              ]}
            >
              Raised by Me
            </Text>
          </View>
          {viewMode === 'raised' && <View style={styles.tabActiveBar} />}
        </TouchableOpacity>
      </View>

      {/* 2. Search Input Row */}
      <View style={styles.searchRow}>
        <View
          style={[
            styles.searchBar,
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
            style={{ marginRight: 8 }}
          />
          <TextInput
            style={[
              styles.input,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
            placeholder="Search ticket, client, firm, phone..."
            placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
            value={searchTerm}
            onChangeText={onSearchChange}
            autoCapitalize="none"
            clearButtonMode="while-editing"
          />
          {searchTerm.length > 0 && (
            <TouchableOpacity
              onPress={() => onSearchChange('')}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather
                name="x-circle"
                size={16}
                color={isDark ? '#737373' : '#94a3b8'}
              />
            </TouchableOpacity>
          )}
        </View>

        {isFiltered && (
          <TouchableOpacity
            style={[
              styles.resetBtn,
              {
                backgroundColor: isDark ? '#1f1f1f' : '#f1f5f9',
                borderColor: isDark ? '#333333' : '#e2e8f0',
              },
            ]}
            onPress={onReset}
            activeOpacity={0.7}
          >
            <Feather
              name="rotate-ccw"
              size={13}
              color={isDark ? '#d4d4d4' : '#475569'}
            />
          </TouchableOpacity>
        )}
      </View>

      {/* 3. Horizontal Status Filter Chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipsScroll}
      >
        {STATUS_OPTIONS.map((item) => {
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
                  styles.chipText,
                  {
                    color: isSelected
                      ? '#ffffff'
                      : isDark
                      ? '#a3a3a3'
                      : '#475569',
                    fontWeight: isSelected ? '800' : '600',
                  },
                ]}
              >
                {item.label}
              </Text>
              <View
                style={[
                  styles.chipBadge,
                  {
                    backgroundColor: isSelected
                      ? 'rgba(255, 255, 255, 0.25)'
                      : isDark
                      ? '#262626'
                      : '#f1f5f9',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.chipBadgeText,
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
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  viewModeContainer: {
    flexDirection: 'row',
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 10,
    overflow: 'hidden',
  },
  viewModeTab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 11,
    position: 'relative',
  },
  tabContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  viewModeTabText: {
    fontSize: 13,
    letterSpacing: -0.2,
  },
  tabActiveBar: {
    position: 'absolute',
    bottom: 0,
    left: '20%',
    right: '20%',
    height: 3,
    backgroundColor: Brand.orange,
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
  },
  searchRow: {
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
  input: {
    flex: 1,
    fontSize: 13,
    paddingVertical: 0,
  },
  resetBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipsScroll: {
    paddingRight: 8,
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
    borderWidth: 1,
    gap: 6,
  },
  chipText: {
    fontSize: 12,
  },
  chipBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 10,
  },
  chipBadgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
});

