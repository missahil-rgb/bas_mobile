// Breadcrumb: bas_mobile/src/components/staff/memo/MemoCard.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { WorkMemo, memoService } from './memoService';
import { downloadMemoDocument } from './memoDownloadHelper';

export interface MemoCardProps {
  memo: WorkMemo;
  onPress: () => void;
  onDownload?: (memo: WorkMemo) => void;
  apiUrl?: string;
  token?: string;
}

export const MemoCard: React.FC<MemoCardProps> = ({
  memo,
  onPress,
  onDownload,
  apiUrl,
  token,
}) => {
  const { theme, isDark } = useTheme();

  const priorityTheme = memoService.getPriorityTheme(memo.priority);
  const statusTheme = memoService.getStatusTheme(memo.status, memo.dueDate);
  const clientName = memoService.formatClientName(memo);
  const formattedDueDate = memoService.formatDate(memo.dueDate);

  // Determine if due date is overdue or near
  const isCompleted = (memo.status || '').toUpperCase() === 'COMPLETED';
  const now = new Date();
  const isOverdue =
    !isCompleted &&
    memo.dueDate &&
    !isNaN(new Date(memo.dueDate).getTime()) &&
    new Date(memo.dueDate) < now;

  const inChargeName = memo.primaryInCharge
    ? `${memo.primaryInCharge.firstName || ''} ${
        memo.primaryInCharge.lastName || ''
      }`.trim() || memo.primaryInCharge.name || 'Staff'
    : 'Unassigned';

  const fileNo = memo.fileNo || memo.client?.fileNo || memo.client?.displayId;

  const attachmentsCount = memo.attachments ? memo.attachments.length : 0;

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
      activeOpacity={0.75}
    >
      {/* Top Row: Memo # & Badges */}
      <View style={styles.topRow}>
        <View style={styles.memoNoWrapper}>
          <Feather
            name="file-text"
            size={13}
            color={Brand.orange}
            style={styles.memoNoIcon}
          />
          <Text
            style={[
              styles.memoNoText,
              { color: isDark ? '#f5f5f5' : '#0f172a' },
            ]}
          >
            {memo.memoNo || 'MEMO'}
          </Text>
        </View>

        <View style={styles.badgesRight}>
          {/* Priority Badge */}
          {memo.priority && (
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
          )}

          {/* Status Badge */}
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

      {/* Client Name & File No */}
      <View style={styles.clientRow}>
        <Text
          style={[
            styles.clientName,
            { color: isDark ? '#ffffff' : '#0f172a' },
          ]}
          numberOfLines={1}
        >
          {clientName}
        </Text>
        {fileNo ? (
          <View
            style={[
              styles.fileNoPill,
              {
                backgroundColor: isDark ? '#1f1f1f' : '#f1f5f9',
                borderColor: isDark ? '#2f2f2f' : '#e2e8f0',
              },
            ]}
          >
            <Text
              style={[
                styles.fileNoText,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
            >
              FL #{fileNo}
            </Text>
          </View>
        ) : null}
      </View>

      {/* Work Type Pill */}
      {memo.workType ? (
        <View style={styles.workTypeContainer}>
          <View
            style={[
              styles.workTypeBadge,
              {
                backgroundColor: isDark
                  ? 'rgba(147, 51, 234, 0.12)'
                  : '#f3e8ff',
                borderColor: isDark
                  ? 'rgba(147, 51, 234, 0.28)'
                  : '#e9d5ff',
              },
            ]}
          >
            <Feather
              name="briefcase"
              size={11}
              color={isDark ? '#c084fc' : '#9333ea'}
              style={{ marginRight: 4 }}
            />
            <Text
              style={[
                styles.workTypeText,
                { color: isDark ? '#d8b4fe' : '#7e22ce' },
              ]}
              numberOfLines={1}
            >
              {memo.workType}
            </Text>
          </View>
        </View>
      ) : null}

      {/* Description Preview */}
      {memo.description ? (
        <Text
          style={[
            styles.descriptionText,
            { color: isDark ? '#a3a3a3' : '#475569' },
          ]}
          numberOfLines={2}
        >
          {memo.description}
        </Text>
      ) : null}

      {/* Divider */}
      <View
        style={[
          styles.divider,
          {
            backgroundColor: isDark
              ? 'rgba(255, 255, 255, 0.06)'
              : 'rgba(0, 0, 0, 0.05)',
          },
        ]}
      />

      {/* Footer Meta Row */}
      <View style={styles.footerRow}>
        <View style={styles.footerLeft}>
          {/* Due Date */}
          <View
            style={[
              styles.footerMetaItem,
              isOverdue && {
                backgroundColor: isDark
                  ? 'rgba(239, 68, 68, 0.12)'
                  : '#fef2f2',
                paddingHorizontal: 6,
                paddingVertical: 2.5,
                borderRadius: 6,
              },
            ]}
          >
            <Feather
              name="calendar"
              size={12}
              color={
                isOverdue
                  ? '#ef4444'
                  : isCompleted
                  ? '#10b981'
                  : isDark
                  ? '#8c8c8c'
                  : '#64748b'
              }
            />
            <Text
              style={[
                styles.footerMetaText,
                {
                  color: isOverdue
                    ? '#ef4444'
                    : isCompleted
                    ? '#10b981'
                    : isDark
                    ? '#a3a3a3'
                    : '#64748b',
                  fontWeight: isOverdue ? '800' : '600',
                },
              ]}
            >
              Due {formattedDueDate}
            </Text>
          </View>

          {/* Primary In Charge */}
          <View style={styles.footerMetaItem}>
            <Feather
              name="user"
              size={12}
              color={isDark ? '#8c8c8c' : '#64748b'}
            />
            <Text
              style={[
                styles.footerMetaText,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
              numberOfLines={1}
            >
              {inChargeName}
            </Text>
          </View>

          {/* Attachments */}
          {attachmentsCount > 0 && (
            <View style={styles.footerMetaItem}>
              <Feather
                name="paperclip"
                size={11}
                color={Brand.orange}
              />
              <Text
                style={[
                  styles.footerMetaText,
                  { color: Brand.orange, fontWeight: '700' },
                ]}
              >
                {attachmentsCount}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.footerRight}>
          <TouchableOpacity
            style={styles.downloadIconBtn}
            onPress={(e) => {
              e.stopPropagation();
              if (onDownload) {
                onDownload(memo);
              } else {
                downloadMemoDocument(memo, apiUrl, token);
              }
            }}
            activeOpacity={0.6}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityLabel="Download Memo Document"
          >
            <Feather
              name="download"
              size={16}
              color={isDark ? '#ffffff' : '#000000'}
            />
          </TouchableOpacity>

          <Feather
            name="chevron-right"
            size={16}
            color={isDark ? '#525252' : '#cbd5e1'}
          />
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
  memoNoWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  memoNoIcon: {
    marginRight: 2,
  },
  memoNoText: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.2,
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
    paddingVertical: 2.5,
    borderRadius: 6,
    borderWidth: 1,
  },
  badgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  clientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  clientName: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: -0.2,
    flex: 1,
    marginRight: 8,
  },
  fileNoPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  fileNoText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  workTypeContainer: {
    flexDirection: 'row',
    marginBottom: 6,
  },
  workTypeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
  },
  workTypeText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.1,
  },
  descriptionText: {
    fontSize: 12.5,
    lineHeight: 17,
    fontWeight: '500',
    marginBottom: 8,
  },
  divider: {
    height: 1,
    marginVertical: 8,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  footerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
  },
  footerMetaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  footerMetaText: {
    fontSize: 11,
    fontWeight: '600',
  },
  footerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  downloadIconBtn: {
    padding: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

