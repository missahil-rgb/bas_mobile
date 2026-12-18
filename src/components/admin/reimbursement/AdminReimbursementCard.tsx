// Breadcrumb: bas_mobile/src/components/admin/reimbursement/AdminReimbursementCard.tsx

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import {
  ReimbursementClaim,
  reimbursementService,
  CATEGORY_LABELS,
} from '../../staff/reimbursement/reimbursementService';
import { hapticFeedback } from '../../../utils/haptics';

export interface AdminReimbursementCardProps {
  claim: ReimbursementClaim;
  onPress: () => void;
  onApprove?: () => void;
  onReject?: () => void;
  onUpdateStatus?: () => void;
  onDownloadReceipts?: () => void;
}

export const AdminReimbursementCard: React.FC<AdminReimbursementCardProps> = ({
  claim,
  onPress,
  onApprove,
  onReject,
  onUpdateStatus,
  onDownloadReceipts,
}) => {
  const { isDark } = useTheme();

  const statusTheme = reimbursementService.getStatusTheme(claim.status);
  const categoryIcon = reimbursementService.getCategoryIcon(claim.category);
  const categoryLabel = CATEGORY_LABELS[claim.category] || claim.category || 'General';
  const relativeDate = reimbursementService.getRelativeTime(claim.createdAt);

  const employeeName = claim.employee
    ? `${claim.employee.firstName || ''} ${claim.employee.lastName || ''}`.trim()
    : 'Staff Member';

  const initial = (employeeName || 'S').charAt(0).toUpperCase();
  const receiptCount = claim.receiptUrls?.length || 0;
  const isPending = (claim.status || '').toUpperCase() === 'PENDING';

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
      {/* Top Row: Avatar + Employee Name + Amount + Status Badge */}
      <View style={styles.topRow}>
        <View style={styles.nameSection}>
          <View
            style={[
              styles.avatarBox,
              {
                backgroundColor: isDark
                  ? primaryAlpha(0.15)
                  : Brand.orangeBg,
              },
            ]}
          >
            <Text style={styles.avatarText}>{initial}</Text>
          </View>

          <View style={styles.nameWrapper}>
            <Text
              style={[
                styles.candidateName,
                { color: isDark ? '#ffffff' : '#0f172a' },
              ]}
              numberOfLines={1}
            >
              {employeeName}
            </Text>
            <View style={styles.categoryRow}>
              <Feather
                name={categoryIcon as any}
                size={10}
                color={isDark ? '#737373' : '#94a3b8'}
              />
              <Text
                style={[
                  styles.categoryText,
                  { color: isDark ? '#737373' : '#94a3b8' },
                ]}
                numberOfLines={1}
              >
                {categoryLabel}
              </Text>
            </View>
          </View>
        </View>

        {/* Right side: Amount & Status Badge */}
        <View style={styles.amountStatusCol}>
          <Text
            style={[
              styles.amountText,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
          >
            {reimbursementService.formatInr(claim.amount)}
          </Text>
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
              size={9}
              color={statusTheme.color}
              style={{ marginRight: 3 }}
            />
            <Text style={[styles.statusText, { color: statusTheme.color }]}>
              {statusTheme.label}
            </Text>
          </View>
        </View>
      </View>

      {/* Description Snippet (if available) */}
      {claim.description ? (
        <Text
          style={[
            styles.notesSnippet,
            { color: isDark ? '#a3a3a3' : '#64748b' },
          ]}
          numberOfLines={1}
        >
          "{claim.description}"
        </Text>
      ) : null}

      {/* Bottom Meta Bar: Receipts + Relative Time + Quick Action Buttons */}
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
        {/* Left: Receipts & Date */}
        <View style={styles.metaLeft}>
          {receiptCount > 0 ? (
            <TouchableOpacity
              style={styles.receiptPill}
              onPress={onDownloadReceipts || onPress}
              activeOpacity={0.75}
            >
              <Feather name="paperclip" size={10} color="#6366f1" />
              <Text style={styles.receiptText}>
                {receiptCount} {receiptCount === 1 ? 'Bill' : 'Bills'}
              </Text>
            </TouchableOpacity>
          ) : null}

          <View style={styles.dateMeta}>
            <Feather
              name="clock"
              size={10}
              color={isDark ? '#737373' : '#94a3b8'}
            />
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

        {/* Right: Quick Action Buttons (Approve & Reject on Card only when In Review / Pending) */}
        {isPending && onReject && onApprove ? (
          <View style={styles.actionGroup}>
            <TouchableOpacity
              style={[
                styles.quickActionBtn,
                styles.rejectBtn,
                {
                  backgroundColor: isDark
                    ? 'rgba(239, 68, 68, 0.15)'
                    : '#fee2e2',
                  borderColor: isDark
                    ? 'rgba(239, 68, 68, 0.3)'
                    : '#fecaca',
                },
              ]}
              onPress={() => {
                hapticFeedback.selection();
                onReject();
              }}
              activeOpacity={0.8}
            >
              <Feather name="x" size={11} color="#ef4444" />
              <Text style={styles.rejectBtnText}>Reject</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.quickActionBtn,
                styles.approveBtn,
                {
                  backgroundColor: isDark
                    ? 'rgba(16, 185, 129, 0.18)'
                    : '#dcfce7',
                  borderColor: isDark
                    ? 'rgba(16, 185, 129, 0.35)'
                    : '#bbf7d0',
                },
              ]}
              onPress={() => {
                hapticFeedback.selection();
                onApprove();
              }}
              activeOpacity={0.8}
            >
              <Feather name="check" size={11} color="#10b981" />
              <Text style={styles.approveBtnText}>Approve</Text>
            </TouchableOpacity>
          </View>
        ) : null}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginBottom: 8,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.02,
    shadowRadius: 3,
    elevation: 1,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  nameSection: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 8,
  },
  avatarBox: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  avatarText: {
    color: Brand.orange,
    fontSize: 14,
    fontWeight: '800',
  },
  nameWrapper: {
    flex: 1,
  },
  candidateName: {
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 1,
  },
  categoryText: {
    fontSize: 11,
    fontWeight: '500',
  },
  amountStatusCol: {
    alignItems: 'flex-end',
    gap: 2,
  },
  amountText: {
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '700',
  },
  notesSnippet: {
    fontSize: 11,
    lineHeight: 15,
    fontStyle: 'italic',
    marginBottom: 6,
    paddingHorizontal: 2,
  },
  bottomMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 6,
    borderTopWidth: 1,
  },
  metaLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  receiptPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: 'rgba(99, 102, 241, 0.1)',
  },
  receiptText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#6366f1',
  },
  dateMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  dateText: {
    fontSize: 10,
    fontWeight: '500',
  },
  actionGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  quickActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 7,
    borderWidth: 1,
    gap: 3,
  },
  rejectBtn: {},
  rejectBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#ef4444',
  },
  approveBtn: {},
  approveBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#10b981',
  },
  statusBtn: {
    borderWidth: 0,
  },
  statusBtnText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '700',
  },
});
