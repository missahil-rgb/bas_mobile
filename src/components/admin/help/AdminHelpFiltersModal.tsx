// Breadcrumb: bas_mobile/src/components/admin/help/AdminHelpFiltersModal.tsx

import React, { useState, useEffect, useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  FlatList,
  TextInput,
  Platform,
  KeyboardAvoidingView,
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { useKeyboardOffset } from '../../../hooks/useKeyboardOffset';
import { hapticFeedback } from '../../../utils/haptics';
import { ALL_STATUS_OPTIONS, UserFilterOption } from './adminHelpService';
import { DateRangeCalendar, DateRange } from '../../common/DateRangeCalendar';

export type HelpSortField = 'createdAt' | 'ticketNumber' | 'status';

export interface AdminHelpFiltersModalProps {
  visible: boolean;
  onClose: () => void;
  statusFilter: string[];
  setStatusFilter: (val: string[]) => void;
  requesterFilter: string[];
  setRequesterFilter: (val: string[]) => void;
  resolverFilter: string[];
  setResolverFilter: (val: string[]) => void;
  dateFrom: string;
  setDateFrom: (val: string) => void;
  dateTo: string;
  setDateTo: (val: string) => void;
  sortField: HelpSortField;
  setSortField: (val: HelpSortField) => void;
  sortDirection: 'asc' | 'desc';
  setSortDirection: (val: 'asc' | 'desc') => void;
  requesterOptions: UserFilterOption[];
  resolverOptions: UserFilterOption[];
  statusCounts: Record<string, number>;
  onResetAll: () => void;
}

type UserPickerMode = 'requester' | 'resolver' | null;

export const AdminHelpFiltersModal: React.FC<AdminHelpFiltersModalProps> = ({
  visible,
  onClose,
  statusFilter,
  setStatusFilter,
  requesterFilter,
  setRequesterFilter,
  resolverFilter,
  setResolverFilter,
  dateFrom,
  setDateFrom,
  dateTo,
  setDateTo,
  sortField,
  setSortField,
  sortDirection,
  setSortDirection,
  requesterOptions,
  resolverOptions,
  statusCounts,
  onResetAll,
}) => {
  const { isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, Platform.OS === 'ios' ? 20 : 14);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [userPickerMode, setUserPickerMode] = useState<UserPickerMode>(null);
  const [userSearch, setUserSearch] = useState('');

  useEffect(() => {
    if (!visible) {
      setUserPickerMode(null);
      setUserSearch('');
      setCalendarOpen(false);
    }
  }, [visible]);

  const {
    translateY,
    panResponder,
    closeWithAnimation,
    handleBackdropPress,
    handleScroll,
    handleScrollEndDrag,
  } = useBottomSheetDismiss({ visible, onClose });

  const {
    androidPaddingBottom,
    scrollViewRef,
    handleContainerLayout,
    registerFieldY,
    handleFieldFocus,
  } = useKeyboardOffset(visible);

  const toggleItem = (
    list: string[],
    setter: (next: string[]) => void,
    id: string
  ) => {
    hapticFeedback.selection();
    if (list.includes(id)) {
      setter(list.filter((item) => item !== id));
    } else {
      setter([...list, id]);
    }
  };

  const applyDatePreset = (daysBack: number | null) => {
    hapticFeedback.selection();
    if (daysBack === null) {
      setDateFrom('');
      setDateTo('');
      return;
    }
    const end = new Date();
    const start = new Date();
    start.setDate(start.getDate() - daysBack);
    const fmt = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
    setDateFrom(fmt(start));
    setDateTo(fmt(end));
  };

  const activePickerOptions = useMemo(() => {
    const base =
      userPickerMode === 'requester' ? requesterOptions : resolverOptions;
    const q = userSearch.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.username.toLowerCase().includes(q)
    );
  }, [userPickerMode, requesterOptions, resolverOptions, userSearch]);

  const activePickerSelected =
    userPickerMode === 'requester' ? requesterFilter : resolverFilter;

  const setActivePickerSelected =
    userPickerMode === 'requester' ? setRequesterFilter : setResolverFilter;

  const formatSelectedSummary = (
    selectedIds: string[],
    options: UserFilterOption[],
    fallbackAll: string
  ) => {
    if (selectedIds.length === 0) return fallbackAll;
    if (selectedIds.length === 1) {
      return options.find((o) => o.id === selectedIds[0])?.name || '1 Selected';
    }
    const first = options.find((o) => o.id === selectedIds[0])?.name || 'User';
    return `${first} +${selectedIds.length - 1} more`;
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={() => {
        if (userPickerMode) {
          setUserPickerMode(null);
          setUserSearch('');
          return;
        }
        closeWithAnimation();
      }}
    >
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        onLayout={handleContainerLayout}
      >
        <TouchableOpacity
          style={styles.backdrop}
          activeOpacity={1}
          onPress={handleBackdropPress}
        />

        <Animated.View
          style={[
            styles.sheet,
            userPickerMode
              ? [
                  styles.fullScreenSheet,
                  {
                    paddingTop: insets.top,
                    backgroundColor: isDark ? '#0f0f0f' : '#ffffff',
                  },
                ]
              : {
                  backgroundColor: isDark ? '#141414' : '#ffffff',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
            { transform: [{ translateY }] },
          ]}
        >
          {userPickerMode ? (
            /* Full-Screen Raised By / Assigned To Sheet */
            <View style={styles.fullSheetContainer}>
              <View
                style={[
                  styles.fullSheetHeader,
                  { borderBottomColor: isDark ? '#262626' : '#e2e8f0' },
                ]}
              >
                <TouchableOpacity
                  style={styles.backHeaderBtn}
                  onPress={() => {
                    setUserPickerMode(null);
                    setUserSearch('');
                  }}
                >
                  <Feather
                    name="arrow-left"
                    size={18}
                    color={isDark ? '#ffffff' : '#0f172a'}
                  />
                  <Text
                    style={[
                      styles.headerTitle,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    {userPickerMode === 'requester'
                      ? 'Raised By'
                      : 'Assigned To'}
                  </Text>
                </TouchableOpacity>

                <View style={styles.fullHeaderActions}>
                  {activePickerSelected.length > 0 && (
                    <TouchableOpacity
                      style={[
                        styles.clearMiniBtn,
                        {
                          backgroundColor: isDark
                            ? 'rgba(244, 63, 94, 0.14)'
                            : '#fff1f2',
                        },
                      ]}
                      onPress={() => {
                        hapticFeedback.selection();
                        setActivePickerSelected([]);
                      }}
                    >
                      <Text style={styles.clearMiniBtnText}>Clear</Text>
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity
                    style={[
                      styles.closeBtn,
                      { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
                    ]}
                    onPress={() => {
                      setUserPickerMode(null);
                      setUserSearch('');
                    }}
                  >
                    <Feather
                      name="x"
                      size={17}
                      color={isDark ? '#d4d4d4' : '#475569'}
                    />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Search Bar */}
              <View style={styles.fullSearchWrap}>
                <View
                  style={[
                    styles.fullSearchBox,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#2e2e2e' : '#cbd5e1',
                    },
                  ]}
                >
                  <Feather
                    name="search"
                    size={15}
                    color={isDark ? '#737373' : '#94a3b8'}
                  />
                  <TextInput
                    style={[
                      styles.fullSearchInput,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                    placeholder={
                      userPickerMode === 'requester'
                        ? 'Search who raised slip...'
                        : 'Search assigned colleague...'
                    }
                    placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                    value={userSearch}
                    onChangeText={setUserSearch}
                    autoFocus
                    returnKeyType="search"
                  />
                  {userSearch.length > 0 && (
                    <TouchableOpacity onPress={() => setUserSearch('')}>
                      <Feather
                        name="x-circle"
                        size={15}
                        color={isDark ? '#737373' : '#94a3b8'}
                      />
                    </TouchableOpacity>
                  )}
                </View>

                <View style={styles.fullSubMetaRow}>
                  <Text
                    style={[
                      styles.fullSubMetaText,
                      { color: isDark ? '#737373' : '#64748b' },
                    ]}
                  >
                    {activePickerOptions.length} users ·{' '}
                    {activePickerSelected.length} selected
                  </Text>
                  <TouchableOpacity
                    onPress={() => {
                      hapticFeedback.selection();
                      setActivePickerSelected(
                        activePickerOptions.map((u) => u.id)
                      );
                    }}
                  >
                    <Text style={styles.selectAllLink}>Select All</Text>
                  </TouchableOpacity>
                </View>
              </View>

              <FlatList
                data={activePickerOptions}
                keyExtractor={(item) => item.id}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: 16 }}
                ListEmptyComponent={
                  <Text
                    style={[
                      styles.emptyUsersText,
                      { color: isDark ? '#737373' : '#94a3b8' },
                    ]}
                  >
                    No matching users found.
                  </Text>
                }
                renderItem={({ item: u }) => {
                  const selected = activePickerSelected.includes(u.id);
                  return (
                    <TouchableOpacity
                      style={[
                        styles.fullUserRow,
                        {
                          borderBottomColor: isDark ? '#1f1f1f' : '#f1f5f9',
                          backgroundColor: selected
                            ? isDark
                              ? primaryAlpha(0.12)
                              : Brand.orangeBg
                            : 'transparent',
                        },
                      ]}
                      onPress={() =>
                        toggleItem(
                          activePickerSelected,
                          setActivePickerSelected,
                          u.id
                        )
                      }
                    >
                      <View style={styles.fullUserMeta}>
                        <Text
                          style={[
                            styles.fullUserName,
                            {
                              color: selected
                                ? Brand.orange
                                : isDark
                                  ? '#f5f5f5'
                                  : '#0f172a',
                            },
                          ]}
                          numberOfLines={1}
                        >
                          {u.name}
                        </Text>
                        {!!u.username && (
                          <Text
                            style={[
                              styles.fullUserSub,
                              { color: isDark ? '#737373' : '#64748b' },
                            ]}
                            numberOfLines={1}
                          >
                            @{u.username}
                          </Text>
                        )}
                      </View>
                      <View style={styles.userRight}>
                        <View
                          style={[
                            styles.countBadgePill,
                            {
                              backgroundColor: isDark ? '#262626' : '#f1f5f9',
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.countPill,
                              { color: isDark ? '#a3a3a3' : '#64748b' },
                            ]}
                          >
                            {u.count}
                          </Text>
                        </View>
                        <Feather
                          name={selected ? 'check-square' : 'square'}
                          size={18}
                          color={selected ? Brand.orange : '#94a3b8'}
                        />
                      </View>
                    </TouchableOpacity>
                  );
                }}
              />

              <View
                style={[
                  styles.fullSheetFooter,
                  {
                    borderTopColor: isDark ? '#262626' : '#e2e8f0',
                    backgroundColor: isDark ? '#141414' : '#ffffff',
                    paddingBottom: bottomInset,
                  },
                ]}
              >
                <TouchableOpacity
                  style={styles.applyBtn}
                  onPress={() => {
                    hapticFeedback.selection();
                    setUserPickerMode(null);
                    setUserSearch('');
                  }}
                >
                  <Text style={styles.applyBtnText}>
                    Done ({activePickerSelected.length} Selected)
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            /* Main Filter Sheet */
            <>
              <View style={styles.handleWrap} {...panResponder.panHandlers}>
                <View
                  style={[
                    styles.handleBar,
                    { backgroundColor: isDark ? '#404040' : '#cbd5e1' },
                  ]}
                />
              </View>

              <View
                style={[
                  styles.header,
                  { borderBottomColor: isDark ? '#262626' : '#e2e8f0' },
                ]}
              >
                <View style={styles.headerLeft}>
                  <Feather name="filter" size={16} color={Brand.orange} />
                  <Text
                    style={[
                      styles.headerTitle,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    Filters & Sorting
                  </Text>
                </View>

                <TouchableOpacity
                  style={[
                    styles.closeBtn,
                    { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
                  ]}
                  onPress={closeWithAnimation}
                >
                  <Feather
                    name="x"
                    size={17}
                    color={isDark ? '#d4d4d4' : '#475569'}
                  />
                </TouchableOpacity>
              </View>

              <ScrollView
                ref={scrollViewRef}
                onScroll={handleScroll}
                onScrollEndDrag={handleScrollEndDrag}
                scrollEventThrottle={16}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={[
                  styles.body,
                  { paddingBottom: Math.max(androidPaddingBottom, bottomInset + 16) },
                ]}
              >
                {/* Status Multi-Select */}
                <View style={styles.section}>
                  <Text
                    style={[
                      styles.label,
                      { color: isDark ? '#a3a3a3' : '#64748b' },
                    ]}
                  >
                    STATUS (MULTI-SELECT)
                  </Text>
                  <View style={styles.wrapGrid}>
                    {ALL_STATUS_OPTIONS.map((opt) => {
                      const selected = statusFilter.includes(opt.id);
                      const count = statusCounts[opt.id] || 0;
                      return (
                        <TouchableOpacity
                          key={opt.id}
                          style={[
                            styles.chip,
                            {
                              backgroundColor: selected
                                ? isDark
                                  ? 'rgba(232, 92, 35, 0.16)'
                                  : Brand.orangeBg
                                : isDark
                                  ? '#1a1a1a'
                                  : '#f8fafc',
                              borderColor: selected
                                ? Brand.orange
                                : isDark
                                  ? '#2e2e2e'
                                  : '#cbd5e1',
                            },
                          ]}
                          onPress={() =>
                            toggleItem(statusFilter, setStatusFilter, opt.id)
                          }
                        >
                          <View
                            style={[
                              styles.dot,
                              { backgroundColor: opt.dotColor },
                            ]}
                          />
                          <Text
                            style={[
                              styles.chipText,
                              {
                                color: selected
                                  ? Brand.orange
                                  : isDark
                                    ? '#e5e5e5'
                                    : '#334155',
                              },
                            ]}
                          >
                            {opt.label} ({count})
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>

                {/* Sort By */}
                <View style={styles.section}>
                  <Text
                    style={[
                      styles.label,
                      { color: isDark ? '#a3a3a3' : '#64748b' },
                    ]}
                  >
                    SORT BY
                  </Text>
                  <View style={styles.sortRow}>
                    {(
                      [
                        { key: 'createdAt', label: 'Created Date' },
                        { key: 'ticketNumber', label: 'Ticket #' },
                        { key: 'status', label: 'Status' },
                      ] as { key: HelpSortField; label: string }[]
                    ).map((item) => {
                      const active = sortField === item.key;
                      return (
                        <TouchableOpacity
                          key={item.key}
                          style={[
                            styles.sortChip,
                            {
                              backgroundColor: active
                                ? Brand.orange
                                : isDark
                                  ? '#1a1a1a'
                                  : '#f8fafc',
                              borderColor: active
                                ? Brand.orange
                                : isDark
                                  ? '#2e2e2e'
                                  : '#cbd5e1',
                            },
                          ]}
                          onPress={() => {
                            hapticFeedback.selection();
                            if (active) {
                              setSortDirection(
                                sortDirection === 'asc' ? 'desc' : 'asc'
                              );
                            } else {
                              setSortField(item.key);
                              setSortDirection('desc');
                            }
                          }}
                        >
                          <Text
                            style={[
                              styles.chipText,
                              {
                                color: active
                                  ? '#ffffff'
                                  : isDark
                                    ? '#d4d4d4'
                                    : '#334155',
                              },
                            ]}
                          >
                            {item.label}
                          </Text>
                          {active && (
                            <Feather
                              name={
                                sortDirection === 'asc'
                                  ? 'arrow-up'
                                  : 'arrow-down'
                              }
                              size={12}
                              color="#ffffff"
                            />
                          )}
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>

                {/* Date Range */}
                <View
                  style={styles.section}
                  onLayout={(e) =>
                    registerFieldY('dateRange', e.nativeEvent.layout.y)
                  }
                >
                  <Text
                    style={[
                      styles.label,
                      { color: isDark ? '#a3a3a3' : '#64748b' },
                    ]}
                  >
                    CREATED DATE RANGE
                  </Text>
                  <View style={styles.presetRow}>
                    <TouchableOpacity
                      style={[
                        styles.presetBtn,
                        {
                          backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                          borderColor: isDark ? '#2e2e2e' : '#cbd5e1',
                        },
                      ]}
                      onPress={() => applyDatePreset(0)}
                    >
                      <Text
                        style={[
                          styles.presetText,
                          { color: isDark ? '#d4d4d4' : '#334155' },
                        ]}
                      >
                        Today
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[
                        styles.presetBtn,
                        {
                          backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                          borderColor: isDark ? '#2e2e2e' : '#cbd5e1',
                        },
                      ]}
                      onPress={() => applyDatePreset(7)}
                    >
                      <Text
                        style={[
                          styles.presetText,
                          { color: isDark ? '#d4d4d4' : '#334155' },
                        ]}
                      >
                        Last 7 Days
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[
                        styles.presetBtn,
                        {
                          backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                          borderColor: isDark ? '#2e2e2e' : '#cbd5e1',
                        },
                      ]}
                      onPress={() => applyDatePreset(30)}
                    >
                      <Text
                        style={[
                          styles.presetText,
                          { color: isDark ? '#d4d4d4' : '#334155' },
                        ]}
                      >
                        Last 30 Days
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[
                        styles.presetBtn,
                        {
                          backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                          borderColor: isDark ? '#2e2e2e' : '#cbd5e1',
                        },
                      ]}
                      onPress={() => applyDatePreset(null)}
                    >
                      <Text style={[styles.presetText, { color: '#f43f5e' }]}>
                        Clear
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <TouchableOpacity
                    style={[
                      styles.datePickerBtn,
                      {
                        backgroundColor: isDark ? '#141414' : '#f8fafc',
                        borderColor:
                          dateFrom || dateTo
                            ? Brand.orange
                            : isDark
                              ? '#262626'
                              : '#e2e8f0',
                        marginTop: 8,
                      },
                    ]}
                    onPress={() => {
                      hapticFeedback.selection();
                      setCalendarOpen(true);
                    }}
                    activeOpacity={0.8}
                  >
                    <View style={styles.datePickerLeft}>
                      <Feather
                        name="calendar"
                        size={15}
                        color={Brand.orange}
                        style={{ marginRight: 8 }}
                      />
                      <Text
                        style={[
                          styles.datePickerValueText,
                          {
                            color:
                              dateFrom || dateTo
                                ? isDark
                                  ? '#ffffff'
                                  : '#0f172a'
                                : isDark
                                  ? '#64748b'
                                  : '#94a3b8',
                          },
                        ]}
                      >
                        {dateFrom && dateTo
                          ? `${dateFrom}  ➔  ${dateTo}`
                          : dateFrom
                            ? `From: ${dateFrom}`
                            : dateTo
                              ? `Until: ${dateTo}`
                              : 'Select Date Range (All Time)'}
                      </Text>
                    </View>

                    <Feather
                      name="chevron-right"
                      size={16}
                      color={isDark ? '#64748b' : '#94a3b8'}
                    />
                  </TouchableOpacity>
                </View>

                {/* Raised By -> Opens Full-Screen Sheet */}
                <View style={styles.section}>
                  <Text
                    style={[
                      styles.label,
                      { color: isDark ? '#a3a3a3' : '#64748b' },
                    ]}
                  >
                    RAISED BY ({requesterFilter.length} SELECTED)
                  </Text>
                  <TouchableOpacity
                    style={[
                      styles.sheetTriggerBtn,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                        borderColor:
                          requesterFilter.length > 0
                            ? Brand.orange
                            : isDark
                              ? '#2e2e2e'
                              : '#cbd5e1',
                      },
                    ]}
                    onPress={() => {
                      hapticFeedback.selection();
                      setUserSearch('');
                      setUserPickerMode('requester');
                    }}
                    activeOpacity={0.8}
                  >
                    <Feather
                      name="user"
                      size={15}
                      color={
                        requesterFilter.length > 0
                          ? Brand.orange
                          : isDark
                            ? '#737373'
                            : '#94a3b8'
                      }
                    />
                    <Text
                      style={[
                        styles.sheetTriggerText,
                        {
                          color:
                            requesterFilter.length > 0
                              ? isDark
                                ? '#ffffff'
                                : '#0f172a'
                              : isDark
                                ? '#737373'
                                : '#94a3b8',
                        },
                      ]}
                      numberOfLines={1}
                    >
                      {formatSelectedSummary(
                        requesterFilter,
                        requesterOptions,
                        'All Requesters'
                      )}
                    </Text>
                    {requesterFilter.length > 0 && (
                      <TouchableOpacity
                        onPress={() => setRequesterFilter([])}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      >
                        <Feather name="x-circle" size={15} color="#f43f5e" />
                      </TouchableOpacity>
                    )}
                    <Feather
                      name="chevron-right"
                      size={16}
                      color={isDark ? '#737373' : '#94a3b8'}
                    />
                  </TouchableOpacity>
                </View>

                {/* Assigned To -> Opens Full-Screen Sheet */}
                <View style={styles.section}>
                  <Text
                    style={[
                      styles.label,
                      { color: isDark ? '#a3a3a3' : '#64748b' },
                    ]}
                  >
                    ASSIGNED TO ({resolverFilter.length} SELECTED)
                  </Text>
                  <TouchableOpacity
                    style={[
                      styles.sheetTriggerBtn,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                        borderColor:
                          resolverFilter.length > 0
                            ? Brand.orange
                            : isDark
                              ? '#2e2e2e'
                              : '#cbd5e1',
                      },
                    ]}
                    onPress={() => {
                      hapticFeedback.selection();
                      setUserSearch('');
                      setUserPickerMode('resolver');
                    }}
                    activeOpacity={0.8}
                  >
                    <Feather
                      name="user-check"
                      size={15}
                      color={
                        resolverFilter.length > 0
                          ? Brand.orange
                          : isDark
                            ? '#737373'
                            : '#94a3b8'
                      }
                    />
                    <Text
                      style={[
                        styles.sheetTriggerText,
                        {
                          color:
                            resolverFilter.length > 0
                              ? isDark
                                ? '#ffffff'
                                : '#0f172a'
                              : isDark
                                ? '#737373'
                                : '#94a3b8',
                        },
                      ]}
                      numberOfLines={1}
                    >
                      {formatSelectedSummary(
                        resolverFilter,
                        resolverOptions,
                        'All Assignees'
                      )}
                    </Text>
                    {resolverFilter.length > 0 && (
                      <TouchableOpacity
                        onPress={() => setResolverFilter([])}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      >
                        <Feather name="x-circle" size={15} color="#f43f5e" />
                      </TouchableOpacity>
                    )}
                    <Feather
                      name="chevron-right"
                      size={16}
                      color={isDark ? '#737373' : '#94a3b8'}
                    />
                  </TouchableOpacity>
                </View>

                {/* Footer Actions */}
                <View style={styles.footerBtns}>
                  <TouchableOpacity
                    style={[
                      styles.resetBtn,
                      { borderColor: isDark ? '#333333' : '#cbd5e1' },
                    ]}
                    onPress={() => {
                      hapticFeedback.selection();
                      onResetAll();
                      closeWithAnimation();
                    }}
                  >
                    <Text
                      style={[
                        styles.resetBtnText,
                        { color: isDark ? '#d4d4d4' : '#475569' },
                      ]}
                    >
                      Reset All
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.applyBtn}
                    onPress={closeWithAnimation}
                  >
                    <Text style={styles.applyBtnText}>Apply Filters</Text>
                  </TouchableOpacity>
                </View>
              </ScrollView>
            </>
          )}
        </Animated.View>
      </KeyboardAvoidingView>

      <DateRangeCalendar
        visible={calendarOpen}
        onClose={() => setCalendarOpen(false)}
        startDate={dateFrom}
        endDate={dateTo}
        onApply={(range: DateRange) => {
          setDateFrom(range.startDate);
          setDateTo(range.endDate);
          setCalendarOpen(false);
        }}
      />
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  sheet: {
    maxHeight: '90%',
    flexShrink: 1,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderBottomWidth: 0,
    overflow: 'hidden',
  },
  fullScreenSheet: {
    height: '100%',
    maxHeight: '100%',
    width: '100%',
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
    borderWidth: 0,
  },
  fullSheetContainer: {
    flex: 1,
  },
  fullSheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  backHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  fullHeaderActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  clearMiniBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  clearMiniBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#f43f5e',
  },
  fullSearchWrap: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
    gap: 8,
  },
  fullSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
  },
  fullSearchInput: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '600',
    paddingVertical: 0,
  },
  fullSubMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  fullSubMetaText: {
    fontSize: 11,
    fontWeight: '600',
  },
  selectAllLink: {
    fontSize: 12,
    fontWeight: '800',
    color: Brand.orange,
  },
  fullUserRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 13,
    borderBottomWidth: 1,
  },
  fullUserMeta: {
    flex: 1,
    paddingRight: 10,
    gap: 2,
  },
  fullUserName: {
    fontSize: 14,
    fontWeight: '700',
  },
  fullUserSub: {
    fontSize: 11.5,
    fontWeight: '500',
  },
  emptyUsersText: {
    textAlign: 'center',
    paddingVertical: 32,
    fontSize: 13,
    fontWeight: '600',
  },
  countBadgePill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  fullSheetFooter: {
    paddingHorizontal: 18,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  handleWrap: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 6,
  },
  handleBar: {
    width: 42,
    height: 4,
    borderRadius: 2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    padding: 18,
    gap: 16,
  },
  section: {
    gap: 8,
  },
  label: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  wrapGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  sortRow: {
    flexDirection: 'row',
    gap: 8,
  },
  sortChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
  },
  presetRow: {
    flexDirection: 'row',
    gap: 6,
  },
  presetBtn: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
  },
  presetText: {
    fontSize: 11,
    fontWeight: '700',
  },
  sheetTriggerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  sheetTriggerText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
  },
  userRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  countPill: {
    fontSize: 11,
    fontWeight: '800',
  },
  footerBtns: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
  },
  resetBtn: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resetBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  applyBtn: {
    flex: 2,
    height: 46,
    borderRadius: 12,
    backgroundColor: Brand.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#ffffff',
  },
  datePickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
  },
  datePickerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  datePickerValueText: {
    fontSize: 13,
    fontWeight: '700',
  },
});
