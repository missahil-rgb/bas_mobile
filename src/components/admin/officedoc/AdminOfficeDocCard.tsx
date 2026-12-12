// Breadcrumb: bas_mobile/src/components/admin/officedoc/AdminOfficeDocCard.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { hapticFeedback } from '../../../utils/haptics';
import {
  OfficeDoc,
  getOfficeDocFlowTheme,
  getOfficeDocRelativeTime,
} from './adminOfficeDocService';

export interface AdminOfficeDocCardProps {
  doc: OfficeDoc;
  canEdit?: boolean;
  canDelete?: boolean;
  onPress: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
}

export const AdminOfficeDocCard: React.FC<AdminOfficeDocCardProps> = ({
  doc,
  canEdit = true,
  canDelete = true,
  onPress,
  onEdit,
  onDelete,
}) => {
  const { isDark } = useTheme();
  const flowTheme = getOfficeDocFlowTheme(doc.flow as string);
  const relativeTime = getOfficeDocRelativeTime(doc.createdAt);
  const isInward = (doc.flow || '').toUpperCase() === 'INWARD';

  const assignedStaff = doc.staff;
  const staffFullName = assignedStaff
    ? `${assignedStaff.firstName || ''} ${assignedStaff.lastName || ''}`.trim()
    : null;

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
      {/* Top Header: Flow Icon + Document Info (Clicking opens details) + Flow Badge matching Users/Department */}
      <View style={styles.topRow}>
        <TouchableOpacity
          style={styles.headerLeftTouchable}
          onPress={() => {
            hapticFeedback.selection();
            onPress();
          }}
          activeOpacity={0.7}
        >
          {/* Flow Icon Box 42x42 matching Department & User icon boxes */}
          <View
            style={[
              styles.iconBox,
              {
                backgroundColor: isDark
                  ? flowTheme.bgColorDark
                  : flowTheme.bgColorLight,
                borderColor: isDark
                  ? flowTheme.borderColorDark
                  : flowTheme.borderColorLight,
              },
            ]}
          >
            <Feather
              name={flowTheme.icon}
              size={18}
              color={flowTheme.color}
            />
          </View>

          <View style={styles.docInfoCol}>
            <View style={styles.nameRow}>
              <Text
                style={[
                  styles.fullName,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
                numberOfLines={1}
              >
                {doc.title}
              </Text>
              <Feather
                name="chevron-right"
                size={14}
                color={isDark ? '#6b7280' : '#94a3b8'}
                style={{ marginLeft: 3, marginTop: 2 }}
              />
            </View>

            {/* Counterparty Row */}
            <Text
              style={[
                styles.partyText,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
              numberOfLines={1}
            >
              {isInward ? 'From: ' : 'To: '}
              <Text style={{ fontWeight: '600', color: isDark ? '#e2e8f0' : '#334155' }}>
                {doc.otherParty || 'Unspecified'}
              </Text>
            </Text>

            {/* Staff / Location Subtext */}
            <Text
              style={[
                styles.metaSubtext,
                { color: isDark ? '#d4d4d4' : '#475569' },
              ]}
              numberOfLines={1}
            >
              {staffFullName ? `${staffFullName}` : 'Unassigned'}
              {doc.location ? ` • ${doc.location}` : ''}
            </Text>
          </View>
        </TouchableOpacity>

        {/* Badges on Right */}
        <View style={styles.badgesCol}>
          <View
            style={[
              styles.flowBadge,
              {
                backgroundColor: isDark
                  ? flowTheme.bgColorDark
                  : flowTheme.bgColorLight,
                borderColor: isDark
                  ? flowTheme.borderColorDark
                  : flowTheme.borderColorLight,
              },
            ]}
          >
            <Feather
              name={flowTheme.icon}
              size={10}
              color={flowTheme.color}
              style={{ marginRight: 3 }}
            />
            <Text style={[styles.flowBadgeText, { color: flowTheme.color }]}>
              {isInward ? 'In' : 'Out'}
            </Text>
          </View>

          {doc.isConfidential && (
            <View
              style={[
                styles.confidentialBadge,
                {
                  backgroundColor: isDark
                    ? 'rgba(239, 68, 68, 0.12)'
                    : '#fef2f2',
                  borderColor: isDark
                    ? 'rgba(239, 68, 68, 0.3)'
                    : '#fecaca',
                },
              ]}
            >
              <Feather
                name="lock"
                size={9}
                color="#ef4444"
                style={{ marginRight: 2 }}
              />
              <Text style={styles.confidentialText}>Confidential</Text>
            </View>
          )}
        </View>
      </View>

      {/* Pill Tags Row (Clickable to open details as well) */}
      <TouchableOpacity
        style={styles.tagsRow}
        onPress={() => {
          hapticFeedback.selection();
          onPress();
        }}
        activeOpacity={0.8}
      >
        <View
          style={[
            styles.tagPill,
            {
              backgroundColor: isDark ? '#1f1f1f' : '#f8fafc',
              borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
            },
          ]}
        >
          <Feather
            name="clock"
            size={10.5}
            color={isDark ? '#8c8c8c' : '#64748b'}
            style={{ marginRight: 4 }}
          />
          <Text
            style={[
              styles.tagPillText,
              { color: isDark ? '#a3a3a3' : '#64748b' },
            ]}
          >
            {relativeTime}
          </Text>
        </View>

        {doc.location ? (
          <View
            style={[
              styles.tagPill,
              {
                backgroundColor: isDark ? '#1f1f1f' : '#f8fafc',
                borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
              },
            ]}
          >
            <Feather
              name="map-pin"
              size={10.5}
              color={isDark ? '#8c8c8c' : '#64748b'}
              style={{ marginRight: 4 }}
            />
            <Text
              style={[
                styles.tagPillText,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
              numberOfLines={1}
            >
              {doc.location}
            </Text>
          </View>
        ) : null}

        {assignedStaff?.department?.name ? (
          <View
            style={[
              styles.tagPill,
              {
                backgroundColor: isDark
                  ? primaryAlpha(0.10)
                  : Brand.orangeBg,
                borderColor: isDark
                  ? primaryAlpha(0.25)
                  : '#fed7aa',
              },
            ]}
          >
            <Feather
              name="briefcase"
              size={10.5}
              color={Brand.orange}
              style={{ marginRight: 4 }}
            />
            <Text style={[styles.tagPillText, { color: Brand.orange }]}>
              {assignedStaff.department.name}
            </Text>
          </View>
        ) : null}
      </TouchableOpacity>

      {/* Bottom Action Buttons Row: Edit and Delete only (matching AdminUserCard) */}
      <View
        style={[
          styles.actionRow,
          {
            borderTopColor: isDark ? '#1f1f1f' : '#f1f5f9',
          },
        ]}
      >
        {canEdit && onEdit && (
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => {
              hapticFeedback.selection();
              onEdit();
            }}
            activeOpacity={0.7}
          >
            <Feather name="edit-2" size={13} color={Brand.orange} />
            <Text style={[styles.actionBtnText, { color: Brand.orange }]}>
              Edit
            </Text>
          </TouchableOpacity>
        )}

        {canEdit && onEdit && canDelete && onDelete && (
          <View
            style={[
              styles.actionDivider,
              { backgroundColor: isDark ? '#262626' : '#e2e8f0' },
            ]}
          />
        )}

        {canDelete && onDelete && (
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => {
              hapticFeedback.selection();
              onDelete();
            }}
            activeOpacity={0.7}
          >
            <Feather name="trash-2" size={13} color="#ef4444" />
            <Text style={[styles.actionBtnText, { color: '#ef4444' }]}>
              Delete
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  headerLeftTouchable: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginRight: 8,
  },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  docInfoCol: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  fullName: {
    fontSize: 15,
    fontWeight: '700',
    flex: 1,
    marginRight: 4,
  },
  partyText: {
    fontSize: 12,
    marginTop: 2,
  },
  metaSubtext: {
    fontSize: 11.5,
    fontWeight: '500',
    marginTop: 3,
  },
  badgesCol: {
    alignItems: 'flex-end',
    gap: 4,
  },
  flowBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 6,
    borderWidth: 1,
  },
  flowBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  confidentialBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
    borderWidth: 1,
  },
  confidentialText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#ef4444',
    textTransform: 'uppercase',
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  tagPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
  },
  tagPillText: {
    fontSize: 11,
    fontWeight: '500',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    borderTopWidth: 1,
    paddingTop: 10,
    marginTop: 2,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 4,
  },
  actionBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  actionDivider: {
    width: 1,
    height: 16,
  },
});
