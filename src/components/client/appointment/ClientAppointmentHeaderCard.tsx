import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { hapticFeedback } from '../../../utils/haptics';

export type ClientAppointmentTab = 'REQUESTS' | 'SCHEDULED';

export interface ClientAppointmentStats {
  total: number;
  pending: number;
  confirmed: number;
  rejected: number;
}

export interface ClientAppointmentHeaderCardProps {
  stats: ClientAppointmentStats;
  activeTab: ClientAppointmentTab;
  requestsCount: number;
  scheduledCount: number;
  onSelectTab: (tab: ClientAppointmentTab) => void;
  onBookPress: () => void;
}

export const ClientAppointmentHeaderCard: React.FC<ClientAppointmentHeaderCardProps> = ({
  stats,
  activeTab,
  requestsCount,
  scheduledCount,
  onSelectTab,
  onBookPress,
}) => {
  const { isDark } = useTheme();
  const labelColor = isDark ? '#a3a3a3' : '#64748b';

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
      {/* Top Row: Book CTA */}
      <View style={[styles.topRow, { justifyContent: 'flex-end' }]}>
        <TouchableOpacity
          style={styles.bookBtn}
          activeOpacity={0.85}
          onPress={() => {
            hapticFeedback.selection();
            onBookPress();
          }}
        >
          <Feather name="plus" size={13} color="#ffffff" />
          <Text style={styles.bookBtnText}>Book</Text>
        </TouchableOpacity>
      </View>

      {/* Title */}
      <View style={styles.titleBlock}>
        <Text style={[styles.mainTitle, { color: isDark ? '#ffffff' : '#0f172a' }]}>
          Appointments Management
        </Text>
      </View>

      {/* Tab Switcher */}
      <View
        style={[
          styles.tabGroup,
          {
            backgroundColor: isDark ? '#1e1e1e' : '#f1f5f9',
            borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
          },
        ]}
      >
        <TouchableOpacity
          style={[
            styles.tabPill,
            activeTab === 'REQUESTS' && { backgroundColor: Brand.orange },
          ]}
          onPress={() => {
            hapticFeedback.selection();
            onSelectTab('REQUESTS');
          }}
        >
          <Text
            style={[
              styles.tabPillText,
              {
                color: activeTab === 'REQUESTS' ? '#ffffff' : labelColor,
              },
            ]}
          >
            My Requests ({requestsCount})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.tabPill,
            activeTab === 'SCHEDULED' && { backgroundColor: Brand.orange },
          ]}
          onPress={() => {
            hapticFeedback.selection();
            onSelectTab('SCHEDULED');
          }}
        >
          <Text
            style={[
              styles.tabPillText,
              {
                color: activeTab === 'SCHEDULED' ? '#ffffff' : labelColor,
              },
            ]}
          >
            Confirmed Schedules ({scheduledCount})
          </Text>
        </TouchableOpacity>
      </View>

      {/* 2x2 Dot Stats Grid matching Admin portal */}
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
            <View style={[styles.dot, { backgroundColor: '#3b82f6' }]} />
            <Text style={[styles.statLabel, { color: labelColor }]} numberOfLines={1}>
              Total:{' '}
              <Text style={[styles.statValue, { color: '#3b82f6' }]}>
                {stats.total}
              </Text>
            </Text>
          </View>

          <View style={[styles.statCol, styles.statColRight]}>
            <View style={[styles.dot, { backgroundColor: Brand.orange }]} />
            <Text style={[styles.statLabel, { color: labelColor }]} numberOfLines={1}>
              Pending:{' '}
              <Text style={[styles.statValue, { color: Brand.orange }]}>
                {stats.pending}
              </Text>
            </Text>
          </View>
        </View>

        <View style={[styles.gridRow, { marginTop: 8 }]}>
          <View style={styles.statCol}>
            <View style={[styles.dot, { backgroundColor: '#10b981' }]} />
            <Text style={[styles.statLabel, { color: labelColor }]} numberOfLines={1}>
              Confirmed:{' '}
              <Text style={[styles.statValue, { color: '#10b981' }]}>
                {stats.confirmed}
              </Text>
            </Text>
          </View>

          <View style={[styles.statCol, styles.statColRight]}>
            <View style={[styles.dot, { backgroundColor: '#ef4444' }]} />
            <Text style={[styles.statLabel, { color: labelColor }]} numberOfLines={1}>
              Rejected:{' '}
              <Text style={[styles.statValue, { color: '#ef4444' }]}>
                {stats.rejected}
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
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    marginBottom: 12,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  centerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  centerBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  bookBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Brand.orange,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  bookBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
  },
  titleBlock: { marginBottom: 12 },
  mainTitle: { fontSize: 20, fontWeight: '800', letterSpacing: -0.3 },
  subtitle: { fontSize: 12.5, lineHeight: 17, marginTop: 3 },
  tabGroup: {
    flexDirection: 'row',
    borderRadius: 10,
    borderWidth: 1,
    padding: 3,
    gap: 3,
    marginBottom: 12,
  },
  tabPill: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
  },
  tabPillText: { fontSize: 11.5, fontWeight: '700' },
  statsGrid: {
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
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
    gap: 7,
  },
  statColRight: { paddingLeft: 10 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  statLabel: { fontSize: 12.5, fontWeight: '600' },
  statValue: { fontSize: 13, fontWeight: '800' },
});
