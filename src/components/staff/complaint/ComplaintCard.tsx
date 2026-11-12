// Breadcrumb: bas_mobile/src/components/staff/complaint/ComplaintCard.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Linking } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { Complaint, complaintService } from './complaintService';

export interface ComplaintCardProps {
  complaint: Complaint;
  onPress: () => void;
}

export const ComplaintCard: React.FC<ComplaintCardProps> = ({
  complaint,
  onPress,
}) => {
  const { isDark } = useTheme();

  const statusTheme = complaintService.getStatusTheme(complaint.status);
  const relativeDate = complaintService.getRelativeTime(complaint.createdAt);

  const firmName = complaint.client?.companyName;
  const targetLabel =
    complaint.targetType === 'DEPARTMENT'
      ? complaint.targetDept?.name || 'Department'
      : complaint.targetEmp
      ? `${complaint.targetEmp.firstName || ''} ${complaint.targetEmp.lastName || ''}`.trim()
      : 'Staff Member';

  const handleCall = () => {
    if (complaint.phoneNumber) {
      Linking.openURL(`tel:${complaint.phoneNumber}`).catch(() => {});
    }
  };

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
      {/* 1. Top Meta Row: Ticket No & Status Badge */}
      <View style={styles.topRow}>
        <View style={styles.refBox}>
          <Feather
            name="alert-triangle"
            size={11}
            color="#ef4444"
            style={{ marginRight: 4 }}
          />
          <Text style={styles.refText}>{complaint.ticketNo}</Text>
        </View>

        <View
          style={[
            styles.statusBadge,
            {
              backgroundColor: statusTheme.bg,
              borderColor: statusTheme.border,
            },
          ]}
        >
          <Text style={[styles.statusText, { color: statusTheme.text }]}>
            {statusTheme.label}
          </Text>
        </View>
      </View>

      {/* 2. Client & Assignment Info */}
      <View style={styles.clientRow}>
        <View style={styles.clientInfo}>
          <Text
            style={[
              styles.clientName,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
            numberOfLines={1}
          >
            {complaint.clientName || 'Client'}
          </Text>
          {firmName ? (
            <Text
              style={[
                styles.firmName,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
              numberOfLines={1}
            >
              {firmName}
            </Text>
          ) : null}
        </View>

        {/* Target Routing Pill */}
        <View
          style={[
            styles.targetPill,
            {
              backgroundColor: isDark ? '#1f1f1f' : '#f8fafc',
              borderColor: isDark ? '#333333' : '#e2e8f0',
            },
          ]}
        >
          <Feather
            name={complaint.targetType === 'DEPARTMENT' ? 'grid' : 'user'}
            size={10}
            color={Brand.orange}
            style={{ marginRight: 4 }}
          />
          <Text
            style={[
              styles.targetText,
              { color: isDark ? '#d4d4d4' : '#334155' },
            ]}
            numberOfLines={1}
          >
            {targetLabel}
          </Text>
        </View>
      </View>

      {/* 3. Description Snippet */}
      <Text
        style={[
          styles.description,
          { color: isDark ? '#d4d4d4' : '#334155' },
        ]}
        numberOfLines={2}
      >
        {complaint.description}
      </Text>

      {/* 4. Bottom Meta Row: Phone, Attachment, Timestamp */}
      <View
        style={[
          styles.bottomRow,
          { borderTopColor: isDark ? '#1f1f1f' : '#f1f5f9' },
        ]}
      >
        <TouchableOpacity
          style={styles.phoneBox}
          onPress={handleCall}
          activeOpacity={0.7}
        >
          <Feather name="phone" size={11} color={Brand.orange} />
          <Text style={styles.phoneText}>
            {complaint.phoneNumber || 'No phone'}
          </Text>
        </TouchableOpacity>

        <View style={styles.bottomRight}>
          {complaint.fileUrl ? (
            <View style={styles.attachmentIndicator}>
              <Feather
                name="paperclip"
                size={11}
                color={isDark ? '#737373' : '#94a3b8'}
              />
              <Text
                style={[
                  styles.attachmentText,
                  { color: isDark ? '#737373' : '#94a3b8' },
                ]}
              >
                File
              </Text>
            </View>
          ) : null}

          <View style={styles.timeIndicator}>
            <Feather
              name="clock"
              size={11}
              color={isDark ? '#525252' : '#94a3b8'}
            />
            <Text
              style={[
                styles.timeText,
                { color: isDark ? '#525252' : '#94a3b8' },
              ]}
            >
              {relativeDate}
            </Text>
          </View>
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
    fontSize: 11,
    fontWeight: '800',
    color: '#ef4444',
    letterSpacing: 0.3,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  clientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    gap: 8,
  },
  clientInfo: {
    flex: 1,
  },
  clientName: {
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  firmName: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 1,
  },
  targetPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    maxWidth: '45%',
  },
  targetText: {
    fontSize: 10,
    fontWeight: '700',
  },
  description: {
    fontSize: 12,
    lineHeight: 17,
    marginBottom: 10,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    paddingTop: 8,
  },
  phoneBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  phoneText: {
    fontSize: 11,
    fontWeight: '700',
    color: Brand.orange,
  },
  bottomRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  attachmentIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  attachmentText: {
    fontSize: 10,
    fontWeight: '600',
  },
  timeIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  timeText: {
    fontSize: 10,
    fontWeight: '500',
  },
});

