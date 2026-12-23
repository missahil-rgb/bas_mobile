// Breadcrumb: bas_mobile/src/app/admin/tally-auto-entry.tsx

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import { useTabBarScroll } from '../../context/TabBarScrollContext';
import { Brand, primaryAlpha } from '../../constants/theme';
import { FileAttachment } from '../../utils/uploadHelper';
import { hapticFeedback } from '../../utils/haptics';
import {
  TallyAccessDenied,
  TallyBottomSheet,
  TallyEmptyState,
  TallyHeaderBar,
  TallySegmentedTabs,
  formatDateTimeIn,
  formatInrCompact,
  formatInrFull,
} from '../../components/admin/tally-suite';
import { autoEntryService } from '../../components/admin/auto-entry/autoEntryService';
import {
  IAgentTrainingEvent,
  IAutoEntryBatchFull,
  IAutoEntryBatchSummary,
  IBankRuleDTO,
  IPlannedVoucher,
  IPostResultPayload,
  IPostedRegisterRow,
  ITallyMastersSnapshot,
} from '../../components/admin/auto-entry/autoEntryTypes';
import {
  AutoEntryCreateRuleModal,
  AutoEntryVoucherEditModal,
} from '../../components/admin/auto-entry/AutoEntryModals';

type PageTab = 'workspace' | 'results' | 'register' | 'rules';

export default function AdminTallyAutoEntryScreen() {
  const router = useRouter();
  const { apiUrl, token, portal, hasCapability } = useAuth();
  const { theme } = useTheme();
  const { onScroll } = useTabBarScroll();

  const canView = portal === 'client' || hasCapability('view_tally_auto_entry');

  const [pageTab, setPageTab] = useState<PageTab>('workspace');
  const [masters, setMasters] = useState<ITallyMastersSnapshot | null>(null);
  const [selectedCompany, setSelectedCompany] = useState('');
  const [bankLedger, setBankLedger] = useState('');
  const [batches, setBatches] = useState<IAutoEntryBatchSummary[]>([]);
  const [activeBatch, setActiveBatch] = useState<IAutoEntryBatchFull | null>(null);
  const [postResult, setPostResult] = useState<IPostResultPayload | null>(null);
  const [registerRows, setRegisterRows] = useState<IPostedRegisterRow[]>([]);
  const [rules, setRules] = useState<IBankRuleDTO[]>([]);

  // Upload & Extract
  const [showUpload, setShowUpload] = useState(true);
  const [inputMode, setInputMode] = useState<'FILES' | 'TEXT'>('FILES');
  const [pickedFiles, setPickedFiles] = useState<FileAttachment[]>([]);
  const [filePassword, setFilePassword] = useState('');
  const [rawText, setRawText] = useState('');
  const [extracting, setExtracting] = useState(false);
  const [pwdPrompt, setPwdPrompt] = useState<{ fileName: string; msg: string } | null>(null);
  const [passwordsMap, setPasswordsMap] = useState<Record<string, string>>({});

  // Review Filters
  const [reviewFilter, setReviewFilter] = useState<'ALL' | 'PERFECT' | 'NEEDS_REVIEW' | 'DUPLICATE' | 'POSTED'>('ALL');
  const [vtypeFilter, setVtypeFilter] = useState('ALL');
  const [reviewSearch, setReviewSearch] = useState('');
  const [trainingBanner, setTrainingBanner] = useState<IAgentTrainingEvent | null>(null);

  // Modals & Operations
  const [editVoucher, setEditVoucher] = useState<IPlannedVoucher | null>(null);
  const [ruleVoucher, setRuleVoucher] = useState<IPlannedVoucher | null>(null);
  const [posting, setPosting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Rules Form & Tester
  const [regSearch, setRegSearch] = useState('');
  const [ruleSearch, setRuleSearch] = useState('');
  const [ruleOriginFilter, setRuleOriginFilter] = useState<'ALL' | 'AUTO_TRAINED' | 'MANUAL' | 'SYSTEM'>('ALL');
  const [testNarration, setTestNarration] = useState('');
  const [newRuleName, setNewRuleName] = useState('');
  const [newRuleRegex, setNewRuleRegex] = useState('');
  const [newRuleLedger, setNewRuleLedger] = useState('');
  const [newRuleGroup, setNewRuleGroup] = useState('Indirect Expenses');
  const [newRuleSide, setNewRuleSide] = useState<'both' | 'debit' | 'credit'>('both');

  const loadContext = useCallback(
    async (comp?: string) => {
      if (!apiUrl || !token || !canView) return;
      try {
        const [st, bList, rList, regList] = await Promise.all([
          autoEntryService.getStatus(apiUrl, token, comp),
          autoEntryService.getBatches(apiUrl, token, comp),
          autoEntryService.getRules(apiUrl, token, comp),
          autoEntryService.getRegister(apiUrl, token, comp),
        ]);
        setMasters(st);
        if (!comp && st.companyName) setSelectedCompany(st.companyName);
        setBatches(bList);
        setRules(rList);
        setRegisterRows(regList);
      } catch (err: any) {
        Alert.alert('Load Error', err?.message || 'Failed to load Auto Entry workspace.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [apiUrl, token, canView]
  );

  useEffect(() => {
    if (canView) loadContext();
  }, [loadContext, canView]);

  const handleCompanyChange = async (comp: string) => {
    setSelectedCompany(comp);
    if (activeBatch && apiUrl && token) {
      try {
        const rebuilt = await autoEntryService.rebuildBatch(apiUrl, token, activeBatch.id, {
          companyName: comp,
          preferredBankLedger: bankLedger || undefined,
        });
        setActiveBatch(rebuilt.batch);
        setMasters(rebuilt.masters);
      } catch {}
    }
    loadContext(comp);
  };

  const handlePickFiles = async () => {
    const res = await DocumentPicker.getDocumentAsync({
      multiple: true,
      copyToCacheDirectory: true,
    });
    if (res.canceled || !res.assets) return;
    const mapped: FileAttachment[] = res.assets.slice(0, 10).map((a) => ({
      uri: a.uri,
      name: a.name,
      type: a.mimeType || 'application/octet-stream',
      size: a.size,
    }));
    setPickedFiles((prev) => [...prev, ...mapped].slice(0, 10));
  };

  const runExtract = async (useSample = false, extraPwds?: Record<string, string>) => {
    if (!apiUrl || !token) return;
    if (!useSample && inputMode === 'FILES' && pickedFiles.length === 0) {
      Alert.alert('No Files', 'Pick a bank statement file (Excel, CSV, PDF, image) or Load Sample.');
      return;
    }
    if (!useSample && inputMode === 'TEXT' && !rawText.trim()) {
      Alert.alert('No Text', 'Paste CSV/statement text or pick a file.');
      return;
    }
    setExtracting(true);
    try {
      const mergedPwds = { ...passwordsMap, ...(extraPwds || {}) };
      const res = await autoEntryService.extractStatement(apiUrl, token, {
        files: !useSample && inputMode === 'FILES' ? pickedFiles : undefined,
        companyName: selectedCompany || undefined,
        preferredBankLedger: bankLedger || undefined,
        rawText: !useSample && inputMode === 'TEXT' ? rawText : undefined,
        useSample,
        password: filePassword.trim() || undefined,
        passwords: Object.keys(mergedPwds).length > 0 ? mergedPwds : undefined,
      });
      setActiveBatch(res.batch);
      setMasters(res.masters);
      setShowUpload(false);
      setPageTab('workspace');
      loadContext(selectedCompany || res.batch.companyName);
    } catch (err: any) {
      const code = err?.data?.code;
      if (code === 'PASSWORD_REQUIRED' || code === 'INVALID_PASSWORD') {
        setPwdPrompt({
          fileName: err.data.fileName || pickedFiles[0]?.name || 'Protected File',
          msg: err.message || 'Password required to unlock file.',
        });
      } else {
        Alert.alert('Extract Failed', err?.message || 'Unable to parse bank statement.');
      }
    } finally {
      setExtracting(false);
    }
  };

  const filteredVouchers = useMemo(() => {
    const list = activeBatch?.planData?.vouchers || [];
    const q = reviewSearch.trim().toLowerCase();
    return list.filter((v) => {
      if (reviewFilter === 'POSTED' && !v.postedInTally) return false;
      if (reviewFilter !== 'ALL' && reviewFilter !== 'POSTED' && v.classification !== reviewFilter) return false;
      if (vtypeFilter !== 'ALL' && v.vtype !== vtypeFilter) return false;
      if (q) {
        return (
          v.rawNarration.toLowerCase().includes(q) ||
          v.party.toLowerCase().includes(q) ||
          v.docNo.toLowerCase().includes(q) ||
          String(v.amount).includes(q) ||
          v.entries.some((e) => e.ledger.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [activeBatch, reviewFilter, vtypeFilter, reviewSearch]);

  const filteredRules = useMemo(() => {
    return rules.filter((r) => {
      if (ruleOriginFilter !== 'ALL' && r.origin !== ruleOriginFilter) return false;
      if (ruleSearch.trim()) {
        const q = ruleSearch.trim().toLowerCase();
        return r.name.toLowerCase().includes(q) || r.targetLedger.toLowerCase().includes(q) || r.matchRegex.toLowerCase().includes(q);
      }
      return true;
    });
  }, [rules, ruleOriginFilter, ruleSearch]);

  const matchedRuleTest = useMemo(() => {
    if (!testNarration.trim()) return null;
    return rules.find((r) => {
      if (!r.isActive) return false;
      try {
        return new RegExp(r.matchRegex, 'i').test(testNarration);
      } catch {
        return false;
      }
    });
  }, [rules, testNarration]);

  if (!canView) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
        <TallyAccessDenied capability="view_tally_auto_entry" onBack={() => router.back()} />
      </SafeAreaView>
    );
  }

  const plan = activeBatch?.planData;
  const check = plan?.checks?.[0];

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.container, { backgroundColor: theme.background }]}>
      <ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadContext(selectedCompany);
            }}
            tintColor={Brand.orange}
          />
        }
        contentContainerStyle={{ paddingBottom: 120 }}
      >
        <TallyHeaderBar
          title="Bank Auto Entry"
          subtitle={
            masters
              ? `${masters.source} · ${rules.filter((r) => r.origin === 'AUTO_TRAINED').length} trained rules`
              : undefined
          }
          companies={masters?.companies || []}
          selectedCompany={selectedCompany}
          onSelectCompany={handleCompanyChange}
          isAgentOnline={masters ? masters.tallyReachable : null}
          isSyncing={loading}
          onSync={() => loadContext(selectedCompany)}
          syncLabel="Masters"
          onBack={() => router.back()}
        />

        <TallySegmentedTabs
          tabs={[
            { key: 'workspace', label: 'Review Queue', badge: plan?.summary?.total, icon: 'list' },
            { key: 'results', label: 'Post Log', badge: postResult?.succeeded, icon: 'check-circle' },
            { key: 'register', label: 'Register', badge: registerRows.length, icon: 'database' },
            { key: 'rules', label: 'Rules', badge: rules.length, icon: 'cpu' },
          ]}
          activeTab={pageTab}
          onChange={setPageTab}
        />

        {pageTab === 'workspace' && (
          <View style={{ paddingHorizontal: 14, gap: 11 }}>
            {/* Saved Batches + Bank Ledger + Toggle Upload */}
            <View style={{ flexDirection: 'row', gap: 7, flexWrap: 'wrap' }}>
              {activeBatch && (
                <TouchableOpacity
                  onPress={() => setShowUpload((p) => !p)}
                  style={[styles.miniBtn, { backgroundColor: primaryAlpha(0.16), borderColor: Brand.orange }]}
                >
                  <Feather name="upload" size={13} color={Brand.orange} />
                  <Text style={{ fontSize: 11.5, fontWeight: '800', color: Brand.orange }}>
                    {showUpload ? 'Hide Upload' : 'New Statement'}
                  </Text>
                </TouchableOpacity>
              )}
              {batches.slice(0, 4).map((b) => (
                <TouchableOpacity
                  key={b.id}
                  onPress={async () => {
                    if (!apiUrl || !token) return;
                    const res = await autoEntryService.getBatch(apiUrl, token, b.id);
                    setActiveBatch(res.batch);
                    setMasters(res.masters);
                    setShowUpload(false);
                  }}
                  style={[
                    styles.miniBtn,
                    {
                      backgroundColor: activeBatch?.id === b.id ? Brand.orange : theme.card,
                      borderColor: theme.border,
                    },
                  ]}
                >
                  <Text style={{ fontSize: 11, fontWeight: '700', color: activeBatch?.id === b.id ? '#ffffff' : theme.textSecondary }}>
                    Batch ({b.totalEntries}) · {b.status}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Upload & Extract Panel */}
            {showUpload && (
              <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
                <View style={styles.rowBetween}>
                  <Text style={{ fontSize: 14, fontWeight: '800', color: theme.text }}>
                    Upload Bank Statement
                  </Text>
                  <TouchableOpacity onPress={() => runExtract(true)}>
                    <Text style={{ fontSize: 12, fontWeight: '800', color: Brand.orange }}>Load Sample</Text>
                  </TouchableOpacity>
                </View>

                <View style={{ flexDirection: 'row', gap: 7 }}>
                  {(['FILES', 'TEXT'] as const).map((m) => (
                    <TouchableOpacity
                      key={m}
                      onPress={() => setInputMode(m)}
                      style={[
                        styles.modeBtn,
                        { backgroundColor: inputMode === m ? Brand.orange : theme.surface },
                      ]}
                    >
                      <Text style={{ fontSize: 12, fontWeight: '800', color: inputMode === m ? '#ffffff' : theme.textSecondary }}>
                        {m === 'FILES' ? 'File Upload' : 'Paste CSV / Text'}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                {inputMode === 'FILES' ? (
                  <>
                    <TouchableOpacity
                      onPress={handlePickFiles}
                      style={[styles.dropBox, { borderColor: Brand.orange, backgroundColor: theme.surface }]}
                    >
                      <Feather name="file-plus" size={20} color={Brand.orange} />
                      <Text style={{ fontSize: 12.5, fontWeight: '700', color: theme.text }}>
                        Pick Statement Files (XLSX, CSV, PDF, Image)
                      </Text>
                    </TouchableOpacity>
                    {pickedFiles.map((f, idx) => (
                      <View key={`${f.name}-${idx}`} style={[styles.fileRow, { backgroundColor: theme.surface }]}>
                        <Text style={{ fontSize: 12, color: theme.text, flex: 1 }} numberOfLines={1}>
                          {f.name}
                        </Text>
                        <TouchableOpacity onPress={() => setPickedFiles((prev) => prev.filter((_, i) => i !== idx))}>
                          <Feather name="x" size={15} color="#EF4444" />
                        </TouchableOpacity>
                      </View>
                    ))}
                    <TextInput
                      value={filePassword}
                      onChangeText={setFilePassword}
                      placeholder="Optional PDF/Excel password..."
                      placeholderTextColor={theme.textMuted}
                      secureTextEntry
                      style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
                    />
                  </>
                ) : (
                  <TextInput
                    value={rawText}
                    onChangeText={setRawText}
                    placeholder="Date,Narration,Ref,Withdrawal,Deposit,Balance"
                    placeholderTextColor={theme.textMuted}
                    multiline
                    style={[styles.textArea, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
                  />
                )}

                <TouchableOpacity
                  disabled={extracting}
                  onPress={() => runExtract(false)}
                  style={[styles.primaryBtn, { backgroundColor: Brand.orange, opacity: extracting ? 0.7 : 1 }]}
                >
                  {extracting ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <Text style={{ fontSize: 13.5, fontWeight: '800', color: '#ffffff' }}>
                      Extract & Classify Vouchers
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            )}

            {/* Training Event Banner */}
            {trainingBanner?.learned && (
              <View style={styles.trainBanner}>
                <Feather name="cpu" size={14} color="#10B981" />
                <Text style={{ fontSize: 11.5, color: '#10B981', flex: 1, fontWeight: '700' }}>
                  Trained "{trainingBanner.keyword}" → {trainingBanner.targetLedger} (applied to {trainingBanner.appliedToSiblings} siblings)
                </Text>
              </View>
            )}

            {/* Plan Summary & Review Queue */}
            {plan && (
              <>
                <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border, padding: 12, gap: 6 }]}>
                  <View style={styles.rowBetween}>
                    <Text style={{ fontSize: 12.5, fontWeight: '800', color: theme.text }}>
                      {plan.bankLedger || 'Bank Ledger'}
                    </Text>
                    {check && (
                      <Text style={{ fontSize: 11, fontWeight: '800', color: check.ok ? '#10B981' : '#F59E0B' }}>
                        {check.ok ? 'Reconciled' : `Diff ${formatInrFull(check.difference)}`}
                      </Text>
                    )}
                  </View>
                  <Text style={{ fontSize: 11.5, color: theme.textMuted }}>
                    Deposits: {formatInrCompact(plan.summary.totalDeposits)} · Withdrawals: {formatInrCompact(plan.summary.totalWithdrawals)} · Selected: {plan.summary.selectedToPost}/{plan.summary.total}
                  </Text>
                </View>

                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                  {(['ALL', 'PERFECT', 'NEEDS_REVIEW', 'DUPLICATE', 'POSTED'] as const).map((rf) => (
                    <TouchableOpacity
                      key={rf}
                      onPress={() => setReviewFilter(rf)}
                      style={[
                        styles.chipPill,
                        { backgroundColor: reviewFilter === rf ? Brand.orange : theme.card, borderColor: theme.border },
                      ]}
                    >
                      <Text style={{ fontSize: 11.5, fontWeight: '800', color: reviewFilter === rf ? '#ffffff' : theme.textSecondary }}>
                        {rf === 'PERFECT' ? `Ready (${plan.summary.perfect})` : rf === 'NEEDS_REVIEW' ? `Review (${plan.summary.needsReview})` : rf}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>

                <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
                  {(
                    [
                      { m: 'ALL_READY', l: 'Tick Ready' },
                      { m: 'ALL_NON_DUPLICATE', l: 'Tick New' },
                      { m: 'NONE', l: 'Clear' },
                    ] as const
                  ).map((b) => (
                    <TouchableOpacity
                      key={b.m}
                      onPress={async () => {
                        if (!apiUrl || !token || !activeBatch) return;
                        const res = await autoEntryService.bulkSelect(apiUrl, token, activeBatch.id, b.m);
                        setActiveBatch({ ...activeBatch, planData: res.planData });
                      }}
                      style={[styles.miniBtn, { backgroundColor: theme.card, borderColor: theme.border }]}
                    >
                      <Text style={{ fontSize: 11, fontWeight: '700', color: theme.text }}>{b.l}</Text>
                    </TouchableOpacity>
                  ))}
                  <TouchableOpacity
                    onPress={async () => {
                      if (!apiUrl || !token || !activeBatch) return;
                      const res = await autoEntryService.rebuildBatch(apiUrl, token, activeBatch.id, { companyName: selectedCompany });
                      setActiveBatch(res.batch);
                    }}
                    style={[styles.miniBtn, { backgroundColor: primaryAlpha(0.14), borderColor: Brand.orange }]}
                  >
                    <Text style={{ fontSize: 11, fontWeight: '800', color: Brand.orange }}>Re-Apply Rules</Text>
                  </TouchableOpacity>
                </View>

                <TextInput
                  value={reviewSearch}
                  onChangeText={setReviewSearch}
                  placeholder="Search narration, ledger, amount..."
                  placeholderTextColor={theme.textMuted}
                  style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
                />

                {filteredVouchers.slice(0, 60).map((v) => {
                  const counter = v.entries?.find((e) => e.ledger !== v.bankLedger);
                  return (
                    <View key={v.id} style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
                      <View style={styles.rowBetween}>
                        <TouchableOpacity
                          disabled={!!v.postedInTally}
                          onPress={async () => {
                            if (!apiUrl || !token || !activeBatch) return;
                            const res = await autoEntryService.updateVoucher(apiUrl, token, activeBatch.id, v.id, {
                              include: !v.include,
                            });
                            setActiveBatch(res.batch);
                          }}
                          style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}
                        >
                          <View
                            style={[
                              styles.checkbox,
                              {
                                borderColor: v.include ? Brand.orange : theme.border,
                                backgroundColor: v.include ? Brand.orange : 'transparent',
                              },
                            ]}
                          >
                            {v.include && <Feather name="check" size={12} color="#ffffff" />}
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text style={{ fontSize: 12.5, fontWeight: '800', color: theme.text }}>
                              {v.vtype} · {v.date} · {v.classification}
                            </Text>
                            <Text style={{ fontSize: 11, color: Brand.orange, fontWeight: '700' }} numberOfLines={1}>
                              {counter ? counter.ledger : v.party}
                              {counter?.exists === false ? ' (NEW)' : ''}
                            </Text>
                          </View>
                        </TouchableOpacity>
                        <Text
                          style={{
                            fontSize: 13.5,
                            fontWeight: '900',
                            color: v.side === 'deposit' ? '#10B981' : '#EF4444',
                          }}
                        >
                          {v.side === 'deposit' ? '+' : '-'}{formatInrFull(v.amount)}
                        </Text>
                      </View>
                      <Text style={{ fontSize: 11.5, color: theme.textSecondary }} numberOfLines={2}>
                        {v.rawNarration}
                      </Text>
                      <View style={{ flexDirection: 'row', gap: 8 }}>
                        <TouchableOpacity
                          onPress={() => setEditVoucher(v)}
                          style={[styles.miniBtn, { flex: 1, justifyContent: 'center', backgroundColor: theme.surface, borderColor: theme.border }]}
                        >
                          <Text style={{ fontSize: 11.5, fontWeight: '700', color: theme.text }}>Edit / Split</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          onPress={() => setRuleVoucher(v)}
                          style={[styles.miniBtn, { backgroundColor: primaryAlpha(0.14), borderColor: Brand.orange }]}
                        >
                          <Text style={{ fontSize: 11.5, fontWeight: '700', color: Brand.orange }}>+ Rule</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })}
              </>
            )}
          </View>
        )}

        {pageTab === 'results' && (
          <View style={{ paddingHorizontal: 14, gap: 10 }}>
            {!postResult ? (
              <TallyEmptyState title="No Post Log Yet" subtitle="Post checked vouchers from the Review Queue." />
            ) : (
              <>
                <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
                  <Text style={{ fontSize: 14, fontWeight: '800', color: '#10B981' }}>
                    Posted {postResult.succeeded} of {postResult.attempted} ({postResult.failed} failed)
                  </Text>
                  <Text style={{ fontSize: 11.5, color: theme.textMuted }}>
                    {postResult.companyName} · {formatDateTimeIn(postResult.postedAt)}
                  </Text>
                </View>
                {postResult.results.map((r, i) => (
                  <View key={`${r.id}-${i}`} style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
                    <View style={styles.rowBetween}>
                      <Text style={{ fontSize: 13, fontWeight: '800', color: theme.text }}>
                        {r.vtype} · {r.partyOrLedger}
                      </Text>
                      <Text style={{ fontSize: 12, fontWeight: '800', color: r.ok ? '#10B981' : '#EF4444' }}>
                        {r.ok ? 'OK' : 'FAILED'}
                      </Text>
                    </View>
                    <Text style={{ fontSize: 11.5, color: theme.textSecondary }}>
                      {r.msg} {r.eduShifted ? `(Edu Shifted -> ${r.actualDate})` : ''}
                    </Text>
                  </View>
                ))}
              </>
            )}
          </View>
        )}

        {pageTab === 'register' && (
          <View style={{ paddingHorizontal: 14, gap: 10 }}>
            <TextInput
              value={regSearch}
              onChangeText={setRegSearch}
              placeholder="Search posted register..."
              placeholderTextColor={theme.textMuted}
              style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
            />
            {registerRows
              .filter(
                (r) =>
                  !regSearch.trim() ||
                  (r.partyLedger || '').toLowerCase().includes(regSearch.toLowerCase()) ||
                  (r.narration || '').toLowerCase().includes(regSearch.toLowerCase())
              )
              .map((r) => (
                <View key={r.id} style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
                  <View style={styles.rowBetween}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 13, fontWeight: '800', color: theme.text }}>
                        {r.vtype} · {r.partyLedger || 'Ledger'}
                      </Text>
                      <Text style={{ fontSize: 11, color: theme.textMuted }}>
                        Txn {r.txnDate} · Posted {formatDateTimeIn(r.postedAt)}
                      </Text>
                    </View>
                    <Text style={{ fontSize: 13, fontWeight: '800', color: Brand.orange }}>
                      {formatInrFull(r.amount)}
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={async () => {
                      if (!apiUrl || !token) return;
                      await autoEntryService.deleteRegisterEntry(apiUrl, token, r.id);
                      loadContext(selectedCompany);
                    }}
                  >
                    <Text style={{ fontSize: 11.5, fontWeight: '700', color: '#EF4444' }}>Forget / Allow Re-post</Text>
                  </TouchableOpacity>
                </View>
              ))}
          </View>
        )}

        {pageTab === 'rules' && (
          <View style={{ paddingHorizontal: 14, gap: 11 }}>
            <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Text style={{ fontSize: 13.5, fontWeight: '800', color: theme.text }}>Narration Rule Tester</Text>
              <TextInput
                value={testNarration}
                onChangeText={setTestNarration}
                placeholder="Paste bank narration to test matching rule..."
                placeholderTextColor={theme.textMuted}
                style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
              />
              {!!testNarration.trim() && (
                <Text style={{ fontSize: 12, fontWeight: '700', color: matchedRuleTest ? '#10B981' : theme.textMuted }}>
                  {matchedRuleTest
                    ? `Matches: "${matchedRuleTest.name}" → ${matchedRuleTest.targetLedger}`
                    : 'No active rule matched.'}
                </Text>
              )}
            </View>

            <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Text style={{ fontSize: 13.5, fontWeight: '800', color: theme.text }}>Add Bank Rule</Text>
              <TextInput value={newRuleName} onChangeText={setNewRuleName} placeholder="Rule Name" placeholderTextColor={theme.textMuted} style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]} />
              <TextInput value={newRuleRegex} onChangeText={setNewRuleRegex} placeholder="Match Regex (e.g. RAZORPAY|PAYU)" placeholderTextColor={theme.textMuted} style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]} />
              <TextInput value={newRuleLedger} onChangeText={setNewRuleLedger} placeholder="Target Tally Ledger" placeholderTextColor={theme.textMuted} style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]} />
              <TouchableOpacity
                onPress={async () => {
                  if (!apiUrl || !token || !newRuleName.trim() || !newRuleRegex.trim() || !newRuleLedger.trim()) return;
                  await autoEntryService.saveRule(apiUrl, token, {
                    name: newRuleName.trim(),
                    matchRegex: newRuleRegex.trim(),
                    targetLedger: newRuleLedger.trim(),
                    targetGroup: newRuleGroup,
                    side: newRuleSide,
                    companyName: selectedCompany || '*',
                    priority: 20,
                    isActive: true,
                  });
                  setNewRuleName('');
                  setNewRuleRegex('');
                  setNewRuleLedger('');
                  loadContext(selectedCompany);
                }}
                style={[styles.primaryBtn, { backgroundColor: Brand.orange }]}
              >
                <Text style={{ fontSize: 13, fontWeight: '800', color: '#ffffff' }}>Save Rule</Text>
              </TouchableOpacity>
            </View>

            {filteredRules.map((r) => (
              <View key={r.id} style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
                <View style={styles.rowBetween}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 13, fontWeight: '800', color: theme.text }}>
                      {r.name} ({r.origin || 'MANUAL'})
                    </Text>
                    <Text style={{ fontSize: 11.5, color: Brand.orange }}>{r.targetLedger}</Text>
                    <Text style={{ fontSize: 10.5, color: theme.textMuted }}>
                      Regex: {r.matchRegex} · Hits: {r.hitCount ?? 0}
                    </Text>
                  </View>
                  <Switch
                    value={r.isActive}
                    onValueChange={async (val) => {
                      if (!apiUrl || !token) return;
                      await autoEntryService.saveRule(apiUrl, token, { ...r, isActive: val });
                      loadContext(selectedCompany);
                    }}
                  />
                  {r.id && (
                    <TouchableOpacity
                      onPress={async () => {
                        if (!apiUrl || !token || !r.id) return;
                        await autoEntryService.deleteRule(apiUrl, token, r.id);
                        loadContext(selectedCompany);
                      }}
                      style={{ marginLeft: 8 }}
                    >
                      <Feather name="trash-2" size={16} color="#EF4444" />
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Sticky Post Bar when Review Queue has selected items */}
      {pageTab === 'workspace' && plan && plan.summary.selectedToPost > 0 && (
        <View style={[styles.stickyBar, { backgroundColor: theme.surface, borderTopColor: theme.border }]}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 12.5, fontWeight: '800', color: theme.text }}>
              {plan.summary.selectedToPost} Ready to Post
            </Text>
            <Text style={{ fontSize: 10.5, color: theme.textMuted }} numberOfLines={1}>
              {selectedCompany || plan.companyName}
            </Text>
          </View>
          <TouchableOpacity
            disabled={posting}
            onPress={async () => {
              if (!apiUrl || !token || !activeBatch) return;
              setPosting(true);
              try {
                const res = await autoEntryService.postBatch(apiUrl, token, activeBatch.id);
                setPostResult(res.postResult);
                setActiveBatch(res.batch);
                setPageTab('results');
                loadContext(selectedCompany);
              } catch (err: any) {
                Alert.alert('Post Failed', err?.message || 'Unable to post vouchers to Tally.');
              } finally {
                setPosting(false);
              }
            }}
            style={[styles.postBtn, { backgroundColor: Brand.orange }]}
          >
            {posting ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <Text style={{ fontSize: 13, fontWeight: '800', color: '#ffffff' }}>
                Post {plan.summary.selectedToPost} to Tally
              </Text>
            )}
          </TouchableOpacity>
        </View>
      )}

      <AutoEntryVoucherEditModal
        visible={!!editVoucher}
        voucher={editVoucher}
        ledgers={masters?.ledgers || []}
        onClose={() => setEditVoucher(null)}
        onSave={async (patch) => {
          if (!apiUrl || !token || !activeBatch || !editVoucher) return;
          const res = await autoEntryService.updateVoucher(apiUrl, token, activeBatch.id, editVoucher.id, patch);
          setActiveBatch(res.batch);
          setMasters(res.masters);
          if (res.training) setTrainingBanner(res.training);
        }}
      />

      <AutoEntryCreateRuleModal
        visible={!!ruleVoucher}
        voucher={ruleVoucher}
        onClose={() => setRuleVoucher(null)}
        onSubmit={async (body) => {
          if (!apiUrl || !token || !activeBatch || !ruleVoucher) return;
          const res = await autoEntryService.createRuleFromVoucher(apiUrl, token, activeBatch.id, ruleVoucher.id, body);
          setActiveBatch(res.batch);
          setMasters(res.masters);
        }}
      />

      {/* Password Unlock Modal for 422 Protected PDFs */}
      <TallyBottomSheet
        visible={!!pwdPrompt}
        onClose={() => setPwdPrompt(null)}
        title={`Unlock ${pwdPrompt?.fileName || 'File'}`}
        subtitle={pwdPrompt?.msg}
        footer={
          <TouchableOpacity
            onPress={() => {
              if (!pwdPrompt) return;
              const fname = pwdPrompt.fileName;
              const p = filePassword.trim();
              setPwdPrompt(null);
              const nextMap = { ...passwordsMap, [fname]: p };
              setPasswordsMap(nextMap);
              runExtract(false, nextMap);
            }}
            style={[styles.primaryBtn, { backgroundColor: Brand.orange }]}
          >
            <Text style={{ fontSize: 13.5, fontWeight: '800', color: '#ffffff' }}>Unlock & Extract</Text>
          </TouchableOpacity>
        }
      >
        <TextInput
          value={filePassword}
          onChangeText={setFilePassword}
          placeholder="Enter PDF / workbook password..."
          placeholderTextColor={theme.textMuted}
          secureTextEntry
          style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text, marginBottom: 14 }]}
        />
      </TallyBottomSheet>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  card: { borderRadius: 14, borderWidth: 1, padding: 12, gap: 8 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  miniBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, height: 32, borderRadius: 9, borderWidth: 1 },
  modeBtn: { flex: 1, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  dropBox: { borderWidth: 1.5, borderStyle: 'dashed', borderRadius: 12, paddingVertical: 18, alignItems: 'center', gap: 6 },
  fileRow: { flexDirection: 'row', alignItems: 'center', padding: 8, borderRadius: 8 },
  input: { height: 40, borderRadius: 10, borderWidth: 1, paddingHorizontal: 11, fontSize: 13 },
  textArea: { minHeight: 84, borderRadius: 10, borderWidth: 1, paddingHorizontal: 11, paddingVertical: 8, fontSize: 13, textAlignVertical: 'top' },
  primaryBtn: { height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  trainBanner: { flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: 'rgba(16,185,129,0.14)', borderRadius: 10, padding: 9 },
  chipPill: { paddingHorizontal: 11, paddingVertical: 6, borderRadius: 12, borderWidth: 1 },
  checkbox: { width: 20, height: 20, borderRadius: 6, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  stickyBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 10, borderTopWidth: 1, gap: 10 },
  postBtn: { paddingHorizontal: 16, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
