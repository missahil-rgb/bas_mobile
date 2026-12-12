import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';

interface StaffAgendaTimelineProps {
  events: any[];
  onViewCalendar?: () => void;
}

export const StaffAgendaTimeline: React.FC<StaffAgendaTimelineProps> = ({
  events = [],
  onViewCalendar,
}) => {
  const router = useRouter();
  const { theme, isDark } = useTheme();
  const [activeCategory, setActiveCategory] = useState<string>('ALL');

  const categories = useMemo(() => {
    const set = new Set<string>();
    events.forEach((e) => {
      if (e.category) set.add(e.category);
    });
    return ['ALL', ...Array.from(set)];
  }, [events]);

  const filteredEvents = useMemo(() => {
    if (activeCategory === 'ALL') return events;
    return events.filter((e) => e.category === activeCategory);
  }, [events, activeCategory]);

  const getCategoryTheme = (cat: string) => {
    switch (cat) {
      case 'MEETING':
        return { color: '#3b82f6', bg: isDark ? 'rgba(59,130,246,0.15)' : '#eff6ff', icon: 'video' as const };
      case 'HOLIDAY':
        return { color: '#10b981', bg: isDark ? 'rgba(16,185,129,0.15)' : '#ecfdf5', icon: 'sun' as const };
      case 'WORK':
        return { color: Brand.orange, bg: isDark ? primaryAlpha(0.15) : Brand.orangeBg, icon: 'briefcase' as const };
      default:
        return { color: '#8b5cf6', bg: isDark ? 'rgba(139,92,246,0.15)' : '#faf5ff', icon: 'calendar' as const };
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>
            Upcoming Agenda
          </Text>
          <View
            style={[
              styles.countPill,
              { backgroundColor: isDark ? '#1f1f1f' : '#f1f5f9' },
            ]}
          >
            <Text style={[styles.countText, { color: theme.textSecondary }]}>
              {events.length} Events
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.calendarLink}
          onPress={() => {
            if (onViewCalendar) onViewCalendar();
            else router.push('/staff/calendar' as any);
          }}
          activeOpacity={0.7}
        >
          <Text style={[styles.calendarLinkText, { color: Brand.orange }]}>
            Full Calendar
          </Text>
          <Feather name="arrow-right" size={13} color={Brand.orange} />
        </TouchableOpacity>
      </View>

      {/* Category Filter Chips */}
      {categories.length > 2 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryChips}
        >
          {categories.map((cat) => {
            const isActive = activeCategory === cat;
            return (
              <TouchableOpacity
                key={cat}
                style={[
                  styles.chip,
                  {
                    backgroundColor: isActive
                      ? Brand.orange
                      : isDark
                      ? '#1c1c1c'
                      : '#f1f5f9',
                    borderColor: isActive
                      ? Brand.orange
                      : isDark
                      ? '#262626'
                      : '#e2e8f0',
                  },
                ]}
                onPress={() => setActiveCategory(cat)}
              >
                <Text
                  style={[
                    styles.chipText,
                    {
                      color: isActive ? '#ffffff' : theme.textSecondary,
                      fontWeight: isActive ? '800' : '600',
                    },
                  ]}
                >
                  {cat}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      )}

      {/* Events List */}
      <View style={styles.list}>
        {filteredEvents.length > 0 ? (
          filteredEvents.slice(0, 4).map((event, idx) => {
            const parsed = event.parsedDate ? new Date(event.parsedDate) : null;
            const monthStr = parsed
              ? parsed.toLocaleDateString([], { month: 'short' }).toUpperCase()
              : 'UPCOMING';
            const dayStr = parsed ? parsed.getDate() : '—';
            const timeStr = parsed
              ? parsed.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
              : '';
            const catTheme = getCategoryTheme(event.category);

            return (
              <View
                key={idx}
                style={[
                  styles.eventCard,
                  {
                    backgroundColor: isDark ? '#141414' : '#ffffff',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                {/* Date Badge */}
                <View
                  style={[
                    styles.dateBox,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                >
                  <Text style={[styles.monthText, { color: Brand.orange }]}>
                    {monthStr}
                  </Text>
                  <Text style={[styles.dayText, { color: theme.text }]}>
                    {dayStr}
                  </Text>
                </View>

                {/* Event Details */}
                <View style={styles.eventInfo}>
                  <View style={styles.eventTopRow}>
                    <View
                      style={[
                        styles.catBadge,
                        { backgroundColor: catTheme.bg },
                      ]}
                    >
                      <Feather
                        name={catTheme.icon}
                        size={10}
                        color={catTheme.color}
                      />
                      <Text
                        style={[styles.catBadgeText, { color: catTheme.color }]}
                      >
                        {event.category || 'EVENT'}
                      </Text>
                    </View>
                    {timeStr ? (
                      <Text
                        style={[styles.timeText, { color: theme.textMuted }]}
                      >
                        {timeStr}
                      </Text>
                    ) : null}
                  </View>
                  <Text
                    style={[styles.eventTitle, { color: theme.text }]}
                    numberOfLines={1}
                  >
                    {event.title}
                  </Text>
                </View>
              </View>
            );
          })
        ) : (
          <View
            style={[
              styles.emptyCard,
              {
                backgroundColor: isDark ? '#141414' : '#ffffff',
                borderColor: isDark ? '#262626' : '#e2e8f0',
              },
            ]}
          >
            <Feather name="calendar" size={20} color={theme.textMuted} />
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
              No upcoming events scheduled
            </Text>
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  countPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  countText: {
    fontSize: 11,
    fontWeight: '700',
  },
  calendarLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  calendarLinkText: {
    fontSize: 12,
    fontWeight: '700',
  },
  categoryChips: {
    gap: 8,
    marginBottom: 12,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 10,
    textTransform: 'uppercase',
  },
  list: {
    gap: 10,
  },
  eventCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
    gap: 12,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.03,
        shadowRadius: 6,
      },
      android: {
        elevation: 1,
      },
    }),
  },
  dateBox: {
    width: 44,
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthText: {
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  dayText: {
    fontSize: 16,
    fontWeight: '900',
  },
  eventInfo: {
    flex: 1,
    minWidth: 0,
  },
  eventTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 3,
  },
  catBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  catBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  timeText: {
    fontSize: 10,
    fontWeight: '600',
  },
  eventTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  emptyCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  emptyText: {
    fontSize: 12,
    fontWeight: '600',
  },
});

