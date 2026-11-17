// Breadcrumb: bas_mobile/src/components/staff/activities/ActivityCard.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { CrmActivity } from '../../../services/crmActivityService';

interface ActivityCardProps {
  activity: CrmActivity;
  onPress: (activity: CrmActivity) => void;
  onComplete: (activity: CrmActivity) => void;
  onCancel: (activity: CrmActivity) => void;
}

export const ActivityCard: React.FC<ActivityCardProps> = ({
  activity,
  onPress,
  onComplete,
  onCancel,
}) => {
  const { isDark } = useTheme();

  const isPending = activity.status === 'PENDING';
  const isCompleted = activity.status === 'COMPLETED';

  // Overdue check
  const isOverdue =
    isPending &&
    activity.dueAt &&
    new Date(activity.dueAt).getTime() < Date.now();

  const formatDateTime = (isoString?: string) => {
    if (!isoString) return '-';
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return isoString;
    return d.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // Activity type icon
  const getActivityIcon = (typeName?: string): keyof typeof Feather.glyphMap => {
    const t = (typeName || '').toLowerCase();
    if (t.includes('call') || t.includes('phone')) return 'phone-call';
    if (t.includes('meeting') || t.includes('visit')) return 'users';
    if (t.includes('email') || t.includes('mail')) return 'mail';
    if (t.includes('demo') || t.includes('presentation')) return 'tv';
    if (t.includes('task')) return 'check-square';
    return 'activity';
  };

  // Priority color
  const getPriorityStyle = (priority?: string) => {
    const p = (priority || 'MEDIUM').toUpperCase();
    switch (p) {
      case 'HIGH':
        return {
          bg: isDark ? 'rgba(239, 68, 68, 0.15)' : '#fee2e2',
          text: '#ef4444',
          border: isDark ? 'rgba(239, 68, 68, 0.3)' : '#fca5a5',
        };
      case 'LOW':
        return {
          bg: isDark ? 'rgba(100, 116, 139, 0.15)' : '#f1f5f9',
          text: '#64748b',
          border: isDark ? 'rgba(100, 116, 139, 0.3)' : '#cbd5e1',
        };
      case 'MEDIUM':
      default:
        return {
          bg: isDark ? 'rgba(245, 158, 11, 0.15)' : '#fef3c7',
          text: '#d97706',
          border: isDark ? 'rgba(245, 158, 11, 0.3)' : '#fde68a',
        };
    }
  };

  const priorityStyle = getPriorityStyle(activity.priority);

  return (
    <TouchableOpacity
      style={[
        styles.card,
        {
          backgroundColor: isDark ? '#141414' : '#ffffff',
          borderColor: isOverdue
            ? isDark
              ? '#7f1d1d'
              : '#fecaca'
            : isDark
            ? '#262626'
            : '#e2e8f0',
        },
      ]}
      onPress={() => onPress(activity)}
      activeOpacity={0.7}
    >
      {/* Top Meta Row */}
      <View style={styles.topRow}>
        <View style={styles.typeBadgeRow}>
          <View
            style={[
              styles.typeBadge,
              {
                backgroundColor: isDark ? '#1e1b4b' : '#ede9fe',
                borderColor: isDark ? '#312e81' : '#ddd6fe',
              },
            ]}
          >
            <Feather
              name={getActivityIcon(activity.activityTypeName)}
              size={12}
              color="#6366f1"
              style={{ marginRight: 5 }}
            />
            <Text style={[styles.typeText, { color: '#6366f1' }]}>
              {activity.activityTypeName || 'Activity'}
            </Text>
          </View>

          {activity.priority && (
            <View
              style={[
                styles.priorityBadge,
                {
                  backgroundColor: priorityStyle.bg,
                  borderColor: priorityStyle.border,
                },
              ]}
            >
              <Text style={[styles.priorityText, { color: priorityStyle.text }]}>
                {activity.priority.toUpperCase()}
              </Text>
            </View>
          )}
        </View>

        {/* Status Badge */}
        <View
          style={[
            styles.statusBadge,
            {
              backgroundColor: isCompleted
                ? isDark
                  ? 'rgba(16, 185, 129, 0.15)'
                  : '#ecfdf5'
                : isPending
                ? isDark
                  ? 'rgba(99, 102, 241, 0.15)'
                  : '#eef2ff'
                : isDark
                ? '#262626'
                : '#f1f5f9',
              borderColor: isCompleted
                ? isDark
                  ? 'rgba(16, 185, 129, 0.3)'
                  : '#a7f3d0'
                : isPending
                ? isDark
                  ? 'rgba(99, 102, 241, 0.3)'
                  : '#c7d2fe'
                : isDark
                ? '#404040'
                : '#e2e8f0',
            },
          ]}
        >
          <Text
            style={[
              styles.statusText,
              {
                color: isCompleted
                  ? '#059669'
                  : isPending
                  ? '#4f46e5'
                  : '#64748b',
              },
            ]}
          >
            {activity.status}
          </Text>
        </View>
      </View>

      {/* Related Entity Row */}
      <View style={styles.entityRow}>
        <View
          style={[
            styles.entityTypeTag,
            {
              backgroundColor:
                activity.entityType === 'LEAD'
                  ? isDark
                    ? 'rgba(234, 88, 12, 0.15)'
                    : '#fff7ed'
                  : isDark
                  ? 'rgba(99, 102, 241, 0.15)'
                  : '#eef2ff',
            },
          ]}
        >
          <Text
            style={[
              styles.entityTypeTagText,
              {
                color:
                  activity.entityType === 'LEAD'
                    ? Brand.orange
                    : '#6366f1',
              },
            ]}
          >
            {activity.entityType}
          </Text>
        </View>

        <Text
          style={[
            styles.entityNameText,
            { color: isDark ? '#ffffff' : '#0f172a' },
          ]}
          numberOfLines={1}
        >
          {activity.resolvedEntityName || 'CRM Record'}
        </Text>
      </View>

      {/* Description / Remarks */}
      {activity.remarks ? (
        <Text
          style={[
            styles.remarksText,
            { color: isDark ? '#a3a3a3' : '#64748b' },
          ]}
          numberOfLines={2}
        >
          {activity.remarks}
        </Text>
      ) : null}

      {/* Outcome pill if present */}
      {activity.outcomeName ? (
        <View
          style={[
            styles.outcomePill,
            {
              backgroundColor: isDark ? '#064e3b' : '#ecfdf5',
              borderColor: isDark ? '#065f46' : '#a7f3d0',
            },
          ]}
        >
          <Feather name="check" size={11} color="#059669" />
          <Text style={styles.outcomeText} numberOfLines={1}>
            Outcome: {activity.outcomeName}
          </Text>
        </View>
      ) : null}

      {/* Divider */}
      <View
        style={[
          styles.divider,
          { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
        ]}
      />

      {/* Bottom Info & Action Bar */}
      <View style={styles.bottomRow}>
        <View style={styles.metaCol}>
          {/* Performed by / Assignee */}
          <View style={styles.personRow}>
            <Feather
              name="user"
              size={12}
              color={isDark ? '#737373' : '#94a3b8'}
            />
            <Text
              style={[
                styles.personText,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
              numberOfLines={1}
            >
              {activity.assignedEmployeeName || 'Assigned'}
            </Text>
          </View>

          {/* Due date */}
          <View style={styles.dateRow}>
            <Feather
              name="clock"
              size={12}
              color={isOverdue ? '#ef4444' : isDark ? '#737373' : '#94a3b8'}
            />
            <Text
              style={[
                styles.dateText,
                {
                  color: isOverdue
                    ? '#ef4444'
                    : isDark
                    ? '#d4d4d4'
                    : '#475569',
                  fontWeight: isOverdue ? '800' : '600',
                },
              ]}
            >
              {formatDateTime(activity.dueAt || activity.createdAt)}
            </Text>
            {isOverdue && (
              <View style={styles.overdueBadge}>
                <Text style={styles.overdueText}>OVERDUE</Text>
              </View>
            )}
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionsRow}>
          {isPending && (
            <>
              <TouchableOpacity
                style={[styles.actionBtn, styles.completeBtn]}
                onPress={() => onComplete(activity)}
                activeOpacity={0.8}
              >
                <Feather name="check" size={13} color="#ffffff" />
                <Text style={styles.actionBtnText}>Complete</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.actionBtn,
                  { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
                ]}
                onPress={() => onCancel(activity)}
                activeOpacity={0.8}
              >
                <Feather
                  name="x"
                  size={13}
                  color={isDark ? '#a3a3a3' : '#64748b'}
                />
              </TouchableOpacity>
            </>
          )}

          {isCompleted && (
            <View style={styles.completedBadgeInline}>
              <Feather name="check-circle" size={14} color="#059669" />
              <Text style={styles.completedBadgeText}>Logged</Text>
            </View>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginBottom: 10,
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    gap: 8,
  },
  typeBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  typeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
  },
  typeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  priorityBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  priorityText: {
    fontSize: 8.5,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  entityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginBottom: 6,
  },
  entityTypeTag: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  entityTypeTagText: {
    fontSize: 8.5,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  entityNameText: {
    fontSize: 13.5,
    fontWeight: '700',
    flex: 1,
  },
  remarksText: {
    fontSize: 12,
    lineHeight: 16,
    marginBottom: 6,
  },
  outcomePill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    gap: 4,
    marginBottom: 6,
  },
  outcomeText: {
    color: '#059669',
    fontSize: 10.5,
    fontWeight: '700',
    maxWidth: 220,
  },
  divider: {
    height: 1,
    marginVertical: 10,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  metaCol: {
    flex: 1,
    gap: 3,
  },
  personRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  personText: {
    fontSize: 11,
    fontWeight: '500',
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  dateText: {
    fontSize: 11.5,
  },
  overdueBadge: {
    backgroundColor: '#fee2e2',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  overdueText: {
    color: '#dc2626',
    fontSize: 8.5,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  completeBtn: {
    backgroundColor: '#059669',
  },
  actionBtnText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '700',
  },
  completedBadgeInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  completedBadgeText: {
    color: '#059669',
    fontSize: 11,
    fontWeight: '700',
  },
});

