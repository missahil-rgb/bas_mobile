// Breadcrumb: bas_mobile/src/components/admin/checklist/AdminChecklistCard.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import {
  ChecklistMaster,
  ChecklistTaskInstance,
  formatDisplayDate,
  formatPolicyLabel,
  getEmployeeFullName,
  getWeekdayName,
} from './adminChecklistService';
import { hapticFeedback } from '../../../utils/haptics';

interface AdminChecklistMasterCardProps {
  master: ChecklistMaster;
  groupName: string;
  bulkMode: boolean;
  isSelected: boolean;
  onToggleSelect: (id: string) => void;
  onPress: () => void;
  onEdit: () => void;
  onDelete: () => void;
  canEdit: boolean;
  canDelete: boolean;
}

const getFreqTheme = (freq: string, isDark: boolean) => {
  switch (String(freq).toUpperCase()) {
    case 'DAILY':
      return {
        bg: isDark ? 'rgba(59, 130, 246, 0.14)' : '#eff6ff',
        border: isDark ? 'rgba(59, 130, 246, 0.35)' : '#bfdbfe',
        color: isDark ? '#60a5fa' : '#2563eb',
        icon: 'sun' as const,
      };
    case 'WEEKLY':
      return {
        bg: isDark ? 'rgba(139, 92, 246, 0.14)' : '#f5f3ff',
        border: isDark ? 'rgba(139, 92, 246, 0.35)' : '#ddd6fe',
        color: isDark ? '#a78bfa' : '#7c3aed',
        icon: 'calendar' as const,
      };
    case 'MONTHLY':
      return {
        bg: isDark ? 'rgba(249, 115, 22, 0.14)' : '#fff7ed',
        border: isDark ? 'rgba(249, 115, 22, 0.35)' : '#fed7aa',
        color: Brand.orange,
        icon: 'repeat' as const,
      };
    default:
      return {
        bg: isDark ? '#262626' : '#f1f5f9',
        border: isDark ? '#333333' : '#e2e8f0',
        color: isDark ? '#cbd5e1' : '#475569',
        icon: 'check-square' as const,
      };
  }
};

export const AdminChecklistMasterCard: React.FC<AdminChecklistMasterCardProps> = ({
  master,
  groupName,
  bulkMode,
  isSelected,
  onToggleSelect,
  onPress,
  onEdit,
  onDelete,
  canEdit,
  canDelete,
}) => {
  const { isDark } = useTheme();
  const freqTheme = getFreqTheme(master.frequency, isDark);
  const ownerName = getEmployeeFullName(master.primaryEmp);
  const initial = master.taskName?.charAt(0).toUpperCase() || 'C';

  const scheduleSummary =
    master.frequency === 'WEEKLY'
      ? `Every ${master.interval}w (${getWeekdayName(master.weekDay).slice(0, 3)})`
      : master.frequency === 'MONTHLY'
        ? `Every ${master.interval}m (Day ${master.monthDay || 1})`
        : `Every ${master.interval} day${master.interval === 1 ? '' : 's'}`;

  return (
    <TouchableOpacity
      style={[
        styles.card,
        {
          backgroundColor: isDark ? '#141414' : '#ffffff',
          borderColor: isSelected
            ? Brand.orange
            : isDark
              ? '#262626'
              : '#e2e8f0',
        },
      ]}
      onPress={() => {
        hapticFeedback.selection();
        if (bulkMode) {
          onToggleSelect(master.id);
        } else {
          onPress();
        }
      }}
      activeOpacity={0.78}
    >
      {/* Top Row matching AdminGstCard / AdminReferralCard */}
      <View style={styles.topRow}>
        <View style={styles.nameSection}>
          {bulkMode ? (
            <View
              style={[
                styles.avatarBox,
                {
                  backgroundColor: isSelected
                    ? Brand.orange
                    : isDark
                      ? '#262626'
                      : '#f1f5f9',
                },
              ]}
            >
              <Feather
                name={isSelected ? 'check' : 'square'}
                size={16}
                color={isSelected ? '#ffffff' : '#94a3b8'}
              />
            </View>
          ) : (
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
          )}

          <View style={styles.nameWrapper}>
            <Text
              style={[
                styles.titleText,
                { color: isDark ? '#ffffff' : '#0f172a' },
              ]}
              numberOfLines={1}
            >
              {master.taskName}
            </Text>

            <View style={styles.subRow}>
              <Feather
                name="user"
                size={10}
                color={isDark ? '#737373' : '#94a3b8'}
              />
              <Text
                style={[
                  styles.subText,
                  { color: isDark ? '#737373' : '#94a3b8' },
                ]}
                numberOfLines={1}
              >
                {[ownerName, groupName].filter(Boolean).join(' • ')}
              </Text>
            </View>
          </View>
        </View>

        <View
          style={[
            styles.statusBadge,
            {
              backgroundColor: freqTheme.bg,
              borderColor: freqTheme.border,
            },
          ]}
        >
          <Feather
            name={freqTheme.icon}
            size={10}
            color={freqTheme.color}
            style={{ marginRight: 3 }}
          />
          <Text style={[styles.statusText, { color: freqTheme.color }]}>
            {master.frequency}
          </Text>
        </View>
      </View>

      {/* Highlight Pill Row matching AdminGstCard gstHighlightRow */}
      <View
        style={[
          styles.highlightRow,
          {
            backgroundColor: isDark ? '#1c1917' : '#f8fafc',
            borderColor: isDark ? '#292524' : '#e2e8f0',
          },
        ]}
      >
        <Feather name="clock" size={11} color={Brand.orange} />
        <Text
          style={[
            styles.highlightText,
            { color: isDark ? '#a8a29e' : '#64748b' },
          ]}
          numberOfLines={1}
        >
          <Text
            style={{
              color: isDark ? '#f5f5f4' : '#0f172a',
              fontWeight: '800',
            }}
          >
            {master.plannedTime}
          </Text>
          {` (+${master.bufferMinutes}m) • ${scheduleSummary}`}
        </Text>

        <View style={styles.credPill}>
          <Feather
            name={master.requiresProof ? 'camera' : 'shield'}
            size={10}
            color={
              master.requiresProof || master.requiresApproval
                ? '#10b981'
                : '#94a3b8'
            }
          />
          <Text
            style={[
              styles.credPillText,
              {
                color:
                  master.requiresProof || master.requiresApproval
                    ? '#10b981'
                    : '#94a3b8',
              },
            ]}
          >
            {master.requiresProof
              ? 'Proof'
              : master.requiresApproval
                ? 'Approval'
                : `${master.dataFields?.length || 0} Fields`}
          </Text>
        </View>
      </View>

      {/* Policy / Description Snippet */}
      <Text
        style={[
          styles.snippetText,
          { color: isDark ? '#a3a3a3' : '#64748b' },
        ]}
        numberOfLines={1}
      >
        {master.description?.trim()
          ? master.description.trim()
          : `Holiday: ${formatPolicyLabel(master.holidayPolicy)} • Weekend: ${formatPolicyLabel(master.weekendPolicy)} • Wt ${master.weightage}`}
      </Text>

      {/* Bottom Meta Row matching AdminGstCard */}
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
              name="calendar"
              size={11}
              color={isDark ? '#737373' : '#94a3b8'}
            />
            <Text
              style={[
                styles.metaText,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
            >
              From {formatDisplayDate(master.validFrom)}
              {master.buddyEmp
                ? ` • Buddy: ${master.buddyEmp.firstName}`
                : ''}
            </Text>
          </View>
        </View>

        {!bulkMode ? (
          <View style={styles.actionButtonGroup}>
            {canEdit ? (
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

            {canDelete ? (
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
                  onDelete();
                }}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Feather name="trash-2" size={12} color="#ef4444" />
              </TouchableOpacity>
            ) : null}
          </View>
        ) : null}
      </View>
    </TouchableOpacity>
  );
};

interface AdminChecklistTaskRowCardProps {
  instance: ChecklistTaskInstance;
  onApprove: () => void;
  onCancel: () => void;
  onDelete: () => void;
  canApprove: boolean;
  canCancel: boolean;
  canDelete: boolean;
}

export const AdminChecklistTaskRowCard: React.FC<AdminChecklistTaskRowCardProps> = ({
  instance,
  onApprove,
  onCancel,
  onDelete,
  canApprove,
  canCancel,
  canDelete,
}) => {
  const { isDark } = useTheme();
  const st = String(instance.status || 'PENDING').toUpperCase();
  const ownerName = getEmployeeFullName(instance.assignedTo);
  const initial = (instance.master?.taskName || 'T').charAt(0).toUpperCase();

  const statusTheme =
    st === 'COMPLETED'
      ? {
          bg: isDark ? 'rgba(16, 185, 129, 0.14)' : '#ecfdf5',
          border: isDark ? 'rgba(16, 185, 129, 0.35)' : '#a7f3d0',
          color: '#10b981',
          icon: 'check-circle' as const,
        }
      : st === 'PENDING_REVIEW'
        ? {
            bg: isDark ? 'rgba(99, 102, 241, 0.14)' : '#eef2ff',
            border: isDark ? 'rgba(99, 102, 241, 0.35)' : '#c7d2fe',
            color: '#6366f1',
            icon: 'shield' as const,
          }
        : st === 'MISSED' || st === 'CANCELLED'
          ? {
              bg: isDark ? 'rgba(239, 68, 68, 0.14)' : '#fef2f2',
              border: isDark ? 'rgba(239, 68, 68, 0.35)' : '#fecaca',
              color: '#ef4444',
              icon: 'x-circle' as const,
            }
          : {
              bg: isDark ? 'rgba(249, 115, 22, 0.14)' : '#fff7ed',
              border: isDark ? 'rgba(249, 115, 22, 0.35)' : '#fed7aa',
              color: Brand.orange,
              icon: 'clock' as const,
            };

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
              {instance.master?.taskName || 'Checklist Task'}
            </Text>
            <View style={styles.subRow}>
              <Feather
                name="user"
                size={10}
                color={isDark ? '#737373' : '#94a3b8'}
              />
              <Text
                style={[
                  styles.subText,
                  { color: isDark ? '#737373' : '#94a3b8' },
                ]}
                numberOfLines={1}
              >
                {[ownerName, instance.master?.group?.name || '']
                  .filter(Boolean)
                  .join(' • ')}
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
            name={statusTheme.icon}
            size={10}
            color={statusTheme.color}
            style={{ marginRight: 3 }}
          />
          <Text style={[styles.statusText, { color: statusTheme.color }]}>
            {st.replace(/_/g, ' ')}
          </Text>
        </View>
      </View>

      <View
        style={[
          styles.highlightRow,
          {
            backgroundColor: isDark ? '#1c1917' : '#f8fafc',
            borderColor: isDark ? '#292524' : '#e2e8f0',
          },
        ]}
      >
        <Feather name="calendar" size={11} color={Brand.orange} />
        <Text
          style={[
            styles.highlightText,
            { color: isDark ? '#a8a29e' : '#64748b' },
          ]}
          numberOfLines={1}
        >
          {formatDisplayDate(instance.scheduledAt)} • Due{' '}
          {instance.master?.plannedTime || '—'}
        </Text>
        {typeof instance.score === 'number' ? (
          <Text style={[styles.credPillText, { color: '#10b981' }]}>
            Score {instance.score}
          </Text>
        ) : null}
      </View>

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
        <Text
          style={[
            styles.metaText,
            { color: isDark ? '#a3a3a3' : '#64748b', flex: 1 },
          ]}
          numberOfLines={1}
        >
          {instance.remarks?.trim() ||
            (instance.completedAt
              ? `Finished ${formatDisplayDate(instance.completedAt)}`
              : 'Awaiting completion')}
        </Text>

        <View style={styles.actionButtonGroup}>
          {canApprove && st === 'PENDING_REVIEW' ? (
            <TouchableOpacity
              style={[styles.iconBtn, { backgroundColor: '#10b981' }]}
              onPress={() => {
                hapticFeedback.selection();
                onApprove();
              }}
            >
              <Feather name="check" size={12} color="#ffffff" />
            </TouchableOpacity>
          ) : null}

          {canCancel && (st === 'PENDING' || st === 'PENDING_REVIEW') ? (
            <TouchableOpacity
              style={[
                styles.iconBtn,
                {
                  backgroundColor: isDark
                    ? 'rgba(245, 158, 11, 0.16)'
                    : '#fffbeb',
                },
              ]}
              onPress={() => {
                hapticFeedback.selection();
                onCancel();
              }}
            >
              <Feather name="slash" size={12} color="#d97706" />
            </TouchableOpacity>
          ) : null}

          {canDelete ? (
            <TouchableOpacity
              style={[
                styles.iconBtn,
                {
                  backgroundColor: isDark
                    ? 'rgba(239, 68, 68, 0.14)'
                    : '#fef2f2',
                },
              ]}
              onPress={() => {
                hapticFeedback.selection();
                onDelete();
              }}
            >
              <Feather name="trash-2" size={12} color="#ef4444" />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
    </View>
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
    gap: 4,
    marginTop: 2,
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
    fontWeight: '800',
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
