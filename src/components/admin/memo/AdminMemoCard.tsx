// Breadcrumb: bas_mobile/src/components/admin/memo/AdminMemoCard.tsx

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { hapticFeedback } from '../../../utils/haptics';
import {
  AdminMemoRecord,
  formatMemoCurrency,
  formatMemoDate,
  getMemoClientDisplay,
  getMemoPersonName,
  getMemoPriorityTheme,
  getMemoStatusTheme,
  isMemoOverdue,
} from './adminMemoService';

export interface AdminMemoCardProps {
  memo: AdminMemoRecord;
  canEdit?: boolean;
  onPress: () => void;
  onEdit?: () => void;
  onTransfer?: () => void;
  onDownloadReceipt?: () => void;
  downloadingReceipt?: boolean;
}

export const AdminMemoCard: React.FC<AdminMemoCardProps> = ({
  memo,
  canEdit = true,
  onPress,
  onEdit,
  onTransfer,
  onDownloadReceipt,
  downloadingReceipt = false,
}) => {
  const { isDark } = useTheme();
  const clientTitle = getMemoClientDisplay(memo);
  const initial = clientTitle.charAt(0).toUpperCase() || 'M';
  const statusTheme = getMemoStatusTheme(memo.status, memo.dueDate);
  const priorityTheme = getMemoPriorityTheme(memo.priority);
  const overdue = isMemoOverdue(memo);
  const fileNo = memo.fileNo || memo.client?.fileNo || memo.client?.displayId;
  const primaryStaff = getMemoPersonName(memo.primaryInCharge) || 'Unassigned';
  const fmsCount = memo.fmsInstances?.length || memo.fmsNames?.length || 0;
  const attachCount = memo.attachments?.length || 0;
  const stUpper = (memo.status || '').toUpperCase();
  const isCompleted = stUpper === 'COMPLETED';
  const isCompletedOrCancelled =
    isCompleted || stUpper === 'CANCELLED';

  return (
    <TouchableOpacity
      style={[
        styles.card,
        {
          backgroundColor: isDark ? '#141414' : '#ffffff',
          borderColor: isDark ? '#262626' : '#e2e8f0',
        },
      ]}
      onPress={() => {
        hapticFeedback.selection();
        onPress();
      }}
      activeOpacity={0.78}
    >
      {/* Top Row matching AdminReferralCard / AdminPaymentCard */}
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
                styles.clientName,
                { color: isDark ? '#ffffff' : '#0f172a' },
              ]}
              numberOfLines={1}
            >
              {clientTitle}
            </Text>

            <View style={styles.subRow}>
              <Feather
                name="hash"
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
                {[memo.memoNo || 'MEMO', fileNo ? `File ${fileNo}` : '']
                  .filter(Boolean)
                  .join(' • ')}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.rightCol}>
          <View style={styles.badgesPair}>
            {memo.priority ? (
              <View
                style={[
                  styles.badge,
                  {
                    backgroundColor: priorityTheme.bg,
                    borderColor: priorityTheme.border,
                  },
                ]}
              >
                <Text
                  style={[styles.badgeText, { color: priorityTheme.color }]}
                >
                  {priorityTheme.label}
                </Text>
              </View>
            ) : null}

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
                name={statusTheme.icon}
                size={9}
                color={statusTheme.color}
                style={{ marginRight: 3 }}
              />
              <Text style={[styles.badgeText, { color: statusTheme.color }]}>
                {statusTheme.label}
              </Text>
            </View>
          </View>
        </View>
      </View>

      {/* Highlight Row matching AdminReferralCard referrerRow */}
      <View
        style={[
          styles.workHighlightRow,
          {
            backgroundColor: isDark ? '#1c1917' : '#f8fafc',
            borderColor: isDark ? '#292524' : '#e2e8f0',
          },
        ]}
      >
        <Feather name="briefcase" size={11} color={Brand.orange} />
        <Text
          style={[
            styles.workHighlightText,
            { color: isDark ? '#f5f5f4' : '#0f172a' },
          ]}
          numberOfLines={1}
        >
          {memo.workType || 'General Work'}
          {memo.department?.name ? (
            <Text style={{ color: isDark ? '#a8a29e' : '#64748b', fontWeight: '500' }}>
              {' '}
              • {memo.department.name}
            </Text>
          ) : null}
        </Text>

        {Number(memo.tentativeFees || 0) > 0 ? (
          <Text style={styles.feesText}>
            {formatMemoCurrency(memo.tentativeFees)}
          </Text>
        ) : null}
      </View>

      {/* Description snippet */}
      {memo.description ? (
        <Text
          style={[
            styles.descSnippet,
            { color: isDark ? '#a3a3a3' : '#64748b' },
          ]}
          numberOfLines={1}
        >
          {memo.description}
        </Text>
      ) : null}

      {/* Bottom Meta Row matching AdminReferralCard */}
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
              name="user"
              size={11}
              color={isDark ? '#737373' : '#94a3b8'}
            />
            <Text
              style={[
                styles.metaText,
                { color: isDark ? '#d4d4d4' : '#334155' },
              ]}
              numberOfLines={1}
            >
              {primaryStaff}
            </Text>
          </View>

          <View style={styles.metaItem}>
            <Feather
              name="calendar"
              size={11}
              color={overdue ? '#ef4444' : isDark ? '#737373' : '#94a3b8'}
            />
            <Text
              style={[
                styles.metaText,
                {
                  color: overdue
                    ? '#ef4444'
                    : isDark
                      ? '#a3a3a3'
                      : '#64748b',
                },
              ]}
            >
              {formatMemoDate(memo.dueDate)}
            </Text>
          </View>

          {fmsCount > 0 ? (
            <View style={styles.fmsMiniTag}>
              <Feather name="git-commit" size={10} color="#6366f1" />
              <Text style={styles.fmsMiniText}>{fmsCount}</Text>
            </View>
          ) : null}

          {attachCount > 0 ? (
            <View style={styles.fmsMiniTag}>
              <Feather name="paperclip" size={10} color={Brand.orange} />
              <Text style={[styles.fmsMiniText, { color: Brand.orange }]}>
                {attachCount}
              </Text>
            </View>
          ) : null}
        </View>

        <View style={styles.actionButtonGroup}>
          {onDownloadReceipt && isCompleted ? (
            <TouchableOpacity
              style={[
                styles.receiptBtn,
                {
                  backgroundColor: isDark
                    ? 'rgba(16, 185, 129, 0.16)'
                    : '#ecfdf5',
                  borderColor: isDark
                    ? 'rgba(16, 185, 129, 0.35)'
                    : '#a7f3d0',
                },
              ]}
              onPress={(e) => {
                e.stopPropagation();
                if (downloadingReceipt) return;
                hapticFeedback.selection();
                onDownloadReceipt();
              }}
              disabled={downloadingReceipt}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityLabel="Download memo receipt"
            >
              {downloadingReceipt ? (
                <ActivityIndicator size="small" color="#059669" />
              ) : (
                <>
                  <Feather name="download" size={12} color="#059669" />
                  <Text style={styles.receiptBtnText}>Receipt</Text>
                </>
              )}
            </TouchableOpacity>
          ) : null}

          {onTransfer && !isCompletedOrCancelled ? (
            <TouchableOpacity
              style={[
                styles.iconBtn,
                {
                  backgroundColor: isDark
                    ? 'rgba(99, 102, 241, 0.14)'
                    : '#eef2ff',
                },
              ]}
              onPress={(e) => {
                e.stopPropagation();
                hapticFeedback.selection();
                onTransfer();
              }}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityLabel="Transfer to FMS"
            >
              <Feather name="share-2" size={12} color="#6366f1" />
            </TouchableOpacity>
          ) : null}

          {canEdit && onEdit && !isCompletedOrCancelled ? (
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
              accessibilityLabel="Edit memo"
            >
              <Feather
                name="edit-2"
                size={12}
                color={isDark ? '#d4d4d4' : '#475569'}
              />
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
    marginBottom: 10,
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    gap: 8,
  },
  nameSection: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 10,
  },
  avatarBox: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 15,
    fontWeight: '800',
    color: Brand.orange,
  },
  nameWrapper: {
    flex: 1,
  },
  clientName: {
    fontSize: 14.5,
    fontWeight: '700',
    marginBottom: 2,
  },
  subRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  subText: {
    fontSize: 11,
    fontWeight: '500',
  },
  rightCol: {
    alignItems: 'flex-end',
  },
  badgesPair: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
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
    fontSize: 9.5,
    fontWeight: '800',
  },
  workHighlightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 8,
  },
  workHighlightText: {
    fontSize: 12,
    fontWeight: '700',
    flex: 1,
  },
  feesText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#10b981',
  },
  descSnippet: {
    fontSize: 12,
    marginBottom: 8,
    lineHeight: 17,
  },
  bottomMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 9,
    borderTopWidth: 1,
    gap: 8,
  },
  leftMeta: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    maxWidth: 120,
  },
  metaText: {
    fontSize: 11,
    fontWeight: '600',
  },
  fmsMiniTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  fmsMiniText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#6366f1',
  },
  actionButtonGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  receiptBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    height: 28,
    paddingHorizontal: 9,
    borderRadius: 8,
    borderWidth: 1,
  },
  receiptBtnText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#059669',
  },
});

