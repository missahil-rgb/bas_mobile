import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Platform,
  ScrollView,
  TouchableOpacity,
  Alert,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { Brand, primaryAlpha } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import { useAuth } from '../../context/AuthContext';
import { useTabBarScroll } from '../../context/TabBarScrollContext';
import { StatusBadge } from '../../components/client';
import { ClientInvoiceItem } from '../../client/types';

const INITIAL_INVOICES: ClientInvoiceItem[] = [
  {
    id: '1',
    invoiceNumber: 'INV-2026-0891',
    description: 'Monthly Retainer Fee (October 2026)',
    amount: '₹28,500.00',
    dueDate: 'Due in 3 days',
    status: 'pending',
    hasChallan: false,
  },
  {
    id: '2',
    invoiceNumber: 'INV-2026-0742',
    description: 'GSTR Audit & Annual Consultation',
    amount: '₹15,000.00',
    dueDate: 'Paid on Oct 10',
    status: 'paid',
    hasChallan: true,
  },
  {
    id: '3',
    invoiceNumber: 'INV-2026-0610',
    description: 'Quarterly Advance Tax Consultation',
    amount: '₹12,000.00',
    dueDate: 'Paid on Sep 15',
    status: 'paid',
    hasChallan: true,
  },
];

export default function ClientBillingScreen() {
  const { theme, isDark } = useTheme();
  const { token, apiUrl } = useAuth();
  const { onScroll: onTabBarScroll } = useTabBarScroll();
  const [invoices, setInvoices] = useState<ClientInvoiceItem[]>(INITIAL_INVOICES);
  const [refreshing, setRefreshing] = useState(false);

  const fetchInvoices = useCallback(async () => {
    if (!apiUrl || !token) return;
    try {
      const res = await fetch(`${apiUrl}/consumer/payments?_t=${Date.now()}`, {
        headers: { Authorization: `Bearer ${token}`, 'Cache-Control': 'no-cache' },
      });
      if (res.ok) {
        const raw = await res.json();
        const list = Array.isArray(raw) ? raw : raw?.data || [];
        if (list.length > 0) {
          const mapped: ClientInvoiceItem[] = list.map((p: any) => ({
            id: String(p.id),
            invoiceNumber: p.invoiceNumber || p.receiptNumber || `INV-${String(p.id).substring(0, 4).toUpperCase()}`,
            description: p.notes || p.description || p.serviceName || 'Tax Consultancy Fee',
            amount: p.amount ? `₹${Number(p.amount).toLocaleString('en-IN')}` : '₹0',
            dueDate: p.dueDate ? `Due ${new Date(p.dueDate).toLocaleDateString()}` : (p.paidAt ? `Paid on ${new Date(p.paidAt).toLocaleDateString()}` : 'Pending'),
            status: (String(p.status || 'pending').toLowerCase() === 'paid' ? 'paid' : 'pending') as any,
            hasChallan: Boolean(p.challanUrl || p.hasChallan),
          }));
          setInvoices(mapped);
        }
      }
    } catch (e) {
      console.warn('Invoices fetch error:', e);
    }
  }, [apiUrl, token]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await fetchInvoices();
    } finally {
      setRefreshing(false);
    }
  }, [fetchInvoices]);

  useEffect(() => {
    fetchInvoices();
  }, [fetchInvoices]);

  const handleDownload = (invNum: string) => {
    const msg = `Downloading certified challan and tax receipt for ${invNum}...`;
    if (Platform.OS === 'web') {
      window.alert(msg);
    } else {
      Alert.alert('Download', msg);
    }
  };

  const handlePay = (inv: ClientInvoiceItem) => {
    const msg = `Initiating secure payment gateway for ${inv.amount} (${inv.invoiceNumber})...`;
    if (Platform.OS === 'web') {
      window.alert(msg);
    } else {
      Alert.alert('Payment Gateway', msg);
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.headerBg }]}>
      <View style={[styles.header, { backgroundColor: theme.headerBg }]}>
        <View>
          <Text style={[styles.pageTitle, { color: theme.text }]}>Billing & Invoices</Text>
          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
            Invoices, tax payment receipts & challan proofs
          </Text>
        </View>
      </View>

      <ScrollView
        style={[styles.container, { backgroundColor: theme.background }]}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        onScroll={onTabBarScroll}
        scrollEventThrottle={16}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={Brand.orange}
            colors={[Brand.orange]}
          />
        }
      >
        {/* Outstanding Banner */}
        <View style={[styles.dueBanner, { backgroundColor: isDark ? primaryAlpha(0.15) : Brand.orangeBg, borderColor: Brand.orange }]}>
          <View>
            <Text style={styles.dueLabel}>TOTAL OUTSTANDING DUE</Text>
            <Text style={[styles.dueAmount, { color: theme.text }]}>₹28,500.00</Text>
            <Text style={[styles.dueSub, { color: theme.textSecondary }]}>Due Date: Nov 05, 2026</Text>
          </View>

          <TouchableOpacity
            style={styles.payBtn}
            onPress={() => handlePay(invoices[0])}
          >
            <Text style={styles.payBtnText}>Pay Now</Text>
          </TouchableOpacity>
        </View>

        {/* Invoice List */}
        <Text style={[styles.sectionHeading, { color: theme.textMuted }]}>INVOICE HISTORY</Text>
        <View style={styles.list}>
          {invoices.map((inv) => (
            <View
              key={inv.id}
              style={[
                styles.invCard,
                { backgroundColor: theme.card, borderColor: theme.cardBorder },
              ]}
            >
              <View style={styles.invTop}>
                <View>
                  <Text style={[styles.invNum, { color: theme.text }]}>{inv.invoiceNumber}</Text>
                  <Text style={[styles.invDesc, { color: theme.textSecondary }]}>
                    {inv.description}
                  </Text>
                </View>

                <StatusBadge
                  label={inv.status === 'paid' ? 'Paid' : 'Pending'}
                  variant={inv.status === 'paid' ? 'success' : 'warning'}
                  size="sm"
                />
              </View>

              <View style={[styles.invBottom, { borderTopColor: theme.border }]}>
                <View>
                  <Text style={[styles.amountText, { color: theme.text }]}>{inv.amount}</Text>
                  <Text style={[styles.dueDate, { color: theme.textMuted }]}>{inv.dueDate}</Text>
                </View>

                {inv.hasChallan ? (
                  <TouchableOpacity
                    style={[styles.actionBtn, { backgroundColor: isDark ? theme.cardAlt : '#f1f5f9' }]}
                    onPress={() => handleDownload(inv.invoiceNumber)}
                  >
                    <Feather name="file-text" size={13} color={theme.text} />
                    <Text style={[styles.actionBtnText, { color: theme.text }]}>Challan</Text>
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity
                    style={[styles.actionBtn, { backgroundColor: Brand.orange }]}
                    onPress={() => handlePay(inv)}
                  >
                    <Feather name="credit-card" size={13} color="#ffffff" />
                    <Text style={[styles.actionBtnText, { color: '#ffffff' }]}>Pay</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#ffffff',
    paddingTop: Platform.OS === 'android' ? 25 : 0,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 10,
  },
  pageTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: '#0f172a',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  dueBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderRadius: 18,
    borderWidth: 1,
    marginBottom: 20,
  },
  dueLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: Brand.orange,
    letterSpacing: 0.5,
  },
  dueAmount: {
    fontSize: 22,
    fontWeight: '900',
    marginTop: 2,
  },
  dueSub: {
    fontSize: 11,
    marginTop: 2,
  },
  payBtn: {
    backgroundColor: Brand.orange,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
  },
  payBtnText: {
    color: '#ffffff',
    fontWeight: '800',
    fontSize: 13,
  },
  sectionHeading: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 10,
    marginLeft: 4,
  },
  list: {
    gap: 12,
  },
  invCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
  },
  invTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  invNum: {
    fontSize: 14,
    fontWeight: '800',
  },
  invDesc: {
    fontSize: 11,
    marginTop: 2,
  },
  invBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    paddingTop: 10,
  },
  amountText: {
    fontSize: 14,
    fontWeight: '800',
  },
  dueDate: {
    fontSize: 10,
    marginTop: 1,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  actionBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
