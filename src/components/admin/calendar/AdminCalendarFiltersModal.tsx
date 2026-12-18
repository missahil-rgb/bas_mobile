// Breadcrumb: bas_mobile/src/components/admin/calendar/AdminCalendarFiltersModal.tsx

import React, { useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Switch,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { hapticFeedback } from '../../../utils/haptics';
import {
  AdminCalendarEvent,
  AdminCalendarFilters,
  DEFAULT_CALENDAR_FILTERS,
  getFilterCounts,
  getEventVisuals,
  formatTimeLabel,
} from './adminCalendarService';

interface AdminCalendarFiltersModalProps {
  visible: boolean;
  onClose: () => void;
  filters: AdminCalendarFilters;
  onChangeFilters: React.Dispatch<React.SetStateAction<AdminCalendarFilters>>;
  events: AdminCalendarEvent[];
  onSelectUpcomingEvent: (evt: AdminCalendarEvent) => void;
}

const FILTER_ROWS: {
  key: keyof AdminCalendarFilters;
  label: string;
  color: string;
}[] = [
  { key: 'holidays', label: 'Holidays / Weekends', color: '#22c55e' },
  { key: 'leaves', label: 'Leaves', color: '#ef4444' },
  { key: 'office', label: 'Office', color: Brand.orange },
  { key: 'personal', label: 'Personal', color: '#6366f1' },
  { key: 'birthday', label: 'Birthdays', color: '#ec4899' },
];

export const AdminCalendarFiltersModal: React.FC<
  AdminCalendarFiltersModalProps
> = ({
  visible,
  onClose,
  filters,
  onChangeFilters,
  events,
  onSelectUpcomingEvent,
}) => {
  const { isDark } = useTheme();

  const counts = useMemo(() => getFilterCounts(events), [events]);

  const upcomingData = useMemo(() => {
    const now = Date.now();
    const future = [...events]
      .filter((e) => e.start.getTime() > now)
      .sort((a, b) => a.start.getTime() - b.start.getTime());
    return {
      next: future[0] || null,
      others: future.slice(1, 15),
    };
  }, [events]);

  const cardBg = isDark ? '#141414' : '#ffffff';
  const sheetBg = isDark ? '#0f0f0f' : '#f8fafc';
  const borderColor = isDark ? '#262626' : '#e2e8f0';
  const textColor = isDark ? '#ffffff' : '#0f172a';
  const mutedColor = isDark ? '#a3a3a3' : '#64748b';

  const toggleFilter = (key: keyof AdminCalendarFilters) => {
    hapticFeedback.selection();
    onChangeFilters((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <TouchableOpacity
          style={styles.dismissArea}
          activeOpacity={1}
          onPress={onClose}
        />

        <View
          style={[
            styles.sheet,
            { backgroundColor: sheetBg, borderTopColor: borderColor },
          ]}
        >
          <View style={styles.handleRow}>
            <View
              style={[styles.handle, { backgroundColor: borderColor }]}
            />
          </View>

          <View
            style={[styles.header, { borderBottomColor: borderColor }]}
          >
            <View>
              <Text style={[styles.headerTitle, { color: textColor }]}>
                Calendar Filters & Queue
              </Text>
              <Text style={[styles.headerSub, { color: mutedColor }]}>
                Toggle visible categories and preview upcoming items
              </Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={[
                styles.closeBtn,
                { backgroundColor: isDark ? '#1f1f1f' : '#e2e8f0' },
              ]}
            >
              <Feather name="x" size={18} color={textColor} />
            </TouchableOpacity>
          </View>

          <ScrollView
            contentContainerStyle={styles.scrollBody}
            showsVerticalScrollIndicator={false}
          >
            {/* Show Section */}
            <View
              style={[
                styles.sectionCard,
                { backgroundColor: cardBg, borderColor },
              ]}
            >
              <View style={styles.sectionHeaderRow}>
                <Text style={[styles.sectionKicker, { color: mutedColor }]}>
                  SHOW CATEGORIES
                </Text>
                <TouchableOpacity
                  onPress={() => {
                    hapticFeedback.selection();
                    onChangeFilters(DEFAULT_CALENDAR_FILTERS);
                  }}
                >
                  <Text style={[styles.resetText, { color: Brand.orange }]}>
                    Enable All
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={styles.filterList}>
                {FILTER_ROWS.map((row) => {
                  const active = filters[row.key];
                  return (
                    <TouchableOpacity
                      key={row.key}
                      style={[
                        styles.filterRow,
                        { borderBottomColor: borderColor },
                      ]}
                      activeOpacity={0.75}
                      onPress={() => toggleFilter(row.key)}
                    >
                      <View style={styles.filterLeft}>
                        <View
                          style={[
                            styles.dot,
                            { backgroundColor: row.color },
                          ]}
                        />
                        <Text
                          style={[
                            styles.filterLabel,
                            { color: active ? textColor : mutedColor },
                          ]}
                        >
                          {row.label}
                        </Text>
                      </View>

                      <View style={styles.filterRight}>
                        <View
                          style={[
                            styles.countPill,
                            {
                              backgroundColor: active
                                ? isDark
                                  ? primaryAlpha(0.16)
                                  : Brand.orangeBg
                                : isDark
                                  ? '#1e1e1e'
                                  : '#f1f5f9',
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.countText,
                              { color: active ? Brand.orange : mutedColor },
                            ]}
                          >
                            {counts[row.key]}
                          </Text>
                        </View>

                        <Switch
                          value={active}
                          onValueChange={() => toggleFilter(row.key)}
                          trackColor={{
                            false: isDark ? '#333333' : '#cbd5e1',
                            true: Brand.orange,
                          }}
                          thumbColor="#ffffff"
                        />
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Next Up */}
            <View
              style={[
                styles.sectionCard,
                { backgroundColor: cardBg, borderColor },
              ]}
            >
              <View style={styles.nextUpHead}>
                <Feather name="clock" size={13} color={Brand.orange} />
                <Text style={[styles.sectionKicker, { color: mutedColor }]}>
                  NEXT UP
                </Text>
              </View>

              {upcomingData.next ? (
                <TouchableOpacity
                  style={[
                    styles.nextUpBox,
                    {
                      backgroundColor: isDark
                        ? primaryAlpha(0.1)
                        : Brand.orangeBg,
                      borderColor: isDark
                        ? primaryAlpha(0.28)
                        : '#fed7aa',
                    },
                  ]}
                  activeOpacity={0.8}
                  onPress={() => {
                    onSelectUpcomingEvent(upcomingData.next!);
                    onClose();
                  }}
                >
                  <Text
                    style={[styles.nextUpTitle, { color: textColor }]}
                    numberOfLines={1}
                  >
                    {upcomingData.next.title}
                  </Text>
                  <Text style={[styles.nextUpMeta, { color: Brand.orange }]}>
                    {upcomingData.next.start.toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                    })}{' '}
                    •{' '}
                    {upcomingData.next.allDay
                      ? 'All Day'
                      : formatTimeLabel(upcomingData.next.start)}
                  </Text>
                </TouchableOpacity>
              ) : (
                <Text style={[styles.emptyUpcoming, { color: mutedColor }]}>
                  No upcoming events in this range
                </Text>
              )}
            </View>

            {/* Upcoming Queue */}
            {upcomingData.others.length > 0 && (
              <View
                style={[
                  styles.sectionCard,
                  { backgroundColor: cardBg, borderColor },
                ]}
              >
                <View style={styles.sectionHeaderRow}>
                  <Text style={[styles.sectionKicker, { color: mutedColor }]}>
                    UPCOMING ({upcomingData.others.length})
                  </Text>
                </View>

                <View style={styles.upcomingList}>
                  {upcomingData.others.map((evt) => {
                    const visuals = getEventVisuals(evt, isDark);
                    return (
                      <TouchableOpacity
                        key={evt.id}
                        style={[
                          styles.upcomingItem,
                          {
                            backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                            borderColor,
                          },
                        ]}
                        activeOpacity={0.75}
                        onPress={() => {
                          onSelectUpcomingEvent(evt);
                          onClose();
                        }}
                      >
                        <View
                          style={[
                            styles.upcomingBar,
                            { backgroundColor: visuals.accent },
                          ]}
                        />
                        <View style={styles.upcomingTextWrap}>
                          <Text
                            style={[styles.upcomingTitle, { color: textColor }]}
                            numberOfLines={1}
                          >
                            {evt.title}
                          </Text>
                          <Text
                            style={[styles.upcomingSub, { color: mutedColor }]}
                          >
                            {evt.start.toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                            })}{' '}
                            •{' '}
                            {evt.allDay ? 'All Day' : formatTimeLabel(evt.start)}
                          </Text>
                        </View>
                        <View
                          style={[
                            styles.typePill,
                            { backgroundColor: visuals.chipBg },
                          ]}
                        >
                          <Text
                            style={[
                              styles.typePillText,
                              { color: visuals.chipText },
                            ]}
                          >
                            {visuals.label}
                          </Text>
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'flex-end',
  },
  dismissArea: { flex: 1 },
  sheet: {
    maxHeight: '84%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
  },
  handleRow: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 4,
  },
  handle: { width: 40, height: 4, borderRadius: 2 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 16, fontWeight: '800' },
  headerSub: { fontSize: 11.5, marginTop: 2 },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollBody: { padding: 16, paddingBottom: 32, gap: 14 },
  sectionCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  sectionKicker: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 1,
  },
  resetText: { fontSize: 12, fontWeight: '700' },
  filterList: { gap: 4 },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  filterLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  filterLabel: { fontSize: 13.5, fontWeight: '700' },
  filterRight: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  countPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    minWidth: 26,
    alignItems: 'center',
  },
  countText: { fontSize: 11.5, fontWeight: '800' },
  nextUpHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 10,
  },
  nextUpBox: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
  },
  nextUpTitle: { fontSize: 13.5, fontWeight: '800' },
  nextUpMeta: { fontSize: 11.5, fontWeight: '700', marginTop: 4 },
  emptyUpcoming: { fontSize: 12, fontStyle: 'italic' },
  upcomingList: { gap: 8 },
  upcomingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    gap: 10,
  },
  upcomingBar: { width: 4, height: 28, borderRadius: 2 },
  upcomingTextWrap: { flex: 1 },
  upcomingTitle: { fontSize: 13, fontWeight: '700' },
  upcomingSub: { fontSize: 11, fontWeight: '500', marginTop: 2 },
  typePill: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  typePillText: { fontSize: 10, fontWeight: '800' },
});
