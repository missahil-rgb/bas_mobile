// Breadcrumb: bas_mobile/src/components/admin/clientDelegation/AdminClientDelegationFiltersModal.tsx

import React, { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  FlatList,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { DateRangeCalendar, DateRange } from '../../common/DateRangeCalendar';
import { ConsumerSheet } from '../../../services/consumerDelegationService';
import { hapticFeedback } from '../../../utils/haptics';
import { formatDateShort, toYmdDate } from './adminClientDelegationHelpers';

interface AssignorOption {
  id: string;
  label: string;
}

interface AdminClientDelegationFiltersModalProps {
  visible: boolean;
  statusFilter: string;
  priorityFilter: string;
  assignorFilter: string;
  sheetFilter: string;
  dueDateFrom: string;
  dueDateTo: string;
  assignors: AssignorOption[];
  sheets: ConsumerSheet[];
  onClose: () => void;
  onApply: (filters: {
    status: string;
    priority: string;
    assignorId: string;
    sheetId: string;
    dueDateFrom: string;
    dueDateTo: string;
  }) => void;
  onReset: () => void;
}

const STATUS_ITEMS = [
  { key: 'ALL', label: 'All Status' },
  { key: 'PENDING', label: 'Pending' },
  { key: 'IN_PROGRESS', label: 'In Progress' },
  { key: 'SUBMITTED', label: 'Submitted' },
  { key: 'COMPLETED', label: 'Completed' },
  { key: 'RETURNED', label: 'Returned' },
];

const PRIORITIES = ['ALL', 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];

export const AdminClientDelegationFiltersModal: React.FC<
  AdminClientDelegationFiltersModalProps
> = ({
  visible,
  statusFilter,
  priorityFilter,
  assignorFilter,
  sheetFilter,
  dueDateFrom,
  dueDateTo,
  assignors,
  sheets,
  onClose,
  onApply,
  onReset,
}) => {
  const { isDark } = useTheme();
  const [status, setStatus] = useState(statusFilter);
  const [priority, setPriority] = useState(priorityFilter);
  const [assignorId, setAssignorId] = useState(assignorFilter);
  const [sheetId, setSheetId] = useState(sheetFilter);
  const [fromYmd, setFromYmd] = useState(dueDateFrom);
  const [toYmd, setToYmd] = useState(dueDateTo);
  const [calendarOpen, setCalendarOpen] = useState(false);

  const [pickerType, setPickerType] = useState<'ASSIGNOR' | 'SHEET' | null>(
    null
  );
  const [pickerSearch, setPickerSearch] = useState('');

  useEffect(() => {
    if (!visible) return;
    setStatus(statusFilter);
    setPriority(priorityFilter);
    setAssignorId(assignorFilter);
    setSheetId(sheetFilter);
    setFromYmd(dueDateFrom);
    setToYmd(dueDateTo);
    setCalendarOpen(false);
    setPickerType(null);
    setPickerSearch('');
  }, [
    visible,
    statusFilter,
    priorityFilter,
    assignorFilter,
    sheetFilter,
    dueDateFrom,
    dueDateTo,
  ]);

  const applyDatePreset = (days: number | null) => {
    hapticFeedback.selection();
    if (days === null) {
      setFromYmd('');
      setToYmd('');
      return;
    }
    const end = new Date();
    const start = new Date();
    if (days > 0) {
      start.setDate(start.getDate() - days);
    }
    setFromYmd(toYmdDate(start));
    setToYmd(toYmdDate(end));
  };

  const selectedAssignor = useMemo(
    () => assignors.find((a) => a.id === assignorId),
    [assignors, assignorId]
  );
  const selectedSheet = useMemo(
    () => sheets.find((s) => s.id === sheetId),
    [sheets, sheetId]
  );

  const pickerItems = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    if (pickerType === 'ASSIGNOR') {
      const base = assignors.map((a) => ({
        id: a.id,
        title: a.label,
        subtitle: 'Creator',
      }));
      const filtered = q
        ? base.filter((i) => i.title.toLowerCase().includes(q))
        : base;
      return [
        { id: 'ALL', title: 'All Creators', subtitle: 'Created by anyone' },
        ...filtered,
      ];
    }
    if (pickerType === 'SHEET') {
      const base = sheets.map((s) => ({
        id: s.id,
        title: s.name,
        subtitle: `${s.fields?.length || 0} fields`,
      }));
      const filtered = q
        ? base.filter((i) => i.title.toLowerCase().includes(q))
        : base;
      return [
        {
          id: 'all',
          title: 'All Templates & Tasks',
          subtitle: 'Show all templates and custom tasks',
        },
        {
          id: 'NO_TEMPLATE',
          title: 'Custom Tasks (No Template)',
          subtitle: 'Tasks without a template',
        },
        ...filtered,
      ];
    }
    return [];
  }, [pickerType, pickerSearch, assignors, sheets]);

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={() => {
        if (pickerType) {
          setPickerType(null);
        } else {
          onClose();
        }
      }}
      statusBarTranslucent
    >
      <View style={styles.backdrop}>
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={() => {
            if (pickerType) {
              setPickerType(null);
            } else {
              onClose();
            }
          }}
        >
          <View style={styles.backdropBg} />
        </TouchableOpacity>

        <View
          style={[
            styles.sheet,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
        >
          <View style={styles.handleWrapper}>
            <View
              style={[
                styles.handle,
                { backgroundColor: isDark ? '#333333' : '#cbd5e1' },
              ]}
            />
          </View>

          <View
            style={[
              styles.header,
              { borderBottomColor: isDark ? '#262626' : '#e2e8f0' },
            ]}
          >
            <Text
              style={[
                styles.headerTitle,
                { color: isDark ? '#ffffff' : '#0f172a' },
              ]}
            >
              Filter Tasks
            </Text>
            <TouchableOpacity
              onPress={onClose}
              style={[
                styles.closeBtn,
                { backgroundColor: isDark ? '#222222' : '#f1f5f9' },
              ]}
            >
              <Feather
                name="x"
                size={16}
                color={isDark ? '#d4d4d4' : '#475569'}
              />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
          >
            {/* Status Filter */}
            <Text
              style={[
                styles.sectionLabel,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
            >
              STATUS
            </Text>
            <View style={styles.chipsWrap}>
              {STATUS_ITEMS.map((st) => {
                const active = status === st.key;
                return (
                  <TouchableOpacity
                    key={st.key}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active
                          ? Brand.orange
                          : isDark
                            ? '#1a1a1a'
                            : '#f8fafc',
                        borderColor: active
                          ? Brand.orange
                          : isDark
                            ? '#262626'
                            : '#e2e8f0',
                      },
                    ]}
                    onPress={() => {
                      hapticFeedback.selection();
                      setStatus(st.key);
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
                              : '#475569',
                        },
                      ]}
                    >
                      {st.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Priority Filter */}
            <Text
              style={[
                styles.sectionLabel,
                { color: isDark ? '#a3a3a3' : '#64748b', marginTop: 18 },
              ]}
            >
              PRIORITY
            </Text>
            <View style={styles.chipsWrap}>
              {PRIORITIES.map((p) => {
                const active = priority === p;
                return (
                  <TouchableOpacity
                    key={p}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active
                          ? Brand.orange
                          : isDark
                            ? '#1a1a1a'
                            : '#f8fafc',
                        borderColor: active
                          ? Brand.orange
                          : isDark
                            ? '#262626'
                            : '#e2e8f0',
                      },
                    ]}
                    onPress={() => {
                      hapticFeedback.selection();
                      setPriority(p);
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
                              : '#475569',
                        },
                      ]}
                    >
                      {p === 'ALL' ? 'All Priorities' : p}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Template Filter */}
            <Text
              style={[
                styles.sectionLabel,
                { color: isDark ? '#a3a3a3' : '#64748b', marginTop: 18 },
              ]}
            >
              TEMPLATE
            </Text>
            <TouchableOpacity
              style={[
                styles.selectorRow,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
              onPress={() => {
                setPickerSearch('');
                setPickerType('SHEET');
              }}
            >
              <Feather name="layers" size={15} color="#3b82f6" />
              <Text
                style={[
                  styles.selectorText,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
                numberOfLines={1}
              >
                {sheetId === 'all'
                  ? 'All Templates & Tasks'
                  : sheetId === 'NO_TEMPLATE'
                    ? 'Custom Tasks (No Template)'
                    : selectedSheet?.name || 'Selected Template'}
              </Text>
              <Feather
                name="chevron-right"
                size={16}
                color={isDark ? '#737373' : '#94a3b8'}
              />
            </TouchableOpacity>

            {/* Creator Filter */}
            <Text
              style={[
                styles.sectionLabel,
                { color: isDark ? '#a3a3a3' : '#64748b', marginTop: 16 },
              ]}
            >
              CREATOR
            </Text>
            <TouchableOpacity
              style={[
                styles.selectorRow,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
              onPress={() => {
                setPickerSearch('');
                setPickerType('ASSIGNOR');
              }}
            >
              <Feather name="user" size={15} color="#10b981" />
              <Text
                style={[
                  styles.selectorText,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
                numberOfLines={1}
              >
                {assignorId === 'ALL'
                  ? 'All Creators'
                  : selectedAssignor?.label || 'Selected Creator'}
              </Text>
              <Feather
                name="chevron-right"
                size={16}
                color={isDark ? '#737373' : '#94a3b8'}
              />
            </TouchableOpacity>

            {/* Date Range Filter */}
            <View style={styles.dueHeaderRow}>
              <Text
                style={[
                  styles.sectionLabel,
                  { color: isDark ? '#a3a3a3' : '#64748b', marginTop: 18 },
                ]}
              >
                DATE RANGE
              </Text>
              {(fromYmd || toYmd) ? (
                <TouchableOpacity
                  onPress={() => {
                    hapticFeedback.selection();
                    setFromYmd('');
                    setToYmd('');
                  }}
                >
                  <Text style={styles.clearDateText}>Clear Dates</Text>
                </TouchableOpacity>
              ) : null}
            </View>
            <View style={styles.presetsRow}>
              {[
                { label: 'All Time', days: null },
                { label: 'Today', days: 0 },
                { label: 'Last 7d', days: 7 },
                { label: 'Last 30d', days: 30 },
              ].map((preset) => (
                <TouchableOpacity
                  key={preset.label}
                  style={[
                    styles.presetBtn,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                  onPress={() => applyDatePreset(preset.days)}
                >
                  <Text
                    style={[
                      styles.presetText,
                      { color: isDark ? '#e5e5e5' : '#334155' },
                    ]}
                  >
                    {preset.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity
              style={[
                styles.selectorRow,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor:
                    fromYmd || toYmd
                      ? Brand.orange
                      : isDark
                        ? '#262626'
                        : '#e2e8f0',
                },
              ]}
              onPress={() => {
                hapticFeedback.selection();
                setCalendarOpen(true);
              }}
            >
              <Feather name="calendar" size={15} color={Brand.orange} />
              <Text
                style={[
                  styles.selectorText,
                  {
                    color:
                      fromYmd || toYmd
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
                {fromYmd || toYmd
                  ? `${fromYmd ? formatDateShort(fromYmd) : 'Any'} → ${
                      toYmd ? formatDateShort(toYmd) : 'Any'
                    }`
                  : 'Select date range...'}
              </Text>
              <Feather
                name="chevron-right"
                size={16}
                color={isDark ? '#737373' : '#94a3b8'}
              />
            </TouchableOpacity>
          </ScrollView>

          <View
            style={[
              styles.footerBar,
              { borderTopColor: isDark ? '#262626' : '#e2e8f0' },
            ]}
          >
            <TouchableOpacity
              style={[
                styles.resetBtn,
                { borderColor: isDark ? '#2e2e2e' : '#e2e8f0' },
              ]}
              onPress={() => {
                hapticFeedback.selection();
                onReset();
                onClose();
              }}
            >
              <Text
                style={[
                  styles.resetBtnText,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                Reset
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.applyBtn}
              onPress={() => {
                hapticFeedback.selection();
                onApply({
                  status,
                  priority,
                  assignorId,
                  sheetId,
                  dueDateFrom: fromYmd,
                  dueDateTo: toYmd,
                });
                onClose();
              }}
            >
              <Text style={styles.applyBtnText}>Apply Filters</Text>
            </TouchableOpacity>
          </View>

          {/* Full-sheet Searchable / Calendar Overlay */}
          {pickerType ? (
            <View
              style={[
                styles.pickerOverlay,
                { backgroundColor: isDark ? '#141414' : '#ffffff' },
              ]}
            >
              <View
                style={[
                  styles.pickerHeader,
                  { borderBottomColor: isDark ? '#262626' : '#e2e8f0' },
                ]}
              >
                <TouchableOpacity
                  onPress={() => setPickerType(null)}
                  style={[
                    styles.pickerBackBtn,
                    { backgroundColor: isDark ? '#1e1e1e' : '#f1f5f9' },
                  ]}
                >
                  <Feather
                    name="arrow-left"
                    size={17}
                    color={isDark ? '#e5e5e5' : '#334155'}
                  />
                </TouchableOpacity>
                <Text
                  style={[
                    styles.pickerTitle,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  {pickerType === 'SHEET'
                    ? 'Select Template'
                    : 'Select Creator'}
                </Text>
                <View style={{ width: 34 }} />
              </View>

              <>
                  <View style={styles.pickerSearchWrap}>
                    <View
                      style={[
                        styles.pickerSearchBox,
                        {
                          backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                          borderColor: isDark ? '#262626' : '#e2e8f0',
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
                          styles.pickerSearchInput,
                          { color: isDark ? '#ffffff' : '#0f172a' },
                        ]}
                        placeholder="Search..."
                        placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                        value={pickerSearch}
                        onChangeText={setPickerSearch}
                        autoCapitalize="none"
                      />
                      {pickerSearch ? (
                        <TouchableOpacity onPress={() => setPickerSearch('')}>
                          <Feather
                            name="x"
                            size={15}
                            color={isDark ? '#737373' : '#64748b'}
                          />
                        </TouchableOpacity>
                      ) : null}
                    </View>
                  </View>

                  <FlatList
                    data={pickerItems}
                    keyExtractor={(item) => item.id}
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={{
                      paddingHorizontal: 16,
                      paddingBottom: 24,
                    }}
                    renderItem={({ item }) => {
                      const selected =
                        (pickerType === 'ASSIGNOR' && assignorId === item.id) ||
                        (pickerType === 'SHEET' && sheetId === item.id);
                      return (
                        <TouchableOpacity
                          style={[
                            styles.pickerItem,
                            {
                              backgroundColor: selected
                                ? isDark
                                  ? primaryAlpha(0.14)
                                  : Brand.orangeBg
                                : isDark
                                  ? '#1a1a1a'
                                  : '#ffffff',
                              borderColor: selected
                                ? Brand.orange
                                : isDark
                                  ? '#262626'
                                  : '#e2e8f0',
                            },
                          ]}
                          onPress={() => {
                            hapticFeedback.selection();
                            if (pickerType === 'ASSIGNOR')
                              setAssignorId(item.id);
                            else if (pickerType === 'SHEET') setSheetId(item.id);
                            setPickerType(null);
                          }}
                        >
                          <View style={{ flex: 1 }}>
                            <Text
                              style={[
                                styles.pickerItemTitle,
                                {
                                  color: selected
                                    ? Brand.orange
                                    : isDark
                                      ? '#ffffff'
                                      : '#0f172a',
                                },
                              ]}
                            >
                              {item.title}
                            </Text>
                            {item.subtitle ? (
                              <Text
                                style={[
                                  styles.pickerItemSub,
                                  { color: isDark ? '#737373' : '#94a3b8' },
                                ]}
                                numberOfLines={1}
                              >
                                {item.subtitle}
                              </Text>
                            ) : null}
                          </View>
                          {selected ? (
                            <Feather
                              name="check"
                              size={16}
                              color={Brand.orange}
                            />
                          ) : null}
                        </TouchableOpacity>
                      );
                    }}
                  />
                </>
            </View>
          ) : null}
        </View>
      </View>

      <DateRangeCalendar
        visible={calendarOpen}
        onClose={() => setCalendarOpen(false)}
        startDate={fromYmd}
        endDate={toYmd}
        title="Filter by Date Range"
        onApply={(range: DateRange) => {
          setFromYmd(range.startDate);
          setToYmd(range.endDate);
        }}
      />
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdropBg: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.65)',
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    height: '86%',
    maxHeight: '90%',
    overflow: 'hidden',
  },
  presetsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  presetBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  presetText: {
    fontSize: 11,
    fontWeight: '700',
  },
  handleWrapper: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  handle: {
    width: 38,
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
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    padding: 18,
    paddingBottom: 24,
  },
  sectionLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.4,
    marginBottom: 8,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  selectorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderRadius: 12,
    borderWidth: 1,
  },
  selectorText: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '600',
  },
  dueHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  clearDateText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: Brand.orange,
    marginBottom: 8,
  },
  dateRangeRow: {
    flexDirection: 'row',
    gap: 10,
  },
  dateBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  dateSmallLabel: {
    fontSize: 10,
    fontWeight: '700',
  },
  dateValue: {
    fontSize: 13,
    fontWeight: '700',
    marginTop: 1,
  },
  footerBar: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderTopWidth: 1,
  },
  resetBtn: {
    flex: 1,
    height: 44,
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
    flex: 1.5,
    height: 44,
    borderRadius: 12,
    backgroundColor: Brand.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyBtnText: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '800',
  },
  pickerOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 20,
  },
  pickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  pickerBackBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerTitle: {
    fontSize: 15.5,
    fontWeight: '800',
  },
  pickerSearchWrap: {
    padding: 14,
  },
  pickerSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 42,
    borderRadius: 11,
    borderWidth: 1,
    paddingHorizontal: 12,
  },
  pickerSearchInput: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '500',
    paddingVertical: 0,
  },
  pickerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 13,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 8,
    gap: 10,
  },
  pickerItemTitle: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  pickerItemSub: {
    fontSize: 11.5,
    marginTop: 2,
  },
});
