// Breadcrumb: bas_mobile/src/components/admin/tally-sync/TallySyncDetailModals.tsx

import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import { TallyBottomSheet, formatDateIn, formatInrCompact, formatInrFull } from '../tally-suite';
import { TallyCompleteLedgerItem, TallyCompleteVoucherItem } from './tallySyncTypes';

/* ========================================================================== */
/* 1. COMPLETE LEDGER DETAIL MODAL                                            */
/* ========================================================================== */

export const TallyLedgerDetailModal: React.FC<{
  visible: boolean;
  ledger: TallyCompleteLedgerItem | null;
  onClose: () => void;
}> = ({ visible, ledger, onClose }) => {
  const { theme } = useTheme();
  if (!ledger) return null;

  const uniqueGstins = Array.from(
    new Set([ledger.gstin, ...(ledger.gstins || [])].filter(Boolean))
  );

  return (
    <TallyBottomSheet
      visible={visible}
      onClose={onClose}
      title={ledger.name}
      subtitle={`${ledger.parent || 'Group'}${ledger.primaryGroup ? ` (${ledger.primaryGroup})` : ''} · GUID: ${ledger.guid}`}
    >
      <View style={{ gap: 11, paddingBottom: 18 }}>
        {/* 5 Balance Tiles */}
        <View style={styles.grid}>
          {[
            { lbl: 'Opening Bal', val: formatInrFull(ledger.openingBalance) },
            { lbl: 'Total Debit', val: formatInrCompact(ledger.periodDebit) },
            { lbl: 'Total Credit', val: formatInrCompact(ledger.periodCredit) },
            { lbl: 'Closing Bal', val: formatInrFull(ledger.closingBalance) },
            { lbl: 'Vouchers', val: String(ledger.voucherCount ?? 0) },
          ].map((t) => (
            <View
              key={t.lbl}
              style={[styles.tile, { backgroundColor: theme.card, borderColor: theme.border }]}
            >
              <Text style={{ fontSize: 10, color: theme.textMuted, fontWeight: '700' }}>{t.lbl}</Text>
              <Text style={{ fontSize: 13.5, fontWeight: '900', color: Brand.orange }}>{t.val}</Text>
            </View>
          ))}
        </View>

        {/* Tax & GST Statutory */}
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Text style={[styles.secTitle, { color: theme.text }]}>Tax & GST Statutory</Text>
          <Text style={{ fontSize: 12, color: theme.textSecondary }}>
            GSTINs: {uniqueGstins.length ? uniqueGstins.join(', ') : '—'}
          </Text>
          <Text style={{ fontSize: 12, color: theme.textSecondary }}>
            PAN: {ledger.pan || '—'} · Reg Type: {ledger.gstRegistrationType || '—'}
          </Text>
          {(ledger.gstDutyHead || ledger.taxRate !== undefined) && (
            <Text style={{ fontSize: 12, color: theme.textSecondary }}>
              Duty Head: {ledger.gstDutyHead || '—'} · Tax Rate: {ledger.taxRate ?? 0}%
            </Text>
          )}
        </View>

        {/* Contact & Address */}
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Text style={[styles.secTitle, { color: theme.text }]}>Contact & Address</Text>
          <Text style={{ fontSize: 12, color: theme.textSecondary }}>
            Mailing: {ledger.mailingName || ledger.name} · State: {ledger.state || '—'} {ledger.pincode || ''}
          </Text>
          <Text style={{ fontSize: 12, color: theme.textSecondary }}>
            Phone: {ledger.phone || '—'} · Email: {ledger.email || '—'}
          </Text>
          {!!ledger.address && (
            <Text style={{ fontSize: 11.5, color: theme.textMuted }}>{ledger.address}</Text>
          )}
        </View>

        {/* Banking & Controls */}
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Text style={[styles.secTitle, { color: theme.text }]}>Banking & Controls</Text>
          <Text style={{ fontSize: 12, color: theme.textSecondary }}>
            Bank: {ledger.bankName || '—'} · A/C: {ledger.bankAccountNumber || '—'} · IFSC: {ledger.bankIfsc || '—'}
          </Text>
          <Text style={{ fontSize: 12, color: theme.textSecondary }}>
            Credit Limit: {ledger.creditLimit || '—'} · Credit Period: {ledger.creditPeriod || '—'}
          </Text>
          <Text style={{ fontSize: 11.5, color: theme.textMuted }}>
            Bill-Wise: {ledger.isBillWiseOn ? 'Yes' : 'No'} · Cost Centres: {ledger.isCostCentresOn ? 'Yes' : 'No'}
          </Text>
        </View>

        {/* GST Reg History */}
        {(ledger.gstRegDetails?.length || 0) > 0 && (
          <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={[styles.secTitle, { color: theme.text }]}>GST Registration History</Text>
            {ledger.gstRegDetails!.map((g, i) => (
              <Text key={i} style={{ fontSize: 11.5, color: theme.textSecondary }}>
                {g.applicableFrom}: {g.gstin} ({g.gstRegistrationType || ''} · {g.placeOfSupply || ''})
              </Text>
            ))}
          </View>
        )}

        {/* Raw XML Fields */}
        {ledger.rawFields && Object.keys(ledger.rawFields).length > 0 && (
          <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={[styles.secTitle, { color: theme.text }]}>All Synced Tally Fields</Text>
            {Object.entries(ledger.rawFields).slice(0, 40).map(([k, v]) => (
              <View key={k} style={styles.rowBetween}>
                <Text style={{ fontSize: 11, color: theme.textMuted, flex: 1 }}>{k}</Text>
                <Text style={{ fontSize: 11, color: theme.textSecondary, flex: 1, textAlign: 'right' }}>
                  {String(v ?? '')}
                </Text>
              </View>
            ))}
          </View>
        )}
      </View>
    </TallyBottomSheet>
  );
};

/* ========================================================================== */
/* 2. COMPLETE VOUCHER 4-TAB DETAIL MODAL                                     */
/* ========================================================================== */

export const TallyVoucherCompleteDetailModal: React.FC<{
  visible: boolean;
  voucher: TallyCompleteVoucherItem | null;
  onClose: () => void;
}> = ({ visible, voucher, onClose }) => {
  const { theme } = useTheme();
  const [tab, setTab] = useState<'LEDGERS' | 'INVENTORY' | 'OVERVIEW' | 'RAW_ALL'>('LEDGERS');
  const [rawSearch, setRawSearch] = useState('');

  const rawEntries = useMemo(() => {
    const entries = Object.entries(voucher?.headerFields || {});
    if (!rawSearch.trim()) return entries;
    const q = rawSearch.toLowerCase();
    return entries.filter(([k, v]) => k.toLowerCase().includes(q) || String(v).toLowerCase().includes(q));
  }, [voucher, rawSearch]);

  if (!voucher) return null;

  return (
    <TallyBottomSheet
      visible={visible}
      onClose={onClose}
      title={`${voucher.voucherType} #${voucher.voucherNumber || '—'}`}
      subtitle={`${formatDateIn(voucher.date)} · ${voucher.partyLedgerName || 'Cash/Self'} · ${formatInrFull(voucher.amount)}`}
    >
      <View style={{ gap: 11, paddingBottom: 20 }}>
        {/* Status Badges */}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {voucher.isInvoice && <View style={styles.tag}><Text style={styles.tagTxt}>Tax Invoice</Text></View>}
          {voucher.isCanceled && <View style={[styles.tag, { backgroundColor: 'rgba(239,68,68,0.16)' }]}><Text style={[styles.tagTxt, { color: '#EF4444' }]}>Cancelled</Text></View>}
          {voucher.isOptional && <View style={[styles.tag, { backgroundColor: 'rgba(245,158,11,0.16)' }]}><Text style={[styles.tagTxt, { color: '#F59E0B' }]}>Optional</Text></View>}
          {voucher.isReverseChargeApplicable && <View style={styles.tag}><Text style={styles.tagTxt}>RCM</Text></View>}
        </View>

        {/* Tabs */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
          {[
            { k: 'LEDGERS', l: `Ledgers (${voucher.ledgerEntries?.length || 0})` },
            { k: 'INVENTORY', l: `Inventory (${voucher.inventoryEntries?.length || 0})` },
            { k: 'OVERVIEW', l: 'E-Way & Header' },
            { k: 'RAW_ALL', l: 'Raw XML' },
          ].map((t) => (
            <TouchableOpacity
              key={t.k}
              onPress={() => setTab(t.k as any)}
              style={[
                styles.tabBtn,
                { backgroundColor: tab === t.k ? Brand.orange : theme.card, borderColor: theme.border },
              ]}
            >
              <Text style={{ fontSize: 11.5, fontWeight: '800', color: tab === t.k ? '#ffffff' : theme.textSecondary }}>
                {t.l}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {tab === 'LEDGERS' &&
          (voucher.ledgerEntries || []).map((le, idx) => (
            <View key={idx} style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <View style={styles.rowBetween}>
                <Text style={{ fontSize: 13, fontWeight: '800', color: theme.text, flex: 1 }}>
                  {le.ledgerName}
                </Text>
                <Text style={{ fontSize: 13, fontWeight: '900', color: le.drCr === 'Dr' ? '#EF4444' : '#10B981' }}>
                  {formatInrFull(le.absAmount ?? Math.abs(le.amount))} {le.drCr}
                </Text>
              </View>
              {(le.billAllocations || []).map((b, bi) => (
                <Text key={bi} style={{ fontSize: 11, color: Brand.orange }}>
                  Bill: [{b.billType}] {b.billName} · {formatInrFull(b.amount)} {b.drCr}
                </Text>
              ))}
              {(le.bankAllocations || []).map((bk, bki) => (
                <Text key={bki} style={{ fontSize: 11, color: '#38BDF8' }}>
                  Bank: {bk.transactionType || bk.transferMode} {bk.instrumentNumber || ''} · {bk.bankName || ''} · {formatInrFull(bk.amount)}
                </Text>
              ))}
              {(le.costCentreAllocations || []).map((cc, ci) => (
                <Text key={ci} style={{ fontSize: 11, color: '#C084FC' }}>
                  CC: {cc.costCentreName} · {formatInrFull(cc.amount)}
                </Text>
              ))}
            </View>
          ))}

        {tab === 'INVENTORY' &&
          ((voucher.inventoryEntries?.length || 0) === 0 ? (
            <Text style={{ fontSize: 12, color: theme.textMuted, textAlign: 'center', paddingVertical: 16 }}>
              No inventory items attached to this voucher.
            </Text>
          ) : (
            voucher.inventoryEntries.map((inv, idx) => (
              <View key={idx} style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
                <View style={styles.rowBetween}>
                  <Text style={{ fontSize: 13, fontWeight: '800', color: theme.text, flex: 1 }}>
                    {inv.stockItemName}
                  </Text>
                  <Text style={{ fontSize: 13, fontWeight: '900', color: Brand.orange }}>
                    {formatInrFull(inv.amount)}
                  </Text>
                </View>
                <Text style={{ fontSize: 11.5, color: theme.textSecondary }}>
                  Qty: {inv.billedQty || inv.actualQty || '—'} · Rate: {inv.rate || '—'} · Godown: {inv.godownName || '—'}
                  {inv.hsnCode ? ` · HSN ${inv.hsnCode}` : ''}
                </Text>
                {(inv.batchAllocations || []).map((bt, bi) => (
                  <Text key={bi} style={{ fontSize: 11, color: theme.textMuted }}>
                    Batch {bt.batchName}: {bt.billedQty || bt.actualQty} ({bt.godownName}) = {formatInrFull(bt.amount)}
                  </Text>
                ))}
              </View>
            ))
          ))}

        {tab === 'OVERVIEW' && (
          <View style={{ gap: 10 }}>
            <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Text style={[styles.secTitle, { color: theme.text }]}>Party & Statutory</Text>
              <Text style={{ fontSize: 12, color: theme.textSecondary }}>
                Party: {voucher.partyLedgerName || '—'} · GSTIN: {voucher.partyGstin || '—'}
              </Text>
              <Text style={{ fontSize: 12, color: theme.textSecondary }}>
                Place of Supply: {voucher.placeOfSupply || voucher.partyState || '—'} · Ref: {voucher.reference || '—'}
              </Text>
            </View>
            <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Text style={[styles.secTitle, { color: theme.text }]}>E-Invoice, E-Way & Dispatch</Text>
              <Text style={{ fontSize: 12, color: theme.textSecondary }}>
                IRN: {voucher.irn || '—'} · Ack: {voucher.irnAckNo || '—'}
              </Text>
              <Text style={{ fontSize: 12, color: theme.textSecondary }}>
                E-Way Bill: {voucher.eWayBillNo || '—'} · Vehicle: {voucher.vehicleNo || '—'}
              </Text>
              <Text style={{ fontSize: 12, color: theme.textSecondary }}>
                Dispatched: {voucher.dispatchedThrough || '—'} · Dest: {voucher.destination || '—'}
              </Text>
            </View>
            {!!voucher.narration && (
              <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
                <Text style={[styles.secTitle, { color: theme.text }]}>Narration</Text>
                <Text style={{ fontSize: 12, color: theme.textSecondary }}>{voucher.narration}</Text>
              </View>
            )}
          </View>
        )}

        {tab === 'RAW_ALL' && (
          <View style={{ gap: 8 }}>
            <TextInput
              value={rawSearch}
              onChangeText={setRawSearch}
              placeholder="Filter XML fields..."
              placeholderTextColor={theme.textMuted}
              style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
            />
            <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
              {rawEntries.slice(0, 60).map(([k, v]) => (
                <View key={k} style={styles.rowBetween}>
                  <Text style={{ fontSize: 11, color: theme.textMuted, flex: 1 }}>{k}</Text>
                  <Text style={{ fontSize: 11, color: theme.textSecondary, flex: 1, textAlign: 'right' }}>
                    {String(v ?? '')}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}
      </View>
    </TallyBottomSheet>
  );
};

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  tile: { width: '48.5%', borderRadius: 11, borderWidth: 1, padding: 9, gap: 2 },
  card: { borderRadius: 12, borderWidth: 1, padding: 11, gap: 5 },
  secTitle: { fontSize: 13, fontWeight: '800' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  tag: { backgroundColor: primaryAlpha(0.16), paddingHorizontal: 8, paddingVertical: 2.5, borderRadius: 7 },
  tagTxt: { fontSize: 10.5, fontWeight: '800', color: Brand.orange },
  tabBtn: { paddingHorizontal: 11, paddingVertical: 7, borderRadius: 10, borderWidth: 1 },
  input: { height: 38, borderRadius: 10, borderWidth: 1, paddingHorizontal: 10, fontSize: 12.5 },
});
