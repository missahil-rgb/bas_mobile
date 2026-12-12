// Breadcrumb: bas_mobile/src/components/admin/asset/AdminAssetRequestCard.tsx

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
import { AssetRequestItem, adminAssetService } from './adminAssetService';
import { hapticFeedback } from '../../../utils/haptics';

export interface AdminAssetRequestCardProps {
  request: AssetRequestItem;
  onApprove?: () => void;
  onReject?: () => void;
  onPress?: () => void;
}

export const AdminAssetRequestCard: React.FC<AdminAssetRequestCardProps> = ({
  request,
  onApprove,
  onReject,
  onPress,
}) => {
  const { isDark } = useTheme();

  const requesterName = request.user
    ? `${request.user.firstName || ''} ${request.user.lastName || ''}`.trim()
    : request.employee
    ? `${request.employee.firstName || ''} ${request.employee.lastName || ''}`.trim()
    : 'Staff Member';

  const requesterInitial = (requesterName || 'S').charAt(0).toUpperCase();

  const categoryLabel = adminAssetService.getCategoryLabel(request.category);
  const categoryIcon = adminAssetService.getCategoryIcon(request.category);

  const isPending = (request.status || '').toUpperCase() === 'PENDING';
  const isApproved = (request.status || '').toUpperCase() === 'APPROVED';
  const isRejected = (request.status || '').toUpperCase() === 'REJECTED';

  const priorityColor =
    request.priority === 'HIGH'
      ? '#ef4444'
      : request.priority === 'MEDIUM'
      ? '#f59e0b'
      : '#3b82f6';

  const statusBg = isApproved
    ? 'rgba(16, 185, 129, 0.12)'
    : isRejected
    ? 'rgba(239, 68, 68, 0.12)'
    : primaryAlpha(0.12);

  const statusColor = isApproved
    ? '#10b981'
    : isRejected
    ? '#ef4444'
    : Brand.orange;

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
      {/* Top Row: Requester Avatar + Name + Category + Status */}
      <View style={styles.topRow}>
        <View style={styles.leftSection}>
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
            <Text style={styles.avatarText}>{requesterInitial}</Text>
          </View>

          <View style={styles.nameBlock}>
            <Text
              style={[
                styles.requesterName,
                { color: isDark ? '#ffffff' : '#0f172a' },
              ]}
              numberOfLines={1}
            >
              {requesterName}
            </Text>
            <View style={styles.categoryRow}>
              <Feather
                name={categoryIcon as any}
                size={10}
                color={isDark ? '#737373' : '#94a3b8'}
                style={{ marginRight: 4 }}
              />
              <Text
                style={[
                  styles.categoryText,
                  { color: isDark ? '#8c8c8c' : '#64748b' },
                ]}
              >
                Requested: {categoryLabel}
              </Text>
            </View>
          </View>
        </View>

        {/* Status & Priority */}
        <View style={styles.badgesCol}>
          <View
            style={[
              styles.statusBadge,
              {
                backgroundColor: statusBg,
                borderColor: statusColor,
              },
            ]}
          >
            <Text style={[styles.statusBadgeText, { color: statusColor }]}>
              {request.status}
            </Text>
          </View>

          {request.priority ? (
            <View
              style={[
                styles.priorityBadge,
                {
                  backgroundColor: isDark ? '#1f1f1f' : '#f1f5f9',
                },
              ]}
            >
              <View style={[styles.priorityDot, { backgroundColor: priorityColor }]} />
              <Text
                style={[
                  styles.priorityText,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                {request.priority}
              </Text>
            </View>
          ) : null}
        </View>
      </View>

      {/* Reason Snippet */}
      {request.reason ? (
        <View
          style={[
            styles.reasonBox,
            {
              backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
        >
          <Text
            style={[
              styles.reasonText,
              { color: isDark ? '#d4d4d4' : '#334155' },
            ]}
            numberOfLines={2}
          >
            "{request.reason}"
          </Text>
        </View>
      ) : null}

      {/* Admin Comment (if exists) */}
      {request.adminComment ? (
        <Text
          style={[
            styles.commentText,
            { color: isDark ? '#8c8c8c' : '#64748b' },
          ]}
          numberOfLines={1}
        >
          Admin remarks: "{request.adminComment}"
        </Text>
      ) : null}

      {/* Bottom Meta & Action Buttons */}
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
        <View style={styles.dateMeta}>
          <Feather
            name="clock"
            size={10}
            color={isDark ? '#737373' : '#94a3b8'}
            style={{ marginRight: 4 }}
          />
          <Text
            style={[
              styles.dateText,
              { color: isDark ? '#737373' : '#94a3b8' },
            ]}
          >
            {adminAssetService.getRelativeTime(request.createdAt)}
          </Text>
        </View>

        {isPending && onApprove && onReject ? (
          <View style={styles.actionsRow}>
            <TouchableOpacity
              style={[styles.actionBtn, styles.rejectBtn]}
              onPress={() => {
                hapticFeedback.selection();
                onReject();
              }}
              activeOpacity={0.8}
            >
              <Feather name="x" size={11} color="#ef4444" style={{ marginRight: 3 }} />
              <Text style={styles.rejectBtnText}>Reject</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionBtn, styles.approveBtn]}
              onPress={() => {
                hapticFeedback.selection();
                onApprove();
              }}
              activeOpacity={0.8}
            >
              <Feather name="check" size={11} color="#ffffff" style={{ marginRight: 3 }} />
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
    marginBottom: 10,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1.5 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  leftSection: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 8,
  },
  avatarBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  avatarText: {
    fontSize: 14,
    fontWeight: '800',
    color: Brand.orange,
  },
  nameBlock: {
    flex: 1,
  },
  requesterName: {
    fontSize: 13.5,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  categoryText: {
    fontSize: 11,
    fontWeight: '500',
  },
  badgesCol: {
    alignItems: 'flex-end',
    gap: 4,
  },
  statusBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 5,
    borderWidth: 0.5,
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  priorityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 4,
    gap: 4,
  },
  priorityDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  priorityText: {
    fontSize: 9.5,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  reasonBox: {
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 6,
  },
  reasonText: {
    fontSize: 12,
    fontStyle: 'italic',
    lineHeight: 16,
  },
  commentText: {
    fontSize: 11,
    marginBottom: 6,
  },
  bottomMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    paddingTop: 8,
  },
  dateMeta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dateText: {
    fontSize: 11,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4.5,
    borderRadius: 6,
  },
  rejectBtn: {
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.25)',
  },
  rejectBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#ef4444',
  },
  approveBtn: {
    backgroundColor: '#10b981',
  },
  approveBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#ffffff',
  },
});
