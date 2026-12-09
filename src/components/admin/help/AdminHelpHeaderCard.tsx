// Breadcrumb: bas_mobile/src/components/admin/help/AdminHelpHeaderCard.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { hapticFeedback } from '../../../utils/haptics';
import { AdminHelpStats } from './adminHelpService';

export type HelpStatFilterKey =
  | 'TOTAL'
  | 'PENDING'
  | 'ACTIVE'
  | 'VERIFICATION'
  | 'DONE'
  | 'REJECTED';

export interface AdminHelpHeaderCardProps {
  stats: AdminHelpStats;
  activeCardFilter: HelpStatFilterKey | null;
  onCardClick: (key: HelpStatFilterKey) => void;
  canManageTemplates: boolean;
  onOpenTemplates: () => void;
  onExportCsv: () => void;
}

export const AdminHelpHeaderCard: React.FC<AdminHelpHeaderCardProps> = ({
  stats,
  activeCardFilter,
  onCardClick,
  canManageTemplates,
  onOpenTemplates,
  onExportCsv,
}) => {
  const { isDark } = useTheme();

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
      {/* Top Row matching AdminReferralHeaderCard / AdminNotificationHeaderCard */}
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
          <Feather name="life-buoy" size={11} color="#6366f1" />
          <Text style={styles.tagText}>HELP DESK CONTROL</Text>
        </View>

        <View style={styles.hintRow}>
          <Feather name="layers" size={12} color={Brand.orange} />
          <Text style={styles.hintText}>{stats.total} Slips</Text>
        </View>
      </View>

      {/* Main Title matching AdminReferralHeaderCard / AdminTallyHeaderCard */}
      <Text
        style={[
          styles.mainTitle,
          { color: isDark ? '#ffffff' : '#0f172a' },
        ]}
      >
        Help Slip Center
      </Text>

      {/* Quick Action Strip matching AdminNotificationHeaderCard */}
      <View style={styles.quickActionRow}>
        {canManageTemplates && (
          <TouchableOpacity
            style={[
              styles.quickBtn,
              {
                backgroundColor: isDark
                  ? 'rgba(249, 115, 22, 0.14)'
                  : '#fff7ed',
                borderColor: isDark
                  ? 'rgba(249, 115, 22, 0.3)'
                  : '#fed7aa',
              },
            ]}
            onPress={() => {
              hapticFeedback.selection();
              onOpenTemplates();
            }}
            activeOpacity={0.78}
          >
            <Feather name="sliders" size={12} color={Brand.orange} />
            <Text
              style={[styles.quickBtnText, { color: Brand.orange }]}
              numberOfLines={1}
            >
              Form Templates
            </Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={[
            styles.quickBtn,
            {
              backgroundColor: isDark ? '#1e1e1e' : '#f8fafc',
              borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
            },
          ]}
          onPress={() => {
            hapticFeedback.selection();
            onExportCsv();
          }}
          activeOpacity={0.78}
        >
          <Feather
            name="download"
            size={12}
            color={isDark ? '#d4d4d4' : '#475569'}
          />
          <Text
            style={[
              styles.quickBtnText,
              { color: isDark ? '#d4d4d4' : '#334155' },
            ]}
            numberOfLines={1}
          >
            Export CSV
          </Text>
        </TouchableOpacity>
      </View>

      {/* 2x2 Dot Indicator Grid matching AdminReferralHeaderCard / AdminNotificationHeaderCard */}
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
          <TouchableOpacity
            style={styles.statCol}
            activeOpacity={0.7}
            onPress={() => {
              hapticFeedback.selection();
              onCardClick('PENDING');
            }}
          >
            <View style={[styles.dot, { backgroundColor: '#f59e0b' }]} />
            <Text
              style={[
                styles.statLabel,
                {
                  color:
                    activeCardFilter === 'PENDING'
                      ? Brand.orange
                      : isDark
                        ? '#a3a3a3'
                        : '#64748b',
                },
              ]}
              numberOfLines={1}
            >
              Pending:{' '}
              <Text style={[styles.statValue, { color: '#f59e0b' }]}>
                {stats.pending}
              </Text>
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.statCol, styles.statColRight]}
            activeOpacity={0.7}
            onPress={() => {
              hapticFeedback.selection();
              onCardClick('ACTIVE');
            }}
          >
            <View style={[styles.dot, { backgroundColor: '#3b82f6' }]} />
            <Text
              style={[
                styles.statLabel,
                {
                  color:
                    activeCardFilter === 'ACTIVE'
                      ? Brand.orange
                      : isDark
                        ? '#a3a3a3'
                        : '#64748b',
                },
              ]}
              numberOfLines={1}
            >
              Active:{' '}
              <Text style={[styles.statValue, { color: '#3b82f6' }]}>
                {stats.inProgress}
              </Text>
            </Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.gridRow, { marginTop: 8 }]}>
          <TouchableOpacity
            style={styles.statCol}
            activeOpacity={0.7}
            onPress={() => {
              hapticFeedback.selection();
              onCardClick('VERIFICATION');
            }}
          >
            <View style={[styles.dot, { backgroundColor: '#a855f7' }]} />
            <Text
              style={[
                styles.statLabel,
                {
                  color:
                    activeCardFilter === 'VERIFICATION'
                      ? Brand.orange
                      : isDark
                        ? '#a3a3a3'
                        : '#64748b',
                },
              ]}
              numberOfLines={1}
            >
              In Review:{' '}
              <Text style={[styles.statValue, { color: '#a855f7' }]}>
                {stats.verification}
              </Text>
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.statCol, styles.statColRight]}
            activeOpacity={0.7}
            onPress={() => {
              hapticFeedback.selection();
              onCardClick('DONE');
            }}
          >
            <View style={[styles.dot, { backgroundColor: '#10b981' }]} />
            <Text
              style={[
                styles.statLabel,
                {
                  color:
                    activeCardFilter === 'DONE'
                      ? Brand.orange
                      : isDark
                        ? '#a3a3a3'
                        : '#64748b',
                },
              ]}
              numberOfLines={1}
            >
              Completed:{' '}
              <Text style={[styles.statValue, { color: '#10b981' }]}>
                {stats.completed}
              </Text>
            </Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.gridRow, { marginTop: 8 }]}>
          <TouchableOpacity
            style={styles.statCol}
            activeOpacity={0.7}
            onPress={() => {
              hapticFeedback.selection();
              onCardClick('REJECTED');
            }}
          >
            <View style={[styles.dot, { backgroundColor: '#f43f5e' }]} />
            <Text
              style={[
                styles.statLabel,
                {
                  color:
                    activeCardFilter === 'REJECTED'
                      ? Brand.orange
                      : isDark
                        ? '#a3a3a3'
                        : '#64748b',
                },
              ]}
              numberOfLines={1}
            >
              Rejected:{' '}
              <Text style={[styles.statValue, { color: '#f43f5e' }]}>
                {stats.rejected}
              </Text>
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.statCol, styles.statColRight]}
            activeOpacity={0.7}
            onPress={() => {
              hapticFeedback.selection();
              onCardClick('TOTAL');
            }}
          >
            <View style={[styles.dot, { backgroundColor: Brand.orange }]} />
            <Text
              style={[
                styles.statLabel,
                {
                  color: !activeCardFilter
                    ? Brand.orange
                    : isDark
                      ? '#a3a3a3'
                      : '#64748b',
                },
              ]}
              numberOfLines={1}
            >
              Total Slips:{' '}
              <Text
                style={[
                  styles.statValue,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                {stats.total}
              </Text>
            </Text>
          </TouchableOpacity>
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
  hintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  hintText: {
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
  quickActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  quickBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  quickBtnText: {
    fontSize: 11,
    fontWeight: '700',
  },
  statsGrid: {
    borderTopWidth: 1,
    paddingTop: 12,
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
    paddingLeft: 12,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  statValue: {
    fontWeight: '800',
  },
});
