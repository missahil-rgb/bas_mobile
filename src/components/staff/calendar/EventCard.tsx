import React from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';

export interface CalendarEvent {
  id: string;
  title: string;
  startTime: string;
  endTime: string;
  category: 'MEETING' | 'CLIENT' | 'REVIEW' | 'DEADLINE';
  isZoom?: boolean;
  attendeesCount?: number;
}

interface EventCardProps {
  event: CalendarEvent;
}

export const EventCard: React.FC<EventCardProps> = ({ event }) => {
  const { theme, isDark } = useTheme();

  const getCategoryTheme = (cat: string) => {
    switch (cat) {
      case 'CLIENT':
        return { color: '#0ea5e9', bg: isDark ? 'rgba(14,165,233,0.18)' : '#e0f2fe', label: 'Client Meet' };
      case 'REVIEW':
        return { color: '#a855f7', bg: isDark ? 'rgba(168,85,247,0.18)' : '#ede9fe', label: 'Review' };
      case 'DEADLINE':
        return { color: '#ef4444', bg: isDark ? 'rgba(239,68,68,0.18)' : '#fee2e2', label: 'Deadline' };
      case 'MEETING':
      default:
        return { color: Brand.orange, bg: isDark ? primaryAlpha(0.18) : Brand.orangeBg, label: 'Meeting' };
    }
  };

  const catTheme = getCategoryTheme(event.category);

  return (
    <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
      <View style={styles.timeCol}>
        <Text style={[styles.startTime, { color: theme.text }]}>{event.startTime}</Text>
        <Text style={[styles.endTime, { color: theme.textMuted }]}>{event.endTime}</Text>
      </View>

      <View style={[styles.divider, { backgroundColor: theme.border }]} />

      <View style={styles.mainCol}>
        <View style={styles.badgeRow}>
          <View style={[styles.badge, { backgroundColor: catTheme.bg }]}>
            <Text style={[styles.badgeText, { color: catTheme.color }]}>{catTheme.label}</Text>
          </View>
          {event.isZoom && (
            <View style={[styles.zoomBadge, { backgroundColor: isDark ? 'rgba(37,99,235,0.2)' : '#eff6ff' }]}>
              <Feather name="video" size={10} color="#3b82f6" />
              <Text style={styles.zoomText}>Zoom</Text>
            </View>
          )}
        </View>

        <Text style={[styles.title, { color: theme.text }]}>{event.title}</Text>

        {event.attendeesCount && (
          <View style={styles.attendeesRow}>
            <Feather name="users" size={12} color={theme.textMuted} />
            <Text style={[styles.attendeesText, { color: theme.textSecondary }]}>{event.attendeesCount} participants</Text>
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#f1f5f9',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 6,
      },
      android: {
        elevation: 1,
      },
      web: {
        boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
      },
    }),
  },
  timeCol: {
    width: 65,
    alignItems: 'flex-start',
  },
  startTime: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0f172a',
  },
  endTime: {
    fontSize: 11,
    color: Brand.slate,
    fontWeight: '600',
    marginTop: 2,
  },
  divider: {
    width: 2,
    height: 40,
    backgroundColor: '#e2e8f0',
    marginHorizontal: 12,
    borderRadius: 1,
  },
  mainCol: {
    flex: 1,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  badge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
  },
  badgeText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  zoomBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#eff6ff',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
  },
  zoomText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#2563eb',
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0f172a',
  },
  attendeesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  attendeesText: {
    fontSize: 11,
    color: Brand.slate,
    fontWeight: '500',
  },
});
