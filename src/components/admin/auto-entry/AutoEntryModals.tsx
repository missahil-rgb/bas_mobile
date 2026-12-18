// Breadcrumb: bas_mobile/src/components/admin/auto-entry/AutoEntryModals.tsx

import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import { TallyBottomSheet, formatInrFull } from '../tally-suite';
import {
  IPlannedVoucher,
  ITallyMasterLedger,
  IVoucherEntryLine,
  VoucherType,
} from './autoEntryTypes';

/* 1. VOUCHER SPLIT / NARRATION / LEDGER EDITOR */
export const AutoEntryVoucherEditModal: React.FC<{
  visible: boolean;
  voucher: IPlannedVoucher | null;
  ledgers: ITallyMasterLedger[];
  onClose: () => void;
  onSave: (patch: Partial<IPlannedVoucher>) => Promise<void>;
}> = ({ visible, voucher, ledgers, onClose, onSave }) => {
  const { theme } = useTheme();
  const [vtype, setVtype] = useState<VoucherType>('Payment');
  const [date, setDate] = useState('');
  const [narration, setNarration] = useState('');
  const [entries, setEntries] = useState<IVoucherEntryLine[]>([]);
  const [pickIdx, setPickIdx] = useState<number | null>(null);
  const [ledgerSearch, setLedgerSearch] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!visible || !voucher) return;
    setVtype(voucher.vtype);
    setDate(voucher.date || '');
    setNarration(voucher.narration || '');
    setEntries((voucher.entries || []).map((e) => ({ ...e })));
    setPickIdx(null);
  }, [visible, voucher]);

  const filteredLedgers = useMemo(() => {
    const q = ledgerSearch.trim().toLowerCase();
    return (q ? ledgers.filter((l) => l.name.toLowerCase().includes(q) || l.parent.toLowerCase().includes(q)) : ledgers).slice(0, 60);
  }, [ledgers, ledgerSearch]);

  if (!voucher) return null;

  const net = entries.reduce((s, e) => s + Number(e.amount || 0), 0);
  const balanced = Math.abs(net) <= 0.02;

  return (
    <TallyBottomSheet
      visible={visible}
      onClose={onClose}
      title={`Edit Entry · ${voucher.docNo || voucher.date}`}
      subtitle={`Amount ${formatInrFull(voucher.amount)} · Net Δ ${net.toFixed(2)}`}
      footer={
        <TouchableOpacity
          disabled={saving || !balanced}
          onPress={async () => {
            setSaving(true);
            try {
              await onSave({ vtype, date, narration, entries, include: true });
              onClose();
            } finally {
              setSaving(false);
            }
          }}
          style={[
            styles.saveBtn,
            { backgroundColor: balanced ? Brand.orange : theme.border, opacity: saving ? 0.7 : 1 },
          ]}
        >
          {saving ? (
            <ActivityIndicator size="small" color="#ffffff" />
          ) : (
            <Text style={{ fontSize: 13.5, fontWeight: '800', color: balanced ? '#ffffff' : theme.textMuted }}>
              {balanced ? 'Save & Auto-Train' : `Unbalanced (Diff ${net.toFixed(2)})`}
            </Text>
          )}
        </TouchableOpacity>
      }
    >
      {pickIdx !== null ? (
        <View style={{ gap: 8, paddingBottom: 14 }}>
          <View style={styles.rowBetween}>
            <Text style={{ fontSize: 13, fontWeight: '800', color: Brand.orange }}>
              Pick Ledger for Line #{pickIdx + 1}
            </Text>
            <TouchableOpacity onPress={() => setPickIdx(null)}>
              <Text style={{ fontSize: 12, color: theme.textMuted }}>Cancel</Text>
            </TouchableOpacity>
          </View>
          <TextInput
            value={ledgerSearch}
            onChangeText={setLedgerSearch}
            placeholder="Search Tally master ledger..."
            placeholderTextColor={theme.textMuted}
            style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
          />
          {filteredLedgers.map((l, idx) => (
            <TouchableOpacity
              key={`${l.name}-${idx}`}
              onPress={() => {
                setEntries((prev) =>
                  prev.map((line, i) =>
                    i === pickIdx ? { ...line, ledger: l.name, group: l.parent, exists: true } : line
                  )
                );
                setPickIdx(null);
              }}
              style={[styles.pickRow, { backgroundColor: theme.card, borderColor: theme.border }]}
            >
              <Text style={{ fontSize: 13, fontWeight: '700', color: theme.text }}>{l.name}</Text>
              <Text style={{ fontSize: 11, color: theme.textMuted }}>{l.parent}</Text>
            </TouchableOpacity>
          ))}
        </View>
      ) : (
        <View style={{ gap: 10, paddingBottom: 16 }}>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {(['Payment', 'Receipt', 'Contra', 'Journal'] as VoucherType[]).map((vt) => (
              <TouchableOpacity
                key={vt}
                onPress={() => setVtype(vt)}
                style={[
                  styles.chip,
                  { backgroundColor: vtype === vt ? Brand.orange : theme.card, borderColor: theme.border },
                ]}
              >
                <Text style={{ fontSize: 11.5, fontWeight: '800', color: vtype === vt ? '#ffffff' : theme.textSecondary }}>
                  {vt}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={[styles.lbl, { color: theme.textMuted }]}>Voucher Date (YYYY-MM-DD)</Text>
          <TextInput
            value={date}
            onChangeText={setDate}
            style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
          />

          <Text style={[styles.lbl, { color: theme.textMuted }]}>Narration</Text>
          <TextInput
            value={narration}
            onChangeText={setNarration}
            multiline
            style={[styles.textArea, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
          />

          <View style={styles.rowBetween}>
            <Text style={[styles.lbl, { color: theme.textMuted }]}>Ledger Splits (-Dr / +Cr)</Text>
            <TouchableOpacity
              onPress={() =>
                setEntries((prev) => [...prev, { ledger: 'Suspense A/c', amount: -net, group: 'Suspense A/c', exists: false }])
              }
            >
              <Text style={{ fontSize: 11.5, fontWeight: '800', color: Brand.orange }}>+ Add Line</Text>
            </TouchableOpacity>
          </View>

          {entries.map((line, i) => (
            <View key={i} style={[styles.lineBox, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <View style={styles.rowBetween}>
                <TouchableOpacity onPress={() => setPickIdx(i)} style={{ flex: 1 }}>
                  <Text style={{ fontSize: 12.5, fontWeight: '700', color: Brand.orange }}>
                    {line.ledger} ▾
                  </Text>
                </TouchableOpacity>
                {entries.length > 2 && (
                  <TouchableOpacity onPress={() => setEntries((prev) => prev.filter((_, idx) => idx !== i))}>
                    <Feather name="trash-2" size={14} color="#EF4444" />
                  </TouchableOpacity>
                )}
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text style={{ fontSize: 11.5, fontWeight: '800', color: line.amount < 0 ? '#EF4444' : '#10B981', width: 24 }}>
                  {line.amount < 0 ? 'Dr' : 'Cr'}
                </Text>
                <TextInput
                  value={String(line.amount)}
                  onChangeText={(txt) => {
                    const num = parseFloat(txt);
                    setEntries((prev) =>
                      prev.map((l, idx) =>
                        idx === i ? { ...l, amount: Number.isNaN(num) ? 0 : num } : l
                      )
                    );
                  }}
                  keyboardType="numeric"
                  style={[styles.input, { flex: 1, height: 36, backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
                />
              </View>
            </View>
          ))}
        </View>
      )}
    </TallyBottomSheet>
  );
};

/* 2. CREATE CUSTOM NARRATION RULE MODAL */
export const AutoEntryCreateRuleModal: React.FC<{
  visible: boolean;
  voucher: IPlannedVoucher | null;
  onClose: () => void;
  onSubmit: (body: { name: string; keyword: string; targetLedger: string; targetGroup: string }) => Promise<void>;
}> = ({ visible, voucher, onClose, onSubmit }) => {
  const { theme } = useTheme();
  const [name, setName] = useState('');
  const [keyword, setKeyword] = useState('');
  const [targetLedger, setTargetLedger] = useState('');
  const [targetGroup, setTargetGroup] = useState('Indirect Expenses');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!visible || !voucher) return;
    const counter = voucher.entries?.find((e) => e.ledger !== voucher.bankLedger);
    setName(voucher.party || 'Custom Bank Rule');
    setKeyword(voucher.party || voucher.rawNarration.slice(0, 24));
    setTargetLedger(counter?.ledger || voucher.party || '');
    setTargetGroup(counter?.group || (voucher.side === 'deposit' ? 'Indirect Incomes' : 'Indirect Expenses'));
  }, [visible, voucher]);

  return (
    <TallyBottomSheet
      visible={visible}
      onClose={onClose}
      title="Save Custom Narration Rule"
      footer={
        <TouchableOpacity
          disabled={saving}
          onPress={async () => {
            if (!name.trim() || !keyword.trim() || !targetLedger.trim()) {
              Alert.alert('Missing Fields', 'Enter Rule Name, Keyword, and Target Ledger.');
              return;
            }
            setSaving(true);
            try {
              await onSubmit({
                name: name.trim(),
                keyword: keyword.trim(),
                targetLedger: targetLedger.trim(),
                targetGroup: targetGroup.trim(),
              });
              onClose();
            } finally {
              setSaving(false);
            }
          }}
          style={[styles.saveBtn, { backgroundColor: Brand.orange }]}
        >
          <Text style={{ fontSize: 13.5, fontWeight: '800', color: '#ffffff' }}>
            {saving ? 'Saving...' : 'Save & Re-Apply'}
          </Text>
        </TouchableOpacity>
      }
    >
      <View style={{ gap: 9, paddingBottom: 14 }}>
        <Text style={[styles.lbl, { color: theme.textMuted }]}>Rule Name</Text>
        <TextInput value={name} onChangeText={setName} style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]} />
        <Text style={[styles.lbl, { color: theme.textMuted }]}>Match Keyword</Text>
        <TextInput value={keyword} onChangeText={setKeyword} style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]} />
        <Text style={[styles.lbl, { color: theme.textMuted }]}>Target Tally Ledger</Text>
        <TextInput value={targetLedger} onChangeText={setTargetLedger} style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]} />
        <Text style={[styles.lbl, { color: theme.textMuted }]}>Target Group</Text>
        <TextInput value={targetGroup} onChangeText={setTargetGroup} style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]} />
      </View>
    </TallyBottomSheet>
  );
};

const styles = StyleSheet.create({
  input: { height: 40, borderRadius: 10, borderWidth: 1, paddingHorizontal: 11, fontSize: 13 },
  textArea: { minHeight: 62, borderRadius: 10, borderWidth: 1, paddingHorizontal: 11, paddingVertical: 8, fontSize: 13, textAlignVertical: 'top' },
  chip: { flex: 1, height: 34, borderRadius: 9, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  lbl: { fontSize: 10.5, fontWeight: '700', textTransform: 'uppercase' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  lineBox: { borderRadius: 11, borderWidth: 1, padding: 10, gap: 7 },
  pickRow: { borderRadius: 10, borderWidth: 1, padding: 10 },
  saveBtn: { height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
