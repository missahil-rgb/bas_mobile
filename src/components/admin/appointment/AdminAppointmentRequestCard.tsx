// Breadcrumb: bas_mobile/src/components/admin/appointment/AdminAppointmentRequestCard.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { hapticFeedback } from '../../../utils/haptics';
import {
  AppointmentRequest,
  formatAppointmentDate,
  formatAppointmentTimeOnly,
} from './adminAppointmentService';

export interface AdminAppointmentRequestCardProps {
  request: AppointmentRequest;
  onManage: () => void;
}

export const AdminAppointmentRequestCard: React.FC<AdminAppointmentRequestCardProps> = ({
  request,
  onManage,
}) => {
  const { isDark } = useTheme();

  const clientName =
    request.client?.companyName ||
    request.client?.clientName ||
    `${request.client?.firstName || ''} ${request.client?.lastName || ''}`.trim() ||
    'Client';

  const dateStr = formatAppointmentDate(request.preferredStart);
  const timeStr = formatAppointmentTimeOnly(request.preferredStart);

  const status = (request.status || 'PENDING').toUpperCase();

  const getStatusTheme = () => {
    switch (status) {
      case 'APPROVED':
        return {
          label: 'Approved',
          color: '#10b981',
          bg: isDark ? 'rgba(16, 185, 129, 0.15)' : '#ecfdf5',
          border: isDark ? 'rgba(16, 185, 129, 0.3)' : '#a7f3d0',
        };
      case 'RETURNED':
        return {
          label: 'Returned',
          color: '#f59e0b',
          bg: isDark ? 'rgba(245, 158, 11, 0.15)' : '#fffbeb',
          border: isDark ? 'rgba(245, 158, 11, 0.3)' : '#fde68a',
        };
      case 'REJECTED':
        return {
          label: 'Rejected',
          color: '#ef4444',
          bg: isDark ? 'rgba(239, 68, 68, 0.15)' : '#fef2f2',
          border: isDark ? 'rgba(239, 68, 68, 0.3)' : '#fecaca',
        };
      case 'PENDING':
      default:
        return {
          label: 'Pending',
          color: '#0284c7',
          bg: isDark ? 'rgba(2, 132, 199, 0.15)' : '#eff6ff',
          border: isDark ? 'rgba(2, 132, 199, 0.3)' : '#bfdbfe',
        };
    }
  };

  const statusTheme = getStatusTheme();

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
      {/* Top Header: Client & Requested Time */}
      <View style={styles.topRow}>
        <View style={styles.clientCol}>
          <Text style={[styles.clientSub, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
            CLIENT
          </Text>
          <Text
            style={[styles.clientTitle, { color: isDark ? '#ffffff' : '#0f172a' }]}
            numberOfLines={1}
          >
            {clientName}
          </Text>
        </View>

        <View style={styles.timeCol}>
          <Text style={[styles.clientSub, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
            REQUESTED TIME
          </Text>
          <View style={styles.timeRow}>
            <Feather name="clock" size={12} color="#0284c7" style={{ marginRight: 4 }} />
            <Text
              style={[styles.timeText, { color: isDark ? '#e2e8f0' : '#1e293b' }]}
              numberOfLines={1}
            >
              {dateStr}, {timeStr}
            </Text>
          </View>
        </View>
      </View>

      {/* Title & Description */}
      <View style={styles.titleSection}>
        <Text
          style={[styles.titleText, { color: isDark ? '#ffffff' : '#0f172a' }]}
          numberOfLines={2}
        >
          {request.title || 'Client Consultation'}
        </Text>
        {request.description ? (
          <Text
            style={[styles.descText, { color: isDark ? '#a3a3a3' : '#64748b' }]}
            numberOfLines={2}
          >
            {request.description}
          </Text>
        ) : null}
      </View>

      {/* Bottom Bar: Status Badge & Manage Request Button */}
      <View
        style={[
          styles.bottomRow,
          { borderTopColor: isDark ? '#1f1f1f' : '#f1f5f9' },
        ]}
      >
        <View
          style={[
            styles.statusBadge,
            {
              backgroundColor: statusTheme.bg,
              borderColor: statusTheme.border,
            },
          ]}
        >
          <Text style={[styles.statusText, { color: statusTheme.color }]}>
            {statusTheme.label}
          </Text>
        </View>

        <TouchableOpacity
          style={[
            styles.manageBtn,
            {
              backgroundColor: isDark ? 'rgba(2, 132, 199, 0.15)' : '#eff6ff',
              borderColor: isDark ? 'rgba(2, 132, 199, 0.35)' : '#bfdbfe',
            },
          ]}
          onPress={() => {
            hapticFeedback.selection();
            onManage();
          }}
          activeOpacity={0.7}
        >
          <Feather name="settings" size={12} color="#0284c7" style={{ marginRight: 6 }} />
          <Text style={styles.manageBtnText}>Manage Request</Text>
        </TouchableOpacity>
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
    gap: 8,
  },
  clientCol: {
    flex: 1,
  },
  timeCol: {
    alignItems: 'flex-end',
  },
  clientSub: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  clientTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 1,
  },
  timeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  titleSection: {
    gap: 2,
  },
  titleText: {
    fontSize: 13.5,
    fontWeight: '600',
    lineHeight: 18,
  },
  descText: {
    fontSize: 12,
    lineHeight: 16,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    paddingTop: 10,
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  manageBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  manageBtnText: {
    color: '#0284c7',
    fontSize: 12,
    fontWeight: '700',
  },
});
