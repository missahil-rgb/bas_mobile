// Breadcrumb: bas_mobile/src/components/staff/clientDelegation/ClientDelegationCard.tsx
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, Platform } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import { ConsumerDelegation } from '../../../services/consumerDelegationService';

interface ClientDelegationCardProps {
  task: ConsumerDelegation;
  onPress: (task: ConsumerDelegation) => void;
  onVerify: (task: ConsumerDelegation) => void;
  onDelete: (taskId: string) => void;
}

export const ClientDelegationCard: React.FC<ClientDelegationCardProps> = ({
  task,
  onPress,
  onVerify,
  onDelete,
}) => {
  const { theme, isDark } = useTheme();

  const getPriorityTheme = (p: string) => {
    switch (p) {
      case 'CRITICAL':
        return {
          bg: isDark ? 'rgba(239, 68, 68, 0.15)' : '#fee2e2',
          border: isDark ? 'rgba(239, 68, 68, 0.3)' : '#fca5a5',
          text: isDark ? '#f87171' : '#dc2626',
        };
      case 'HIGH':
        return {
          bg: isDark ? primaryAlpha(0.15) : Brand.orangeBorder,
          border: isDark ? primaryAlpha(0.3) : '#fed7aa',
          text: isDark ? Brand.lightOrange : Brand.darkOrange,
        };
      case 'MEDIUM':
        return {
          bg: isDark ? 'rgba(59, 130, 246, 0.15)' : '#eff6ff',
          border: isDark ? 'rgba(59, 130, 246, 0.3)' : '#bfdbfe',
          text: isDark ? '#60a5fa' : '#2563eb',
        };
      default:
        return {
          bg: isDark ? 'rgba(100, 116, 139, 0.15)' : '#f1f5f9',
          border: isDark ? 'rgba(100, 116, 139, 0.3)' : '#cbd5e1',
          text: isDark ? '#94a3b8' : '#64748b',
        };
    }
  };

  const getStatusTheme = (s: string) => {
    switch (s) {
      case 'COMPLETED':
        return {
          bg: isDark ? 'rgba(16, 185, 129, 0.15)' : '#ecfdf5',
          border: isDark ? 'rgba(16, 185, 129, 0.3)' : '#a7f3d0',
          text: isDark ? '#34d399' : '#059669',
          label: 'Completed',
          icon: 'check-circle',
        };
      case 'SUBMITTED':
        return {
          bg: isDark ? 'rgba(14, 165, 233, 0.18)' : '#e0f2fe',
          border: isDark ? 'rgba(14, 165, 233, 0.4)' : '#7dd3fc',
          text: isDark ? '#38bdf8' : '#0284c7',
          label: 'Submitted',
          icon: 'file-text',
        };
      case 'IN_PROGRESS':
        return {
          bg: isDark ? 'rgba(168, 85, 247, 0.15)' : '#faf5ff',
          border: isDark ? 'rgba(168, 85, 247, 0.3)' : '#e9d5ff',
          text: isDark ? '#c084fc' : '#9333ea',
          label: 'In Progress',
          icon: 'clock',
        };
      case 'RETURNED':
        return {
          bg: isDark ? 'rgba(239, 68, 68, 0.15)' : '#fef2f2',
          border: isDark ? 'rgba(239, 68, 68, 0.3)' : '#fecaca',
          text: isDark ? '#f87171' : '#dc2626',
          label: 'Returned',
          icon: 'alert-triangle',
        };
      case 'CANCELLED':
        return {
          bg: isDark ? 'rgba(100, 116, 139, 0.15)' : '#f1f5f9',
          border: isDark ? 'rgba(100, 116, 139, 0.3)' : '#e2e8f0',
          text: isDark ? '#94a3b8' : '#64748b',
          label: 'Cancelled',
          icon: 'x-circle',
        };
      case 'PENDING':
      default:
        return {
          bg: isDark ? primaryAlpha(0.15) : Brand.orangeBg,
          border: isDark ? primaryAlpha(0.3) : Brand.orangeBorder,
          text: isDark ? Brand.lightOrange : Brand.darkOrange,
          label: 'Pending',
          icon: 'alert-circle',
        };
    }
  };

  const priorityStyle = getPriorityTheme(task.priority);
  const statusStyle = getStatusTheme(task.status);

  // Client display name
  const clientName =
    task.assignee?.companyName ||
    [task.assignee?.firstName, task.assignee?.lastName].filter(Boolean).join(' ') ||
    task.assignee?.email ||
    'Client';

  // Check if overdue
  const isOverdue =
    task.dueDate &&
    task.status !== 'COMPLETED' &&
    task.status !== 'CANCELLED' &&
    new Date(task.dueDate).getTime() < Date.now();

  const formattedDueDate = task.dueDate
    ? new Date(task.dueDate).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : 'No Due Date';

  const confirmDelete = () => {
    Alert.alert(
      'Delete Allocation',
      `Are you sure you want to delete "${task.title}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => onDelete(task.id) },
      ]
    );
  };

  return (
    <TouchableOpacity
      activeOpacity={0.75}
      onPress={() => onPress(task)}
      style={[
        styles.card,
        {
          backgroundColor: theme.card,
          borderColor: isOverdue ? 'rgba(239, 68, 68, 0.35)' : theme.cardBorder,
        },
      ]}
    >
      {/* Header Row: Title & Priority */}
      <View style={styles.headerRow}>
        <View style={styles.titleContainer}>
          <Text style={[styles.title, { color: theme.text }]} numberOfLines={2}>
            {task.title}
          </Text>
        </View>

        <View
          style={[
            styles.priorityBadge,
            { backgroundColor: priorityStyle.bg, borderColor: priorityStyle.border },
          ]}
        >
          <Text style={[styles.priorityText, { color: priorityStyle.text }]}>
            {task.priority}
          </Text>
        </View>
      </View>

      {/* Description if present */}
      {task.description ? (
        <Text style={[styles.description, { color: theme.textSecondary }]} numberOfLines={2}>
          {task.description}
        </Text>
      ) : null}

      {/* Client Info Pill */}
      <View style={styles.metaRow}>
        <View style={[styles.clientChip, { backgroundColor: isDark ? '#1a1a1a' : '#f8fafc' }]}>
          <Feather name="briefcase" size={13} color={Brand.orange} style={{ marginRight: 6 }} />
          <Text style={[styles.clientChipText, { color: theme.text }]} numberOfLines={1}>
            {clientName}
          </Text>
        </View>

        {task.sheet?.name ? (
          <View style={[styles.sheetChip, { backgroundColor: isDark ? '#141e2e' : '#eff6ff' }]}>
            <Feather name="layers" size={12} color="#3b82f6" style={{ marginRight: 4 }} />
            <Text style={[styles.sheetChipText, { color: '#3b82f6' }]} numberOfLines={1}>
              {task.sheet.name}
            </Text>
          </View>
        ) : null}
      </View>

      {/* Due Date & Assignor */}
      <View style={styles.infoRow}>
        <View style={styles.dateCol}>
          <Feather
            name="calendar"
            size={13}
            color={isOverdue ? '#ef4444' : theme.textMuted}
            style={{ marginRight: 5 }}
          />
          <Text
            style={[
              styles.dateText,
              { color: isOverdue ? '#ef4444' : theme.textSecondary, fontWeight: isOverdue ? '700' : '500' },
            ]}
          >
            {isOverdue ? `Overdue: ${formattedDueDate}` : `Due: ${formattedDueDate}`}
          </Text>
        </View>

        {task.assignor ? (
          <View style={styles.assignorCol}>
            <Text style={[styles.assignorText, { color: theme.textMuted }]}>
              By {task.assignor.firstName || task.assignor.email || 'Admin'}
            </Text>
          </View>
        ) : null}
      </View>

      {/* Bottom Footer: Status Badge & Action Buttons */}
      <View style={styles.footerRow}>
        <View
          style={[
            styles.statusBadge,
            { backgroundColor: statusStyle.bg, borderColor: statusStyle.border },
          ]}
        >
          <Feather
            name={statusStyle.icon as any}
            size={12}
            color={statusStyle.text}
            style={{ marginRight: 5 }}
          />
          <Text style={[styles.statusText, { color: statusStyle.text }]}>
            {statusStyle.label}
          </Text>
        </View>

        <View style={styles.actionsGroup}>
          {/* Verify button for SUBMITTED tasks */}
          {task.status === 'SUBMITTED' ? (
            <TouchableOpacity
              style={styles.verifyBtn}
              activeOpacity={0.8}
              onPress={() => onVerify(task)}
            >
              <Feather name="check-square" size={13} color="#ffffff" style={{ marginRight: 5 }} />
              <Text style={styles.verifyBtnText}>Verify</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[styles.detailBtn, { borderColor: theme.border }]}
              activeOpacity={0.7}
              onPress={() => onPress(task)}
            >
              <Text style={[styles.detailBtnText, { color: theme.textSecondary }]}>Details</Text>
              <Feather name="chevron-right" size={14} color={theme.textMuted} />
            </TouchableOpacity>
          )}

          {/* Delete Option */}
          <TouchableOpacity
            style={styles.deleteBtn}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            onPress={confirmDelete}
          >
            <Feather name="trash-2" size={15} color={theme.textMuted} />
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 6,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  titleContainer: {
    flex: 1,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 20,
    letterSpacing: -0.2,
  },
  priorityBadge: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  priorityText: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  description: {
    fontSize: 13,
    marginTop: 6,
    lineHeight: 18,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  clientChip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 4,
    maxWidth: '70%',
  },
  clientChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  sheetChip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    maxWidth: '45%',
  },
  sheetChipText: {
    fontSize: 11,
    fontWeight: '700',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  dateCol: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dateText: {
    fontSize: 12,
  },
  assignorCol: {
    alignItems: 'flex-end',
  },
  assignorText: {
    fontSize: 11,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(150,150,150,0.15)',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  actionsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  verifyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Brand.orange,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    ...Platform.select({
      ios: {
        shadowColor: Brand.orange,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 4,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  verifyBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  detailBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    gap: 4,
  },
  detailBtnText: {
    fontSize: 12,
    fontWeight: '600',
  },
  deleteBtn: {
    padding: 4,
  },
});

