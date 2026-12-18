// Breadcrumb: bas_mobile/src/components/admin/clientDelegation/AdminClientDelegationFilterBar.tsx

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
import { Brand, primaryAlpha } from '../../../constants/theme';
import { ConsumerSheet } from '../../../services/consumerDelegationService';
import { hapticFeedback } from '../../../utils/haptics';
import { ClientDelegationTab } from './adminClientDelegationHelpers';

interface AdminClientDelegationFilterBarProps {
  activeTab: ClientDelegationTab;
  searchTerm: string;
  onSearchChange: (q: string) => void;
  sheets: ConsumerSheet[];
  selectedSheetId: string;
  onSelectSheet: (sheetId: string) => void;
  sheetCounts: Record<string, number>;
  selectedStatus: string;
  onSelectStatus: (status: string) => void;
  statusCounts: Record<string, number>;
  activeAdvancedCount: number;
  onOpenAdvancedFilters: () => void;
  onResetFilters?: () => void;
  isFiltered?: boolean;
  onChipsTouchStart?: () => void;
  onChipsTouchEnd?: () => void;
}

// Strict 1:1 status filters from web portal DelegationTable.tsx
const STATUS_ITEMS = [
  { key: 'ALL', label: 'All' },
  { key: 'PENDING', label: 'Pending' },
  { key: 'IN_PROGRESS', label: 'In Progress' },
  { key: 'SUBMITTED', label: 'Submitted' },
  { key: 'COMPLETED', label: 'Completed' },
  { key: 'RETURNED', label: 'Returned' },
];

export const AdminClientDelegationFilterBar: React.FC<
  AdminClientDelegationFilterBarProps
> = ({
  activeTab,
  searchTerm,
  onSearchChange,
  sheets,
  selectedSheetId,
  onSelectSheet,
  sheetCounts,
  selectedStatus,
  onSelectStatus,
  statusCounts,
  activeAdvancedCount,
  onOpenAdvancedFilters,
  onResetFilters,
  isFiltered,
  onChipsTouchStart,
  onChipsTouchEnd,
}) => {
  const { isDark } = useTheme();

  return (
    <View style={styles.container}>
      {/* Search Box + Filter Modal Button */}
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
                ? 'Search tasks, assignees...'
                : 'Search templates, clients, or fields...'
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

        {activeTab === 'TASKS' ? (
          <TouchableOpacity
            style={[
              styles.filterBtn,
              {
                backgroundColor:
                  activeAdvancedCount > 0
                    ? Brand.orange
                    : isDark
                      ? '#141414'
                      : '#ffffff',
                borderColor:
                  activeAdvancedCount > 0
                    ? Brand.orange
                    : isDark
                      ? '#262626'
                      : '#e2e8f0',
              },
            ]}
            onPress={() => {
              hapticFeedback.selection();
              onOpenAdvancedFilters();
            }}
            activeOpacity={0.78}
          >
            <Feather
              name="sliders"
              size={15}
              color={
                activeAdvancedCount > 0
                  ? '#ffffff'
                  : isDark
                    ? '#d4d4d4'
                    : '#475569'
              }
            />
            {activeAdvancedCount > 0 ? (
              <View style={styles.advBadge}>
                <Text style={styles.advBadgeText}>{activeAdvancedCount}</Text>
              </View>
            ) : null}
          </TouchableOpacity>
        ) : null}

        {activeTab === 'TASKS' &&
        onResetFilters &&
        Boolean(
          isFiltered ||
            activeAdvancedCount > 0 ||
            Boolean(searchTerm.trim()) ||
            selectedStatus !== 'ALL'
        ) ? (
          <TouchableOpacity
            style={[
              styles.resetBtn,
              {
                backgroundColor: isDark
                  ? primaryAlpha(0.16)
                  : Brand.orangeBg,
                borderColor: Brand.orange,
              },
            ]}
            onPress={() => {
              hapticFeedback.medium();
              onResetFilters();
            }}
            activeOpacity={0.75}
            accessibilityLabel="Reset all filters"
          >
            <Feather name="rotate-ccw" size={14} color={Brand.orange} />
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Template Filter Strip & Status Chips (Tasks tab only) */}
      {activeTab === 'TASKS' ? (
        <>
          {sheets.length > 0 && (
            <ScrollView
              horizontal
              nestedScrollEnabled
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipsScroll}
              onTouchStart={onChipsTouchStart}
              onTouchEnd={onChipsTouchEnd}
              onTouchCancel={onChipsTouchEnd}
              onScrollBeginDrag={onChipsTouchStart}
              onScrollEndDrag={onChipsTouchEnd}
              onMomentumScrollEnd={onChipsTouchEnd}
            >
              <TouchableOpacity
                style={[
                  styles.sheetChip,
                  {
                    backgroundColor:
                      selectedSheetId === 'all'
                        ? isDark
                          ? primaryAlpha(0.16)
                          : Brand.orangeBg
                        : isDark
                          ? '#141414'
                          : '#ffffff',
                    borderColor:
                      selectedSheetId === 'all'
                        ? Brand.orange
                        : isDark
                          ? '#262626'
                          : '#e2e8f0',
                  },
                ]}
                onPress={() => {
                  hapticFeedback.selection();
                  onSelectSheet('all');
                }}
              >
                <Feather
                  name="layers"
                  size={12}
                  color={
                    selectedSheetId === 'all'
                      ? Brand.orange
                      : isDark
                        ? '#a3a3a3'
                        : '#64748b'
                  }
                />
                <Text
                  style={[
                    styles.sheetChipText,
                    {
                      color:
                        selectedSheetId === 'all'
                          ? Brand.orange
                          : isDark
                            ? '#d4d4d4'
                            : '#475569',
                      fontWeight: selectedSheetId === 'all' ? '800' : '600',
                    },
                  ]}
                >
                  All Templates & Tasks
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.sheetChip,
                  {
                    backgroundColor:
                      selectedSheetId === 'NO_TEMPLATE'
                        ? isDark
                          ? primaryAlpha(0.16)
                          : Brand.orangeBg
                        : isDark
                          ? '#141414'
                          : '#ffffff',
                    borderColor:
                      selectedSheetId === 'NO_TEMPLATE'
                        ? Brand.orange
                        : isDark
                          ? '#262626'
                          : '#e2e8f0',
                  },
                ]}
                onPress={() => {
                  hapticFeedback.selection();
                  onSelectSheet(
                    selectedSheetId === 'NO_TEMPLATE' ? 'all' : 'NO_TEMPLATE'
                  );
                }}
              >
                <Text
                  style={[
                    styles.sheetChipText,
                    {
                      color:
                        selectedSheetId === 'NO_TEMPLATE'
                          ? Brand.orange
                          : isDark
                            ? '#d4d4d4'
                            : '#475569',
                      fontWeight:
                        selectedSheetId === 'NO_TEMPLATE' ? '800' : '600',
                    },
                  ]}
                >
                  Custom Tasks ({sheetCounts.NO_TEMPLATE || 0})
                </Text>
              </TouchableOpacity>

              {sheets.map((s) => {
                const isSelected = selectedSheetId === s.id;
                const cnt = sheetCounts[s.id] || 0;
                return (
                  <TouchableOpacity
                    key={s.id}
                    style={[
                      styles.sheetChip,
                      {
                        backgroundColor: isSelected
                          ? isDark
                            ? primaryAlpha(0.16)
                            : Brand.orangeBg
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
                    onPress={() => {
                      hapticFeedback.selection();
                      onSelectSheet(isSelected ? 'all' : s.id);
                    }}
                  >
                    <Text
                      style={[
                        styles.sheetChipText,
                        {
                          color: isSelected
                            ? Brand.orange
                            : isDark
                              ? '#d4d4d4'
                              : '#475569',
                          fontWeight: isSelected ? '800' : '600',
                        },
                      ]}
                      numberOfLines={1}
                    >
                      {s.name} ({cnt})
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          )}

          {/* Status Chips Row */}
          <ScrollView
            horizontal
            nestedScrollEnabled
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={[styles.chipsScroll, { marginTop: 8 }]}
            onTouchStart={onChipsTouchStart}
            onTouchEnd={onChipsTouchEnd}
            onTouchCancel={onChipsTouchEnd}
            onScrollBeginDrag={onChipsTouchStart}
            onScrollEndDrag={onChipsTouchEnd}
            onMomentumScrollEnd={onChipsTouchEnd}
          >
            {STATUS_ITEMS.map((item) => {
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
                  onPress={() => {
                    hapticFeedback.selection();
                    onSelectStatus(item.key);
                  }}
                  activeOpacity={0.75}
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
        </>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 10,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    gap: 8,
    marginBottom: 10,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '500',
    paddingVertical: 0,
  },
  clearBtn: {
    paddingLeft: 6,
  },
  filterBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  resetBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  advBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: '#ef4444',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  advBadgeText: {
    color: '#ffffff',
    fontSize: 9.5,
    fontWeight: '800',
  },
  chipsScroll: {
    paddingHorizontal: 16,
    gap: 8,
  },
  sheetChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9,
    borderWidth: 1,
    maxWidth: 200,
  },
  sheetChipText: {
    fontSize: 11.5,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  chipLabel: {
    fontSize: 12,
  },
  chipCountBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 10,
  },
  chipCountText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
});
