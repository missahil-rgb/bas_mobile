// Breadcrumb: bas_mobile/src/components/admin/complaint/AdminComplaintHeaderCard.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { hapticFeedback } from '../../../utils/haptics';
import { AdminComplaintStats } from './adminComplaintService';

export interface AdminComplaintHeaderCardProps {
  stats: AdminComplaintStats;
  loadedCount: number;
  activeStatus: string;
  onSelectStatus: (status: string) => void;
}

export const AdminComplaintHeaderCard: React.FC<
  AdminComplaintHeaderCardProps
> = ({ stats, loadedCount, activeStatus, onSelectStatus }) => {
  const { isDark } = useTheme();

  const toggleStatus = (status: string) => {
    hapticFeedback.selection();
    onSelectStatus(activeStatus === status ? 'ALL' : status);
  };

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
      {/* Top Tag & Count matching AdminReferralHeaderCard */}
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
          <Feather name="shield" size={11} color="#6366f1" />
          <Text style={styles.tagText}>SERVICE ESCALATIONS</Text>
        </View>

        <View style={styles.countHint}>
          <Feather name="alert-circle" size={12} color={Brand.orange} />
          <Text style={styles.countHintText}>{stats.allTotal} Complaints</Text>
        </View>
      </View>

      {/* Main Title matching AdminReferralHeaderCard */}
      <Text
        style={[
          styles.mainTitle,
          { color: isDark ? '#ffffff' : '#0f172a' },
        ]}
      >
        Client Complaints
      </Text>

      {/* 2x2 Stats Grid using exact unmodified backend globalStats ({ open, resolved }) */}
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
        {/* Row 1: Total & Resolved */}
        <View style={styles.gridRow}>
          <TouchableOpacity
            style={styles.statCol}
            activeOpacity={0.7}
            onPress={() => {
              hapticFeedback.selection();
              onSelectStatus('ALL');
            }}
          >
            <View style={[styles.dot, { backgroundColor: '#3b82f6' }]} />
            <Text
              style={[
                styles.statLabel,
                {
                  color:
                    activeStatus === 'ALL'
                      ? Brand.orange
                      : isDark
                        ? '#a3a3a3'
                        : '#64748b',
                },
              ]}
            >
              Total:{' '}
              <Text
                style={[
                  styles.statValue,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                {stats.allTotal}
              </Text>
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.statCol, styles.statColRight]}
            activeOpacity={0.7}
            onPress={() => toggleStatus('RESOLVED')}
          >
            <View style={[styles.dot, { backgroundColor: '#10b981' }]} />
            <Text
              style={[
                styles.statLabel,
                {
                  color:
                    activeStatus === 'RESOLVED'
                      ? Brand.orange
                      : isDark
                        ? '#a3a3a3'
                        : '#64748b',
                },
              ]}
            >
              Resolved:{' '}
              <Text style={[styles.statValue, { color: '#10b981' }]}>
                {stats.resolved}
              </Text>
            </Text>
          </TouchableOpacity>
        </View>

        {/* Row 2: Open Active & Loaded */}
        <View style={[styles.gridRow, { marginTop: 8 }]}>
          <TouchableOpacity
            style={styles.statCol}
            activeOpacity={0.7}
            onPress={() => toggleStatus('OPEN')}
          >
            <View style={[styles.dot, { backgroundColor: '#ef4444' }]} />
            <Text
              style={[
                styles.statLabel,
                {
                  color:
                    activeStatus === 'OPEN'
                      ? Brand.orange
                      : isDark
                        ? '#a3a3a3'
                        : '#64748b',
                },
              ]}
            >
              Open:{' '}
              <Text style={[styles.statValue, { color: '#ef4444' }]}>
                {stats.open}
              </Text>
            </Text>
          </TouchableOpacity>

          <View style={[styles.statCol, styles.statColRight]}>
            <View style={[styles.dot, { backgroundColor: Brand.orange }]} />
            <Text
              style={[
                styles.statLabel,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
            >
              Matching:{' '}
              <Text style={[styles.statValue, { color: Brand.orange }]}>
                {stats.total > 0 ? `${loadedCount}/${stats.total}` : 0}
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
  countHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  countHintText: {
    fontSize: 11,
    fontWeight: '700',
    color: Brand.orange,
  },
  mainTitle: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
    marginBottom: 10,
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
