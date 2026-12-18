// Breadcrumb: bas_mobile/src/components/admin/memo-verify/MemoVerifyModals.tsx

import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import { Calendar } from '../../common/Calendar';
import { TallyBottomSheet, formatInrFull } from '../tally-suite';
import { memoVerifyService } from './memoVerifyService';
import {
  BulkVerifyResponse,
  MemoTallyVerificationItem,
} from './memoVerifyTypes';

/* ========================================================================== */
/* 1. SEARCHABLE TALLY LEDGER PICKER MODAL                                    */
/* ========================================================================== */

export const TallyLedgerPickerModal: React.FC<{
  visible: boolean;
  onClose: () => void;
  title?: string;
  ledgers: Array<{ name: string; parent: string | null }>;
  onSelect: (ledger: { name: string; parent: string | null }) => void;
}> = ({ visible, onClose, title = 'Select Tally Ledger', ledgers, onSelect }) => {
  const { theme } = useTheme();
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (visible) setSearch('');
  }, [visible]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const src = q
      ? ledgers.filter(
          (l) =>
            l.name.toLowerCase().includes(q) ||
            (l.parent || '').toLowerCase().includes(q)
        )
      : ledgers;
    return src.slice(0, 80);
  }, [ledgers, search]);

  return (
    <TallyBottomSheet visible={visible} onClose={onClose} title={title}>
      <TextInput
        value={search}
        onChangeText={setSearch}
        placeholder="Search Tally ledger or group..."
        placeholderTextColor={theme.textMuted}
        style={[
          styles.input,
          { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text, marginBottom: 10 },
        ]}
      />
      <View style={{ gap: 7, paddingBottom: 18 }}>
        {filtered.map((l, idx) => (
          <TouchableOpacity
            key={`${l.name}-${idx}`}
            onPress={() => {
              onSelect(l);
              onClose();
            }}
            style={[styles.ledgerPickRow, { backgroundColor: theme.card, borderColor: theme.border }]}
          >
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 13, fontWeight: '700', color: theme.text }}>{l.name}</Text>
              {!!l.parent && (
                <Text style={{ fontSize: 11, color: theme.textMuted }}>{l.parent}</Text>
              )}
            </View>
            <Feather name="check-circle" size={16} color={Brand.orange} />
          </TouchableOpacity>
        ))}
        {filtered.length === 0 && (
          <Text style={{ fontSize: 12.5, color: theme.textMuted, textAlign: 'center', paddingVertical: 20 }}>
            No matching ledgers found.
          </Text>
        )}
      </View>
    </TallyBottomSheet>
  );
};

/* ========================================================================== */
/* 2. VERIFY / INSPECT MODAL                                                  */
/* ========================================================================== */

export const MemoVerifyActionModal: React.FC<{
  visible: boolean;
  item: MemoTallyVerificationItem | null;
  apiUrl: string;
  token?: string | null;
  selectedCompany: string;
  agentStatus?: {
    agentReachable: boolean;
    tallyReachable: boolean;
    openCompanies: string[];
  };
  ledgers: Array<{ name: string; parent: string | null }>;
  onClose: () => void;
  onSuccess: () => void;
}> = ({
  visible,
  item,
  apiUrl,
  token,
  selectedCompany,
  agentStatus,
  ledgers,
  onClose,
  onSuccess,
}) => {
  const { theme } = useTheme();
  const [mode, setMode] = useState<'LIVE_TALLY_PUSH' | 'MANUAL_VERIFIED'>('LIVE_TALLY_PUSH');
  const [companyName, setCompanyName] = useState('');
  const [voucherDate, setVoucherDate] = useState('');
  const [voucherType, setVoucherType] = useState('Sales');
  const [partyLedgerName, setPartyLedgerName] = useState('');
  const [partyGroup, setPartyGroup] = useState('Sundry Debtors');
  const [incomeLedgerName, setIncomeLedgerName] = useState('');
  const [incomeGroup, setIncomeGroup] = useState('Indirect Incomes');
  const [receiptLedgerName, setReceiptLedgerName] = useState('Cash');
  const [tentativeFees, setTentativeFees] = useState('');
  const [advance, setAdvance] = useState('');
  const [createReceipt, setCreateReceipt] = useState(false);
  const [postFeeAdj, setPostFeeAdj] = useState(false);
  const [adjAmount, setAdjAmount] = useState('');
  const [postReversal, setPostReversal] = useState(false);
  const [revAmount, setRevAmount] = useState('');
  const [allowEduShift, setAllowEduShift] = useState(true);
  const [narration, setNarration] = useState('');
  const [remarks, setRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [calOpen, setCalOpen] = useState(false);
  const [ledgerPickTarget, setLedgerPickTarget] = useState<'PARTY' | 'INCOME' | null>(null);

  useEffect(() => {
    if (!visible || !item) return;
    setMode('LIVE_TALLY_PUSH');
    setCompanyName(item.targetCompanyName || selectedCompany || '');
    setVoucherDate(
      item.voucherDate ? String(item.voucherDate).slice(0, 10) : new Date().toISOString().slice(0, 10)
    );
    setVoucherType(item.voucherType || 'Sales');
    setPartyLedgerName(item.matchedTallyLedger || item.partyLedgerName || '');
    setPartyGroup('Sundry Debtors');
    setIncomeLedgerName(item.incomeLedgerName || item.workType || 'Professional Fees');
    setIncomeGroup('Indirect Incomes');
    setReceiptLedgerName(item.receiptLedgerName || 'Cash');
    setTentativeFees(String(item.tentativeFees ?? 0));
    setAdvance(String(item.advance ?? 0));
    setCreateReceipt((item.advance || 0) > 0);
    setPostFeeAdj(false);
    setAdjAmount('0');
    setPostReversal(false);
    setRevAmount(String(item.tentativeFees ?? 0));
    setAllowEduShift(true);
    setNarration(item.narration || '');
    setRemarks(item.remarks || '');
  }, [visible, item, selectedCompany]);

  if (!item) return null;

  const isReadOnly = item.verificationStatus !== 'PENDING';
  const companyOpen =
    agentStatus?.tallyReachable &&
    agentStatus?.openCompanies?.some(
      (c) => c.trim().toLowerCase() === companyName.trim().toLowerCase()
    );

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      await memoVerifyService.verifyEntry(apiUrl, token, item.id, {
        companyName: companyName || undefined,
        mode,
        partyLedgerName: partyLedgerName.trim() || undefined,
        partyGroup,
        incomeLedgerName: incomeLedgerName.trim() || undefined,
        incomeGroup,
        receiptLedgerName: receiptLedgerName.trim() || undefined,
        voucherType,
        voucherDate: voucherDate || undefined,
        tentativeFees: tentativeFees ? Number(tentativeFees) : undefined,
        advance: advance ? Number(advance) : undefined,
        narration: narration.trim() || undefined,
        remarks: remarks.trim() || undefined,
        createReceiptForAdvance: createReceipt,
        postFeeAdjustmentVoucher: postFeeAdj,
        adjustmentAmount: adjAmount ? Number(adjAmount) : undefined,
        postReversalInTally: postReversal,
        reversalAmount: revAmount ? Number(revAmount) : undefined,
        allowEduDateShift: allowEduShift,
      });
      Alert.alert(
        'Verified',
        mode === 'LIVE_TALLY_PUSH'
          ? 'Memo verified & pushed to Tally Prime.'
          : 'Memo marked as manually verified.'
      );
      onSuccess();
      onClose();
    } catch (err: any) {
      Alert.alert('Verification Error', err?.message || 'Failed to verify entry.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <TallyBottomSheet
      visible={visible}
      onClose={onClose}
      title={isReadOnly ? `Inspect ${item.memoNo || 'Entry'}` : `Verify ${item.memoNo || 'Entry'}`}
      subtitle={`${item.eventType} · ${item.firmName || item.clientName || 'Client'}`}
      footer={
        !isReadOnly ? (
          <TouchableOpacity
            onPress={handleSubmit}
            disabled={submitting}
            style={[styles.primaryBtn, { backgroundColor: Brand.orange, opacity: submitting ? 0.7 : 1 }]}
          >
            {submitting ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <Text style={styles.primaryBtnTxt}>
                {mode === 'LIVE_TALLY_PUSH' ? 'Verify & Push to Tally' : 'Mark Verified'}
              </Text>
            )}
          </TouchableOpacity>
        ) : undefined
      }
    >
      <View style={{ gap: 11, paddingBottom: 16 }}>
        {!isReadOnly && mode === 'LIVE_TALLY_PUSH' && !companyOpen && (
          <View style={styles.warnBox}>
            <Feather name="alert-triangle" size={14} color="#F59E0B" />
            <Text style={{ fontSize: 11.5, color: '#F59E0B', flex: 1 }}>
              {agentStatus?.agentReachable
                ? `Company "${companyName || 'target'}" may not be open in Tally Prime.`
                : 'Tally Agent is offline. Switch to Manual Verified or open Agent.'}
            </Text>
          </View>
        )}

        {/* Diff Viewer */}
        {item.changedFields?.length > 0 && (
          <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={{ fontSize: 12, fontWeight: '800', color: Brand.orange }}>
              Changed Details (Before → After)
            </Text>
            {item.changedFields.map((cf, i) => (
              <Text key={`${cf.field}-${i}`} style={{ fontSize: 11.5, color: theme.textSecondary }}>
                • {cf.label}: <Text style={{ color: '#EF4444' }}>{cf.oldValue}</Text> →{' '}
                <Text style={{ color: '#10B981', fontWeight: '700' }}>{cf.newValue}</Text>
              </Text>
            ))}
          </View>
        )}

        {/* Verification Mode */}
        {!isReadOnly && (
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {(
              [
                { k: 'LIVE_TALLY_PUSH', lbl: 'Push Live to Tally' },
                { k: 'MANUAL_VERIFIED', lbl: 'Verify Only (Manual)' },
              ] as const
            ).map((opt) => (
              <TouchableOpacity
                key={opt.k}
                onPress={() => setMode(opt.k)}
                style={[
                  styles.modePill,
                  {
                    backgroundColor: mode === opt.k ? Brand.orange : theme.card,
                    borderColor: mode === opt.k ? Brand.orange : theme.border,
                  },
                ]}
              >
                <Text style={{ fontSize: 12, fontWeight: '800', color: mode === opt.k ? '#ffffff' : theme.textSecondary }}>
                  {opt.lbl}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Target Company & Date */}
        <Text style={[styles.lbl, { color: theme.textMuted }]}>Target Tally Company</Text>
        <TextInput
          value={companyName}
          onChangeText={setCompanyName}
          editable={!isReadOnly}
          style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
        />

        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.lbl, { color: theme.textMuted }]}>Voucher Date</Text>
            <TouchableOpacity
              disabled={isReadOnly}
              onPress={() => setCalOpen(true)}
              style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, justifyContent: 'center' }]}
            >
              <Text style={{ fontSize: 13, color: theme.text }}>{voucherDate || 'Select'}</Text>
            </TouchableOpacity>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.lbl, { color: theme.textMuted }]}>Voucher Type</Text>
            <View style={{ flexDirection: 'row', gap: 4 }}>
              {['Sales', 'Journal', 'Credit Note'].map((vt) => (
                <TouchableOpacity
                  key={vt}
                  disabled={isReadOnly}
                  onPress={() => setVoucherType(vt)}
                  style={[
                    styles.miniChip,
                    { backgroundColor: voucherType === vt ? Brand.orange : theme.card, borderColor: theme.border },
                  ]}
                >
                  <Text style={{ fontSize: 10.5, fontWeight: '800', color: voucherType === vt ? '#ffffff' : theme.textSecondary }}>
                    {vt === 'Credit Note' ? 'Cr Note' : vt}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>

        <View style={styles.switchRow}>
          <Text style={{ fontSize: 12, color: theme.textSecondary, flex: 1 }}>
            Auto-shift day if Educational Mode
          </Text>
          <Switch value={allowEduShift} onValueChange={setAllowEduShift} disabled={isReadOnly} />
        </View>

        {/* Party Ledger */}
        <View style={styles.rowBetween}>
          <Text style={[styles.lbl, { color: theme.textMuted }]}>Party Ledger in Tally</Text>
          {!isReadOnly && (
            <TouchableOpacity onPress={() => setLedgerPickTarget('PARTY')}>
              <Text style={{ fontSize: 11.5, fontWeight: '800', color: Brand.orange }}>Pick Ledger</Text>
            </TouchableOpacity>
          )}
        </View>
        <TextInput
          value={partyLedgerName}
          onChangeText={setPartyLedgerName}
          editable={!isReadOnly}
          style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
        />

        {/* Income Ledger (when not CLIENT_EDITED) */}
        {item.eventType !== 'CLIENT_EDITED' && (
          <>
            <View style={styles.rowBetween}>
              <Text style={[styles.lbl, { color: theme.textMuted }]}>Income / Service Ledger</Text>
              {!isReadOnly && (
                <TouchableOpacity onPress={() => setLedgerPickTarget('INCOME')}>
                  <Text style={{ fontSize: 11.5, fontWeight: '800', color: Brand.orange }}>Pick Ledger</Text>
                </TouchableOpacity>
              )}
            </View>
            <TextInput
              value={incomeLedgerName}
              onChangeText={setIncomeLedgerName}
              editable={!isReadOnly}
              style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
            />
          </>
        )}

        {/* Event-specific amounts */}
        {item.eventType === 'MEMO_CREATED' && (
          <>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.lbl, { color: theme.textMuted }]}>Fee Amount (₹)</Text>
                <TextInput
                  value={tentativeFees}
                  onChangeText={setTentativeFees}
                  keyboardType="numeric"
                  editable={!isReadOnly}
                  style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.lbl, { color: theme.textMuted }]}>Advance (₹)</Text>
                <TextInput
                  value={advance}
                  onChangeText={setAdvance}
                  keyboardType="numeric"
                  editable={!isReadOnly}
                  style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
                />
              </View>
            </View>
            <View style={styles.switchRow}>
              <Text style={{ fontSize: 12, color: theme.textSecondary, flex: 1 }}>
                Also post Advance Receipt voucher ({receiptLedgerName})
              </Text>
              <Switch value={createReceipt} onValueChange={setCreateReceipt} disabled={isReadOnly} />
            </View>
          </>
        )}

        {item.eventType === 'CLIENT_EDITED' && (
          <>
            <View style={styles.switchRow}>
              <Text style={{ fontSize: 12, color: theme.textSecondary, flex: 1 }}>
                Post Fee Adjustment Voucher in Tally
              </Text>
              <Switch value={postFeeAdj} onValueChange={setPostFeeAdj} disabled={isReadOnly} />
            </View>
            {postFeeAdj && (
              <TextInput
                value={adjAmount}
                onChangeText={setAdjAmount}
                placeholder="Adjustment Amount (+Debit / -Credit)"
                placeholderTextColor={theme.textMuted}
                keyboardType="numeric"
                style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
              />
            )}
          </>
        )}

        {item.eventType === 'MEMO_CANCELLED' && (
          <>
            <View style={styles.switchRow}>
              <Text style={{ fontSize: 12, color: theme.textSecondary, flex: 1 }}>
                Post Reversal / Credit Note in Tally Prime
              </Text>
              <Switch value={postReversal} onValueChange={setPostReversal} disabled={isReadOnly} />
            </View>
            {postReversal && (
              <TextInput
                value={revAmount}
                onChangeText={setRevAmount}
                placeholder="Reversal Amount ₹"
                placeholderTextColor={theme.textMuted}
                keyboardType="numeric"
                style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
              />
            )}
          </>
        )}

        <Text style={[styles.lbl, { color: theme.textMuted }]}>Voucher Narration</Text>
        <TextInput
          value={narration}
          onChangeText={setNarration}
          editable={!isReadOnly}
          multiline
          style={[styles.textArea, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
        />

        <Text style={[styles.lbl, { color: theme.textMuted }]}>Verifier Remarks (Optional)</Text>
        <TextInput
          value={remarks}
          onChangeText={setRemarks}
          editable={!isReadOnly}
          style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
        />

        {!!item.tallyResponse && (
          <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={{ fontSize: 11.5, fontWeight: '800', color: '#10B981' }}>
              Tally Verification Result
            </Text>
            <Text style={{ fontSize: 11, color: theme.textSecondary }}>
              {JSON.stringify(item.tallyResponse, null, 2)}
            </Text>
          </View>
        )}
      </View>

      <TallyLedgerPickerModal
        visible={ledgerPickTarget !== null}
        onClose={() => setLedgerPickTarget(null)}
        ledgers={ledgers}
        title={ledgerPickTarget === 'PARTY' ? 'Select Party Ledger' : 'Select Income Ledger'}
        onSelect={(l) => {
          if (ledgerPickTarget === 'PARTY') {
            setPartyLedgerName(l.name);
            if (l.parent) setPartyGroup(l.parent);
          } else {
            setIncomeLedgerName(l.name);
            if (l.parent) setIncomeGroup(l.parent);
          }
        }}
      />

      <Modal visible={calOpen} transparent animationType="fade" onRequestClose={() => setCalOpen(false)}>
        <View style={styles.calOverlay}>
          <Calendar
            selectedDate={voucherDate}
            title="Voucher Date"
            onSelectDate={(d) => {
              setVoucherDate(d);
              setCalOpen(false);
            }}
            onClose={() => setCalOpen(false)}
          />
        </View>
      </Modal>
    </TallyBottomSheet>
  );
};

/* ========================================================================== */
/* 3. BULK VERIFY MODAL                                                       */
/* ========================================================================== */

export const MemoBulkVerifyModal: React.FC<{
  visible: boolean;
  selectedIds: string[];
  pendingCount: number;
  selectedCompany: string;
  apiUrl: string;
  token?: string | null;
  onClose: () => void;
  onCompleted: () => void;
}> = ({
  visible,
  selectedIds,
  pendingCount,
  selectedCompany,
  apiUrl,
  token,
  onClose,
  onCompleted,
}) => {
  const { theme } = useTheme();
  const [mode, setMode] = useState<'LIVE_TALLY_PUSH' | 'MANUAL_VERIFIED'>('LIVE_TALLY_PUSH');
  const [createReceipt, setCreateReceipt] = useState(true);
  const [stopOnError, setStopOnError] = useState(true);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<BulkVerifyResponse | null>(null);

  useEffect(() => {
    if (visible) setResult(null);
  }, [visible]);

  const handleRun = async () => {
    setRunning(true);
    try {
      const res = await memoVerifyService.bulkVerify(apiUrl, token, {
        ids: selectedIds.length > 0 ? selectedIds : undefined,
        sendAllPending: selectedIds.length === 0,
        companyName: selectedCompany || undefined,
        mode,
        createReceiptForAdvance: createReceipt,
        stopOnError,
        allowEduDateShift: true,
      });
      setResult(res);
      onCompleted();
    } catch (err: any) {
      Alert.alert('Bulk Error', err?.message || 'Bulk verification failed.');
    } finally {
      setRunning(false);
    }
  };

  return (
    <TallyBottomSheet
      visible={visible}
      onClose={onClose}
      title={`Bulk Send (${selectedIds.length || pendingCount} Memos)`}
      subtitle={`Company: ${selectedCompany || 'Auto'}`}
      footer={
        <TouchableOpacity
          onPress={handleRun}
          disabled={running}
          style={[styles.primaryBtn, { backgroundColor: Brand.orange, opacity: running ? 0.7 : 1 }]}
        >
          {running ? (
            <ActivityIndicator size="small" color="#ffffff" />
          ) : (
            <Text style={styles.primaryBtnTxt}>Run Bulk Send</Text>
          )}
        </TouchableOpacity>
      }
    >
      <View style={{ gap: 11, paddingBottom: 16 }}>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {(['LIVE_TALLY_PUSH', 'MANUAL_VERIFIED'] as const).map((m) => (
            <TouchableOpacity
              key={m}
              onPress={() => setMode(m)}
              style={[
                styles.modePill,
                { backgroundColor: mode === m ? Brand.orange : theme.card, borderColor: theme.border },
              ]}
            >
              <Text style={{ fontSize: 12, fontWeight: '800', color: mode === m ? '#ffffff' : theme.textSecondary }}>
                {m === 'LIVE_TALLY_PUSH' ? 'Push Live to Tally' : 'Manual Verified'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.switchRow}>
          <Text style={{ fontSize: 12, color: theme.textSecondary, flex: 1 }}>
            Also post Advance Receipt where advance &gt; 0
          </Text>
          <Switch value={createReceipt} onValueChange={setCreateReceipt} />
        </View>

        <View style={styles.switchRow}>
          <Text style={{ fontSize: 12, color: theme.textSecondary, flex: 1 }}>
            Strict sequence (stop on first error)
          </Text>
          <Switch value={stopOnError} onValueChange={setStopOnError} />
        </View>

        {result && (
          <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={{ fontSize: 13, fontWeight: '800', color: '#10B981' }}>
              Result: {result.succeeded} Succeeded · {result.failed} Failed (Total {result.total})
            </Text>
            {(result.results || []).map((r, i) => (
              <Text key={`${r.id}-${i}`} style={{ fontSize: 11.5, color: r.ok ? '#10B981' : '#EF4444' }}>
                {r.ok ? '✓' : '✕'} {r.memoNo || r.id}: {r.message}
              </Text>
            ))}
          </View>
        )}
      </View>
    </TallyBottomSheet>
  );
};

/* ========================================================================== */
/* 4. REJECT MODAL                                                            */
/* ========================================================================== */

export const MemoRejectModal: React.FC<{
  visible: boolean;
  item: MemoTallyVerificationItem | null;
  apiUrl: string;
  token?: string | null;
  onClose: () => void;
  onRejected: () => void;
}> = ({ visible, item, apiUrl, token, onClose, onRejected }) => {
  const { theme } = useTheme();
  const [remarks, setRemarks] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (visible) setRemarks('');
  }, [visible]);

  if (!item) return null;

  return (
    <TallyBottomSheet
      visible={visible}
      onClose={onClose}
      title={`Reject ${item.memoNo || 'Entry'}`}
      subtitle={item.firmName || item.clientName || undefined}
      footer={
        <TouchableOpacity
          onPress={async () => {
            setLoading(true);
            try {
              await memoVerifyService.rejectEntry(apiUrl, token, item.id, remarks.trim() || undefined);
              onRejected();
              onClose();
            } catch (err: any) {
              Alert.alert('Reject Error', err?.message || 'Failed to reject entry.');
            } finally {
              setLoading(false);
            }
          }}
          disabled={loading}
          style={[styles.primaryBtn, { backgroundColor: '#EF4444' }]}
        >
          <Text style={{ fontSize: 14, fontWeight: '800', color: '#FFFFFF' }}>Confirm Reject</Text>
        </TouchableOpacity>
      }
    >
      <Text style={[styles.lbl, { color: theme.textMuted }]}>Reason / Remarks</Text>
      <TextInput
        value={remarks}
        onChangeText={setRemarks}
        placeholder="Reason for rejecting this memo verification..."
        placeholderTextColor={theme.textMuted}
        multiline
        style={[styles.textArea, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text, marginBottom: 14 }]}
      />
    </TallyBottomSheet>
  );
};

const styles = StyleSheet.create({
  input: { height: 42, borderRadius: 11, borderWidth: 1, paddingHorizontal: 12, fontSize: 13 },
  textArea: { minHeight: 70, borderRadius: 11, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 9, fontSize: 13, textAlignVertical: 'top' },
  ledgerPickRow: { flexDirection: 'row', alignItems: 'center', padding: 11, borderRadius: 11, borderWidth: 1, gap: 8 },
  lbl: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase', marginBottom: 4 },
  warnBox: { flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: 'rgba(245, 158, 11, 0.14)', borderRadius: 10, padding: 10 },
  card: { borderRadius: 12, borderWidth: 1, padding: 11, gap: 5 },
  modePill: { flex: 1, height: 38, borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  miniChip: { paddingHorizontal: 7, height: 42, borderRadius: 9, borderWidth: 1, justifyContent: 'center' },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 4 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  primaryBtn: { height: 45, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  primaryBtnTxt: { fontSize: 14, fontWeight: '800', color: '#ffffff' },
  calOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', paddingHorizontal: 16 },
});
