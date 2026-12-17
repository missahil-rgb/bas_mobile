import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { hapticFeedback } from '../../../utils/haptics';
import { ClientPayment } from '../../../client';

export interface ClientPaymentCardProps {
  payment: ClientPayment;
  onPress: () => void;
  onDownloadReceipt?: () => void;
  downloading?: boolean;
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

const getStatusStyle = (status: string) => {
  const s = (status || '').toUpperCase();
  if (s === 'COMPLETED') {
    return { color: '#10b981', bg: 'rgba(16, 185, 129, 0.14)' };
  }
  if (s === 'CANCELLED') {
    return { color: '#ef4444', bg: 'rgba(239, 68, 68, 0.14)' };
  }
  return { color: Brand.orange, bg: 'rgba(249, 115, 22, 0.14)' };
};

export const ClientPaymentCard: React.FC<ClientPaymentCardProps> = ({
  payment,
  onPress,
  onDownloadReceipt,
  downloading = false,
}) => {
  const { isDark } = useTheme();
  const statusTheme = getStatusStyle(payment.status);
  const title = payment.purpose || 'Payment';
  const initial = title.charAt(0).toUpperCase() || 'P';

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
      <View style={styles.topRow}>
        <View style={styles.leftRow}>
          <View
            style={[
              styles.avatarBox,
              { backgroundColor: isDark ? primaryAlpha(0.15) : Brand.orangeBg },
            ]}
          >
            <Text style={styles.avatarText}>{initial}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text
              style={[styles.title, { color: isDark ? '#ffffff' : '#0f172a' }]}
              numberOfLines={1}
            >
              {title}
            </Text>
            <Text
              style={[styles.subText, { color: isDark ? '#737373' : '#94a3b8' }]}
              numberOfLines={1}
            >
              #{payment.receiptNo || 'RECEIPT'} • {payment.modeOfPayment || 'N/A'}
            </Text>
          </View>
        </View>

        <View style={[styles.statusBadge, { backgroundColor: statusTheme.bg }]}>
          <Text style={[styles.statusText, { color: statusTheme.color }]}>
            {(payment.status || 'COMPLETED').toUpperCase()}
          </Text>
        </View>
      </View>

      <View
        style={[
          styles.metaRow,
          { borderTopColor: isDark ? '#262626' : '#f1f5f9' },
        ]}
      >
        <View style={styles.metaItem}>
          <Feather name="calendar" size={12} color={isDark ? '#737373' : '#94a3b8'} />
          <Text style={[styles.metaText, { color: isDark ? '#a3a3a3' : '#475569' }]}>
            {formatDateTime(payment.createdAt)}
          </Text>
        </View>

        <View style={styles.rightMeta}>
          <Text
            style={[
              styles.amountText,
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

          {onDownloadReceipt ? (
            <TouchableOpacity
              style={[
                styles.downloadBtn,
                {
                  backgroundColor: isDark
                    ? 'rgba(16, 185, 129, 0.16)'
                    : '#ecfdf5',
                },
              ]}
              onPress={(e) => {
                e.stopPropagation();
                if (downloading) return;
                hapticFeedback.selection();
                onDownloadReceipt();
              }}
              disabled={downloading}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityLabel="Download payment receipt"
            >
              {downloading ? (
                <ActivityIndicator size="small" color="#059669" />
              ) : (
                <Feather name="download" size={12} color="#059669" />
              )}
            </TouchableOpacity>
          ) : null}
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
    gap: 10,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  leftRow: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatarBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 15, fontWeight: '800', color: Brand.orange },
  title: { fontSize: 15, fontWeight: '700' },
  subText: { fontSize: 12, fontWeight: '500', marginTop: 1 },
  statusBadge: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 8 },
  statusText: { fontSize: 10, fontWeight: '800' },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  metaText: { fontSize: 12, fontWeight: '500' },
  amountText: { fontSize: 15, fontWeight: '800' },
  rightMeta: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  downloadBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
