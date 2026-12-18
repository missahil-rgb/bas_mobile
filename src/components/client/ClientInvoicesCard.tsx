import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform, Alert } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../hooks/useTheme';
import { StatusBadge } from '../../common/ui/StatusBadge';
import { ClientInvoiceItem } from '../../client/types';
import { Brand, primaryAlpha } from '@/constants/theme';

export const ClientInvoicesCard: React.FC = () => {
  const { theme, isDark } = useTheme();

  const invoices: ClientInvoiceItem[] = [
    {
      id: 'inv-1',
      invoiceNumber: 'INV-2026-0891',
      description: 'Monthly Retainer Fee (October 2026)',
      amount: '₹28,500.00',
      dueDate: 'Due in 3 days',
      status: 'pending',
      hasChallan: false,
    },
    {
      id: 'inv-2',
      invoiceNumber: 'INV-2026-0742',
      description: 'GSTR Audit & Annual Consultation',
      amount: '₹15,000.00',
      dueDate: 'Paid Oct 10',
      status: 'paid',
      hasChallan: true,
    },
  ];

  const handleDownloadChallan = (num: string) => {
    const msg = `Downloading certified challan copy for ${num}...`;
    if (Platform.OS === 'web') {
      window.alert(msg);
    } else {
      Alert.alert('Download', msg);
    }
  };

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.card,
          borderColor: theme.cardBorder,
        },
      ]}
    >
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View
            style={[
              styles.iconBox,
              { backgroundColor: isDark ? primaryAlpha(0.18) : Brand.orangeBg },
            ]}
          >
            <Feather name="credit-card" size={16} color={Brand.orange} />
          </View>
          <Text style={[styles.title, { color: theme.text }]}>Billing & Invoices</Text>
        </View>
        <Text style={[styles.payNow, { color: Brand.orange }]}>Pay Online</Text>
      </View>

      <View style={styles.list}>
        {invoices.map((inv, idx) => (
          <View
            key={inv.id}
            style={[
              styles.invRow,
              idx > 0 && { borderTopWidth: 1, borderTopColor: theme.border },
            ]}
          >
            <View style={styles.invInfo}>
              <View style={styles.numRow}>
                <Text style={[styles.invNum, { color: theme.text }]}>
                  {inv.invoiceNumber}
                </Text>
                <StatusBadge
                  label={inv.status === 'paid' ? 'Paid' : 'Pending'}
                  variant={inv.status === 'paid' ? 'success' : 'warning'}
                  size="sm"
                />
              </View>

              <Text style={[styles.invDesc, { color: theme.textSecondary }]}>
                {inv.description}
              </Text>

              <View style={styles.metaRow}>
                <Text style={[styles.invAmount, { color: theme.text }]}>
                  {inv.amount}
                </Text>
                <Text style={[styles.dueDate, { color: theme.textMuted }]}>
                  • {inv.dueDate}
                </Text>
              </View>
            </View>

            {inv.hasChallan && (
              <TouchableOpacity
                style={[
                  styles.downloadBtn,
                  { backgroundColor: isDark ? theme.cardAlt : '#f1f5f9' },
                ]}
                onPress={() => handleDownloadChallan(inv.invoiceNumber)}
              >
                <Feather name="download" size={14} color={theme.text} />
              </TouchableOpacity>
            )}
          </View>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 20,
    marginTop: 18,
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 8,
      },
      android: {
        elevation: 2,
      },
      web: {
        boxShadow: '0 2px 10px rgba(0,0,0,0.03)',
      },
    }),
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconBox: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 15,
    fontWeight: '800',
  },
  payNow: {
    fontSize: 12,
    fontWeight: '800',
  },
  list: {
    gap: 10,
  },
  invRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
  },
  invInfo: {
    flex: 1,
    paddingRight: 10,
  },
  numRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 2,
  },
  invNum: {
    fontSize: 13,
    fontWeight: '700',
  },
  invDesc: {
    fontSize: 11,
    marginBottom: 4,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  invAmount: {
    fontSize: 12,
    fontWeight: '800',
  },
  dueDate: {
    fontSize: 10,
  },
  downloadBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
