// Breadcrumb: bas_mobile/src/components/staff/payment/PaymentHeaderCard.tsx

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { PaymentStats, paymentService } from './paymentService';

export interface PaymentHeaderCardProps {
  stats: PaymentStats;
}

export const PaymentHeaderCard: React.FC<PaymentHeaderCardProps> = ({ stats }) => {
  const { isDark } = useTheme();

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: isDark ? '#141414' : '#ffffff',
          borderColor: isDark ? '#262626' : '#e2e8f0',
        },
      ]}
    >
      {/* Top Banner Tag */}
      <View style={styles.topRow}>
        <View
          style={[
            styles.tagPill,
            {
              backgroundColor: isDark
                ? 'rgba(16, 185, 129, 0.15)'
                : '#ecfdf5',
              borderColor: isDark
                ? 'rgba(16, 185, 129, 0.3)'
                : '#a7f3d0',
            },
          ]}
        >
          <Feather name="dollar-sign" size={11} color="#10b981" />
          <Text style={styles.tagText}>ACCOUNTS & BILLING</Text>
        </View>

        <View style={styles.verifiedHint}>
          <Feather name="check-circle" size={11} color={isDark ? '#737373' : '#94a3b8'} />
          <Text
            style={[
              styles.verifiedHintText,
              { color: isDark ? '#737373' : '#94a3b8' },
            ]}
          >
            Ledger Verified
          </Text>
        </View>
      </View>

      {/* Main Title & Subtitle */}
      <Text
        style={[
          styles.title,
          { color: isDark ? '#ffffff' : '#0f172a' },
        ]}
      >
        Payment Collections
      </Text>

      <Text
        style={[
          styles.subtitle,
          { color: isDark ? '#8c8c8c' : '#64748b' },
        ]}
      >
        Track inbound customer settlements, record instant cash/online receipts,
        and inspect real-time transaction ledgers.
      </Text>

      {/* Stats Summary in Clean Text Form */}
      <View
        style={[
          styles.statsRow,
          {
            borderTopColor: isDark ? '#262626' : '#f1f5f9',
          },
        ]}
      >
        <Text
          style={[
            styles.statsText,
            { color: isDark ? '#d4d4d4' : '#334155' },
          ]}
        >
          <Text style={[styles.statLabel, { color: '#10b981' }]}>Total: </Text>
          <Text style={[styles.statBold, { color: '#10b981' }]}>
            {paymentService.formatInr(stats.totalCollection)}
          </Text>
          <Text style={styles.separator}>  •  </Text>

          <Text style={styles.statLabel}>Today: </Text>
          <Text style={[styles.statBold, { color: Brand.orange }]}>
            {paymentService.formatInr(stats.todayCollection)}
          </Text>
          <Text style={styles.separator}>  •  </Text>

          <Text style={styles.statLabel}>Cash: </Text>
          <Text style={styles.statBold}>
            {paymentService.formatInr(stats.cashCollection)}
          </Text>
          <Text style={styles.separator}>  •  </Text>

          <Text style={styles.statLabel}>Count: </Text>
          <Text style={styles.statBold}>{stats.transactionCount}</Text>
          {stats.cancelledCount > 0 ? (
            <>
              <Text style={styles.separator}>  •  </Text>
              <Text style={[styles.statLabel, { color: '#ef4444' }]}>Cancelled: </Text>
              <Text style={[styles.statBold, { color: '#ef4444' }]}>
                {stats.cancelledCount}
              </Text>
            </>
          ) : null}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 12,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  tagPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    gap: 4,
  },
  tagText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#10b981',
    letterSpacing: 0.6,
  },
  verifiedHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  verifiedHintText: {
    fontSize: 11,
    fontWeight: '500',
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '400',
    marginBottom: 12,
  },
  statsRow: {
    borderTopWidth: 1,
    paddingTop: 10,
  },
  statsText: {
    fontSize: 11.5,
    lineHeight: 18,
    fontWeight: '500',
  },
  statLabel: {
    fontWeight: '500',
  },
  statBold: {
    fontWeight: '700',
  },
  separator: {
    color: '#94a3b8',
  },
});

