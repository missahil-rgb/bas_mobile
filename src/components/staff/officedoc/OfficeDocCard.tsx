// Breadcrumb: bas_mobile/src/components/staff/officedoc/OfficeDocCard.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { OfficeDoc } from './officeDocService';
import { FLOW_CONFIG } from './officeDocConstants';

interface OfficeDocCardProps {
  item: OfficeDoc;
  onPress: (item: OfficeDoc) => void;
  onEdit?: (item: OfficeDoc) => void;
  onDelete?: (item: OfficeDoc) => void;
  canEdit?: boolean;
  canDelete?: boolean;
}

export const OfficeDocCard: React.FC<OfficeDocCardProps> = ({
  item,
  onPress,
  onEdit,
  onDelete,
  canEdit = false,
  canDelete = false,
}) => {
  const { theme, isDark } = useTheme();

  const flowConfig = FLOW_CONFIG[item.flow] || FLOW_CONFIG.INWARD;

  const formatDate = (isoStr?: string) => {
    if (!isoStr) return 'N/A';
    try {
      const d = new Date(isoStr);
      return d.toLocaleDateString('en-US', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return isoStr;
    }
  };

  const assignedStaffName = item.staff
    ? `${item.staff.firstName || ''} ${item.staff.lastName || ''}`.trim()
    : null;

  return (
    <TouchableOpacity
      style={[
        styles.card,
        {
          backgroundColor: isDark ? '#141414' : '#ffffff',
          borderColor: isDark ? '#262626' : '#e2e8f0',
        },
      ]}
      onPress={() => onPress(item)}
      activeOpacity={0.75}
    >
      {/* Top Row: Flow Badge & Confidential Flag & Date */}
      <View style={styles.topRow}>
        <View style={styles.tagsGroup}>
          {/* Flow Pill */}
          <View
            style={[
              styles.flowBadge,
              {
                backgroundColor: isDark
                  ? flowConfig.bgColorDark
                  : flowConfig.bgColorLight,
                borderColor: isDark
                  ? flowConfig.borderColorDark
                  : flowConfig.borderColorLight,
              },
            ]}
          >
            <Feather
              name={flowConfig.icon}
              size={12}
              color={flowConfig.color}
            />
            <Text style={[styles.flowBadgeText, { color: flowConfig.color }]}>
              {flowConfig.label.toUpperCase()}
            </Text>
          </View>

          {/* Confidential Pill */}
          {item.isConfidential && (
            <View
              style={[
                styles.confidentialBadge,
                {
                  backgroundColor: isDark
                    ? 'rgba(239, 68, 68, 0.16)'
                    : '#fef2f2',
                  borderColor: isDark
                    ? 'rgba(239, 68, 68, 0.3)'
                    : '#fecaca',
                },
              ]}
            >
              <Feather name="lock" size={10} color="#ef4444" />
              <Text style={styles.confidentialText}>Confidential</Text>
            </View>
          )}
        </View>

        {/* Date Timestamp */}
        <Text style={[styles.dateText, { color: theme.textMuted }]}>
          {formatDate(item.createdAt)}
        </Text>
      </View>

      {/* Document Title */}
      <Text
        style={[styles.titleText, { color: theme.text }]}
        numberOfLines={2}
      >
        {item.title}
      </Text>

      {/* Meta Attributes Row: Party & Location */}
      <View style={styles.metaRow}>
        {/* Other Party (Sender / Receiver) */}
        <View style={styles.metaItem}>
          <Feather name="user" size={12} color={theme.textMuted} />
          <Text
            style={[styles.metaText, { color: theme.textSecondary }]}
            numberOfLines={1}
          >
            <Text style={{ color: theme.textMuted }}>
              {item.flow === 'INWARD' ? 'From: ' : 'To: '}
            </Text>
            {item.otherParty}
          </Text>
        </View>

        {/* Location (if specified) */}
        {Boolean(item.location) && (
          <View style={styles.metaItem}>
            <Feather name="map-pin" size={12} color={Brand.orange} />
            <Text
              style={[styles.metaText, { color: theme.textSecondary }]}
              numberOfLines={1}
            >
              {item.location}
            </Text>
          </View>
        )}
      </View>

      {/* Bottom Footer: Assigned Staff & Action Buttons */}
      <View
        style={[
          styles.footerRow,
          { borderTopColor: isDark ? '#1f1f1f' : '#f1f5f9' },
        ]}
      >
        {/* Assigned Staff or Unassigned Indicator */}
        <View style={styles.staffWrap}>
          {assignedStaffName ? (
            <View style={styles.assignedBadge}>
              <Feather name="user-check" size={11} color="#6366f1" />
              <Text
                style={[styles.staffText, { color: isDark ? '#a5b4fc' : '#4f46e5' }]}
                numberOfLines={1}
              >
                {assignedStaffName}
                {item.staff?.department?.name
                  ? ` (${item.staff.department.name})`
                  : ''}
              </Text>
            </View>
          ) : (
            <Text style={[styles.unassignedText, { color: theme.textMuted }]}>
              General / Unassigned
            </Text>
          )}
        </View>

        {/* Action Buttons */}
        <View style={styles.actionsWrap}>
          {canEdit && onEdit && (
            <TouchableOpacity
              style={[
                styles.actionBtn,
                { backgroundColor: isDark ? '#1f1f1f' : '#f1f5f9' },
              ]}
              onPress={() => onEdit(item)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather name="edit-2" size={12} color={theme.textSecondary} />
            </TouchableOpacity>
          )}

          {canDelete && onDelete && (
            <TouchableOpacity
              style={[
                styles.actionBtn,
                { backgroundColor: isDark ? '#2a1515' : '#fef2f2' },
              ]}
              onPress={() => onDelete(item)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather name="trash-2" size={12} color="#ef4444" />
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={[
              styles.actionBtn,
              { backgroundColor: isDark ? '#1f1f1f' : '#f1f5f9' },
            ]}
            onPress={() => onPress(item)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Feather name="chevron-right" size={14} color={theme.textMuted} />
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    marginBottom: 10,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 6,
      },
      android: {
        elevation: 1.5,
      },
    }),
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  tagsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  flowBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
  },
  flowBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  confidentialBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
  },
  confidentialText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#ef4444',
  },
  dateText: {
    fontSize: 11,
    fontWeight: '600',
  },
  titleText: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: -0.2,
    lineHeight: 20,
    marginBottom: 8,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 10,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  metaText: {
    fontSize: 12,
    fontWeight: '600',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
  },
  staffWrap: {
    flex: 1,
    marginRight: 8,
  },
  assignedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  staffText: {
    fontSize: 11,
    fontWeight: '700',
  },
  unassignedText: {
    fontSize: 11,
    fontWeight: '500',
    fontStyle: 'italic',
  },
  actionsWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  actionBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

