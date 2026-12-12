import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';

export interface TaskItem {
  id: string;
  title: string;
  description?: string;
  assignedBy: string;
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'OVERDUE';
  dueDate: string;
}

interface TaskCardProps {
  task: TaskItem;
  onToggleStatus?: (id: string) => void;
}

export const TaskCard: React.FC<TaskCardProps> = ({ task, onToggleStatus }) => {
  const { theme, isDark } = useTheme();

  const getPriorityColor = (p: string) => {
    switch (p) {
      case 'HIGH':
        return { text: '#ef4444', bg: isDark ? 'rgba(239,68,68,0.2)' : '#fee2e2' };
      case 'MEDIUM':
        return { text: '#f59e0b', bg: isDark ? 'rgba(245,158,11,0.2)' : '#fef3c7' };
      case 'LOW':
      default:
        return { text: '#10b981', bg: isDark ? 'rgba(16,185,129,0.2)' : '#d1fae5' };
    }
  };

  const getStatusColor = (s: string) => {
    switch (s) {
      case 'COMPLETED':
        return { text: '#16a34a', bg: isDark ? 'rgba(22,163,74,0.2)' : '#dcfce7', label: 'Done' };
      case 'IN_PROGRESS':
        return { text: '#2563eb', bg: isDark ? 'rgba(37,99,235,0.2)' : '#dbeafe', label: 'In Progress' };
      case 'OVERDUE':
        return { text: '#dc2626', bg: isDark ? 'rgba(220,38,38,0.2)' : '#fee2e2', label: 'Overdue' };
      case 'PENDING':
      default:
        return { text: Brand.orange, bg: isDark ? primaryAlpha(0.2) : Brand.orangeBg, label: 'Pending' };
    }
  };

  const priorityStyle = getPriorityColor(task.priority);
  const statusStyle = getStatusColor(task.status);
  const isDone = task.status === 'COMPLETED';

  return (
    <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
      <View style={styles.header}>
        <TouchableOpacity
          style={[
            styles.checkbox,
            { borderColor: theme.border },
            isDone && styles.checkboxDone,
          ]}
          onPress={() => onToggleStatus?.(task.id)}
          activeOpacity={0.7}
        >
          {isDone && <Feather name="check" size={14} color="#ffffff" />}
        </TouchableOpacity>

        <View style={styles.content}>
          <Text style={[styles.title, { color: isDone ? theme.textMuted : theme.text }, isDone && styles.titleDone]}>
            {task.title}
          </Text>
          {task.description && (
            <Text style={[styles.description, { color: theme.textSecondary }]} numberOfLines={2}>
              {task.description}
            </Text>
          )}

          <View style={styles.metaRow}>
            <View style={styles.assignedBadge}>
              <Feather name="user" size={11} color={theme.textMuted} />
              <Text style={[styles.assignedText, { color: theme.textSecondary }]}>{task.assignedBy}</Text>
            </View>

            <View style={styles.dueBadge}>
              <Feather name="calendar" size={11} color={theme.textMuted} />
              <Text style={[styles.dueText, { color: theme.textSecondary }]}>{task.dueDate}</Text>
            </View>
          </View>
        </View>

        <View style={styles.badgesCol}>
          <View style={[styles.pill, { backgroundColor: priorityStyle.bg }]}>
            <Text style={[styles.pillText, { color: priorityStyle.text }]}>
              {task.priority}
            </Text>
          </View>
          <View style={[styles.pill, { backgroundColor: statusStyle.bg }]}>
            <Text style={[styles.pillText, { color: statusStyle.text }]}>
              {statusStyle.label}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#f1f5f9',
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
      web: {
        boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
      },
    }),
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#cbd5e1',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  checkboxDone: {
    backgroundColor: '#16a34a',
    borderColor: '#16a34a',
  },
  content: {
    flex: 1,
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0f172a',
    lineHeight: 18,
  },
  titleDone: {
    textDecorationLine: 'line-through',
    color: Brand.slateLight,
  },
  description: {
    fontSize: 12,
    color: Brand.slate,
    marginTop: 4,
    lineHeight: 16,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 8,
  },
  assignedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  assignedText: {
    fontSize: 11,
    color: Brand.slate,
    fontWeight: '600',
  },
  dueBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dueText: {
    fontSize: 11,
    color: Brand.slate,
    fontWeight: '600',
  },
  badgesCol: {
    alignItems: 'flex-end',
    gap: 4,
  },
  pill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  pillText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
});
