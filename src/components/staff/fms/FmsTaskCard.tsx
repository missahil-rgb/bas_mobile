import React, { useMemo, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Brand } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import {
  FmsTaskItem,
  AllocatedInstanceRow,
  getTimeLeft,
  parseJsonSafely,
} from '../../../services/fmsService';

interface FmsTaskCardProps {
  item: FmsTaskItem | AllocatedInstanceRow;
  activeTab: 'my-tasks' | 'tracked';
  onExecute: (task: any) => void;
  onView: (taskId: string, instanceId?: string) => void;
}

const FmsTaskCardComponent: React.FC<FmsTaskCardProps> = ({
  item,
  activeTab,
  onExecute,
  onView,
}) => {
  const { theme, isDark } = useTheme();

  const isTracked = activeTab === 'tracked' && 'myStatus' in item;

  // Tracked Row Data extraction
  const allocatedRow = isTracked ? (item as AllocatedInstanceRow) : null;
  const taskRow = !isTracked ? (item as FmsTaskItem) : null;

  // Workflow title & Step title
  const workflowName = isTracked
    ? allocatedRow?.workflowName || 'Workflow'
    : taskRow?.instance?.template?.name || 'Workflow Task';

  const stepName = isTracked
    ? allocatedRow?.myPendingTask?.name || allocatedRow?.myLastCompletedTask?.name || 'Workflow Instance'
    : taskRow?.name || 'Process Task';

  const instanceId = isTracked
    ? allocatedRow?.instanceId
    : taskRow?.instanceId || taskRow?.instance?.id || taskRow?.id;

  const shortInstanceId = instanceId ? instanceId.substring(0, 8).toUpperCase() : '';

  // Context Info (Client, Company, Person, Project from headerData) - Memoized
  const { contextKey, contextValue } = useMemo(() => {
    const rawHeader = isTracked ? allocatedRow?.headerData : taskRow?.instance?.headerData;
    const headerData = parseJsonSafely(rawHeader, {});
    const key =
      Object.keys(headerData).find((k) =>
        ['client', 'clientname', 'company', 'companyname', 'customer', 'project', 'person'].includes(
          k.toLowerCase()
        )
      ) || Object.keys(headerData)[0];
    const val = key ? String(headerData[key]) : null;
    return { contextKey: key, contextValue: val };
  }, [isTracked, allocatedRow?.headerData, taskRow?.instance?.headerData]);

  // Status computation
  const rawStatus = String(
    (isTracked
      ? allocatedRow?.myStatus || allocatedRow?.instanceStatus
      : taskRow?.status) || 'PENDING'
  ).toUpperCase();

  // Planned Date & SLA countdown - Memoized
  const plannedDate = isTracked
    ? allocatedRow?.myPendingTask?.plannedDate || allocatedRow?.lastActivityAt
    : taskRow?.plannedDate || taskRow?.createdAt;

  const timeLeft = useMemo(() => getTimeLeft(plannedDate), [plannedDate]);

  const formattedDate = useMemo(() => {
    if (!plannedDate) return 'No date';
    try {
      const d = new Date(plannedDate);
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    } catch {
      return 'No date';
    }
  }, [plannedDate]);

  // Status Badge Rendering - Memoized
  const statusBadge = useMemo(() => {
    let bg = isDark ? 'rgba(249, 115, 22, 0.12)' : '#fff7ed';
    let text = isDark ? '#fb923c' : '#c2410c';
    let label = String(rawStatus || 'PENDING').replace(/_/g, ' ');

    if (rawStatus === 'COMPLETED') {
      bg = isDark ? 'rgba(34, 197, 94, 0.15)' : '#dcfce7';
      text = isDark ? '#4ade80' : '#15803d';
      label = 'Completed';
    } else if (rawStatus === 'IN_PROGRESS') {
      bg = isDark ? 'rgba(59, 130, 246, 0.15)' : '#dbeafe';
      text = isDark ? '#60a5fa' : '#1d4ed8';
      label = 'In Progress';
    } else if (rawStatus === 'PENDING_WITH_ME') {
      bg = isDark ? 'rgba(249, 115, 22, 0.16)' : '#ffedd5';
      text = Brand.orange;
      label = 'Pending With Me';
    } else if (rawStatus === 'PENDING_ON_OTHERS') {
      bg = isDark ? 'rgba(168, 85, 247, 0.15)' : '#f3e8ff';
      text = isDark ? '#c084fc' : '#7e22ce';
      label = 'Pending On Others';
    } else if (rawStatus === 'CANCELLED') {
      bg = isDark ? 'rgba(239, 68, 68, 0.15)' : '#fee2e2';
      text = isDark ? '#f87171' : '#b91c1c';
      label = 'Cancelled';
    }

    return (
      <View style={[styles.badge, { backgroundColor: bg }]}>
        <Text style={[styles.badgeText, { color: text }]}>{label}</Text>
      </View>
    );
  }, [rawStatus, isDark]);

  const canExecute = isTracked
    ? rawStatus === 'PENDING_WITH_ME' && Boolean(allocatedRow?.myPendingTask?.id)
    : rawStatus !== 'COMPLETED' && rawStatus !== 'CANCELLED';

  const handleExecutePress = useCallback(() => {
    if (isTracked && allocatedRow?.myPendingTask) {
      onExecute(allocatedRow.myPendingTask);
    } else {
      onExecute(taskRow);
    }
  }, [isTracked, allocatedRow?.myPendingTask, taskRow, onExecute]);

  const handleViewPress = useCallback(() => {
    const tId = isTracked
      ? allocatedRow?.myPendingTask?.id || allocatedRow?.myLastCompletedTask?.id || ''
      : taskRow?.id || '';
    onView(tId, instanceId);
  }, [isTracked, allocatedRow, taskRow, instanceId, onView]);

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: isDark ? '#141414' : '#ffffff',
          borderColor: isDark ? '#262626' : '#e2e8f0',
        },
      ]}
    >
      {/* Top Workflow Bar */}
      <View style={styles.topRow}>
        <View style={styles.workflowTag}>
          <Feather name="layers" size={12} color={Brand.orange} />
          <Text style={[styles.workflowText, { color: isDark ? '#fb923c' : '#c2410c' }]} numberOfLines={1}>
            {workflowName}
          </Text>
        </View>

        {shortInstanceId ? (
          <View style={[styles.instanceBadge, { backgroundColor: isDark ? '#1f1f1f' : '#f1f5f9' }]}>
            <Text style={[styles.instanceText, { color: theme.textMuted }]}>#{shortInstanceId}</Text>
          </View>
        ) : null}
      </View>

      {/* Main Step Title & Status */}
      <View style={styles.titleRow}>
        <Text style={[styles.stepTitle, { color: theme.text }]} numberOfLines={2}>
          {stepName}
        </Text>
        {statusBadge}
      </View>

      {/* Context info (Client / Project) */}
      {contextValue ? (
        <View style={styles.contextRow}>
          <Feather name="briefcase" size={12} color={theme.textMuted} />
          <Text style={[styles.contextText, { color: theme.textSecondary }]} numberOfLines={1}>
            <Text style={{ fontWeight: '700', color: theme.text }}>
              {contextKey ? contextKey.toUpperCase() : 'CLIENT'}:{' '}
            </Text>
            {contextValue}
          </Text>
        </View>
      ) : null}

      {/* SLA / Time countdown & Planned date */}
      <View style={[styles.metaRow, { borderTopColor: isDark ? '#1f1f1f' : '#f1f5f9' }]}>
        <View style={styles.dateCol}>
          <Feather name="calendar" size={12} color={theme.textMuted} />
          <Text style={[styles.dateText, { color: theme.textMuted }]}>
            {formattedDate}
          </Text>
        </View>

        {timeLeft ? (
          <View
            style={[
              styles.slaPill,
              {
                backgroundColor: timeLeft.isOverdue
                  ? isDark
                    ? 'rgba(239, 68, 68, 0.15)'
                    : '#fee2e2'
                  : isDark
                  ? 'rgba(59, 130, 246, 0.12)'
                  : '#eff6ff',
              },
            ]}
          >
            <Feather
              name="clock"
              size={11}
              color={timeLeft.isOverdue ? '#ef4444' : isDark ? '#60a5fa' : '#2563eb'}
            />
            <Text
              style={[
                styles.slaText,
                { color: timeLeft.isOverdue ? '#ef4444' : isDark ? '#60a5fa' : '#2563eb' },
              ]}
            >
              {timeLeft.text}
            </Text>
          </View>
        ) : null}
      </View>

      {/* Action Buttons */}
      <View style={styles.actionsRow}>
        <TouchableOpacity
          style={[styles.btnSecondary, { borderColor: isDark ? '#333333' : '#cbd5e1' }]}
          onPress={handleViewPress}
          activeOpacity={0.7}
        >
          <Feather name="eye" size={13} color={theme.textSecondary} />
          <Text style={[styles.btnSecondaryText, { color: theme.textSecondary }]}>View Flow</Text>
        </TouchableOpacity>

        {canExecute ? (
          <TouchableOpacity
            style={[styles.btnPrimary, { backgroundColor: Brand.orange }]}
            onPress={handleExecutePress}
            activeOpacity={0.8}
          >
            <Feather name="check-circle" size={14} color="#ffffff" />
            <Text style={styles.btnPrimaryText}>Execute Task</Text>
          </TouchableOpacity>
        ) : (
          <View style={[styles.btnCompleted, { backgroundColor: isDark ? '#1f1f1f' : '#f8fafc' }]}>
            <Feather name="check" size={13} color={theme.textMuted} />
            <Text style={[styles.btnCompletedText, { color: theme.textMuted }]}>
              {rawStatus === 'COMPLETED' ? 'Done' : 'In Review'}
            </Text>
          </View>
        )}
      </View>
    </View>
  );
};

export const FmsTaskCard = React.memo(FmsTaskCardComponent);

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    padding: 15,
    borderWidth: 1,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  workflowTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(249, 115, 22, 0.08)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    maxWidth: '75%',
  },
  workflowText: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  instanceBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  instanceText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 8,
  },
  stepTitle: {
    fontSize: 15,
    fontWeight: '700',
    flex: 1,
    lineHeight: 20,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  contextRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 10,
  },
  contextText: {
    fontSize: 12,
    fontWeight: '500',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    marginBottom: 12,
  },
  dateCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  dateText: {
    fontSize: 11,
    fontWeight: '600',
  },
  slaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  slaText: {
    fontSize: 10,
    fontWeight: '700',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  btnSecondary: {
    flex: 1,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  btnSecondaryText: {
    fontSize: 12,
    fontWeight: '700',
  },
  btnPrimary: {
    flex: 1.5,
    height: 38,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    shadowColor: Brand.orange,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 5,
    elevation: 3,
  },
  btnPrimaryText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  btnCompleted: {
    flex: 1.5,
    height: 38,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  btnCompletedText: {
    fontSize: 12,
    fontWeight: '600',
  },
});
