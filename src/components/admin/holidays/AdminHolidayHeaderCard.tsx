// Breadcrumb: bas_mobile/src/components/admin/holidays/AdminHolidayHeaderCard.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { hapticFeedback } from '../../../utils/haptics';
import {
  HolidayStats,
  NextHolidaySummary,
  MONTH_SHORT,
} from './adminHolidayService';

export interface AdminHolidayHeaderCardProps {
  year: number;
  stats: HolidayStats;
  nextHoliday: NextHolidaySummary | null;
  onPrevYear: () => void;
  onNextYear: () => void;
}

export const AdminHolidayHeaderCard: React.FC<AdminHolidayHeaderCardProps> = ({
  year,
  stats,
  nextHoliday,
  onPrevYear,
  onNextYear,
}) => {
  const { isDark } = useTheme();

  const nextDateLabel = nextHoliday
    ? (() => {
        const d = new Date(nextHoliday.date);
        return isNaN(d.getTime())
          ? ''
          : `${d.getDate()} ${MONTH_SHORT[d.getMonth()]}`;
      })()
    : '';

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: isDark ? '#141414' : '#ffffff',
          borderColor: isDark ? '#262626' : '#e2e8f0',
        },
      ]}
    >
      {/* Top Row: Tag Pill & Year Switcher */}
      <View style={styles.topRow}>
        <View
          style={[
            styles.tagPill,
            {
              backgroundColor: isDark ? 'rgba(99, 102, 241, 0.12)' : '#eef2ff',
              borderColor: isDark ? 'rgba(99, 102, 241, 0.3)' : '#c7d2fe',
            },
          ]}
        >
          <Feather name="sun" size={11} color="#6366f1" />
          <Text style={styles.tagText}>HOLIDAY CALENDAR</Text>
        </View>

        <View
          style={[
            styles.yearPill,
            {
              backgroundColor: isDark ? '#1e1e1e' : '#f8fafc',
              borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
            },
          ]}
        >
          <TouchableOpacity
            onPress={() => {
              hapticFeedback.selection();
              onPrevYear();
            }}
            hitSlop={{ top: 6, bottom: 6, left: 8, right: 6 }}
          >
            <Feather
              name="chevron-left"
              size={14}
              color={isDark ? '#d4d4d4' : '#475569'}
            />
          </TouchableOpacity>
          <Text style={styles.yearText}>{year}</Text>
          <TouchableOpacity
            onPress={() => {
              hapticFeedback.selection();
              onNextYear();
            }}
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 8 }}
          >
            <Feather
              name="chevron-right"
              size={14}
              color={isDark ? '#d4d4d4' : '#475569'}
            />
          </TouchableOpacity>
        </View>
      </View>

      <Text
        style={[
          styles.mainTitle,
          { color: isDark ? '#ffffff' : '#0f172a' },
        ]}
      >
        Annual Holiday Schedule
      </Text>

      {/* Next Upcoming Holiday Strip */}
      {nextHoliday ? (
        <View
          style={[
            styles.nextBanner,
            {
              backgroundColor: isDark ? 'rgba(249, 115, 22, 0.1)' : '#fff7ed',
              borderColor: isDark ? 'rgba(249, 115, 22, 0.28)' : '#fed7aa',
            },
          ]}
        >
          <Feather name="flag" size={13} color={Brand.orange} />
          <View style={{ flex: 1 }}>
            <Text
              style={[
                styles.nextName,
                { color: isDark ? '#ffffff' : '#0f172a' },
              ]}
              numberOfLines={1}
            >
              Next: {nextHoliday.name} ({nextDateLabel})
            </Text>
          </View>
          <View style={styles.daysLeftPill}>
            <Text style={styles.daysLeftText}>
              {nextHoliday.daysLeft === 0
                ? 'Today'
                : `${nextHoliday.daysLeft}d left`}
            </Text>
          </View>
        </View>
      ) : null}

      {/* 2x2 Dot Grid */}
      <View
        style={[
          styles.statsGrid,
          {
            borderTopColor: isDark
              ? 'rgba(255, 255, 255, 0.08)'
              : 'rgba(0, 0, 0, 0.06)',
          },
        ]}
      >
        <View style={styles.gridRow}>
          <View style={styles.statCol}>
            <View style={[styles.dot, { backgroundColor: Brand.orange }]} />
            <Text
              style={[
                styles.statLabel,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
            >
              Holidays:{' '}
              <Text style={[styles.statValue, { color: Brand.orange }]}>
                {stats.totalNonWeekend}
              </Text>
            </Text>
          </View>

          <View style={[styles.statCol, styles.statColRight]}>
            <View style={[styles.dot, { backgroundColor: '#ef4444' }]} />
            <Text
              style={[
                styles.statLabel,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
            >
              Mandatory:{' '}
              <Text style={[styles.statValue, { color: '#ef4444' }]}>
                {stats.mandatoryCount}
              </Text>
            </Text>
          </View>
        </View>

        <View style={[styles.gridRow, { marginTop: 8 }]}>
          <View style={styles.statCol}>
            <View style={[styles.dot, { backgroundColor: '#10b981' }]} />
            <Text
              style={[
                styles.statLabel,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
            >
              Optional:{' '}
              <Text style={[styles.statValue, { color: '#10b981' }]}>
                {stats.optionalCount}
              </Text>
            </Text>
          </View>

          <View style={[styles.statCol, styles.statColRight]}>
            <View style={[styles.dot, { backgroundColor: '#6366f1' }]} />
            <Text
              style={[
                styles.statLabel,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
            >
              Weekly Offs:{' '}
              <Text
                style={[
                  styles.statValue,
                  { color: isDark ? '#a5b4fc' : '#4f46e5' },
                ]}
              >
                {stats.weekendCount}
              </Text>
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 8,
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  tagPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
  },
  tagText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
    color: '#6366f1',
  },
  yearPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    borderWidth: 1,
  },
  yearText: {
    fontSize: 12,
    fontWeight: '800',
    color: Brand.orange,
  },
  mainTitle: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
    marginBottom: 10,
  },
  nextBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 11,
    borderWidth: 1,
    marginBottom: 10,
  },
  nextName: {
    fontSize: 12,
    fontWeight: '700',
  },
  daysLeftPill: {
    backgroundColor: Brand.orange,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 7,
  },
  daysLeftText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#ffffff',
  },
  statsGrid: {
    paddingTop: 10,
    borderTopWidth: 1,
  },
  gridRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statCol: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statColRight: {
    paddingLeft: 10,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  statValue: {
    fontWeight: '800',
  },
});

