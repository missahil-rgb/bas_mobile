import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { ClientPayment } from '../../../client';
import { ClientBottomSheet } from '../ClientBottomSheet';

export interface ClientPaymentDetailModalProps {
  payment: ClientPayment | null;
  onClose: () => void;
}

const formatCurrency = (amount?: number) =>
  `₹${Number(amount || 0).toLocaleString('en-IN')}`;

const formatDateTime = (dateStr?: string) => {
  if (!dateStr) return 'N/A';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return 'N/A';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
};

export const ClientPaymentDetailModal: React.FC<ClientPaymentDetailModalProps> = ({
  payment,
  onClose,
}) => {
  const { isDark } = useTheme();
  const borderColor = isDark ? '#262626' : '#e2e8f0';
  const textColor = isDark ? '#ffffff' : '#0f172a';
  const mutedColor = isDark ? '#a3a3a3' : '#64748b';

  const receivedByName = payment?.receivedBy?.employee
    ? `${payment.receivedBy.employee.firstName} ${payment.receivedBy.employee.lastName}`.trim()
    : payment?.receivedBy?.username || 'N/A';

  return (
    <ClientBottomSheet
      visible={!!payment}
      onClose={onClose}
      maxHeight="85%"
      header={
        <View style={[styles.header, { borderBottomColor: borderColor }]}>
          <View style={{ flex: 1, marginRight: 10 }}>
            <Text style={[styles.receiptNo, { color: Brand.orange }]}>
              #{payment?.receiptNo || 'RECEIPT'}
            </Text>
            <Text style={[styles.title, { color: textColor }]} numberOfLines={1}>
              {payment?.purpose || 'Payment Details'}
            </Text>
          </View>
          <TouchableOpacity onPress={onClose}>
            <Feather name="x" size={20} color={mutedColor} />
          </TouchableOpacity>
        </View>
      }
    >
      {payment ? (
        <>
          <View
            style={[
              styles.amountBanner,
              {
                backgroundColor: isDark ? '#1c1c1e' : '#f8fafc',
                borderColor,
              },
            ]}
          >
            <Text style={[styles.amountLabel, { color: mutedColor }]}>AMOUNT</Text>
            <Text
              style={[
                styles.amountValue,
                {
                  color:
                    (payment.status || '').toUpperCase() === 'CANCELLED'
                      ? '#ef4444'
                      : '#10b981',
                },
              ]}
            >
              {formatCurrency(payment.amount)}
            </Text>
          </View>

          <View
            style={[
              styles.detailCard,
              { backgroundColor: isDark ? '#1c1c1e' : '#f8fafc', borderColor },
            ]}
          >
            {[
              ['Status', (payment.status || 'COMPLETED').toUpperCase()],
              ['Payment Mode', payment.modeOfPayment || 'N/A'],
              ['Receiving Account', payment.receivingAccount || 'N/A'],
              ['Received By', receivedByName],
              ['Date & Time', formatDateTime(payment.createdAt)],
            ].map(([label, val], idx, arr) => (
              <View
                key={label}
                style={[
                  styles.row,
                  idx < arr.length - 1 && {
                    borderBottomWidth: StyleSheet.hairlineWidth,
                    borderBottomColor: borderColor,
                  },
                ]}
              >
                <Text style={[styles.rowLabel, { color: mutedColor }]}>{label}</Text>
                <Text style={[styles.rowVal, { color: textColor }]}>{val}</Text>
              </View>
            ))}
          </View>

          {payment.remark ? (
            <View
              style={[
                styles.noteBox,
                { backgroundColor: isDark ? '#1c1c1e' : '#f8fafc', borderColor },
              ]}
            >
              <Text style={[styles.noteLabel, { color: mutedColor }]}>REMARK</Text>
              <Text style={[styles.noteText, { color: textColor }]}>
                {payment.remark}
              </Text>
            </View>
          ) : null}

          {payment.cancellationReason ? (
            <View
              style={[
                styles.noteBox,
                {
                  backgroundColor: isDark ? 'rgba(239,68,68,0.1)' : '#fef2f2',
                  borderColor: 'rgba(239,68,68,0.35)',
                },
              ]}
            >
              <Text style={[styles.noteLabel, { color: '#ef4444' }]}>
                CANCELLATION REASON
              </Text>
              <Text style={[styles.noteText, { color: textColor }]}>
                {payment.cancellationReason}
              </Text>
            </View>
          ) : null}
        </>
      ) : null}
    </ClientBottomSheet>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  receiptNo: { fontSize: 11, fontWeight: '800', letterSpacing: 0.6 },
  title: { fontSize: 18, fontWeight: '800', marginTop: 2 },
  amountBanner: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    alignItems: 'center',
    gap: 4,
  },
  amountLabel: { fontSize: 10, fontWeight: '800', letterSpacing: 0.8 },
  amountValue: { fontSize: 26, fontWeight: '800' },
  detailCard: { borderRadius: 14, borderWidth: 1, paddingHorizontal: 14 },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 11,
    gap: 10,
  },
  rowLabel: { fontSize: 13, fontWeight: '600' },
  rowVal: { fontSize: 13, fontWeight: '700', flexShrink: 1, textAlign: 'right' },
  noteBox: { borderRadius: 14, borderWidth: 1, padding: 12, gap: 4 },
  noteLabel: { fontSize: 10, fontWeight: '800', letterSpacing: 0.7 },
  noteText: { fontSize: 13.5, lineHeight: 19 },
});
