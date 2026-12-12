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
    const datePart = d.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
    });
    const timePart = d.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
    return `${datePart}, ${timePart}`;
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

  // Priority styling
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
      {/* Top Meta Row (Matching Proposal Card) */}
      <View style={styles.topRow}>
        <View style={styles.leftTagsRow}>
          {/* Entity Badge */}
          <View
            style={[
              styles.entityBadge,
              {
                backgroundColor:
                  activity.entityType === 'LEAD'
                    ? isDark
                      ? 'rgba(234, 88, 12, 0.15)'
                      : Brand.orangeBg
                    : isDark
                    ? 'rgba(99, 102, 241, 0.15)'
                    : '#eef2ff',
                borderColor:
                  activity.entityType === 'LEAD'
                    ? isDark
                      ? 'rgba(234, 88, 12, 0.3)'
                      : '#fed7aa'
                    : isDark
                    ? 'rgba(99, 102, 241, 0.3)'
                    : '#c7d2fe',
              },
            ]}
          >
            <Text
              style={[
                styles.entityTagText,
                { color: activity.entityType === 'LEAD' ? Brand.orange : '#6366f1' },
              ]}
            >
              {activity.entityType || 'CRM'}
            </Text>
            <Text
              style={[
                styles.entityNameText,
                {
                  color:
                    activity.entityType === 'LEAD'
                      ? isDark
                        ? '#fdba74'
                        : Brand.deepOrange
                      : isDark
                      ? '#a5b4fc'
                      : '#4338ca',
                },
              ]}
              numberOfLines={1}
            >
              {activity.resolvedEntityName || 'Record'}
            </Text>
          </View>

          {/* Priority Badge */}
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
              styles.statusBadgeText,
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

      {/* Main Activity Type Title (Matching Proposal Subject) */}
      <View style={styles.titleRow}>
        <Feather
          name={getActivityIcon(activity.activityTypeName)}
          size={14}
          color="#6366f1"
          style={{ marginRight: 6 }}
        />
        <Text
          style={[
            styles.subjectText,
            { color: isDark ? '#ffffff' : '#0f172a' },
          ]}
          numberOfLines={1}
        >
          {activity.activityTypeName || 'Activity Task'}
        </Text>
      </View>

      {/* Remarks Snippet (Matching Proposal detailsSnippet) */}
      {activity.remarks ? (
        <Text
          style={[
            styles.detailsSnippet,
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
          <Feather name="check" size={10} color="#059669" />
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

      {/* Bottom Row: Assignee & Date on Left, Action on Right (Identical to Proposal Card) */}
      <View style={styles.bottomRow}>
        <View style={styles.metaCol}>
          {/* Assignee Row */}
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
              {activity.assignedEmployeeName
                ? `Assignee: ${activity.assignedEmployeeName}`
                : 'Unassigned'}
            </Text>
          </View>

          {/* Date Row */}
          <View style={styles.dateRow}>
            <Feather
              name={isCompleted ? 'check-circle' : 'calendar'}
              size={12}
              color={
                isCompleted
                  ? '#059669'
                  : isOverdue
                  ? '#ef4444'
                  : isDark
                  ? '#737373'
                  : '#94a3b8'
              }
            />
            <Text
              style={[
                styles.dateText,
                {
                  color: isCompleted
                    ? '#059669'
                    : isOverdue
                    ? '#ef4444'
                    : isDark
                    ? '#d4d4d4'
                    : '#475569',
                  fontWeight: isOverdue ? '800' : '600',
                },
              ]}
            >
              {isCompleted ? 'Done ' : 'Due '}
              {formatDateTime(activity.dueAt || activity.createdAt)}
            </Text>
            {isOverdue && (
              <View style={styles.overdueBadge}>
                <Text style={styles.overdueText}>OVERDUE</Text>
              </View>
            )}
          </View>
        </View>

        {/* Action Buttons Row */}
        <View style={styles.actionsRow}>
          {isPending && (
            <>
              <TouchableOpacity
                style={[styles.actionBtn, styles.completeBtn]}
                onPress={() => onComplete(activity)}
                activeOpacity={0.8}
              >
                <Feather name="check" size={12} color="#ffffff" />
                <Text style={styles.actionBtnText}>Complete</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.cancelIconBtn,
                  {
                    backgroundColor: isDark ? '#1e1e1e' : '#f1f5f9',
                    borderColor: isDark ? '#333333' : '#e2e8f0',
                  },
                ]}
                onPress={() => onCancel(activity)}
                activeOpacity={0.8}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessibilityLabel="Cancel Activity"
              >
                <Feather
                  name="x"
                  size={14}
                  color={isDark ? '#a3a3a3' : '#64748b'}
                />
              </TouchableOpacity>
            </>
          )}

          {isCompleted && (
            <View style={styles.completedBadgeInline}>
              <Feather name="check-circle" size={13} color="#059669" />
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
  leftTagsRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  entityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    gap: 5,
    maxWidth: '75%',
  },
  entityTagText: {
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  entityNameText: {
    fontSize: 11,
    fontWeight: '700',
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
  statusBadgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.3,
  },

  /* Subject / Title Row */
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  subjectText: {
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: -0.2,
    lineHeight: 19,
    flex: 1,
  },

  /* Details / Remarks Snippet */
  detailsSnippet: {
    fontSize: 12,
    lineHeight: 16,
    marginBottom: 6,
  },

  /* Outcome */
  outcomePill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 6,
    borderWidth: 1,
    gap: 4,
    marginBottom: 6,
  },
  outcomeText: {
    color: '#059669',
    fontSize: 10.5,
    fontWeight: '700',
    maxWidth: 200,
  },

  /* Divider */
  divider: {
    height: 1,
    marginVertical: 8,
  },

  /* Bottom Row */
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
    fontSize: 11,
  },
  overdueBadge: {
    backgroundColor: '#fee2e2',
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 4,
    marginLeft: 3,
  },
  overdueText: {
    color: '#dc2626',
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 0.4,
  },

  /* Actions */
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
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 2,
    elevation: 1,
  },
  completeBtn: {
    backgroundColor: '#059669',
  },
  actionBtnText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '700',
  },
  cancelIconBtn: {
    width: 28,
    height: 28,
    borderRadius: 7,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  completedBadgeInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  completedBadgeText: {
    color: '#059669',
    fontSize: 11,
    fontWeight: '700',
  },
});

