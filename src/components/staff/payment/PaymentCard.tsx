// Breadcrumb: bas_mobile/src/components/staff/payment/PaymentCard.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { PaymentLog, paymentService } from './paymentService';
import { downloadPaymentReceipt } from './paymentReceiptPdfHelper';

export interface PaymentCardProps {
  payment: PaymentLog;
  onPress: () => void;
  onDownload?: (payment: PaymentLog) => void;
}

export const PaymentCard: React.FC<PaymentCardProps> = ({
  payment,
  onPress,
  onDownload,
}) => {
  const { isDark } = useTheme();

  const isCancelled = payment.status === 'CANCELLED';
  const mode = (payment.modeOfPayment || 'OTHER').toUpperCase();

  // Mode badge styling
  const getModeBadge = () => {
    switch (mode) {
      case 'CASH':
        return {
          bg: isDark ? 'rgba(16, 185, 129, 0.15)' : '#ecfdf5',
          border: isDark ? 'rgba(16, 185, 129, 0.3)' : '#a7f3d0',
          text: '#10b981',
          icon: 'dollar-sign' as const,
        };
      case 'UPI':
        return {
          bg: isDark ? 'rgba(168, 85, 247, 0.15)' : '#f3e8ff',
          border: isDark ? 'rgba(168, 85, 247, 0.3)' : '#e9d5ff',
          text: '#9333ea',
          icon: 'smartphone' as const,
        };
      case 'NEFT':
      case 'RTGS':
      case 'IMPS':
        return {
          bg: isDark ? 'rgba(59, 130, 246, 0.15)' : '#eff6ff',
          border: isDark ? 'rgba(59, 130, 246, 0.3)' : '#bfdbfe',
          text: '#2563eb',
          icon: 'send' as const,
        };
      case 'CHEQUE':
        return {
          bg: isDark ? 'rgba(245, 158, 11, 0.15)' : '#fffbeb',
          border: isDark ? 'rgba(245, 158, 11, 0.3)' : '#fde68a',
          text: '#d97706',
          icon: 'file-text' as const,
        };
      default:
        return {
          bg: isDark ? '#262626' : '#f1f5f9',
          border: isDark ? '#404040' : '#e2e8f0',
          text: isDark ? '#d4d4d4' : '#475569',
          icon: 'credit-card' as const,
        };
    }
  };

  const modeBadge = getModeBadge();

  // Client display
  const clientObj = payment.client;
  const personName = `${clientObj?.firstName || ''} ${clientObj?.lastName || ''}`.trim();
  const companyName = clientObj?.companyName || '';
  const clientDisplay = companyName || personName || 'Unknown Client';
  const subClient = companyName && personName ? personName : '';

  // Receiver name
  const receiverName =
    payment.receivedBy?.employee
      ? `${payment.receivedBy.employee.firstName || ''} ${payment.receivedBy.employee.lastName || ''}`.trim()
      : payment.receivedBy?.username || 'Staff';

  return (
    <TouchableOpacity
      style={[
        styles.card,
        {
          backgroundColor: isDark ? '#141414' : '#ffffff',
          borderColor: isDark ? '#262626' : '#e2e8f0',
          opacity: isCancelled ? 0.78 : 1,
        },
      ]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      {/* Top Header: Receipt Number + Mode Badge + Status Badge */}
      <View style={styles.cardHeader}>
        <View style={styles.receiptLeft}>
          <Feather name="file-text" size={13} color={Brand.orange} />
          <Text
            style={[
              styles.receiptNo,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
          >
            {payment.receiptNo}
          </Text>
        </View>

        <View style={styles.badgeRow}>
          {/* Mode Badge */}
          <View
            style={[
              styles.modePill,
              {
                backgroundColor: modeBadge.bg,
                borderColor: modeBadge.border,
              },
            ]}
          >
            <Feather name={modeBadge.icon} size={10} color={modeBadge.text} />
            <Text style={[styles.modeText, { color: modeBadge.text }]}>
              {mode}
            </Text>
          </View>

          {/* Status Badge */}
          <View
            style={[
              styles.statusPill,
              {
                backgroundColor: isCancelled
                  ? isDark
                    ? 'rgba(239, 68, 68, 0.15)'
                    : '#fef2f2'
                  : isDark
                  ? 'rgba(16, 185, 129, 0.15)'
                  : '#ecfdf5',
                borderColor: isCancelled
                  ? isDark
                    ? 'rgba(239, 68, 68, 0.3)'
                    : '#fecaca'
                  : isDark
                  ? 'rgba(16, 185, 129, 0.3)'
                  : '#a7f3d0',
              },
            ]}
          >
            <Feather
              name={isCancelled ? 'x-circle' : 'check-circle'}
              size={10}
              color={isCancelled ? '#ef4444' : '#10b981'}
            />
            <Text
              style={[
                styles.statusText,
                { color: isCancelled ? '#ef4444' : '#10b981' },
              ]}
            >
              {isCancelled ? 'Cancelled' : 'Completed'}
            </Text>
          </View>
        </View>
      </View>

      {/* Main Body: Client & Amount */}
      <View style={styles.cardBody}>
        <View style={styles.clientInfoCol}>
          <View style={styles.clientTitleRow}>
            <Feather
              name="briefcase"
              size={13}
              color={isDark ? '#8c8c8c' : '#64748b'}
              style={{ marginTop: 2 }}
            />
            <View style={{ flex: 1 }}>
              <Text
                style={[
                  styles.clientName,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
                numberOfLines={1}
              >
                {clientDisplay}
              </Text>
              {subClient ? (
                <Text
                  style={[
                    styles.subClientText,
                    { color: isDark ? '#737373' : '#94a3b8' },
                  ]}
                  numberOfLines={1}
                >
                  Contact: {subClient}
                </Text>
              ) : null}
            </View>
          </View>

          {/* Purpose & Receiving Account */}
          <View style={styles.metaRow}>
            <View style={styles.metaItem}>
              <Feather
                name="bookmark"
                size={11}
                color={isDark ? '#737373' : '#94a3b8'}
              />
              <Text
                style={[
                  styles.metaText,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
                numberOfLines={1}
              >
                {payment.purpose || 'General Payment'}
              </Text>
            </View>
          </View>

          <View style={styles.metaRow}>
            <View style={styles.metaItem}>
              <Feather
                name="credit-card"
                size={11}
                color={isDark ? '#737373' : '#94a3b8'}
              />
              <Text
                style={[
                  styles.metaText,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
                numberOfLines={1}
              >
                {payment.receivingAccount || 'Cash in Hand'}
              </Text>
            </View>
          </View>
        </View>

        {/* Amount Display */}
        <View style={styles.amountCol}>
          <Text
            style={[
              styles.amountText,
              {
                color: isCancelled
                  ? '#ef4444'
                  : isDark
                  ? '#10b981'
                  : '#059669',
                textDecorationLine: isCancelled ? 'line-through' : 'none',
              },
            ]}
          >
            {paymentService.formatInr(payment.amount)}
          </Text>
          <Text
            style={[
              styles.timeText,
              { color: isDark ? '#737373' : '#94a3b8' },
            ]}
          >
            {paymentService.formatDate(payment.createdAt)}
          </Text>
        </View>
      </View>

      {/* Cancelled Banner if cancelled */}
      {isCancelled && payment.cancellationReason && (
        <View
          style={[
            styles.cancelledBanner,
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
              styles.cancelledBannerText,
              { color: isDark ? '#fca5a5' : '#b91c1c' },
            ]}
            numberOfLines={1}
          >
            Cancelled: {payment.cancellationReason}
          </Text>
        </View>
      )}

      {/* Card Footer: Received By & Open Receipt Action */}
      <View
        style={[
          styles.cardFooter,
          {
            borderTopColor: isDark ? '#262626' : '#f1f5f9',
          },
        ]}
      >
        <View style={styles.receiverInfo}>
          <Feather
            name="user"
            size={11}
            color={isDark ? '#737373' : '#94a3b8'}
          />
          <Text
            style={[
              styles.receiverText,
              { color: isDark ? '#737373' : '#94a3b8' },
            ]}
          >
            Logged by <Text style={{ fontWeight: '600' }}>{receiverName}</Text>
          </Text>
        </View>

        <View style={styles.actionButtonsWrap}>
          <TouchableOpacity
            style={styles.downloadIconBtn}
            onPress={(e) => {
              e.stopPropagation();
              if (onDownload) {
                onDownload(payment);
              } else {
                downloadPaymentReceipt(payment);
              }
            }}
            activeOpacity={0.6}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityLabel="Download Receipt"
          >
            <Feather
              name="download"
              size={16}
              color={isDark ? '#ffffff' : '#000000'}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.viewAction}
            onPress={onPress}
            activeOpacity={0.7}
          >
            <Text style={styles.viewActionText}>View Receipt</Text>
            <Feather name="chevron-right" size={13} color={Brand.orange} />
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
  receiptLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  receiptNo: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  modePill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 6,
    borderWidth: 1,
    gap: 4,
  },
  modeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.3,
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
  clientInfoCol: {
    flex: 1,
    gap: 4,
  },
  clientTitleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    marginBottom: 2,
  },
  clientName: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  subClientText: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 1,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flex: 1,
  },
  metaText: {
    fontSize: 11.5,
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
  timeText: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 2,
  },
  cancelledBanner: {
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
  cancelledBannerText: {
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
  receiverInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  receiverText: {
    fontSize: 11,
    fontWeight: '500',
  },
  actionButtonsWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  downloadIconBtn: {
    padding: 4,
    alignItems: 'center',
    justifyContent: 'center',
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

