// Breadcrumb: bas_mobile/src/components/admin/delegation/AdminDelegationCard.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import {
  DelegationRecord,
  formatDateTimeShort,
  getEffectiveDueDate,
  getEmployeeDisplayName,
  isTaskOverdue,
} from './adminDelegationService';
import { hapticFeedback } from '../../../utils/haptics';

interface AdminDelegationCardProps {
  task: DelegationRecord;
  needsMyReview: boolean;
  onPress: () => void;
  onEdit?: () => void;
  onCancel?: () => void;
}

const getStatusTheme = (status: string, overdue: boolean, isDark: boolean) => {
  if (overdue) {
    return {
      bg: isDark ? 'rgba(239, 68, 68, 0.14)' : '#fef2f2',
      border: isDark ? 'rgba(239, 68, 68, 0.35)' : '#fecaca',
      color: '#ef4444',
      icon: 'alert-circle' as const,
      label: 'OVERDUE',
    };
  }
  switch (String(status || 'PENDING').toUpperCase()) {
    case 'COMPLETED':
      return {
        bg: isDark ? 'rgba(16, 185, 129, 0.14)' : '#ecfdf5',
        border: isDark ? 'rgba(16, 185, 129, 0.35)' : '#a7f3d0',
        color: '#10b981',
        icon: 'check-circle' as const,
        label: 'COMPLETED',
      };
    case 'SUBMITTED':
      return {
        bg: isDark ? 'rgba(139, 92, 246, 0.16)' : '#f5f3ff',
        border: isDark ? 'rgba(139, 92, 246, 0.35)' : '#ddd6fe',
        color: '#7c3aed',
        icon: 'shield' as const,
        label: 'REVIEW',
      };
    case 'IN_PROGRESS':
      return {
        bg: isDark ? 'rgba(59, 130, 246, 0.14)' : '#eff6ff',
        border: isDark ? 'rgba(59, 130, 246, 0.35)' : '#bfdbfe',
        color: '#2563eb',
        icon: 'activity' as const,
        label: 'IN PROGRESS',
      };
    case 'RETURNED':
      return {
        bg: isDark ? 'rgba(245, 158, 11, 0.14)' : '#fffbeb',
        border: isDark ? 'rgba(245, 158, 11, 0.35)' : '#fde68a',
        color: '#d97706',
        icon: 'rotate-ccw' as const,
        label: 'RETURNED',
      };
    case 'CANCELLED':
      return {
        bg: isDark ? '#262626' : '#f1f5f9',
        border: isDark ? '#333333' : '#e2e8f0',
        color: '#94a3b8',
        icon: 'slash' as const,
        label: 'CANCELLED',
      };
    case 'UPCOMING':
      return {
        bg: isDark ? 'rgba(6, 182, 212, 0.14)' : '#ecfeff',
        border: isDark ? 'rgba(6, 182, 212, 0.35)' : '#a5f3fc',
        color: '#0891b2',
        icon: 'clock' as const,
        label: 'UPCOMING',
      };
    default:
      return {
        bg: isDark ? 'rgba(249, 115, 22, 0.14)' : '#fff7ed',
        border: isDark ? 'rgba(249, 115, 22, 0.35)' : '#fed7aa',
        color: Brand.orange,
        icon: 'clock' as const,
        label: 'PENDING',
      };
  }
};

const getPriorityColor = (p: string): string => {
  switch (String(p || '').toUpperCase()) {
    case 'CRITICAL':
      return '#ef4444';
    case 'HIGH':
      return Brand.orange;
    case 'MEDIUM':
      return '#2563eb';
    default:
      return '#10b981';
  }
};

export const AdminDelegationCard: React.FC<AdminDelegationCardProps> = ({
  task,
  needsMyReview,
  onPress,
  onEdit,
  onCancel,
}) => {
  const { isDark } = useTheme();
  const overdue = isTaskOverdue(task);
  const statusTheme = getStatusTheme(task.status, overdue, isDark);
  const prioColor = getPriorityColor(task.priority);

  const assigneeName = getEmployeeDisplayName(task.assignee);
  const assignorName = getEmployeeDisplayName(task.assignor, 'System');
  const initial = (task.title || 'D').charAt(0).toUpperCase();
  const effectiveDue = getEffectiveDueDate(task);
  const completedSubtasks = (task.subtasks || []).filter(
    (s) => s.status === 'COMPLETED'
  ).length;
  const totalSubtasks = (task.subtasks || []).length;

  return (
    <TouchableOpacity
      style={[
        styles.card,
        {
          backgroundColor: isDark ? '#141414' : '#ffffff',
          borderColor: needsMyReview
            ? '#7c3aed'
            : overdue
              ? '#fca5a5'
              : isDark
                ? '#262626'
                : '#e2e8f0',
        },
      ]}
      onPress={() => {
        hapticFeedback.selection();
        onPress();
      }}
      activeOpacity={0.78}
    >
      {/* Top Row */}
      <View style={styles.topRow}>
        <View style={styles.nameSection}>
          <View
            style={[
              styles.avatarBox,
              {
                backgroundColor: isDark
                  ? 'rgba(249, 115, 22, 0.15)'
                  : '#fff7ed',
              },
            ]}
          >
            <Text style={styles.avatarText}>{initial}</Text>
          </View>

          <View style={styles.nameWrapper}>
            <Text
              style={[
                styles.titleText,
                { color: isDark ? '#ffffff' : '#0f172a' },
              ]}
              numberOfLines={1}
            >
              {task.title}
            </Text>

            <View style={styles.subRow}>
              <View style={[styles.prioDot, { backgroundColor: prioColor }]} />
              <Text style={[styles.prioText, { color: prioColor }]}>
                {task.priority || 'MEDIUM'}
              </Text>
              {task.sheet?.name ? (
                <Text
                  style={[
                    styles.subText,
                    { color: isDark ? '#737373' : '#94a3b8' },
                  ]}
                  numberOfLines={1}
                >
                  • {task.sheet.name}
                </Text>
              ) : null}
            </View>
          </View>
        </View>

        <View
          style={[
            styles.statusBadge,
            {
              backgroundColor: statusTheme.bg,
              borderColor: statusTheme.border,
            },
          ]}
        >
          <Feather
            name={statusTheme.icon}
            size={10}
            color={statusTheme.color}
            style={{ marginRight: 3 }}
          />
          <Text style={[styles.statusText, { color: statusTheme.color }]}>
            {needsMyReview ? 'REVIEW REQ' : statusTheme.label}
          </Text>
        </View>
      </View>

      {/* Highlight Pill Row: Assignor -> Assignee + Effective Due */}
      <View
        style={[
          styles.highlightRow,
          {
            backgroundColor: isDark ? '#1c1917' : '#f8fafc',
            borderColor: isDark ? '#292524' : '#e2e8f0',
          },
        ]}
      >
        <Feather name="users" size={11} color={Brand.orange} />
        <Text
          style={[
            styles.highlightText,
            { color: isDark ? '#a8a29e' : '#64748b' },
          ]}
          numberOfLines={1}
        >
          {assignorName} →{' '}
          <Text
            style={{
              color: isDark ? '#f5f5f4' : '#0f172a',
              fontWeight: '800',
            }}
          >
            {assigneeName}
          </Text>
        </Text>

        <View style={styles.credPill}>
          <Feather
            name="clock"
            size={10}
            color={overdue ? '#ef4444' : '#94a3b8'}
          />
          <Text
            style={[
              styles.credPillText,
              { color: overdue ? '#ef4444' : isDark ? '#d4d4d4' : '#475569' },
            ]}
          >
            {formatDateTimeShort(effectiveDue)}
          </Text>
        </View>
      </View>

      {/* Optional Description / Subtask Snippet */}
      {task.description?.trim() || totalSubtasks > 0 ? (
        <Text
          style={[
            styles.snippetText,
            { color: isDark ? '#a3a3a3' : '#64748b' },
          ]}
          numberOfLines={1}
        >
          {totalSubtasks > 0
            ? `Sub-tasks: ${completedSubtasks}/${totalSubtasks} done${
                task.description ? ` • ${task.description.trim()}` : ''
              }`
            : task.description?.trim()}
        </Text>
      ) : null}

      {/* Bottom Meta Row */}
      <View
        style={[
          styles.bottomMetaRow,
          {
            borderTopColor: isDark
              ? 'rgba(255, 255, 255, 0.06)'
              : 'rgba(0, 0, 0, 0.05)',
          },
        ]}
      >
        <View style={styles.leftMeta}>
          <View style={styles.metaItem}>
            <Feather
              name="shield"
              size={11}
              color={task.requiresVerification ? '#7c3aed' : '#94a3b8'}
            />
            <Text
              style={[
                styles.metaText,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
            >
              {task.requiresVerification ? 'Verification On' : 'Auto Close'}
              {task.requiresAttachment ? ' • Proof Req' : ''}
            </Text>
          </View>
        </View>

        <View style={styles.actionButtonGroup}>
          {onEdit ? (
            <TouchableOpacity
              style={[
                styles.iconBtn,
                { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
              ]}
              onPress={(e) => {
                e.stopPropagation();
                hapticFeedback.selection();
                onEdit();
              }}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather
                name="edit-2"
                size={12}
                color={isDark ? '#d4d4d4' : '#475569'}
              />
            </TouchableOpacity>
          ) : null}

          {onCancel ? (
            <TouchableOpacity
              style={[
                styles.iconBtn,
                {
                  backgroundColor: isDark
                    ? 'rgba(239, 68, 68, 0.14)'
                    : '#fef2f2',
                },
              ]}
              onPress={(e) => {
                e.stopPropagation();
                hapticFeedback.selection();
                onCancel();
              }}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather name="x-circle" size={12} color="#ef4444" />
            </TouchableOpacity>
          ) : null}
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
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 10,
  },
  nameSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  avatarBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 15,
    fontWeight: '900',
    color: Brand.orange,
  },
  nameWrapper: {
    flex: 1,
  },
  titleText: {
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  subRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 2,
  },
  prioDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  prioText: {
    fontSize: 10,
    fontWeight: '800',
  },
  subText: {
    fontSize: 11,
    fontWeight: '500',
    flex: 1,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '800',
  },
  highlightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 7,
    marginBottom: 8,
  },
  highlightText: {
    flex: 1,
    fontSize: 11,
    fontWeight: '600',
  },
  credPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  credPillText: {
    fontSize: 10,
    fontWeight: '700',
  },
  snippetText: {
    fontSize: 11,
    fontWeight: '500',
    marginBottom: 10,
  },
  bottomMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    paddingTop: 10,
    gap: 8,
  },
  leftMeta: {
    flex: 1,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  metaText: {
    fontSize: 11,
    fontWeight: '600',
  },
  actionButtonGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconBtn: {
    width: 28,
    height: 28,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

