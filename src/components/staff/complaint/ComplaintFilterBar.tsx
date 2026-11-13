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

  return (
    <View style={styles.container}>
      {/* 1. View Mode Switcher: Simple Text Tabs with Active Underline */}
      <View
        style={[
          styles.textTabsContainer,
          { borderBottomColor: isDark ? 'rgba(255,255,255,0.08)' : '#e2e8f0' },
        ]}
      >
        <TouchableOpacity
          style={styles.textTabItem}
          activeOpacity={0.75}
          onPress={() => onViewModeChange('assigned')}
        >
          <View style={styles.textTabTitleRow}>
            <Text
              style={[
                styles.textTabLabel,
                {
                  color:
                    viewMode === 'assigned'
                      ? (isDark ? '#ffffff' : '#0f172a')
                      : (isDark ? '#737373' : '#64748b'),
                  fontWeight: viewMode === 'assigned' ? '800' : '600',
                },
              ]}
            >
              Assigned to Me
            </Text>
          </View>
          {viewMode === 'assigned' ? (
            <View
              style={[
                styles.activeTabUnderline,
                { backgroundColor: Brand.orange },
              ]}
            />
          ) : (
            <View style={styles.inactiveTabUnderline} />
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.textTabItem}
          activeOpacity={0.75}
          onPress={() => onViewModeChange('raised')}
        >
          <View style={styles.textTabTitleRow}>
            <Text
              style={[
                styles.textTabLabel,
                {
                  color:
                    viewMode === 'raised'
                      ? (isDark ? '#ffffff' : '#0f172a')
                      : (isDark ? '#737373' : '#64748b'),
                  fontWeight: viewMode === 'raised' ? '800' : '600',
                },
              ]}
            >
              Raised by Me
            </Text>
          </View>
          {viewMode === 'raised' ? (
            <View
              style={[
                styles.activeTabUnderline,
                { backgroundColor: Brand.orange },
              ]}
            />
          ) : (
            <View style={styles.inactiveTabUnderline} />
          )}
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
  textTabsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
    borderBottomWidth: 1,
    gap: 24,
    paddingHorizontal: 4,
  },
  textTabItem: {
    paddingBottom: 10,
    position: 'relative',
    alignItems: 'center',
  },
  textTabTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  textTabLabel: {
    fontSize: 15,
    letterSpacing: -0.2,
  },
  activeTabUnderline: {
    position: 'absolute',
    bottom: -1,
    left: 0,
    right: 0,
    height: 3,
    borderRadius: 2,
  },
  inactiveTabUnderline: {
    position: 'absolute',
    bottom: -1,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: 'transparent',
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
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

