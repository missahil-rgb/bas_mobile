// Breadcrumb: bas_mobile/src/components/admin/checklist/AdminChecklistFilterBar.tsx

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
import { ChecklistGroup } from './adminChecklistService';
import { ChecklistScreenMode } from './AdminChecklistHeaderCard';
import { hapticFeedback } from '../../../utils/haptics';

interface AdminChecklistFilterBarProps {
  mode: ChecklistScreenMode;
  searchTerm: string;
  onSearchChange: (val: string) => void;
  groups: ChecklistGroup[];
  selectedGroupId: string;
  onSelectGroup: (groupId: string) => void;
  onEditGroup: (group: ChecklistGroup) => void;
  canEditGroup: boolean;
  activeAdvancedCount: number;
  onOpenAdvancedFilters: () => void;
  onResetFilters?: () => void;
  isFiltered?: boolean;
  historyStatusFilter: string;
  onHistoryStatusChange: (status: string) => void;
  masterCountsByGroup: Record<string, number>;
  bulkMode: boolean;
  selectedCount: number;
  totalFilteredCount: number;
  onSelectAll: () => void;
  onBulkAssign: () => void;
  onBulkSchedule: () => void;
  onBulkDelete: () => void;
  canDeleteMaster: boolean;
  onChipsTouchStart?: () => void;
  onChipsTouchEnd?: () => void;
}

const HISTORY_STATUSES = [
  { key: 'ALL', label: 'All' },
  { key: 'PENDING', label: 'Pending' },
  { key: 'PENDING_REVIEW', label: 'Review' },
  { key: 'COMPLETED', label: 'Done' },
  { key: 'MISSED', label: 'Missed' },
  { key: 'CANCELLED', label: 'Cancelled' },
];

export const AdminChecklistFilterBar: React.FC<AdminChecklistFilterBarProps> = ({
  mode,
  searchTerm,
  onSearchChange,
  groups,
  selectedGroupId,
  onSelectGroup,
  onEditGroup,
  canEditGroup,
  activeAdvancedCount,
  onOpenAdvancedFilters,
  onResetFilters,
  isFiltered,
  historyStatusFilter,
  onHistoryStatusChange,
  masterCountsByGroup,
  bulkMode,
  selectedCount,
  totalFilteredCount,
  onSelectAll,
  onBulkAssign,
  onBulkSchedule,
  onBulkDelete,
  canDeleteMaster,
  onChipsTouchStart,
  onChipsTouchEnd,
}) => {
  const { isDark } = useTheme();

  return (
    <View style={styles.container}>
      {/* Search + Sliders Trigger matching AdminGstFilterBar / AdminComplaintFilterBar */}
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
            placeholder={
              mode === 'MASTERS'
                ? 'Search checklist rules, owners, groups...'
                : 'Search runs, task names, staff...'
            }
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
            (mode === 'HISTORY' && historyStatusFilter !== 'ALL')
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

      {/* Responder-safe Horizontal Chips matching AdminGstFilterBar */}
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
                  selectedGroupId === 'ALL'
                    ? Brand.orange
                    : isDark
                      ? '#1a1a1a'
                      : '#ffffff',
                borderColor:
                  selectedGroupId === 'ALL'
                    ? Brand.orange
                    : isDark
                      ? '#262626'
                      : '#e2e8f0',
              },
            ]}
            onPress={() => {
              hapticFeedback.selection();
              onSelectGroup('ALL');
            }}
            activeOpacity={0.75}
          >
            <Text
              style={[
                styles.chipLabel,
                {
                  color:
                    selectedGroupId === 'ALL'
                      ? '#ffffff'
                      : isDark
                        ? '#a3a3a3'
                        : '#64748b',
                  fontWeight: selectedGroupId === 'ALL' ? '700' : '600',
                },
              ]}
            >
              All Groups
            </Text>
          </TouchableOpacity>

          {groups.map((grp) => {
            const isSelected = selectedGroupId === grp.id;
            const badgeCount = masterCountsByGroup[grp.id] || 0;

            return (
              <TouchableOpacity
                key={grp.id}
                style={[
                  styles.chip,
                  {
                    backgroundColor: isSelected
                      ? Brand.orange
                      : isDark
                        ? '#1a1a1a'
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
                  onSelectGroup(grp.id);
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
                  {grp.name}
                </Text>

                {badgeCount > 0 ? (
                  <View
                    style={[
                      styles.countBadge,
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
                      {badgeCount}
                    </Text>
                  </View>
                ) : null}

                {canEditGroup ? (
                  <TouchableOpacity
                    onPress={(e) => {
                      e.stopPropagation();
                      hapticFeedback.selection();
                      onEditGroup(grp);
                    }}
                    hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                    style={{ marginLeft: 2 }}
                  >
                    <Feather
                      name="edit-2"
                      size={11}
                      color={isSelected ? '#ffffff' : Brand.orange}
                    />
                  </TouchableOpacity>
                ) : null}
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Execution Status Filter Chips (History mode only) */}
      {mode === 'HISTORY' ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.subChipsScroll}
        >
          {HISTORY_STATUSES.map((st) => {
            const active = historyStatusFilter === st.key;
            return (
              <TouchableOpacity
                key={st.key}
                style={[
                  styles.subChip,
                  {
                    backgroundColor: active
                      ? isDark
                        ? primaryAlpha(0.16)
                        : Brand.orangeBg
                      : isDark
                        ? '#141414'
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
                  onHistoryStatusChange(st.key);
                }}
                activeOpacity={0.78}
              >
                <Text
                  style={[
                    styles.subChipText,
                    {
                      color: active
                        ? Brand.orange
                        : isDark
                          ? '#a3a3a3'
                          : '#64748b',
                    },
                  ]}
                >
                  {st.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      ) : null}

      {/* Bulk Toolbar (when Bulk Edit mode toggled) */}
      {mode === 'MASTERS' && bulkMode ? (
        <View
          style={[
            styles.bulkBar,
            {
              backgroundColor: isDark ? '#1a1a1a' : '#0f172a',
              borderColor: isDark ? '#262626' : '#0f172a',
            },
          ]}
        >
          <TouchableOpacity onPress={onSelectAll} style={styles.bulkSelectBtn}>
            <Feather
              name={
                selectedCount === totalFilteredCount && totalFilteredCount > 0
                  ? 'check-square'
                  : 'square'
              }
              size={14}
              color={Brand.orange}
            />
            <Text style={styles.bulkCountText}>
              {selectedCount}/{totalFilteredCount} Selected
            </Text>
          </TouchableOpacity>

          <View style={styles.bulkBtns}>
            <TouchableOpacity
              disabled={selectedCount === 0}
              onPress={onBulkAssign}
              style={[
                styles.bulkActionPill,
                { opacity: selectedCount === 0 ? 0.4 : 1 },
              ]}
            >
              <Feather name="user" size={12} color="#ffffff" />
              <Text style={styles.bulkActionText}>Owner</Text>
            </TouchableOpacity>

            <TouchableOpacity
              disabled={selectedCount === 0}
              onPress={onBulkSchedule}
              style={[
                styles.bulkActionPill,
                { opacity: selectedCount === 0 ? 0.4 : 1 },
              ]}
            >
              <Feather name="clock" size={12} color="#ffffff" />
              <Text style={styles.bulkActionText}>Time</Text>
            </TouchableOpacity>

            {canDeleteMaster ? (
              <TouchableOpacity
                disabled={selectedCount === 0}
                onPress={onBulkDelete}
                style={[
                  styles.bulkActionPill,
                  {
                    backgroundColor: '#ef4444',
                    opacity: selectedCount === 0 ? 0.4 : 1,
                  },
                ]}
              >
                <Feather name="trash-2" size={12} color="#ffffff" />
              </TouchableOpacity>
            ) : null}
          </View>
        </View>
      ) : null}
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
  subChipsScroll: {
    paddingHorizontal: 16,
    gap: 7,
    paddingTop: 2,
    paddingBottom: 4,
  },
  subChip: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 99,
    borderWidth: 1,
  },
  subChipText: {
    fontSize: 11,
    fontWeight: '700',
  },
  bulkBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: 16,
    marginTop: 6,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderWidth: 1,
  },
  bulkSelectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  bulkCountText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#ffffff',
  },
  bulkBtns: {
    flexDirection: 'row',
    gap: 6,
  },
  bulkActionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#334155',
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 8,
  },
  bulkActionText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#ffffff',
  },
});
