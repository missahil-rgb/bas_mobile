// Breadcrumb: bas_mobile/src/components/staff/followups/FollowupCard.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { CrmFollowup } from '../../../services/crmFollowupService';
import { Brand, primaryAlpha } from '@/constants/theme';

export interface FollowupCardProps {
  followup: CrmFollowup;
  onPress: (followup: CrmFollowup) => void;
  onComplete: (followup: CrmFollowup) => void;
  onResetPhase: (followup: CrmFollowup) => void;
  onLogExtraActivity: (followup: CrmFollowup) => void;
  onRequestProposal: (followup: CrmFollowup) => void;
  onCloseDeal?: (followup: CrmFollowup) => void;
  onCancel: (followup: CrmFollowup) => void;
}

export const FollowupCard: React.FC<FollowupCardProps> = ({
  followup,
  onPress,
  onComplete,
  onResetPhase,
  onLogExtraActivity,
  onRequestProposal,
  onCloseDeal,
  onCancel,
}) => {
  const { isDark } = useTheme();

  const isOpportunity = Boolean(followup.opportunityId);
  const isLead = Boolean(followup.leadId && !followup.opportunityId);

  // Overdue check
  const isNoDeadline =
    followup.dueAt &&
    new Date(followup.dueAt).getTime() > Date.now() + 180 * 24 * 60 * 60 * 1000;
  const isOverdue =
    !isNoDeadline &&
    followup.status === 'PENDING' &&
    new Date(followup.dueAt).getTime() < Date.now();

  // Format Dates
  const formatDateTime = (isoString?: string) => {
    if (!isoString) return '-';
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return isoString;
    const datePart = d.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    const timePart = d.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
    return `${datePart}, ${timePart}`;
  };

  // Stage display
  const stageName =
    followup.outcome ||
    followup.opportunity?.stage?.name ||
    (isLead ? 'Lead Phase' : 'General');
  const stageOrder = followup.opportunity?.stage?.order;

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
      onPress={() => onPress(followup)}
      activeOpacity={0.7}
    >
      {/* Top Meta Badges Row */}
      <View style={styles.topRow}>
        <View style={styles.leftTagsRow}>
          {/* Entity Type Badge */}
          <View
            style={[
              styles.tagBadge,
              {
                backgroundColor: isOpportunity
                  ? isDark
                    ? 'rgba(99, 102, 241, 0.15)'
                    : '#e0e7ff'
                  : isDark
                  ? primaryAlpha(0.15)
                  : Brand.orangeBorder,
                borderColor: isOpportunity
                  ? isDark
                    ? '#6366f1'
                    : '#818cf8'
                  : isDark
                  ? Brand.darkOrange
                  : Brand.lightOrange,
              },
            ]}
          >
            <Feather
              name={isOpportunity ? 'trending-up' : 'target'}
              size={10.5}
              color={isOpportunity ? '#6366f1' : Brand.darkOrange}
            />
            <Text
              style={[
                styles.tagBadgeText,
                { color: isOpportunity ? '#6366f1' : Brand.darkOrange },
              ]}
            >
              {isOpportunity ? 'Opportunity' : 'Lead'}
            </Text>
          </View>

          {/* Step / Stage Badge */}
          <View
            style={[
              styles.stageBadge,
              {
                backgroundColor: isDark ? '#1e1e1e' : '#f1f5f9',
                borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
              },
            ]}
          >
            {stageOrder ? (
              <Text
                style={[
                  styles.stageOrderText,
                  { color: isDark ? '#a5b4fc' : '#4f46e5' },
                ]}
              >
                Step {stageOrder} •{' '}
              </Text>
            ) : null}
            <Text
              style={[
                styles.stageBadgeText,
                { color: isDark ? '#d4d4d4' : '#475569' },
              ]}
              numberOfLines={1}
            >
              {stageName}
            </Text>
          </View>
        </View>

        {/* Status Pill */}
        <View
          style={[
            styles.statusPill,
            {
              backgroundColor:
                followup.status === 'COMPLETED'
                  ? isDark
                    ? 'rgba(16, 185, 129, 0.15)'
                    : '#dcfce7'
                  : followup.status === 'CANCELLED'
                  ? isDark
                    ? 'rgba(115, 115, 115, 0.2)'
                    : '#f1f5f9'
                  : isOverdue
                  ? isDark
                    ? 'rgba(239, 68, 68, 0.18)'
                    : '#fee2e2'
                  : isDark
                  ? 'rgba(99, 102, 241, 0.15)'
                  : '#eff6ff',
              borderColor:
                followup.status === 'COMPLETED'
                  ? isDark
                    ? '#059669'
                    : '#86efac'
                  : followup.status === 'CANCELLED'
                  ? isDark
                    ? '#404040'
                    : '#cbd5e1'
                  : isOverdue
                  ? isDark
                    ? '#dc2626'
                    : '#fca5a5'
                  : isDark
                  ? '#4f46e5'
                  : '#bfdbfe',
            },
          ]}
        >
          <Text
            style={[
              styles.statusPillText,
              {
                color:
                  followup.status === 'COMPLETED'
                    ? '#10b981'
                    : followup.status === 'CANCELLED'
                    ? isDark
                      ? '#a3a3a3'
                      : '#64748b'
                    : isOverdue
                    ? '#ef4444'
                    : '#3b82f6',
              },
            ]}
          >
            {isOverdue ? 'OVERDUE' : followup.status}
          </Text>
        </View>
      </View>

      {/* Target Title & Entity info */}
      <View style={styles.titleSection}>
        <Text
          style={[styles.entityTitle, { color: isDark ? '#ffffff' : '#0f172a' }]}
          numberOfLines={2}
        >
          {followup.contextLabel || 'Follow-up Task'}
        </Text>

        {followup.lead?.companyName && (
          <View style={styles.companyRow}>
            <Feather
              name="briefcase"
              size={11}
              color={isDark ? '#737373' : '#94a3b8'}
            />
            <Text
              style={[
                styles.companyText,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
              numberOfLines={1}
            >
              {followup.lead.companyName}
            </Text>
          </View>
        )}
      </View>

      {/* Timing Details (Due Date / Completed Date) */}
      <View
        style={[
          styles.timingBox,
          {
            backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
            borderColor: isDark ? '#262626' : '#f1f5f9',
          },
        ]}
      >
        <View style={styles.timingRow}>
          <Feather
            name={followup.status === 'COMPLETED' ? 'check-circle' : 'calendar'}
            size={12.5}
            color={
              followup.status === 'COMPLETED'
                ? '#10b981'
                : isOverdue
                ? '#ef4444'
                : isDark
                ? '#a5b4fc'
                : '#6366f1'
            }
          />
          <Text
            style={[
              styles.timingLabel,
              { color: isDark ? '#a3a3a3' : '#64748b' },
            ]}
          >
            {followup.status === 'COMPLETED' ? 'Completed On:' : 'Due Date:'}
          </Text>
          <Text
            style={[
              styles.timingValue,
              {
                color:
                  followup.status === 'COMPLETED'
                    ? '#10b981'
                    : isOverdue
                    ? '#ef4444'
                    : isDark
                    ? '#ffffff'
                    : '#0f172a',
                fontWeight: isOverdue ? '800' : '600',
              },
            ]}
          >
            {isNoDeadline
              ? 'Ongoing / No Deadline'
              : formatDateTime(
                  followup.status === 'COMPLETED'
                    ? followup.completedAt
                    : followup.dueAt
                )}
          </Text>
        </View>
      </View>

      {/* Action Footer for PENDING tasks */}
      {followup.status === 'PENDING' && (
        <View style={styles.actionFooter}>
          {/* Primary Row: Complete & Reset Phase */}
          <View style={styles.primaryActionRow}>
            {/* Complete Button */}
            <TouchableOpacity
              style={[
                styles.actionBtn,
                {
                  backgroundColor: isDark
                    ? 'rgba(16, 185, 129, 0.18)'
                    : '#dcfce7',
                  borderColor: isDark ? '#059669' : '#86efac',
                },
              ]}
              onPress={() => onComplete(followup)}
              activeOpacity={0.7}
            >
              <Feather name="check-circle" size={13.5} color="#10b981" />
              <Text style={[styles.actionBtnText, { color: '#10b981' }]}>
                Complete
              </Text>
            </TouchableOpacity>

            {/* Repeat Phase Button */}
            <TouchableOpacity
              style={[
                styles.actionBtn,
                {
                  backgroundColor: isDark
                    ? 'rgba(99, 102, 241, 0.15)'
                    : '#e0e7ff',
                  borderColor: isDark ? '#6366f1' : '#818cf8',
                },
              ]}
              onPress={() => onResetPhase(followup)}
              activeOpacity={0.7}
            >
              <Feather
                name="repeat"
                size={13.5}
                color={isDark ? '#a5b4fc' : '#4f46e5'}
              />
              <Text
                style={[
                  styles.actionBtnText,
                  { color: isDark ? '#a5b4fc' : '#4f46e5' },
                ]}
              >
                Repeat Phase
              </Text>
            </TouchableOpacity>
          </View>

          {/* Secondary Row: Log Activity, Request Proposal, Close Deal, Cancel */}
          <View style={styles.secondaryActionRow}>
            {/* Log Extra Activity */}
            <TouchableOpacity
              style={[
                styles.secondaryActionBtn,
                {
                  backgroundColor: isDark
                    ? 'rgba(59, 130, 246, 0.12)'
                    : '#eff6ff',
                  borderColor: isDark ? '#2563eb' : '#bfdbfe',
                },
              ]}
              onPress={() => onLogExtraActivity(followup)}
              activeOpacity={0.7}
            >
              <Feather name="activity" size={12.5} color="#3b82f6" />
              <Text style={[styles.secondaryActionText, { color: '#3b82f6' }]}>
                Log Activity
              </Text>
            </TouchableOpacity>

            {/* Request Proposal */}
            <TouchableOpacity
              style={[
                styles.secondaryActionBtn,
                {
                  backgroundColor: isDark
                    ? 'rgba(139, 92, 246, 0.12)'
                    : '#f5f3ff',
                  borderColor: isDark ? '#7c3aed' : '#ddd6fe',
                },
              ]}
              onPress={() => onRequestProposal(followup)}
              activeOpacity={0.7}
            >
              <Feather
                name="file-text"
                size={12.5}
                color={isDark ? '#c084fc' : '#7c3aed'}
              />
              <Text
                style={[
                  styles.secondaryActionText,
                  { color: isDark ? '#c084fc' : '#7c3aed' },
                ]}
              >
                Proposal
              </Text>
            </TouchableOpacity>

            {/* Close Deal (Won/Lost) - for Opportunities */}
            {isOpportunity && onCloseDeal && (
              <TouchableOpacity
                style={[
                  styles.secondaryActionBtn,
                  {
                    backgroundColor: isDark
                      ? primaryAlpha(0.12)
                      : Brand.orangeBg,
                    borderColor: isDark ? Brand.darkOrange : '#fed7aa',
                  },
                ]}
                onPress={() => onCloseDeal(followup)}
                activeOpacity={0.7}
              >
                <Feather
                  name="target"
                  size={12.5}
                  color={isDark ? Brand.lightOrange : Brand.darkOrange}
                />
                <Text
                  style={[
                    styles.secondaryActionText,
                    { color: isDark ? Brand.lightOrange : Brand.darkOrange },
                  ]}
                >
                  Close Deal
                </Text>
              </TouchableOpacity>
            )}

            {/* Cancel Button */}
            <TouchableOpacity
              style={[
                styles.iconActionBtn,
                {
                  backgroundColor: isDark ? '#222222' : '#f1f5f9',
                  borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                },
              ]}
              onPress={() => onCancel(followup)}
              activeOpacity={0.7}
            >
              <Feather
                name="x"
                size={14}
                color={isDark ? '#ef4444' : '#dc2626'}
              />
            </TouchableOpacity>
          </View>
        </View>
      )}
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
    gap: 10,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  leftTagsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  tagBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    gap: 4,
  },
  tagBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  stageBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    maxWidth: 160,
  },
  stageOrderText: {
    fontSize: 10,
    fontWeight: '800',
  },
  stageBadgeText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
  },
  statusPillText: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  titleSection: {
    gap: 3,
  },
  entityTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    lineHeight: 19,
  },
  companyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 2,
  },
  companyText: {
    fontSize: 11.5,
    fontWeight: '500',
  },
  timingBox: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 10,
    gap: 6,
  },
  timingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  timingLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  timingValue: {
    fontSize: 11.5,
  },
  actionFooter: {
    gap: 8,
    paddingTop: 6,
  },
  primaryActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 36,
    borderRadius: 8,
    borderWidth: 1,
    gap: 6,
  },
  actionBtnText: {
    fontSize: 12,
    fontWeight: '800',
  },
  secondaryActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  secondaryActionBtn: {
    flex: 1,
    minWidth: 80,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 32,
    paddingHorizontal: 8,
    borderRadius: 8,
    borderWidth: 1,
    gap: 5,
  },
  secondaryActionText: {
    fontSize: 11,
    fontWeight: '700',
  },
  iconActionBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
