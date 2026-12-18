// Breadcrumb: bas_mobile/src/components/admin/delegation/AdminDelegationFilterBar.tsx

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { DelegationSheet } from './adminDelegationService';
import { hapticFeedback } from '../../../utils/haptics';

interface AdminDelegationFilterBarProps {
  searchTerm: string;
  onSearchChange: (val: string) => void;
  sheets: DelegationSheet[];
  selectedSheetId: string;
  onSelectSheet: (sheetId: string) => void;
  onEditSheet: (sheet: DelegationSheet) => void;
  canEditSheet: boolean;
  sheetCounts: Record<string, number>;
  selectedStatus: string;
  onSelectStatus: (st: string) => void;
  statusCounts: Record<string, number>;
  activeAdvancedCount: number;
  onOpenAdvancedFilters: () => void;
  onResetFilters?: () => void;
  isFiltered?: boolean;
  onChipsTouchStart?: () => void;
  onChipsTouchEnd?: () => void;
}

const STATUS_TABS = [
  { key: 'ALL', label: 'All' },
  { key: 'SUBMITTED', label: 'Review' },
  { key: 'PENDING', label: 'Pending' },
  { key: 'IN_PROGRESS', label: 'In Progress' },
  { key: 'RETURNED', label: 'Returned' },
  { key: 'COMPLETED', label: 'Completed' },
  { key: 'OVERDUE', label: 'Overdue' },
  { key: 'CANCELLED', label: 'Cancelled' },
];

export const AdminDelegationFilterBar: React.FC<AdminDelegationFilterBarProps> = ({
  searchTerm,
  onSearchChange,
  sheets,
  selectedSheetId,
  onSelectSheet,
  onEditSheet,
  canEditSheet,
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
      {/* Search + Sliders Filter Trigger */}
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
            size={14}
            color={isDark ? '#737373' : '#94a3b8'}
            style={styles.searchIcon}
          />
          <TextInput
            style={[
              styles.searchInput,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
            placeholder="Search task, assignee, assignor, sheet..."
            placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
            value={searchTerm}
            onChangeText={onSearchChange}
            clearButtonMode="while-editing"
          />
          {Boolean(searchTerm) && (
            <TouchableOpacity
              onPress={() => {
                hapticFeedback.selection();
                onSearchChange('');
              }}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Feather
                name="x-circle"
                size={14}
                color={isDark ? '#737373' : '#94a3b8'}
              />
            </TouchableOpacity>
          )}
        </View>

        <TouchableOpacity
          style={[
            styles.filterBtn,
            {
              backgroundColor:
                activeAdvancedCount > 0
                  ? isDark
                    ? primaryAlpha(0.16)
                    : Brand.orangeBg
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
                ? Brand.orange
                : isDark
                  ? '#d4d4d4'
                  : '#475569'
            }
          />
          {activeAdvancedCount > 0 ? (
            <View style={styles.filterDot}>
              <Text style={styles.filterDotText}>{activeAdvancedCount}</Text>
            </View>
          ) : null}
        </TouchableOpacity>

        {onResetFilters &&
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

      {/* Template Sheet Filter Chips (matching AdminChecklistFilterBar / AdminGstFilterBar) */}
      {sheets.length > 0 ? (
        <View
          onStartShouldSetResponder={() => true}
          onMoveShouldSetResponder={() => true}
          onResponderTerminationRequest={() => false}
          onTouchStart={onChipsTouchStart}
          onTouchEnd={onChipsTouchEnd}
          onTouchCancel={onChipsTouchEnd}
        >
          <ScrollView
            horizontal
            nestedScrollEnabled
            directionalLockEnabled
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            onScrollBeginDrag={onChipsTouchStart}
            onScrollEndDrag={onChipsTouchEnd}
            onMomentumScrollEnd={onChipsTouchEnd}
            contentContainerStyle={styles.chipsScroll}
          >
            <TouchableOpacity
              style={[
                styles.chip,
                {
                  backgroundColor:
                    selectedSheetId === 'all'
                      ? '#0f172a'
                      : isDark
                        ? '#1a1a1a'
                        : '#ffffff',
                  borderColor:
                    selectedSheetId === 'all'
                      ? '#0f172a'
                      : isDark
                        ? '#262626'
                        : '#e2e8f0',
                },
              ]}
              onPress={() => {
                hapticFeedback.selection();
                onSelectSheet('all');
              }}
              activeOpacity={0.75}
            >
              <Text
                style={[
                  styles.chipLabel,
                  {
                    color:
                      selectedSheetId === 'all'
                        ? '#ffffff'
                        : isDark
                          ? '#a3a3a3'
                          : '#64748b',
                    fontWeight: selectedSheetId === 'all' ? '700' : '600',
                  },
                ]}
              >
                All Templates
              </Text>
            </TouchableOpacity>

            {sheets.map((sheet) => {
              const isSelected = selectedSheetId === sheet.id;
              const cnt = sheetCounts[sheet.id] || 0;
              return (
                <TouchableOpacity
                  key={sheet.id}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: isSelected
                        ? '#0f172a'
                        : isDark
                          ? '#1a1a1a'
                          : '#ffffff',
                      borderColor: isSelected
                        ? '#0f172a'
                        : isDark
                          ? '#262626'
                          : '#e2e8f0',
                    },
                  ]}
                  onPress={() => {
                    hapticFeedback.selection();
                    onSelectSheet(sheet.id);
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
                            ? '#a3a3a3'
                            : '#64748b',
                        fontWeight: isSelected ? '700' : '600',
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {sheet.name}
                  </Text>

                  {cnt > 0 ? (
                    <View
                      style={[
                        styles.countBadge,
                        {
                          backgroundColor: isSelected
                            ? 'rgba(255,255,255,0.22)'
                            : isDark
                              ? '#262626'
                              : '#f1f5f9',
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
                                ? '#737373'
                                : '#94a3b8',
                          },
                        ]}
                      >
                        {cnt}
                      </Text>
                    </View>
                  ) : null}

                  {canEditSheet ? (
                    <TouchableOpacity
                      onPress={(e) => {
                        e.stopPropagation();
                        hapticFeedback.selection();
                        onEditSheet(sheet);
                      }}
                      hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                      style={{ marginLeft: 2 }}
                    >
                      <Feather
                        name="edit-2"
                        size={11}
                        color={isSelected ? Brand.orange : Brand.orange}
                      />
                    </TouchableOpacity>
                  ) : null}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      ) : null}

      {/* Status Filter Pills */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipsScroll}
      >
        {STATUS_TABS.map((tab) => {
          const active = selectedStatus === tab.key;
          const cnt = statusCounts[tab.key] || 0;
          return (
            <TouchableOpacity
              key={tab.key}
              style={[
                styles.chip,
                {
                  backgroundColor: active
                    ? Brand.orange
                    : isDark
                      ? '#1a1a1a'
                      : '#ffffff',
                  borderColor: active
                    ? Brand.orange
                    : isDark
                      ? '#262626'
                      : '#e2e8f0',
                },
              ]}
              onPress={() => {
                hapticFeedback.selection();
                onSelectStatus(tab.key);
              }}
              activeOpacity={0.75}
            >
              <Text
                style={[
                  styles.chipLabel,
                  {
                    color: active
                      ? '#ffffff'
                      : isDark
                        ? '#a3a3a3'
                        : '#64748b',
                    fontWeight: active ? '700' : '600',
                  },
                ]}
              >
                {tab.label}
              </Text>
              {cnt > 0 ? (
                <View
                  style={[
                    styles.countBadge,
                    {
                      backgroundColor: active
                        ? 'rgba(255,255,255,0.25)'
                        : isDark
                          ? '#262626'
                          : '#f1f5f9',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.countText,
                      {
                        color: active
                          ? '#ffffff'
                          : isDark
                            ? '#737373'
                            : '#94a3b8',
                      },
                    ]}
                  >
                    {cnt}
                  </Text>
                </View>
              ) : null}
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
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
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
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
  },
  filterBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  resetBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterDot: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: Brand.orange,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  filterDotText: {
    color: '#ffffff',
    fontSize: 9,
    fontWeight: '900',
  },
  chipsScroll: {
    paddingHorizontal: 16,
    gap: 8,
    paddingBottom: 6,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    height: 34,
    borderRadius: 99,
    borderWidth: 1,
  },
  chipLabel: {
    fontSize: 12,
    maxWidth: 140,
  },
  countBadge: {
    minWidth: 20,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countText: {
    fontSize: 10,
    fontWeight: '800',
  },
});

