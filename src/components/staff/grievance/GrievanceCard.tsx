// Breadcrumb: bas_mobile/src/components/staff/grievance/GrievanceCard.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { Grievance, grievanceService } from './grievanceService';

export interface GrievanceCardProps {
  grievance: Grievance;
  onPress: () => void;
}

export const GrievanceCard: React.FC<GrievanceCardProps> = ({
  grievance,
  onPress,
}) => {
  const { isDark } = useTheme();

  const statusTheme = grievanceService.getStatusTheme(grievance.status);
  const priorityTheme = grievanceService.getPriorityTheme(grievance.priority);
  const categoryTheme = grievanceService.getCategoryTheme(grievance.category);
  const relativeDate = grievanceService.getRelativeTime(grievance.createdAt);

  const referenceId =
    grievance.referenceId || `#TK-${String(grievance.id).slice(-5).toUpperCase()}`;
  const commentsCount =
    grievance.commentsCount ?? (grievance.comments ? grievance.comments.length : 0);
  const hasAttachments = Boolean(
    grievance.attachments && grievance.attachments.length > 0
  );

  return (
    <TouchableOpacity
      style={[
        styles.card,
        {
          backgroundColor: isDark ? '#141414' : '#ffffff',
          borderColor: isDark ? '#262626' : '#e2e8f0',
        },
      ]}
      onPress={onPress}
      activeOpacity={0.78}
    >
      {/* Top Meta Row: Reference ID + Priority + Status */}
      <View style={styles.topRow}>
        <View style={styles.refBox}>
          <Feather name="shield" size={11} color={Brand.orange} style={{ marginRight: 4 }} />
          <Text style={styles.refText}>{referenceId}</Text>
        </View>

        <View style={styles.badgesRight}>
          {grievance.priority && (
            <View
              style={[
                styles.badge,
                {
                  backgroundColor: priorityTheme.bg,
                  borderColor: priorityTheme.border,
                },
              ]}
            >
              <Text style={[styles.badgeText, { color: priorityTheme.color }]}>
                {priorityTheme.label}
              </Text>
            </View>
          )}

          <View
            style={[
              styles.badge,
              {
                backgroundColor: statusTheme.bg,
                borderColor: statusTheme.border,
              },
            ]}
          >
            <Feather
              name={statusTheme.icon as any}
              size={10}
              color={statusTheme.color}
              style={{ marginRight: 3 }}
            />
            <Text style={[styles.badgeText, { color: statusTheme.color }]}>
              {statusTheme.label}
            </Text>
          </View>
        </View>
      </View>

      {/* Title */}
      <Text
        style={[
          styles.titleText,
          { color: isDark ? '#ffffff' : '#0f172a' },
        ]}
        numberOfLines={1}
      >
        {grievance.title}
      </Text>

      {/* Description Snippet */}
      {grievance.cleanDescription ? (
        <Text
          style={[
            styles.descSnippet,
            { color: isDark ? '#a3a3a3' : '#64748b' },
          ]}
          numberOfLines={1}
        >
          {grievance.cleanDescription}
        </Text>
      ) : null}

      {/* Bottom Meta Row: Category + Indicators + Date */}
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
        {/* Category Pill */}
        <View
          style={[
            styles.categoryPill,
            {
              backgroundColor: isDark
                ? 'rgba(255, 255, 255, 0.05)'
                : '#f1f5f9',
              borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
            },
          ]}
        >
          <Feather
            name={categoryTheme.icon as any}
            size={11}
            color={categoryTheme.color}
            style={{ marginRight: 5 }}
          />
          <Text
            style={[
              styles.categoryPillText,
              { color: isDark ? '#d4d4d4' : '#475569' },
            ]}
          >
            {categoryTheme.label}
          </Text>
        </View>

        {/* Indicators */}
        <View style={styles.indicatorsRight}>
          {hasAttachments && (
            <Feather
              name="paperclip"
              size={12}
              color={isDark ? '#737373' : '#94a3b8'}
              style={{ marginRight: 6 }}
            />
          )}

          {commentsCount > 0 && (
            <View style={styles.msgIndicator}>
              <Feather
                name="message-square"
                size={11}
                color={isDark ? '#737373' : '#94a3b8'}
              />
              <Text
                style={[
                  styles.msgCountText,
                  { color: isDark ? '#737373' : '#94a3b8' },
                ]}
              >
                {commentsCount}
              </Text>
            </View>
          )}

          <Text
            style={[
              styles.dateText,
              { color: isDark ? '#737373' : '#94a3b8' },
            ]}
          >
            {relativeDate}
          </Text>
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
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 1,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  refBox: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  refText: {
    fontSize: 12,
    fontWeight: '800',
    color: Brand.orange,
  },
  badgesRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 7,
    borderWidth: 1,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  titleText: {
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: -0.2,
    marginBottom: 4,
  },
  descSnippet: {
    fontSize: 12,
    lineHeight: 16,
    marginBottom: 10,
  },
  bottomMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
  },
  categoryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  categoryPillText: {
    fontSize: 11,
    fontWeight: '600',
  },
  indicatorsRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  msgIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  msgCountText: {
    fontSize: 11,
    fontWeight: '600',
  },
  dateText: {
    fontSize: 11,
    fontWeight: '500',
  },
});

