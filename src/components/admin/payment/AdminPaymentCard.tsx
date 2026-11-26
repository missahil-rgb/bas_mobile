// Breadcrumb: bas_mobile/src/components/admin/payment/AdminPaymentCard.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { hapticFeedback } from '../../../utils/haptics';
import {
  PaymentLog,
  formatInr,
  getClientDisplayName,
  getPaymentStatusTheme,
  getReceiverDisplayName,
  getRelativeTime,
} from './adminPaymentService';

export interface AdminPaymentCardProps {
  payment: PaymentLog;
  canEdit?: boolean;
  canCancel?: boolean;
  onPress: () => void;
  onDownloadPdf?: () => void;
  onEdit?: () => void;
  onCancel?: () => void;
}

export const AdminPaymentCard: React.FC<AdminPaymentCardProps> = ({
  payment,
  canEdit = true,
  canCancel = true,
  onPress,
  onDownloadPdf,
  onEdit,
  onCancel,
}) => {
  const { isDark } = useTheme();
  const isCancelled = (payment.status || '').toUpperCase() === 'CANCELLED';
  const statusTheme = getPaymentStatusTheme(payment);
  const clientName = getClientDisplayName(payment.client);
  const initial = clientName.charAt(0).toUpperCase() || 'P';
  const receiverName = getReceiverDisplayName(payment.receivedBy);
  const relativeDate = getRelativeTime(payment.createdAt);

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
              {clientName}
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
                {payment.receiptNo} • {payment.modeOfPayment || 'CASH'}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.rightTopCol}>
          <Text
            style={[
              styles.amountText,
              {
                color: isCancelled
                  ? '#ef4444'
                  : isDark
                    ? '#34d399'
                    : '#059669',
                textDecorationLine: isCancelled ? 'line-through' : 'none',
              },
            ]}
          >
            {formatInr(payment.amount)}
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
              name={statusTheme.icon}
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

      {/* Highlight Pill Row matching AdminReferralCard referrerRow */}
      <View
        style={[
          styles.purposeRow,
          {
            backgroundColor: isDark ? '#1c1917' : '#f8fafc',
            borderColor: isDark ? '#292524' : '#e2e8f0',
          },
        ]}
      >
        <Feather name="credit-card" size={11} color={Brand.orange} />
        <Text
          style={[
            styles.purposeText,
            { color: isDark ? '#a8a29e' : '#64748b' },
          ]}
          numberOfLines={1}
        >
          <Text
            style={{
              color: isDark ? '#f5f5f4' : '#0f172a',
              fontWeight: '700',
            }}
          >
            {payment.purpose || 'Payment'}
          </Text>
          {payment.receivingAccount ? ` • ${payment.receivingAccount}` : ''}
        </Text>
      </View>

      {/* Remark / Edit Reason / Cancellation Reason Snippet */}
      {isCancelled && payment.cancellationReason ? (
        <Text style={[styles.reasonSnippet, { color: '#ef4444' }]} numberOfLines={1}>
          Cancelled: "{payment.cancellationReason}"
        </Text>
      ) : payment.isEdited && payment.editReason ? (
        <Text style={[styles.reasonSnippet, { color: '#f59e0b' }]} numberOfLines={1}>
          Edited: "{payment.editReason}"
        </Text>
      ) : payment.remark ? (
        <Text
          style={[
            styles.reasonSnippet,
            { color: isDark ? '#a3a3a3' : '#64748b' },
          ]}
          numberOfLines={1}
        >
          "{payment.remark}"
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
        <View style={styles.metaLeft}>
          <View style={styles.metaItem}>
            <Feather
              name="user-check"
              size={11}
              color={isDark ? '#737373' : '#94a3b8'}
            />
            <Text
              style={[
                styles.dateText,
                { color: isDark ? '#737373' : '#94a3b8' },
              ]}
              numberOfLines={1}
            >
              {receiverName}
            </Text>
          </View>

          <View style={styles.metaItem}>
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
              {relativeDate}
            </Text>
          </View>

          {onDownloadPdf && (
            <TouchableOpacity
              style={styles.pdfPill}
              onPress={() => {
                hapticFeedback.selection();
                onDownloadPdf();
              }}
              activeOpacity={0.75}
            >
              <Feather name="download" size={11} color="#6366f1" />
              <Text style={styles.pdfText}>PDF</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Action Buttons matching AdminReferralCard */}
        <View style={styles.actionButtonGroup}>
          {!isCancelled && canEdit && onEdit && (
            <TouchableOpacity
              style={[
                styles.iconBtn,
                { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
              ]}
              onPress={() => {
                hapticFeedback.selection();
                onEdit();
              }}
              activeOpacity={0.7}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather
                name="edit-2"
                size={12}
                color={isDark ? '#d4d4d4' : '#475569'}
              />
            </TouchableOpacity>
          )}

          {!isCancelled && canCancel && onCancel && (
            <TouchableOpacity
              style={[
                styles.iconBtn,
                {
                  backgroundColor: isDark
                    ? 'rgba(239, 68, 68, 0.14)'
                    : '#fef2f2',
                },
              ]}
              onPress={() => {
                hapticFeedback.selection();
                onCancel();
              }}
              activeOpacity={0.7}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather name="x-circle" size={12} color="#ef4444" />
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={[styles.receiptBtn, { backgroundColor: Brand.orange }]}
            onPress={() => {
              hapticFeedback.selection();
              onPress();
            }}
            activeOpacity={0.82}
          >
            <Feather
              name="file-text"
              size={10}
              color="#ffffff"
              style={{ marginRight: 4 }}
            />
            <Text style={styles.receiptBtnText}>Receipt</Text>
          </TouchableOpacity>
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
  rightTopCol: {
    alignItems: 'flex-end',
    gap: 4,
  },
  amountText: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 7,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 9.5,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.2,
  },
  purposeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 8,
  },
  purposeText: {
    fontSize: 12,
    flex: 1,
  },
  reasonSnippet: {
    fontSize: 11.5,
    fontStyle: 'italic',
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  bottomMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
  },
  metaLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 9,
    flex: 1,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    maxWidth: 110,
  },
  dateText: {
    fontSize: 11,
    fontWeight: '600',
  },
  pdfPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  pdfText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#6366f1',
  },
  actionButtonGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginLeft: 8,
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
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  receiptBtnText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '800',
  },
});

