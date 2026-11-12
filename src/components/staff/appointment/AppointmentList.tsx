import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Linking,
  Alert,
  Platform,
  ScrollView,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Brand } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import { Appointment } from './appointmentService';
import {
  STATUS_CONFIG,
  TYPE_CONFIG,
  PRIORITY_CONFIG,
  APPOINTMENT_STATUS,
} from './appointmentConstants';

interface AppointmentListProps {
  data: Appointment[];
  loading: boolean;
  onRefresh: () => void;
  onView: (item: Appointment) => void;
  onEdit?: (item: Appointment) => void;
  onCancel: (item: Appointment) => void;
  canEdit?: boolean;
  onNewClick?: () => void;
  canCreate?: boolean;
}

type AppointmentFilter = 'ALL' | 'UPCOMING' | 'TODAY' | 'SCHEDULED' | 'COMPLETED' | 'CANCELLED';

const FILTER_OPTIONS: {
  label: string;
  value: AppointmentFilter;
  key: string;
  dotColor: string;
}[] = [
  { label: 'All', value: 'ALL', key: 'all', dotColor: '#94a3b8' },
  { label: 'Upcoming', value: 'UPCOMING', key: 'upcoming', dotColor: '#38bdf8' },
  { label: 'Today', value: 'TODAY', key: 'today', dotColor: Brand.orange },
  { label: 'Scheduled', value: 'SCHEDULED', key: 'scheduled', dotColor: '#3b82f6' },
  { label: 'Completed', value: 'COMPLETED', key: 'completed', dotColor: '#10b981' },
  { label: 'Cancelled', value: 'CANCELLED', key: 'cancelled', dotColor: '#ef4444' },
];

export const AppointmentList: React.FC<AppointmentListProps> = ({
  data = [],
  loading,
  onRefresh,
  onView,
  onEdit,
  onCancel,
  canEdit = false,
  onNewClick,
  canCreate = false,
}) => {
  const { theme, isDark } = useTheme();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState<AppointmentFilter>('ALL');

  // Format Helpers
  const formatDateShort = (isoStr?: string) => {
    if (!isoStr) return '';
    try {
      const d = new Date(isoStr);
      return d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    } catch {
      return isoStr;
    }
  };

  const formatTimeRange = (startIso?: string, endIso?: string) => {
    if (!startIso) return '';
    try {
      const start = new Date(startIso);
      const startStr = start.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      if (!endIso) return startStr;
      const end = new Date(endIso);
      const endStr = end.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      return `${startStr} – ${endStr}`;
    } catch {
      return '';
    }
  };

  const isEditable = (itemStatus: string) => {
    return (
      itemStatus !== APPOINTMENT_STATUS.CONFIRMED &&
      itemStatus !== APPOINTMENT_STATUS.COMPLETED &&
      itemStatus !== APPOINTMENT_STATUS.CANCELLED
    );
  };

  const now = new Date();
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  // Counts for each filter option
  const filterCounts = useMemo(() => {
    return {
      all: data.length,
      upcoming: data.filter((a) => {
        try {
          return new Date(a.startTime) > now && a.status !== 'CANCELLED';
        } catch {
          return a.status === 'SCHEDULED' || a.status === 'CONFIRMED';
        }
      }).length,
      today: data.filter((a) => {
        try {
          const d = new Date(a.startTime);
          return d >= today && d < tomorrow;
        } catch {
          return false;
        }
      }).length,
      scheduled: data.filter((a) => a.status === 'SCHEDULED' || a.status === 'CONFIRMED').length,
      completed: data.filter((a) => a.status === 'COMPLETED').length,
      cancelled: data.filter((a) => a.status === 'CANCELLED').length,
    };
  }, [data]);

  const isFiltered = selectedFilter !== 'ALL' || searchQuery.trim().length > 0;

  // Filtering Logic
  const filteredData = useMemo(() => {
    return data.filter((item) => {
      // 1. Search filter
      const q = searchQuery.trim().toLowerCase();
      if (q) {
        const titleMatch = (item.title || '').toLowerCase().includes(q);
        const clientMatch = (item.client?.companyName || item.client?.name || '').toLowerCase().includes(q);
        const guestMatch = (item.guestName || item.guestCompany || '').toLowerCase().includes(q);
        const locMatch = (item.location || '').toLowerCase().includes(q);
        if (!titleMatch && !clientMatch && !guestMatch && !locMatch) {
          return false;
        }
      }

      // 2. Active filter chip
      if (selectedFilter === 'ALL') return true;

      if (selectedFilter === 'UPCOMING') {
        try {
          return new Date(item.startTime) > now && item.status !== 'CANCELLED';
        } catch {
          return item.status === 'SCHEDULED' || item.status === 'CONFIRMED';
        }
      }

      if (selectedFilter === 'TODAY') {
        try {
          const itemDate = new Date(item.startTime);
          return itemDate >= today && itemDate < tomorrow;
        } catch {
          return false;
        }
      }

      if (selectedFilter === 'SCHEDULED') {
        return item.status === 'SCHEDULED' || item.status === 'CONFIRMED';
      }

      if (selectedFilter === 'COMPLETED') {
        return item.status === 'COMPLETED';
      }

      if (selectedFilter === 'CANCELLED') {
        return item.status === 'CANCELLED';
      }

      return true;
    });
  }, [data, searchQuery, selectedFilter]);

  const handleOpenMeetingLink = async (url: string) => {
    try {
      if (Platform.OS === 'web') {
        window.open(url, '_blank');
      } else {
        await Linking.openURL(url);
      }
    } catch {
      Alert.alert('Link Error', 'Unable to open online meeting link.');
    }
  };

  return (
    <View style={styles.container}>
      {/* Search Input Row with Reset & Refresh */}
      <View style={styles.searchRow}>
        <View
          style={[
            styles.searchWrapper,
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
            style={[
              styles.searchInput,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
            placeholder="Search by title, attendee, location..."
            placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoCapitalize="none"
            autoCorrect={false}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity
              onPress={() => setSearchQuery('')}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              style={styles.clearSearchBtn}
            >
              <Feather
                name="x"
                size={14}
                color={isDark ? '#a3a3a3' : '#64748b'}
              />
            </TouchableOpacity>
          )}
        </View>

        {isFiltered && (
          <TouchableOpacity
            style={[
              styles.resetBtn,
              {
                backgroundColor: isDark ? '#222222' : '#f1f5f9',
                borderColor: isDark ? '#333333' : '#e2e8f0',
              },
            ]}
            onPress={() => {
              setSearchQuery('');
              setSelectedFilter('ALL');
            }}
            activeOpacity={0.7}
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
          >
            <Feather
              name="rotate-ccw"
              size={14}
              color={isDark ? '#ffffff' : '#0f172a'}
            />
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={[
            styles.refreshBtn,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
          activeOpacity={0.7}
          onPress={onRefresh}
        >
          <Feather
            name="refresh-cw"
            size={14}
            color={loading ? Brand.orange : theme.textSecondary}
          />
        </TouchableOpacity>
      </View>

      {/* Horizontal Status Chips with Counts in ONE line matching Penalties Page */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.statusScroll}
      >
        {FILTER_OPTIONS.map((opt) => {
          const isSelected = selectedFilter === opt.value;
          const count = filterCounts[opt.key as keyof typeof filterCounts];

          return (
            <TouchableOpacity
              key={opt.value}
              style={[
                styles.statusChip,
                {
                  backgroundColor: isSelected
                    ? isDark
                      ? '#ffffff'
                      : '#0f172a'
                    : isDark
                    ? '#141414'
                    : '#ffffff',
                  borderColor: isSelected
                    ? isDark
                      ? '#ffffff'
                      : '#0f172a'
                    : isDark
                    ? '#262626'
                    : '#e2e8f0',
                },
              ]}
              onPress={() => setSelectedFilter(opt.value)}
              activeOpacity={0.75}
            >
              <View
                style={[
                  styles.statusDot,
                  {
                    backgroundColor: isSelected
                      ? isDark
                        ? '#0f172a'
                        : '#ffffff'
                      : opt.dotColor,
                  },
                ]}
              />
              <Text
                style={[
                  styles.statusChipText,
                  {
                    color: isSelected
                      ? isDark
                        ? '#0f172a'
                        : '#ffffff'
                      : isDark
                      ? '#d4d4d4'
                      : '#475569',
                    fontWeight: isSelected ? '800' : '600',
                  },
                ]}
              >
                {opt.label}
              </Text>

              {count !== undefined && (
                <View
                  style={[
                    styles.countBadge,
                    {
                      backgroundColor: isSelected
                        ? isDark
                          ? 'rgba(0,0,0,0.15)'
                          : 'rgba(255,255,255,0.2)'
                        : isDark
                        ? '#222222'
                        : '#f1f5f9',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.countBadgeText,
                      {
                        color: isSelected
                          ? isDark
                            ? '#0f172a'
                            : '#ffffff'
                          : isDark
                          ? '#a3a3a3'
                          : '#64748b',
                      },
                    ]}
                  >
                    {count}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Loading Spinner */}
      {loading && data.length === 0 ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="small" color={Brand.orange} />
        </View>
      ) : filteredData.length === 0 ? (
        /* Empty State */
        <View
          style={[
            styles.emptyCard,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
        >
          <View style={styles.emptyIconCircle}>
            <Feather name="calendar" size={26} color={theme.textMuted} />
          </View>
          <Text style={[styles.emptyTitle, { color: theme.text }]}>No Appointments Found</Text>
          <Text style={[styles.emptySubtitle, { color: theme.textMuted }]}>
            {searchQuery
              ? 'No appointments matched your search query.'
              : 'There are no appointments scheduled for this filter.'}
          </Text>
        </View>
      ) : (
        /* Appointment Cards List */
        <View style={styles.cardsList}>
          {filteredData.map((item) => {
            const statusConfig = STATUS_CONFIG[item.status] || {
              label: item.status,
              color: '#64748b',
              bgColor: 'rgba(100, 116, 139, 0.1)',
              borderColor: 'rgba(100, 116, 139, 0.2)',
              icon: 'calendar',
            };

            const typeConfig = TYPE_CONFIG[item.type] || {
              label: item.type || 'General',
              color: '#64748b',
              bgColor: 'rgba(100, 116, 139, 0.1)',
            };

            const isGuest = !item.clientId && !!item.guestName;
            const attendeeName =
              item.client?.companyName ||
              item.client?.name ||
              item.guestName ||
              'Internal / General';

            return (
              <TouchableOpacity
                key={item.id}
                style={[
                  styles.card,
                  {
                    backgroundColor: isDark ? '#141414' : '#ffffff',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
                activeOpacity={0.88}
                onPress={() => onView(item)}
              >
                {/* 1. Header Row: Reference & Status Badge */}
                <View style={styles.cardHeader}>
                  <View style={styles.cardRefWrap}>
                    <Text style={styles.cardRefText}>
                      #{item.appointmentNo || item.id.substring(0, 6)}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.statusBadge,
                      {
                        backgroundColor: statusConfig.bgColor,
                        borderColor: statusConfig.borderColor,
                      },
                    ]}
                  >
                    <Feather name={statusConfig.icon as any} size={10} color={statusConfig.color} />
                    <Text style={[styles.statusBadgeText, { color: statusConfig.color }]}>
                      {statusConfig.label}
                    </Text>
                  </View>
                </View>

                {/* 2. Title & Type Pill */}
                <View style={styles.cardTitleSection}>
                  <Text style={[styles.cardTitle, { color: theme.text }]} numberOfLines={2}>
                    {item.title}
                  </Text>
                  <View style={[styles.typeBadge, { backgroundColor: typeConfig.bgColor }]}>
                    <Text style={[styles.typeBadgeText, { color: typeConfig.color }]}>
                      {typeConfig.label}
                    </Text>
                  </View>
                </View>

                {/* 3. Attendee Section */}
                <View style={styles.attendeeRow}>
                  <Feather name="user" size={12} color="#6366f1" />
                  <Text style={[styles.attendeeNameText, { color: theme.textSecondary }]} numberOfLines={1}>
                    {attendeeName}
                  </Text>
                  {isGuest && (
                    <View style={styles.guestMiniTag}>
                      <Text style={styles.guestMiniTagText}>Guest</Text>
                    </View>
                  )}
                </View>

                {/* 4. Timing Row: Date & Time Range */}
                <View style={styles.timingMetaRow}>
                  <View style={styles.timingItem}>
                    <Feather name="calendar" size={11} color={theme.textMuted} />
                    <Text style={[styles.timingItemText, { color: theme.textSecondary }]}>
                      {formatDateShort(item.startTime)}
                    </Text>
                  </View>

                  <View style={styles.timingItem}>
                    <Feather name="clock" size={11} color={theme.textMuted} />
                    <Text style={[styles.timingItemText, { color: theme.textSecondary }]}>
                      {formatTimeRange(item.startTime, item.endTime)}
                    </Text>
                  </View>
                </View>

                {/* 5. Footer: Location / Link & Actions */}
                <View style={[styles.cardFooter, { borderTopColor: isDark ? '#222222' : '#f1f5f9' }]}>
                  {/* Location or Online link */}
                  <View style={styles.locationWrap}>
                    {item.meetingLink ? (
                      <TouchableOpacity
                        style={styles.onlineJoinBtn}
                        activeOpacity={0.75}
                        onPress={() => handleOpenMeetingLink(item.meetingLink!)}
                      >
                        <Feather name="video" size={11} color="#2563eb" />
                        <Text style={styles.onlineJoinBtnText}>Join Meeting</Text>
                      </TouchableOpacity>
                    ) : item.location ? (
                      <View style={styles.inPersonLocation}>
                        <Feather name="map-pin" size={11} color="#ef4444" />
                        <Text style={[styles.inPersonLocationText, { color: theme.textMuted }]} numberOfLines={1}>
                          {item.location}
                        </Text>
                      </View>
                    ) : (
                      <Text style={[styles.inPersonLocationText, { color: theme.textMuted }]}>
                        Internal / Office
                      </Text>
                    )}
                  </View>

                  {/* Actions (Edit / Cancel / View) */}
                  <View style={styles.cardActions}>
                    {canEdit && isEditable(item.status) && onEdit && (
                      <TouchableOpacity
                        style={[
                          styles.actionIconBtn,
                          { backgroundColor: isDark ? '#222222' : '#f1f5f9' },
                        ]}
                        activeOpacity={0.7}
                        onPress={() => onEdit(item)}
                      >
                        <Feather name="edit-2" size={12} color="#2563eb" />
                      </TouchableOpacity>
                    )}

                    {item.status === APPOINTMENT_STATUS.SCHEDULED && (
                      <TouchableOpacity
                        style={[
                          styles.actionIconBtn,
                          { backgroundColor: 'rgba(239, 68, 68, 0.1)' },
                        ]}
                        activeOpacity={0.7}
                        onPress={() => onCancel(item)}
                      >
                        <Feather name="x-circle" size={12} color="#ef4444" />
                      </TouchableOpacity>
                    )}

                    <TouchableOpacity
                      style={[
                        styles.actionIconBtn,
                        { backgroundColor: isDark ? '#222222' : '#f1f5f9' },
                      ]}
                      activeOpacity={0.7}
                      onPress={() => onView(item)}
                    >
                      <Feather name="chevron-right" size={14} color={theme.textMuted} />
                    </TouchableOpacity>
                  </View>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 36,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  searchWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 44,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
    paddingVertical: 0,
  },
  clearSearchBtn: {
    padding: 4,
  },
  resetBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  refreshBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusScroll: {
    flexDirection: 'row',
    gap: 7,
    paddingRight: 8,
    marginBottom: 14,
  },
  statusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingLeft: 10,
    paddingRight: 8,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusChipText: {
    fontSize: 12,
  },
  countBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 8,
    minWidth: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countBadgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  centerBox: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  emptyCard: {
    borderRadius: 16,
    borderWidth: 1,
    borderStyle: 'dashed',
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 12,
  },
  emptyIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(100, 116, 139, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 4,
  },
  emptySubtitle: {
    fontSize: 11,
    textAlign: 'center',
    lineHeight: 16,
    maxWidth: 240,
    marginBottom: 14,
  },
  emptyCtaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Brand.orange,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  emptyCtaBtnText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '800',
  },
  cardsList: {
    gap: 10,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  cardRefWrap: {
    backgroundColor: 'rgba(100, 116, 139, 0.1)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  cardRefText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#64748b',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
  },
  statusBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  cardTitleSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
    marginBottom: 6,
  },
  cardTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '800',
    lineHeight: 18,
  },
  typeBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  typeBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  attendeeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  attendeeNameText: {
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  guestMiniTag: {
    backgroundColor: 'rgba(249, 115, 22, 0.12)',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  guestMiniTagText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#ea580c',
  },
  timingMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flexWrap: 'wrap',
    marginBottom: 10,
  },
  timingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  timingItemText: {
    fontSize: 11,
    fontWeight: '600',
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
  },
  locationWrap: {
    flex: 1,
    marginRight: 8,
  },
  onlineJoinBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(37, 99, 235, 0.1)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  onlineJoinBtnText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#2563eb',
  },
  inPersonLocation: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  inPersonLocationText: {
    fontSize: 10,
    fontWeight: '500',
  },
  cardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  actionIconBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

