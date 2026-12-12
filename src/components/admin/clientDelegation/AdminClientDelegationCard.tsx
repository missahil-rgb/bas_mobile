// Breadcrumb: bas_mobile/src/components/admin/clientDelegation/AdminClientDelegationCard.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { ConsumerDelegation } from '../../../services/consumerDelegationService';
import { hapticFeedback } from '../../../utils/haptics';
import {
  formatDateShort,
  getAssignorDisplayName,
  getClientDisplayName,
  getClientTaskStatusTheme,
  getPriorityColor,
  isClientTaskOverdue,
} from './adminClientDelegationHelpers';

interface AdminClientDelegationCardProps {
  task: ConsumerDelegation;
  onPress: (task: ConsumerDelegation) => void;
  onVerify: (task: ConsumerDelegation) => void;
  onDelete?: (taskId: string) => void;
  canVerify?: boolean;
}

export const AdminClientDelegationCard: React.FC<
  AdminClientDelegationCardProps
> = ({ task, onPress, onVerify, onDelete, canVerify = true }) => {
  const { isDark } = useTheme();
  const overdue = isClientTaskOverdue(task);
  const statusTheme = getClientTaskStatusTheme(task.status, overdue, isDark);
  const prioColor = getPriorityColor(task.priority);

  const clientName = getClientDisplayName(task.assignee);
  const assignorName = getAssignorDisplayName(task.assignor);
  const initial = (task.title || 'C').charAt(0).toUpperCase();
  const isSubmitted = String(task.status || '').toUpperCase() === 'SUBMITTED';
  const hasUploadedFile = Boolean(task.customData?.uploadedFile?.path);

  const confirmDelete = () => {
    if (!onDelete) return;
    hapticFeedback.medium();
    Alert.alert(
      'Delete Client Task',
      `Are you sure you want to permanently delete "${task.title}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => onDelete(task.id),
        },
      ]
    );
  };

  return (
    <TouchableOpacity
      style={[
        styles.card,
        {
          backgroundColor: isDark ? '#141414' : '#ffffff',
          borderColor:
            isSubmitted && canVerify
              ? '#7c3aed'
              : overdue
                ? isDark
                  ? 'rgba(239,68,68,0.45)'
                  : '#fca5a5'
                : isDark
                  ? '#262626'
                  : '#e2e8f0',
        },
      ]}
      onPress={() => {
        hapticFeedback.selection();
        onPress(task);
      }}
      activeOpacity={0.78}
    >
      {/* Top Row: Initial Avatar + Title + Status Badge */}
      <View style={styles.topRow}>
        <View style={styles.leftTitleGroup}>
          <View
            style={[
              styles.avatarBox,
              {
                backgroundColor: isDark
                  ? primaryAlpha(0.14)
                  : Brand.orangeBg,
              },
            ]}
          >
            <Text style={styles.avatarText}>{initial}</Text>
          </View>

          <View style={styles.titleMeta}>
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
              <Text
                style={[
                  styles.sepDot,
                  { color: isDark ? '#525252' : '#cbd5e1' },
                ]}
              >
                •
              </Text>
              <Text
                style={[
                  styles.clientInline,
                  { color: isDark ? '#a3a3a3' : '#475569' },
                ]}
                numberOfLines={1}
              >
                {clientName}
              </Text>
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
            name={statusTheme.icon as any}
            size={10.5}
            color={statusTheme.color}
          />
          <Text style={[styles.statusBadgeText, { color: statusTheme.color }]}>
            {statusTheme.label}
          </Text>
        </View>
      </View>

      {/* Description snippet */}
      {task.description ? (
        <Text
          style={[
            styles.description,
            { color: isDark ? '#a3a3a3' : '#64748b' },
          ]}
          numberOfLines={2}
        >
          {task.description}
        </Text>
      ) : null}

      {/* Metadata Pills Row (Client, Template Sheet, File Indicator) */}
      <View style={styles.chipsRow}>
        <View
          style={[
            styles.metaChip,
            { backgroundColor: isDark ? '#1c1c1c' : '#f8fafc' },
          ]}
        >
          <Feather name="briefcase" size={11.5} color={Brand.orange} />
          <Text
            style={[
              styles.metaChipText,
              { color: isDark ? '#e5e5e5' : '#334155' },
            ]}
            numberOfLines={1}
          >
            {clientName}
          </Text>
        </View>

        {task.sheet?.name ? (
          <View
            style={[
              styles.metaChip,
              {
                backgroundColor: isDark
                  ? 'rgba(59,130,246,0.14)'
                  : '#eff6ff',
              },
            ]}
          >
            <Feather name="layers" size={11.5} color="#3b82f6" />
            <Text style={[styles.metaChipText, { color: '#3b82f6' }]} numberOfLines={1}>
              {task.sheet.name}
            </Text>
          </View>
        ) : null}

        {hasUploadedFile ? (
          <View
            style={[
              styles.metaChip,
              {
                backgroundColor: isDark
                  ? 'rgba(16,185,129,0.14)'
                  : '#ecfdf5',
              },
            ]}
          >
            <Feather name="paperclip" size={11.5} color="#10b981" />
            <Text style={[styles.metaChipText, { color: '#10b981' }]}>
              Attachment
            </Text>
          </View>
        ) : null}
      </View>

      {/* Footer Row: Due Date + Assignor + Action Buttons */}
      <View
        style={[
          styles.footerRow,
          {
            borderTopColor: isDark
              ? 'rgba(255,255,255,0.07)'
              : 'rgba(0,0,0,0.05)',
          },
        ]}
      >
        <View style={styles.dueGroup}>
          <Feather
            name="calendar"
            size={12}
            color={overdue ? '#ef4444' : isDark ? '#737373' : '#94a3b8'}
          />
          <Text
            style={[
              styles.dueText,
              {
                color: overdue
                  ? '#ef4444'
                  : isDark
                    ? '#a3a3a3'
                    : '#64748b',
                fontWeight: overdue ? '700' : '500',
              },
            ]}
          >
            {overdue ? `Overdue (${formatDateShort(task.dueDate)})` : `Due ${formatDateShort(task.dueDate)}`}
          </Text>
          <Text
            style={[styles.sepDot, { color: isDark ? '#525252' : '#cbd5e1' }]}
          >
            •
          </Text>
          <Text
            style={[
              styles.assignorText,
              { color: isDark ? '#737373' : '#94a3b8' },
            ]}
            numberOfLines={1}
          >
            By {assignorName}
          </Text>
        </View>

        <View style={styles.actionGroup}>
          {isSubmitted && canVerify ? (
            <TouchableOpacity
              style={styles.verifyBtn}
              onPress={() => {
                hapticFeedback.selection();
                onVerify(task);
              }}
              activeOpacity={0.8}
            >
              <Feather name="check-square" size={12} color="#ffffff" />
              <Text style={styles.verifyBtnText}>Verify</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[
                styles.detailsBtn,
                {
                  borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                },
              ]}
              onPress={() => {
                hapticFeedback.selection();
                onPress(task);
              }}
              activeOpacity={0.75}
            >
              <Text
                style={[
                  styles.detailsBtnText,
                  { color: isDark ? '#d4d4d4' : '#475569' },
                ]}
              >
                Details
              </Text>
              <Feather
                name="chevron-right"
                size={12}
                color={isDark ? '#737373' : '#94a3b8'}
              />
            </TouchableOpacity>
          )}

          {onDelete ? (
            <TouchableOpacity
              style={[
                styles.deleteBtn,
                { backgroundColor: isDark ? '#1c1c1c' : '#fef2f2' },
              ]}
              onPress={confirmDelete}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              activeOpacity={0.7}
            >
              <Feather name="trash-2" size={13.5} color="#ef4444" />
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
    marginBottom: 12,
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  leftTitleGroup: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minWidth: 0,
  },
  avatarBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  avatarText: {
    fontSize: 15,
    fontWeight: '800',
    color: Brand.orange,
  },
  titleMeta: {
    flex: 1,
    minWidth: 0,
  },
  titleText: {
    fontSize: 14.5,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  subRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 3,
  },
  prioDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  prioText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  sepDot: {
    fontSize: 10,
  },
  clientInline: {
    fontSize: 11.5,
    fontWeight: '600',
    flexShrink: 1,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    flexShrink: 0,
  },
  statusBadgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  description: {
    fontSize: 12.5,
    lineHeight: 17.5,
    marginTop: 10,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 10,
  },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    maxWidth: '75%',
  },
  metaChipText: {
    fontSize: 11,
    fontWeight: '600',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    gap: 8,
  },
  dueGroup: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minWidth: 0,
  },
  dueText: {
    fontSize: 11,
  },
  assignorText: {
    fontSize: 11,
    fontWeight: '500',
    flexShrink: 1,
  },
  actionGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 0,
  },
  verifyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Brand.orange,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 8,
  },
  verifyBtnText: {
    color: '#ffffff',
    fontSize: 11.5,
    fontWeight: '800',
  },
  detailsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
  },
  detailsBtnText: {
    fontSize: 11,
    fontWeight: '700',
  },
  deleteBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
