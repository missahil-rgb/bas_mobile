// Breadcrumb: bas_mobile/src/components/admin/creditors/Creditors360Modal.tsx

import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Brand } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import { TallyBottomSheet, formatDateIn, formatInrCompact, formatInrFull } from '../tally-suite';
import { creditorsService } from './creditorsService';
import { ICreditorDetailsResult } from './creditorsTypes';

interface Creditors360ModalProps {
  visible: boolean;
  creditorName: string | null;
  companyName?: string;
  apiUrl: string;
  token?: string | null;
  onClose: () => void;
}

export const Creditors360Modal: React.FC<Creditors360ModalProps> = ({
  visible,
  creditorName,
  companyName,
  apiUrl,
  token,
  onClose,
}) => {
  const { theme } = useTheme();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [details, setDetails] = useState<ICreditorDetailsResult | null>(null);
  const [tab, setTab] = useState<'BILLS' | 'VOUCHERS'>('BILLS');

  useEffect(() => {
    if (!visible || !creditorName || !apiUrl || !token) return;
    let active = true;
    setLoading(true);
    setError('');
    setTab('BILLS');
    creditorsService
      .getDetails(apiUrl, token, creditorName, companyName)
      .then((res) => {
        if (active) setDetails(res);
      })
      .catch((err: any) => {
        if (active) setError(err?.message || 'Unable to load creditor profile');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [visible, creditorName, companyName, apiUrl, token]);

  const handleShareSummary = async () => {
    if (!details) return;
    const c = details.creditor;
    const msg = [
      `Supplier: ${c.name}`,
      `Company: ${c.companyName}`,
      `Total Payable: ${formatInrFull(c.totalPayable)}`,
      `Pending Bills: ${c.pendingBillsCount} (Max Aging: ${details.agingSummary.maxDays}d)`,
      c.gstin ? `GSTIN: ${c.gstin}` : '',
      c.mobileNo ? `Phone: ${c.mobileNo}` : '',
    ]
      .filter(Boolean)
      .join('\n');
    await Share.share({ message: msg });
  };

  const c = details?.creditor;
  const bd = details?.agingSummary?.breakdown;

  return (
    <TallyBottomSheet
      visible={visible}
      onClose={onClose}
      title={creditorName || 'Creditor 360° Profile'}
      subtitle={c ? `${c.companyName} · ${c.parentGroup || 'Sundry Creditors'}` : undefined}
      footer={
        details ? (
          <View style={styles.footerRow}>
            {!!c?.mobileNo && (
              <TouchableOpacity
                onPress={() => {
                  const clean = String(c.mobileNo).replace(/\D/g, '');
                  const text = encodeURIComponent(
                    `Hello ${c.name}, sharing payable balance update from ${c.companyName}: ${formatInrFull(c.totalPayable)} across ${c.pendingBillsCount} bill(s).`
                  );
                  Linking.openURL(`https://wa.me/${clean}?text=${text}`);
                }}
                style={styles.waBtn}
              >
                <Feather name="message-circle" size={14} color="#25D366" />
                <Text style={{ fontSize: 12.5, fontWeight: '800', color: '#25D366' }}>
                  WhatsApp
                </Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              onPress={handleShareSummary}
              style={[styles.copyBtn, { backgroundColor: Brand.orange }]}
            >
              <Feather name="share-2" size={14} color="#111111" />
              <Text style={{ fontSize: 12.5, fontWeight: '800', color: '#111111' }}>
                Share Summary
              </Text>
            </TouchableOpacity>
          </View>
        ) : undefined
      }
    >
      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={Brand.orange} />
          <Text style={{ fontSize: 12.5, color: theme.textMuted }}>
            Loading vendor bills & vouchers...
          </Text>
        </View>
      ) : error ? (
        <View style={styles.centerBox}>
          <Feather name="alert-circle" size={28} color="#EF4444" />
          <Text style={{ fontSize: 13, color: '#EF4444', textAlign: 'center' }}>{error}</Text>
        </View>
      ) : details && c ? (
        <View style={{ gap: 12, paddingBottom: 14 }}>
          {/* 3 Top Tiles */}
          <View style={styles.kpiRow}>
            <View style={[styles.tile, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Text style={[styles.tileLbl, { color: theme.textMuted }]}>Total Payable</Text>
              <Text style={[styles.tileVal, { color: theme.text }]}>
                {formatInrCompact(c.totalPayable)}
              </Text>
            </View>
            <View style={[styles.tile, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Text style={[styles.tileLbl, { color: theme.textMuted }]}>Max Aging</Text>
              <Text style={[styles.tileVal, { color: '#EF4444' }]}>
                {details.agingSummary.maxDays}d
              </Text>
            </View>
            <View style={[styles.tile, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Text style={[styles.tileLbl, { color: theme.textMuted }]}>Pending Bills</Text>
              <Text style={[styles.tileVal, { color: Brand.orange }]}>
                {c.pendingBillsCount}
              </Text>
            </View>
          </View>

          {/* Vendor Contact & GST Profile */}
          <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={[styles.cardTitle, { color: theme.text }]}>Vendor Profile</Text>
            {!!c.gstin && (
              <Text style={[styles.metaLine, { color: theme.textSecondary }]}>
                GSTIN: <Text style={{ fontWeight: '700', color: theme.text }}>{c.gstin}</Text>
              </Text>
            )}
            {!!c.mobileNo && (
              <TouchableOpacity onPress={() => Linking.openURL(`tel:${c.mobileNo}`)}>
                <Text style={[styles.metaLine, { color: '#10B981', fontWeight: '700' }]}>
                  Phone: {c.mobileNo}
                </Text>
              </TouchableOpacity>
            )}
            {!!c.email && (
              <Text style={[styles.metaLine, { color: theme.textSecondary }]}>Email: {c.email}</Text>
            )}
            {!!c.bankAccount && (
              <Text style={[styles.metaLine, { color: theme.textSecondary }]}>
                Bank A/C: {c.bankAccount}
              </Text>
            )}
            {!!c.address && (
              <Text style={[styles.metaLine, { color: theme.textMuted }]}>{c.address}</Text>
            )}
          </View>

          {/* 5-Bucket Breakdown */}
          {bd && (
            <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Text style={[styles.cardTitle, { color: theme.text }]}>Aging Breakdown</Text>
              <View style={styles.bucketRow}>
                {[
                  { lbl: '0-30d', val: bd.b0_30, col: '#10B981' },
                  { lbl: '31-60d', val: bd.b31_60, col: '#F59E0B' },
                  { lbl: '61-90d', val: bd.b61_90, col: '#F97316' },
                  { lbl: '91-180d', val: bd.b91_180, col: '#EF4444' },
                  { lbl: '180+d', val: bd.b180Plus, col: '#DC2626' },
                ].map((b) => (
                  <View key={b.lbl} style={[styles.bucketPill, { backgroundColor: theme.surface }]}>
                    <Text style={{ fontSize: 10, color: theme.textMuted }}>{b.lbl}</Text>
                    <Text style={{ fontSize: 11.5, fontWeight: '800', color: b.col }}>
                      {formatInrCompact(b.val)}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Sub-Tabs */}
          <View style={styles.subTabs}>
            <TouchableOpacity
              onPress={() => setTab('BILLS')}
              style={[
                styles.subTabBtn,
                {
                  backgroundColor: tab === 'BILLS' ? Brand.orange : theme.card,
                  borderColor: tab === 'BILLS' ? Brand.orange : theme.border,
                },
              ]}
            >
              <Text style={{ fontSize: 12, fontWeight: '800', color: tab === 'BILLS' ? '#111111' : theme.textSecondary }}>
                Unsettled Bills ({details.bills.length})
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setTab('VOUCHERS')}
              style={[
                styles.subTabBtn,
                {
                  backgroundColor: tab === 'VOUCHERS' ? Brand.orange : theme.card,
                  borderColor: tab === 'VOUCHERS' ? Brand.orange : theme.border,
                },
              ]}
            >
              <Text style={{ fontSize: 12, fontWeight: '800', color: tab === 'VOUCHERS' ? '#111111' : theme.textSecondary }}>
                Recent Vouchers ({details.recentVouchers.length})
              </Text>
            </TouchableOpacity>
          </View>

          {tab === 'BILLS' ? (
            details.bills.length === 0 ? (
              <Text style={{ fontSize: 12, color: theme.textMuted, textAlign: 'center', paddingVertical: 14 }}>
                No unsettled bill references.
              </Text>
            ) : (
              details.bills.map((b, i) => (
                <View
                  key={`${b.billRef}-${i}`}
                  style={[styles.rowCard, { backgroundColor: theme.card, borderColor: theme.border }]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 13, fontWeight: '800', color: theme.text }}>
                      {b.billRef || b.voucherNumber || 'On Account'}
                    </Text>
                    <Text style={{ fontSize: 11, color: theme.textMuted }}>
                      Bill: {formatDateIn(b.billDate)} · Due: {formatDateIn(b.dueDate)}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={{ fontSize: 13, fontWeight: '900', color: theme.text }}>
                      {formatInrFull(b.amount)}
                    </Text>
                    <Text
                      style={{
                        fontSize: 10.5,
                        fontWeight: '800',
                        color: b.overdueDays > 90 ? '#EF4444' : b.overdueDays > 30 ? '#F59E0B' : '#10B981',
                      }}
                    >
                      {b.overdueDays}d overdue
                    </Text>
                  </View>
                </View>
              ))
            )
          ) : details.recentVouchers.length === 0 ? (
            <Text style={{ fontSize: 12, color: theme.textMuted, textAlign: 'center', paddingVertical: 14 }}>
              No recent transactions synced.
            </Text>
          ) : (
            details.recentVouchers.map((v, i) => (
              <View
                key={`${v.id}-${i}`}
                style={[styles.rowCard, { backgroundColor: theme.card, borderColor: theme.border }]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 12.5, fontWeight: '800', color: theme.text }}>
                    {v.voucherType} #{v.voucherNumber || '—'}
                  </Text>
                  <Text style={{ fontSize: 11, color: theme.textMuted }}>
                    {formatDateIn(v.date)}
                    {v.narration ? ` · ${v.narration}` : ''}
                  </Text>
                </View>
                <Text style={{ fontSize: 13, fontWeight: '900', color: Brand.orange }}>
                  {formatInrFull(v.amount)}
                </Text>
              </View>
            ))
          )}
        </View>
      ) : null}
    </TallyBottomSheet>
  );
};

const styles = StyleSheet.create({
  centerBox: { paddingVertical: 42, alignItems: 'center', gap: 10 },
  kpiRow: { flexDirection: 'row', gap: 8 },
  tile: { flex: 1, borderRadius: 12, borderWidth: 1, padding: 10 },
  tileLbl: { fontSize: 10, fontWeight: '600' },
  tileVal: { fontSize: 14, fontWeight: '900', marginTop: 3 },
  card: { borderRadius: 14, borderWidth: 1, padding: 12, gap: 5 },
  cardTitle: { fontSize: 13, fontWeight: '800', marginBottom: 2 },
  metaLine: { fontSize: 12 },
  bucketRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  bucketPill: { paddingHorizontal: 9, paddingVertical: 6, borderRadius: 9, minWidth: '30%' },
  subTabs: { flexDirection: 'row', gap: 8 },
  subTabBtn: { flex: 1, height: 36, borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  rowCard: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 12, borderWidth: 1, padding: 11 },
  footerRow: { flexDirection: 'row', gap: 10 },
  waBtn: {
    flex: 1,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#25D366',
    backgroundColor: 'rgba(37, 211, 102, 0.14)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  copyBtn: {
    flex: 1,
    height: 42,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
});
