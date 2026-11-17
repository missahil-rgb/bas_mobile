import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTheme } from '../../../hooks/useTheme';

interface StaffMetricsGridProps {
  employeeScore?: number | null;
  scoreLoading?: boolean;
  totalLeaveQuota?: number;
  totalLeaveUsed?: number;
  claimsAmount?: number;
  pendingTasksCount: number;
  penaltiesCount: number;
  onTasksPress?: () => void;
}

export const StaffMetricsGrid: React.FC<StaffMetricsGridProps> = ({
  employeeScore = null,
  scoreLoading = false,
  totalLeaveQuota = 0,
  totalLeaveUsed = 0,
  pendingTasksCount = 0,
  penaltiesCount = 0,
  onTasksPress,
}) => {
  const router = useRouter();
  const { theme, isDark } = useTheme();

  const scoreColor =
    employeeScore === null
      ? theme.textSecondary
      : employeeScore >= 80
      ? '#10b981'
      : employeeScore >= 50
      ? '#f97316'
      : '#ef4444';

  return (
    <View style={styles.container}>
      <View style={styles.grid}>
        {/* Metric 1: Employee Overall Score (Sign & Text only, card container removed) */}
        <View style={styles.scoreSlot}>
          <View style={styles.cardHeader}>
            <View
              style={[
                styles.iconWrap,
                {
                  backgroundColor:
                    (employeeScore ?? 0) >= 80
                      ? isDark
                        ? 'rgba(16,185,129,0.15)'
                        : '#ecfdf5'
                      : (employeeScore ?? 0) >= 50
                      ? isDark
                        ? 'rgba(249,115,22,0.15)'
                        : '#fff7ed'
                      : isDark
                      ? 'rgba(239,68,68,0.15)'
                      : '#fee2e2',
                },
              ]}
            >
              <Feather name="award" size={15} color={scoreColor} />
            </View>
          </View>
          <Text style={[styles.cardLabel, { color: theme.textSecondary }]}>
            OVERALL SCORE
          </Text>
          <Text style={[styles.cardValue, { color: scoreColor }]}>
            {scoreLoading ? '--' : `${employeeScore ?? 0}%`}
          </Text>
        </View>

        {/* Metric 2: Leave Overview (Sign & Text only, card container removed) */}
        <TouchableOpacity
          style={styles.scoreSlot}
          onPress={() => router.push('/staff/leave' as any)}
          activeOpacity={0.7}
        >
          <View style={styles.cardHeader}>
            <View
              style={[
                styles.iconWrap,
                {
                  backgroundColor: isDark
                    ? 'rgba(249,115,22,0.15)'
                    : '#fff7ed',
                },
              ]}
            >
              <Feather name="calendar" size={15} color="#f97316" />
            </View>
          </View>
          <Text style={[styles.cardLabel, { color: theme.textSecondary }]}>
            LEAVE OVERVIEW
          </Text>
          <Text style={[styles.leaveLine, { color: theme.textSecondary }]}>
            TOTAL QUATA: <Text style={[styles.leaveNum, { color: theme.text }]}>{totalLeaveQuota}</Text>
          </Text>
          <Text style={[styles.leaveLine, { color: theme.textSecondary }]}>
            USED: <Text style={[styles.leaveNum, { color: '#f97316' }]}>{totalLeaveUsed}</Text>
          </Text>
        </TouchableOpacity>

        {/* Metric 3: Active Workflows */}
        <TouchableOpacity
          style={[
            styles.card,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
          onPress={() => {
            if (onTasksPress) onTasksPress();
            else router.push('/staff/tasks' as any);
          }}
          activeOpacity={0.7}
        >
          <View style={styles.cardHeader}>
            <View
              style={[
                styles.iconWrap,
                { backgroundColor: isDark ? 'rgba(99,102,241,0.15)' : '#e0e7ff' },
              ]}
            >
              <Feather name="layers" size={15} color="#6366f1" />
            </View>
            <Feather name="arrow-up-right" size={13} color={theme.textMuted} />
          </View>
          <Text style={[styles.cardLabel, { color: theme.textSecondary }]}>
            OPEN WORKFLOWS
          </Text>
          <Text style={[styles.cardValue, { color: theme.text }]}>
            {pendingTasksCount} <Text style={styles.unitText}>Tasks</Text>
          </Text>
          <Text style={[styles.cardSub, { color: '#6366f1' }]}>
            {pendingTasksCount > 0 ? 'Action required' : 'All clear'}
          </Text>
        </TouchableOpacity>

        {/* Metric 4: Disciplinary & Penalties */}
        <TouchableOpacity
          style={[
            styles.card,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
          onPress={() => router.push('/staff/penalty' as any)}
          activeOpacity={0.7}
        >
          <View style={styles.cardHeader}>
            <View
              style={[
                styles.iconWrap,
                {
                  backgroundColor:
                    penaltiesCount > 0
                      ? isDark
                        ? 'rgba(239,68,68,0.15)'
                        : '#fee2e2'
                      : isDark
                      ? 'rgba(34,197,94,0.15)'
                      : '#f0fdf4',
                },
              ]}
            >
              <Feather
                name={penaltiesCount > 0 ? 'alert-circle' : 'shield'}
                size={15}
                color={penaltiesCount > 0 ? '#ef4444' : '#16a34a'}
              />
            </View>
            <Feather name="arrow-up-right" size={13} color={theme.textMuted} />
          </View>
          <Text style={[styles.cardLabel, { color: theme.textSecondary }]}>
            COMPLIANCE STANDING
          </Text>
          <Text
            style={[
              styles.cardValue,
              { color: penaltiesCount > 0 ? '#ef4444' : theme.text },
            ]}
          >
            {penaltiesCount > 0 ? `${penaltiesCount} Active` : 'Clean'}
          </Text>
          <Text
            style={[
              styles.cardSub,
              { color: penaltiesCount > 0 ? '#ef4444' : '#16a34a' },
            ]}
          >
            {penaltiesCount > 0 ? 'View penalty ticket' : '0 violations recorded'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  scoreSlot: {
    flex: 1,
    minWidth: '47%',
    padding: 14,
    backgroundColor: 'transparent',
    borderWidth: 0,
    elevation: 0,
    shadowOpacity: 0,
  },
  card: {
    flex: 1,
    minWidth: '47%',
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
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
    }),
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardLabel: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  cardValue: {
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: -0.3,
  },
  leaveLine: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
    marginTop: 3,
  },
  leaveNum: {
    fontSize: 13,
    fontWeight: '900',
  },
  unitText: {
    fontSize: 12,
    fontWeight: '700',
  },
  cardSub: {
    fontSize: 10,
    fontWeight: '700',
    marginTop: 6,
  },
});
