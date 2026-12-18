import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';

export interface TimelineEventItem {
  id?: string;
  title: string;
  category: string;
  parsedDate: Date | null;
  [key: string]: any;
}

interface StaffTimelineEventsProps {
  events: TimelineEventItem[];
  onViewCalendar?: () => void;
}

export const StaffTimelineEvents: React.FC<StaffTimelineEventsProps> = ({
  events = [],
  onViewCalendar,
}) => {
  const { theme, isDark } = useTheme();
  const [activeCategory, setActiveCategory] = useState('ALL');

  const categories = useMemo(() => {
    const cats = new Set(events.map((e) => e.category));
    return ['ALL', ...Array.from(cats)];
  }, [events]);

  const filteredEvents = useMemo(() => {
    if (activeCategory === 'ALL') return events;
    return events.filter((e) => e.category === activeCategory);
  }, [events, activeCategory]);

  const isToday = (date: Date | null) => {
    if (!date) return false;
    const today = new Date();
    return (
      date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear()
    );
  };

  const getCategoryTheme = (cat: string) => {
    switch (cat) {
      case 'MEETING':
        return {
          icon: 'video' as keyof typeof Feather.glyphMap,
          color: '#3b82f6',
          bg: isDark ? 'rgba(59,130,246,0.15)' : '#eff6ff',
        };
      case 'HOLIDAY':
        return {
          icon: 'coffee' as keyof typeof Feather.glyphMap,
          color: '#10b981',
          bg: isDark ? 'rgba(16,185,129,0.15)' : '#ecfdf5',
        };
      case 'WORK':
        return {
          icon: 'briefcase' as keyof typeof Feather.glyphMap,
          color: Brand.orange,
          bg: isDark ? primaryAlpha(0.15) : Brand.orangeBg,
        };
      default:
        return {
          icon: 'calendar' as keyof typeof Feather.glyphMap,
          color: '#8b5cf6',
          bg: isDark ? 'rgba(139,92,246,0.15)' : '#f5f3ff',
        };
    }
  };

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: isDark ? '#141414' : '#ffffff',
          borderColor: isDark ? '#262626' : '#f1f5f9',
        },
      ]}
    >
      {/* Header matching lines 966-969 of EmployeeDashboard.tsx */}
      <View style={styles.header}>
        <View style={styles.headerTitleRow}>
          <Text style={[styles.headerTitle, { color: theme.text }]}>Timeline</Text>
          <Text style={[styles.headerSub, { color: theme.textMuted }]}>Upcoming Events</Text>
        </View>
        <Feather name="calendar" size={15} color={Brand.orange} />
      </View>

      {/* Category Filter Chips */}
      {categories.length > 1 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryRow}
        >
          {categories.map((cat) => {
            const isSelected = activeCategory === cat;
            return (
              <TouchableOpacity
                key={cat}
                style={[
                  styles.categoryChip,
                  {
                    backgroundColor: isSelected
                      ? Brand.orange
                      : isDark
                      ? '#1e1e1e'
                      : '#f1f5f9',
                  },
                ]}
                onPress={() => setActiveCategory(cat)}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.categoryText,
                    {
                      color: isSelected ? '#ffffff' : theme.textSecondary,
                      fontWeight: isSelected ? '800' : '600',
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
      <View style={styles.eventsList}>
        {filteredEvents.length > 0 ? (
          filteredEvents.map((event, idx) => {
            const eventIsToday = isToday(event.parsedDate);
            const catTheme = getCategoryTheme(event.category);
            const monthStr = event.parsedDate
              ? event.parsedDate.toLocaleDateString('en-US', { month: 'short' })
              : '---';
            const dayStr = event.parsedDate ? event.parsedDate.getDate() : '--';
            const timeStr = event.parsedDate
              ? event.parsedDate.toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : '';

            return (
              <View
                key={event.id || idx}
                style={[
                  styles.eventItem,
                  {
                    backgroundColor: eventIsToday
                      ? isDark
                        ? primaryAlpha(0.1)
                        : Brand.orangeBg
                      : isDark
                      ? '#181818'
                      : '#f8fafc',
                    borderColor: eventIsToday
                      ? primaryAlpha(0.3)
                      : isDark
                      ? '#262626'
                      : '#f1f5f9',
                  },
                ]}
              >
                {/* Date Square */}
                <View
                  style={[
                    styles.dateSquare,
                    {
                      backgroundColor: isDark ? '#222222' : '#ffffff',
                      borderColor: eventIsToday ? Brand.orange : theme.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.dateMonth,
                      { color: eventIsToday ? Brand.orange : theme.textSecondary },
                    ]}
                  >
                    {monthStr}
                  </Text>
                  <Text
                    style={[
                      styles.dateDay,
                      { color: eventIsToday ? Brand.orange : theme.text },
                    ]}
                  >
                    {dayStr}
                  </Text>
                </View>

                {/* Event Content */}
                <View style={styles.eventContent}>
                  <View style={styles.metaRow}>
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
                        {event.category}
                      </Text>
                    </View>

                    {eventIsToday && (
                      <View style={styles.nowBadge}>
                        <Text style={styles.nowBadgeText}>TODAY</Text>
                      </View>
                    )}

                    {timeStr ? (
                      <Text style={[styles.timeText, { color: theme.textMuted }]}>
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
          <View style={styles.emptyContainer}>
            <Feather name="calendar" size={24} color={theme.textMuted} />
            <Text style={[styles.emptyText, { color: theme.textMuted }]}>
              No upcoming events
            </Text>
          </View>
        )}
      </View>

      {/* Footer matching lines 973-976 of EmployeeDashboard.tsx */}
      <View
        style={[
          styles.timelineFooter,
          {
            borderTopColor: isDark ? '#1e293b' : '#f1f5f9',
          },
        ]}
      >
        <Text style={styles.footerLabel}>My Calendar</Text>
        {onViewCalendar && (
          <TouchableOpacity onPress={onViewCalendar} activeOpacity={0.7}>
            <Text style={styles.footerLink}>View Full</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 13,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  headerSub: {
    fontSize: 10,
    fontWeight: '600',
  },
  viewCalendarText: {
    fontSize: 11,
    fontWeight: '800',
    color: Brand.orange,
    textTransform: 'uppercase',
  },
  categoryRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 12,
  },
  categoryChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  categoryText: {
    fontSize: 10,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  eventsList: {
    gap: 8,
  },
  eventItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  dateSquare: {
    width: 38,
    height: 42,
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  dateMonth: {
    fontSize: 8,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  dateDay: {
    fontSize: 14,
    fontWeight: '900',
    marginTop: 1,
  },
  eventContent: {
    flex: 1,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 3,
  },
  catBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  catBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  nowBadge: {
    backgroundColor: Brand.orange,
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 4,
  },
  nowBadgeText: {
    color: '#ffffff',
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  timeText: {
    fontSize: 9,
    fontWeight: '600',
    marginLeft: 'auto',
  },
  eventTitle: {
    fontSize: 12,
    fontWeight: '700',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
    gap: 6,
  },
  emptyText: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  timelineFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    paddingTop: 12,
    marginTop: 10,
  },
  footerLabel: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    color: '#94a3b8',
  },
  footerLink: {
    fontSize: 10,
    fontWeight: '900',
    textTransform: 'uppercase',
    color: Brand.orange,
  },
});
