// Breadcrumb: bas_mobile/src/components/staff/reimbursement/ReimbursementCard.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import {
  ReimbursementClaim,
  CATEGORY_LABELS,
  reimbursementService,
} from './reimbursementService';

export interface ReimbursementCardProps {
  claim: ReimbursementClaim;
  onPress: () => void;
}

export const ReimbursementCard: React.FC<ReimbursementCardProps> = ({
  claim,
  onPress,
}) => {
  const { isDark } = useTheme();

  const status = (claim.status || 'PENDING').toUpperCase();
  const categoryLabel =
    CATEGORY_LABELS[claim.category] || claim.category.replace(/_/g, ' ');

  // Category Icon
  const getCategoryIcon = (): { icon: any; color: string } => {
    switch (claim.category) {
      case 'TRAVEL':
        return { icon: 'navigation', color: '#3b82f6' };
      case 'FOOD':
        return { icon: 'coffee', color: '#f59e0b' };
      case 'ACCOMMODATION':
        return { icon: 'home', color: '#8b5cf6' };
      case 'INTERNET':
        return { icon: 'wifi', color: '#06b6d4' };
      case 'MEDICAL':
        return { icon: 'activity', color: '#ef4444' };
      default:
        return { icon: 'tag', color: '#64748b' };
    }
  };

  const catStyle = getCategoryIcon();

  // Status Style
  const getStatusStyle = () => {
    switch (status) {
      case 'APPROVED':
        return {
          bg: isDark ? 'rgba(16, 185, 129, 0.15)' : '#ecfdf5',
          border: isDark ? 'rgba(16, 185, 129, 0.3)' : '#a7f3d0',
          text: '#10b981',
          label: 'Approved',
          icon: 'check-circle' as const,
        };
      case 'REJECTED':
        return {
          bg: isDark ? 'rgba(239, 68, 68, 0.15)' : '#fef2f2',
          border: isDark ? 'rgba(239, 68, 68, 0.3)' : '#fecaca',
          text: '#ef4444',
          label: 'Rejected',
          icon: 'x-circle' as const,
        };
      case 'CLARIFICATION_NEEDED':
        return {
          bg: isDark ? 'rgba(245, 158, 11, 0.15)' : '#fffbeb',
          border: isDark ? 'rgba(245, 158, 11, 0.3)' : '#fde68a',
          text: '#d97706',
          label: 'Needs Info',
          icon: 'help-circle' as const,
        };
      default:
        return {
          bg: isDark ? primaryAlpha(0.15) : Brand.orangeBg,
          border: isDark ? primaryAlpha(0.3) : Brand.orangeBorder,
          text: Brand.orange,
          label: 'Pending Approval',
          icon: 'clock' as const,
        };
    }
  };

  const statusStyle = getStatusStyle();
  const receiptCount = claim.receiptUrls?.length || 0;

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
      activeOpacity={0.8}
    >
      {/* Top Header: Category Tag & Status Pill */}
      <View style={styles.cardHeader}>
        <View style={styles.catLeft}>
          <View
            style={[
              styles.catIconBox,
              {
                backgroundColor: isDark
                  ? 'rgba(255,255,255,0.06)'
                  : '#f1f5f9',
              },
            ]}
          >
            <Feather name={catStyle.icon} size={13} color={catStyle.color} />
          </View>
          <Text
            style={[
              styles.catLabel,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
            numberOfLines={1}
          >
            {categoryLabel}
          </Text>
        </View>

        <View
          style={[
            styles.statusPill,
            {
              backgroundColor: statusStyle.bg,
              borderColor: statusStyle.border,
            },
          ]}
        >
          <Feather name={statusStyle.icon} size={10.5} color={statusStyle.text} />
          <Text style={[styles.statusText, { color: statusStyle.text }]}>
            {statusStyle.label}
          </Text>
        </View>
      </View>

      {/* Body: Description & Amount */}
      <View style={styles.cardBody}>
        <View style={styles.descCol}>
          <Text
            style={[
              styles.descText,
              { color: isDark ? '#d4d4d4' : '#334155' },
            ]}
            numberOfLines={2}
          >
            {claim.description || 'No description provided'}
          </Text>
          <Text
            style={[
              styles.dateText,
              { color: isDark ? '#737373' : '#94a3b8' },
            ]}
          >
            Claimed on {reimbursementService.formatDate(claim.submissionDate || claim.createdAt)}
          </Text>
        </View>

        <View style={styles.amountCol}>
          <Text
            style={[
              styles.amountText,
              {
                color:
                  status === 'APPROVED'
                    ? '#10b981'
                    : status === 'REJECTED'
                    ? '#ef4444'
                    : isDark
                    ? '#ffffff'
                    : '#0f172a',
              },
            ]}
          >
            {reimbursementService.formatInr(claim.amount)}
          </Text>
        </View>
      </View>

      {/* Rejection Notice Banner if rejected */}
      {status === 'REJECTED' && claim.rejectionReason && (
        <View
          style={[
            styles.rejectNotice,
            {
              backgroundColor: isDark
                ? 'rgba(239, 68, 68, 0.1)'
                : '#fef2f2',
              borderColor: isDark
                ? 'rgba(239, 68, 68, 0.25)'
                : '#fecaca',
            },
          ]}
        >
          <Feather name="alert-triangle" size={11} color="#ef4444" />
          <Text
            style={[
              styles.rejectNoticeText,
              { color: isDark ? '#fca5a5' : '#b91c1c' },
            ]}
            numberOfLines={1}
          >
            Reason: {claim.rejectionReason}
          </Text>
        </View>
      )}

      {/* Footer: Attachments, Payout status & View link */}
      <View
        style={[
          styles.cardFooter,
          {
            borderTopColor: isDark ? '#262626' : '#f1f5f9',
          },
        ]}
      >
        <View style={styles.footerLeft}>
          {receiptCount > 0 ? (
            <View style={styles.attachmentTag}>
              <Feather
                name="paperclip"
                size={11}
                color={isDark ? '#a3a3a3' : '#64748b'}
              />
              <Text
                style={[
                  styles.attachmentText,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                {receiptCount} {receiptCount === 1 ? 'receipt' : 'receipts'}
              </Text>
            </View>
          ) : (
            <Text
              style={[
                styles.noAttachmentText,
                { color: isDark ? '#737373' : '#94a3b8' },
              ]}
            >
              No attachments
            </Text>
          )}

          {claim.payoutStatus && claim.payoutStatus === 'PAID' && (
            <View style={styles.payoutTag}>
              <Feather name="check" size={10} color="#10b981" />
              <Text style={styles.payoutText}>Disbursed</Text>
            </View>
          )}
        </View>

        <View style={styles.viewAction}>
          <Text style={styles.viewActionText}>View Claim</Text>
          <Feather name="chevron-right" size={13} color={Brand.orange} />
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginBottom: 10,
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 8,
  },
  catLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  catIconBox: {
    width: 26,
    height: 26,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catLabel: {
    fontSize: 13,
    fontWeight: '700',
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 6,
    borderWidth: 1,
    gap: 4,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '700',
  },
  cardBody: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingBottom: 10,
    gap: 12,
  },
  descCol: {
    flex: 1,
    gap: 4,
  },
  descText: {
    fontSize: 12.5,
    lineHeight: 18,
    fontWeight: '500',
  },
  dateText: {
    fontSize: 11,
    fontWeight: '500',
  },
  amountCol: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  amountText: {
    fontSize: 17,
    fontWeight: '900',
    letterSpacing: -0.2,
  },
  rejectNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginHorizontal: 14,
    marginBottom: 8,
    borderRadius: 8,
    borderWidth: 1,
    gap: 6,
  },
  rejectNoticeText: {
    fontSize: 11,
    fontWeight: '600',
    flex: 1,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderTopWidth: 1,
  },
  footerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  attachmentTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  attachmentText: {
    fontSize: 11,
    fontWeight: '500',
  },
  noAttachmentText: {
    fontSize: 11,
  },
  payoutTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 4,
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
  },
  payoutText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#10b981',
  },
  viewAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  viewActionText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: Brand.orange,
  },
});

