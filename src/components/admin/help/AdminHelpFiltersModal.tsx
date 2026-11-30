// Breadcrumb: bas_mobile/src/components/admin/help/AdminHelpFiltersModal.tsx

import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Platform,
  KeyboardAvoidingView,
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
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
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [reqSearch, setReqSearch] = useState('');
  const [resSearch, setResSearch] = useState('');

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

  const filteredRequesters = requesterOptions.filter(
    (u) =>
      !reqSearch.trim() ||
      u.name.toLowerCase().includes(reqSearch.toLowerCase()) ||
      u.username.toLowerCase().includes(reqSearch.toLowerCase())
  );

  const filteredResolvers = resolverOptions.filter(
    (u) =>
      !resSearch.trim() ||
      u.name.toLowerCase().includes(resSearch.toLowerCase()) ||
      u.username.toLowerCase().includes(resSearch.toLowerCase())
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={closeWithAnimation}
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
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
              transform: [{ translateY }],
            },
          ]}
        >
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
              { paddingBottom: Math.max(androidPaddingBottom, 28) },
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
                              : '#fff7ed'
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
                        style={[styles.dot, { backgroundColor: opt.dotColor }]}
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
                CREATED DATE RANGE (YYYY-MM-DD)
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

            {/* Requester Multi-Select */}
            <View
              style={styles.section}
              onLayout={(e) =>
                registerFieldY('reqFilter', e.nativeEvent.layout.y)
              }
            >
              <Text
                style={[
                  styles.label,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                RAISED BY ({requesterFilter.length} SELECTED)
              </Text>
              <TextInput
                style={[
                  styles.searchInput,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#2e2e2e' : '#cbd5e1',
                    color: isDark ? '#ffffff' : '#0f172a',
                  },
                ]}
                placeholder="Filter requesters..."
                placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                value={reqSearch}
                onChangeText={setReqSearch}
                onFocus={() => handleFieldFocus('reqFilter')}
              />
              <ScrollView
                style={[
                  styles.listBox,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
                nestedScrollEnabled
              >
                {filteredRequesters.slice(0, 30).map((u) => {
                  const selected = requesterFilter.includes(u.id);
                  return (
                    <TouchableOpacity
                      key={u.id}
                      style={[
                        styles.userRow,
                        {
                          borderBottomColor: isDark ? '#262626' : '#e2e8f0',
                          backgroundColor: selected
                            ? isDark
                              ? 'rgba(232, 92, 35, 0.12)'
                              : '#fff7ed'
                            : 'transparent',
                        },
                      ]}
                      onPress={() =>
                        toggleItem(requesterFilter, setRequesterFilter, u.id)
                      }
                    >
                      <Text
                        style={[
                          styles.userName,
                          { color: isDark ? '#f5f5f5' : '#0f172a' },
                        ]}
                        numberOfLines={1}
                      >
                        {u.name}
                      </Text>
                      <View style={styles.userRight}>
                        <Text
                          style={[
                            styles.countPill,
                            { color: isDark ? '#a3a3a3' : '#64748b' },
                          ]}
                        >
                          {u.count}
                        </Text>
                        <Feather
                          name={selected ? 'check-square' : 'square'}
                          size={15}
                          color={selected ? Brand.orange : '#94a3b8'}
                        />
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            {/* Resolver Multi-Select */}
            <View
              style={styles.section}
              onLayout={(e) =>
                registerFieldY('resFilter', e.nativeEvent.layout.y)
              }
            >
              <Text
                style={[
                  styles.label,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                ASSIGNED TO ({resolverFilter.length} SELECTED)
              </Text>
              <TextInput
                style={[
                  styles.searchInput,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#2e2e2e' : '#cbd5e1',
                    color: isDark ? '#ffffff' : '#0f172a',
                  },
                ]}
                placeholder="Filter resolvers..."
                placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                value={resSearch}
                onChangeText={setResSearch}
                onFocus={() => handleFieldFocus('resFilter')}
              />
              <ScrollView
                style={[
                  styles.listBox,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
                nestedScrollEnabled
              >
                {filteredResolvers.slice(0, 30).map((u) => {
                  const selected = resolverFilter.includes(u.id);
                  return (
                    <TouchableOpacity
                      key={u.id}
                      style={[
                        styles.userRow,
                        {
                          borderBottomColor: isDark ? '#262626' : '#e2e8f0',
                          backgroundColor: selected
                            ? isDark
                              ? 'rgba(232, 92, 35, 0.12)'
                              : '#fff7ed'
                            : 'transparent',
                        },
                      ]}
                      onPress={() =>
                        toggleItem(resolverFilter, setResolverFilter, u.id)
                      }
                    >
                      <Text
                        style={[
                          styles.userName,
                          { color: isDark ? '#f5f5f5' : '#0f172a' },
                        ]}
                        numberOfLines={1}
                      >
                        {u.name}
                      </Text>
                      <View style={styles.userRight}>
                        <Text
                          style={[
                            styles.countPill,
                            { color: isDark ? '#a3a3a3' : '#64748b' },
                          ]}
                        >
                          {u.count}
                        </Text>
                        <Feather
                          name={selected ? 'check-square' : 'square'}
                          size={15}
                          color={selected ? Brand.orange : '#94a3b8'}
                        />
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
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
    width: 6,
    height: 6,
    borderRadius: 3,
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
  datePickerBtn: {
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  datePickerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  datePickerValueText: {
    fontSize: 13,
    fontWeight: '600',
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
  dateInputsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  dateInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 12,
    fontWeight: '600',
  },
  searchInput: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 11,
    paddingVertical: 8,
    fontSize: 12,
    fontWeight: '600',
  },
  listBox: {
    maxHeight: 135,
    borderRadius: 11,
    borderWidth: 1,
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderBottomWidth: 1,
  },
  userName: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    paddingRight: 8,
  },
  userRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  countPill: {
    fontSize: 11,
    fontWeight: '700',
  },
  footerBtns: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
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
});

