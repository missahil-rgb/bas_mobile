// Breadcrumb: bas_mobile/src/components/admin/complaint/AdminComplaintCard.tsx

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
import { hapticFeedback } from '../../../utils/haptics';
import {
  AdminComplaint,
  adminComplaintService,
  parseComplaintAttachments,
} from './adminComplaintService';

export interface AdminComplaintCardProps {
  complaint: AdminComplaint;
  canEditStatus?: boolean;
  onPress: () => void;
  onUpdateStatus: () => void;
  onDownloadAttachment?: () => void;
}

export const AdminComplaintCard: React.FC<AdminComplaintCardProps> = ({
  complaint,
  canEditStatus = true,
  onPress,
  onUpdateStatus,
  onDownloadAttachment,
}) => {
  const { isDark } = useTheme();

  const statusTheme = adminComplaintService.getStatusTheme(complaint.status);
  const formattedDate = adminComplaintService.formatDate(complaint.createdAt);
  const initial = adminComplaintService.getInitials(complaint.clientName);
  const targetLabel = adminComplaintService.getTargetLabel(complaint);
  const isDept = complaint.targetType === 'DEPARTMENT';
  const attachments = parseComplaintAttachments(complaint.fileUrl);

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
      {/* Top Row matching AdminReferralCard */}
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
                styles.clientName,
                { color: isDark ? '#ffffff' : '#0f172a' },
              ]}
              numberOfLines={1}
            >
              {complaint.clientName || 'Client'}
            </Text>

            <View style={styles.metaSubRow}>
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
                {complaint.ticketNo}
              </Text>
            </View>
          </View>
        </View>

        {/* Status Badge */}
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
            {statusTheme.label}
          </Text>
        </View>
      </View>

      {/* Against Target Pill matching AdminReferralCard referrerRow */}
      <View
        style={[
          styles.targetRow,
          {
            backgroundColor: isDark ? '#1c1917' : '#f8fafc',
            borderColor: isDark ? '#292524' : '#e2e8f0',
          },
        ]}
      >
        <Feather
          name={isDept ? 'layers' : 'user-check'}
          size={11}
          color={Brand.orange}
        />
        <Text
          style={[
            styles.targetText,
            { color: isDark ? '#a8a29e' : '#64748b' },
          ]}
          numberOfLines={1}
        >
          Against{' '}
          <Text
            style={[
              styles.targetName,
              { color: isDark ? '#f5f5f4' : '#0f172a' },
            ]}
          >
            {targetLabel}
          </Text>
        </Text>
      </View>

      {/* Bottom Meta Bar matching AdminReferralCard */}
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
        <View style={styles.contactDetails}>
          {attachments.length > 0 ? (
            <TouchableOpacity
              style={styles.attachPill}
              onPress={
                attachments.length === 1 && onDownloadAttachment
                  ? onDownloadAttachment
                  : onPress
              }
              activeOpacity={0.75}
            >
              <Feather name="paperclip" size={11} color="#6366f1" />
              <Text style={styles.attachText}>
                {attachments.length > 1
                  ? `Evidence (${attachments.length})`
                  : 'Evidence'}
              </Text>
            </TouchableOpacity>
          ) : null}

          <View style={styles.dateMeta}>
            <Feather
              name="clock"
              size={11}
              color={isDark ? '#737373' : '#94a3b8'}
            />
            <Text
              style={[
                styles.dateText,
                { color: isDark ? '#737373' : '#94a3b8' },
              ]}
            >
              {formattedDate}
            </Text>
          </View>
        </View>

        {/* Admin Quick Action Buttons matching AdminReferralCard */}
        {canEditStatus ? (
          <View style={styles.actionButtonGroup}>
            <TouchableOpacity
              style={[styles.statusBtn, { backgroundColor: Brand.orange }]}
              onPress={() => {
                hapticFeedback.selection();
                onUpdateStatus();
              }}
              activeOpacity={0.82}
            >
              <Feather
                name="edit-2"
                size={10}
                color="#ffffff"
                style={{ marginRight: 4 }}
              />
              <Text style={styles.statusBtnText}>Status</Text>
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
  },
  nameSection: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 10,
  },
  avatarBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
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
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  metaSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 2,
  },
  subText: {
    fontSize: 11,
    fontWeight: '500',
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
    textTransform: 'uppercase',
    letterSpacing: 0.2,
  },
  targetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 8,
  },
  targetText: {
    fontSize: 12,
    flex: 1,
  },
  targetName: {
    fontWeight: '700',
  },
  bottomMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
  },
  contactDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
    flex: 1,
  },
  attachPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  attachText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#6366f1',
  },
  dateMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dateText: {
    fontSize: 11,
    fontWeight: '600',
  },
  actionButtonGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginLeft: 8,
  },
  statusBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  statusBtnText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '800',
  },
});

