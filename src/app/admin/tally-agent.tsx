// Breadcrumb: bas_mobile/src/app/admin/tally-agent.tsx

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../constants/theme';
import { DateRangeCalendar } from '../../components/common/DateRangeCalendar';
import {
  TallyAccessDenied,
  TallyBottomSheet,
  TallyHeaderBar,
  formatDateIn,
} from '../../components/admin/tally-suite';
import { tallyAgentService } from '../../components/admin/tally-agent/tallyAgentService';
import {
  ITallyAgentContextResponse,
  ITallyAgentHistoryItem,
  ITallyAgentQueryResponse,
  TallyAgentConversationTurn,
} from '../../components/admin/tally-agent/tallyAgentTypes';
import { TallyAgentArtifactView } from '../../components/admin/tally-agent/TallyAgentArtifactView';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  response?: ITallyAgentQueryResponse;
  error?: string;
  thinking?: boolean;
}

const THINKING_PHRASES = [
  'Understanding your Tally intent...',
  'Verifying live Tally Prime connection...',
  'Fetching & analyzing Tally records...',
];

const STARTER_PROMPTS = [
  'Give me today daybook voucher',
  'Give me company financial overview',
  'Cash & bank balances',
  'Pending bills receivable',
  'Pending bills payable',
  'Show stock summary',
  'Trial balance summary',
  'Profit & Loss statement',
  'Balance Sheet summary',
];

export default function AdminTallyAgentModeScreen() {
  const router = useRouter();
  const { apiUrl, token, portal, hasCapability } = useAuth();
  const { theme } = useTheme();
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const canView = portal === 'client' || hasCapability('view_tally_agent_mode');

  const [context, setContext] = useState<ITallyAgentContextResponse | null>(null);
  const [selectedCompany, setSelectedCompany] = useState('');
  const [history, setHistory] = useState<ITallyAgentHistoryItem[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [promptInput, setPromptInput] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [dateModalOpen, setDateModalOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [isQuerying, setIsQuerying] = useState(false);
  const [thinkingIdx, setThinkingIdx] = useState(0);
  const [loadingMoreId, setLoadingMoreId] = useState<string | null>(null);

  const loadContext = useCallback(
    async (comp?: string) => {
      if (!apiUrl || !token || !canView) return;
      try {
        const [ctx, hist] = await Promise.all([
          tallyAgentService.getContext(apiUrl, token, comp),
          tallyAgentService.getHistory(apiUrl, token, comp),
        ]);
        setContext(ctx);
        setHistory(hist);
        if (!comp && ctx.selectedCompany) setSelectedCompany(ctx.selectedCompany);
      } catch (err: any) {
        Alert.alert('Context Error', err?.message || 'Unable to load Tally Agent Mode.');
      }
    },
    [apiUrl, token, canView]
  );

  useEffect(() => {
    if (canView) loadContext();
  }, [loadContext, canView]);

  useEffect(() => {
    if (!isQuerying) return;
    const id = setInterval(() => {
      setThinkingIdx((i) => (i + 1) % THINKING_PHRASES.length);
    }, 1500);
    return () => clearInterval(id);
  }, [isQuerying]);

  const sendPrompt = async (textOverride?: string, fd?: string, td?: string, compOverride?: string) => {
    if (!apiUrl || !token) return;
    const q = (textOverride ?? promptInput).trim();
    if (!q || isQuerying) return;

    if (!textOverride) setPromptInput('');
    const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: 'user', text: q };
    const botId = `a-${Date.now()}`;
    const placeholder: ChatMessage = { id: botId, role: 'assistant', text: '', thinking: true };
    setMessages((prev) => [...prev, userMsg, placeholder]);
    setIsQuerying(true);
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 120);

    const turns: TallyAgentConversationTurn[] = messages.slice(-6).map((m) => ({
      role: m.role,
      text: m.text,
      queryType: m.response?.intent?.queryType,
      companyName: m.response?.companyName,
      fromDate: m.response?.intent?.fromDate,
      toDate: m.response?.intent?.toDate,
    }));

    try {
      const res = await tallyAgentService.runQuery(apiUrl, token, {
        query: q,
        companyName: compOverride || selectedCompany || undefined,
        fromDate: fd !== undefined ? fd : fromDate || undefined,
        toDate: td !== undefined ? td : toDate || undefined,
        conversationHistory: turns,
      });
      setMessages((prev) =>
        prev.map((m) => (m.id === botId ? { ...m, text: res.answer, response: res, thinking: false } : m))
      );
      tallyAgentService.getHistory(apiUrl, token, selectedCompany).then(setHistory).catch(() => {});
    } catch (err: any) {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === botId ? { ...m, error: err?.message || 'Query failed.', thinking: false } : m
        )
      );
    } finally {
      setIsQuerying(false);
    }
  };

  const handleLoadMore = async (msg: ChatMessage) => {
    if (!apiUrl || !token || !msg.response?.packet?.hasMore) return;
    setLoadingMoreId(msg.id);
    try {
      const pkt = msg.response.packet;
      const more = await tallyAgentService.loadMore(apiUrl, token, {
        query: msg.response.query,
        companyName: msg.response.companyName,
        intent: msg.response.intent,
        offset: pkt.nextOffset,
        packetSize: pkt.packetSize || 100,
        cursor: pkt.cursor,
      });
      setMessages((prev) =>
        prev.map((m) =>
          m.id === msg.id && m.response
            ? {
                ...m,
                response: {
                  ...m.response,
                  rows: [...m.response.rows, ...(more.rows || [])],
                  vouchers: [...(m.response.vouchers || []), ...(more.vouchers || [])],
                  packet: more.packet,
                },
              }
            : m
        )
      );
    } catch (err: any) {
      Alert.alert('Load More Failed', err?.message || 'Could not fetch packet.');
    } finally {
      setLoadingMoreId(null);
    }
  };

  if (!canView) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
        <TallyAccessDenied capability="view_tally_agent_mode" onBack={() => router.back()} />
      </SafeAreaView>
    );
  }

  const openCompanies = context?.openCompanies || [];
  const companyIsOpen = openCompanies.some(
    (c) => c.trim().toLowerCase() === selectedCompany.trim().toLowerCase()
  );

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.container, { backgroundColor: theme.background }]}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <TallyHeaderBar
          title="Tally Agent AI"
          subtitle={companyIsOpen ? 'Live Tally Ready' : 'Select Open Company'}
          companies={context?.companies || []}
          selectedCompany={selectedCompany}
          onSelectCompany={(c) => {
            setSelectedCompany(c);
            loadContext(c);
          }}
          isAgentOnline={context ? context.tallyReachable : null}
          isSyncing={false}
          onSync={() => loadContext(selectedCompany)}
          syncLabel="Refresh"
          extraAction={
            <TouchableOpacity
              onPress={() => setHistoryOpen(true)}
              style={[styles.iconBtn, { backgroundColor: theme.card, borderColor: theme.border }]}
            >
              <Feather name="sidebar" size={16} color={Brand.orange} />
            </TouchableOpacity>
          }
          onBack={() => router.back()}
        />

        {context && (!context.agentReachable || !context.tallyReachable || !companyIsOpen) && (
          <View style={styles.warnStrip}>
            <Text style={{ fontSize: 11.5, color: '#F59E0B', fontWeight: '700' }}>
              {!context.agentReachable
                ? 'Tally Agent Offline — Launch BAS Tally Agent on desktop.'
                : !context.tallyReachable
                  ? 'Tally Prime Disconnected — Open Tally Prime.'
                  : `Selected company not open in Tally.`}
            </Text>
            {openCompanies.length > 0 && !companyIsOpen && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, marginTop: 4 }}>
                {openCompanies.map((oc) => (
                  <TouchableOpacity
                    key={oc}
                    onPress={() => setSelectedCompany(oc)}
                    style={styles.switchBtn}
                  >
                    <Text style={{ fontSize: 11, fontWeight: '800', color: Brand.orange }}>
                      Use "{oc}"
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}
          </View>
        )}

        <ScrollView ref={scrollRef} style={{ flex: 1 }} contentContainerStyle={{ padding: 14, gap: 12 }}>
          {messages.length === 0 ? (
            <View style={{ gap: 12, paddingTop: 10 }}>
              <Text style={{ fontSize: 18, fontWeight: '900', color: theme.text }}>
                Ask Live Tally Anything
              </Text>
              <Text style={{ fontSize: 12.5, color: theme.textMuted }}>
                Query live vouchers, daybook, party ledgers, bills receivable/payable, trial balance, stock, and cash flow directly from Tally Prime.
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {STARTER_PROMPTS.map((p) => (
                  <TouchableOpacity
                    key={p}
                    onPress={() => sendPrompt(p)}
                    style={[styles.promptChip, { backgroundColor: theme.card, borderColor: theme.border }]}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '700', color: theme.text }}>{p}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          ) : (
            messages.map((m) =>
              m.role === 'user' ? (
                <View key={m.id} style={[styles.userBubble, { backgroundColor: Brand.orange }]}>
                  <Text style={{ fontSize: 13.5, fontWeight: '700', color: '#ffffff' }}>{m.text}</Text>
                </View>
              ) : (
                <View key={m.id} style={[styles.botCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
                  {m.thinking ? (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <ActivityIndicator size="small" color={Brand.orange} />
                      <Text style={{ fontSize: 12.5, color: theme.textMuted }}>
                        {THINKING_PHRASES[thinkingIdx]}
                      </Text>
                    </View>
                  ) : m.error ? (
                    <Text style={{ fontSize: 12.5, color: '#EF4444' }}>{m.error}</Text>
                  ) : m.response ? (
                    <View style={{ gap: 10 }}>
                      <Text style={{ fontSize: 11, fontWeight: '700', color: Brand.orange }}>
                        {m.response.title} · {m.response.executionMs}ms
                      </Text>
                      <Text style={{ fontSize: 13.5, lineHeight: 20, color: theme.text }}>
                        {m.response.answer}
                      </Text>
                      {(m.response.highlights || []).length > 0 && (
                        <View style={[styles.insightBox, { backgroundColor: theme.surface }]}>
                          {m.response.highlights.map((h, i) => (
                            <Text key={i} style={{ fontSize: 11.5, color: theme.textSecondary }}>
                              • {h}
                            </Text>
                          ))}
                        </View>
                      )}
                      <TallyAgentArtifactView
                        result={m.response}
                        onLoadMore={() => handleLoadMore(m)}
                        loadingMore={loadingMoreId === m.id}
                      />
                      {(m.response.followUpSuggestions || []).length > 0 && (
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                          {m.response.followUpSuggestions.map((f, fi) => (
                            <TouchableOpacity
                              key={fi}
                              onPress={() => sendPrompt(f.query, f.fromDate || '', f.toDate || '')}
                              style={[styles.followChip, { borderColor: Brand.orange }]}
                            >
                              <Text style={{ fontSize: 11.5, fontWeight: '700', color: Brand.orange }}>
                                {f.label}
                              </Text>
                            </TouchableOpacity>
                          ))}
                        </ScrollView>
                      )}
                    </View>
                  ) : null}
                </View>
              )
            )
          )}
        </ScrollView>

        {/* Bottom Composer */}
        <View style={[styles.composer, { backgroundColor: theme.surface, borderTopColor: theme.border }]}>
          <TouchableOpacity onPress={() => setDateModalOpen(true)} style={[styles.compBtn, { backgroundColor: theme.card }]}>
            <Feather name="calendar" size={16} color={fromDate ? Brand.orange : theme.textMuted} />
          </TouchableOpacity>
          <TextInput
            value={promptInput}
            onChangeText={setPromptInput}
            placeholder={fromDate ? `${formatDateIn(fromDate)}-${formatDateIn(toDate)} · Ask Tally...` : 'Ask Tally Prime...'}
            placeholderTextColor={theme.textMuted}
            style={[styles.compInput, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
            onSubmitEditing={() => sendPrompt()}
          />
          <TouchableOpacity
            onPress={() => sendPrompt()}
            disabled={isQuerying || !promptInput.trim()}
            style={[styles.sendBtn, { backgroundColor: Brand.orange, opacity: isQuerying || !promptInput.trim() ? 0.5 : 1 }]}
          >
            <Feather name="send" size={16} color="#ffffff" />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>

      <DateRangeCalendar
        visible={dateModalOpen}
        onClose={() => setDateModalOpen(false)}
        startDate={fromDate}
        endDate={toDate}
        title="Query Date Scope"
        onApply={(r) => {
          setFromDate(r.startDate);
          setToDate(r.endDate);
          setDateModalOpen(false);
        }}
      />

      <TallyBottomSheet
        visible={historyOpen}
        onClose={() => setHistoryOpen(false)}
        title="Tally Agent Workspace & History"
        headerRight={
          <TouchableOpacity
            onPress={() => {
              setMessages([]);
              setFromDate('');
              setToDate('');
              setHistoryOpen(false);
            }}
          >
            <Text style={{ fontSize: 12, fontWeight: '800', color: Brand.orange }}>New Chat</Text>
          </TouchableOpacity>
        }
      >
        <View style={{ gap: 10, paddingBottom: 16 }}>
          {context?.stats && (
            <View style={[styles.insightBox, { backgroundColor: theme.card, borderWidth: 1, borderColor: theme.border }]}>
              <Text style={{ fontSize: 12, fontWeight: '800', color: theme.text }}>
                Synced DB Stats: {context.stats.ledgerCount} Ledgers · {context.stats.voucherCount} Vouchers · {context.stats.stockCount} Stock
              </Text>
              {!!context.stats.latestVoucherDate && (
                <TouchableOpacity
                  onPress={() => {
                    const dt = context.stats.latestVoucherDate!;
                    setHistoryOpen(false);
                    sendPrompt(`Show daybook vouchers for ${dt}`, dt, dt);
                  }}
                >
                  <Text style={{ fontSize: 12, fontWeight: '700', color: Brand.orange }}>
                    Inspect Latest Daybook ({formatDateIn(context.stats.latestVoucherDate)}) →
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          )}

          <Text style={{ fontSize: 12, fontWeight: '800', color: theme.textMuted }}>Recent Prompts</Text>
          {history.map((h) => (
            <View key={h.id} style={[styles.histRow, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <TouchableOpacity
                onPress={() => {
                  setHistoryOpen(false);
                  sendPrompt(h.queryText, '', '');
                }}
                style={{ flex: 1 }}
              >
                <Text style={{ fontSize: 12.5, fontWeight: '700', color: theme.text }}>{h.queryText}</Text>
                <Text style={{ fontSize: 10.5, color: theme.textMuted }}>
                  {h.companyName} · {h.totalCount} rows
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={async () => {
                  if (!apiUrl || !token) return;
                  await tallyAgentService.deleteHistoryItem(apiUrl, token, h.id);
                  setHistory((prev) => prev.filter((x) => x.id !== h.id));
                }}
              >
                <Feather name="trash-2" size={14} color="#EF4444" />
              </TouchableOpacity>
            </View>
          ))}
        </View>
      </TallyBottomSheet>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  iconBtn: { width: 38, height: 38, borderRadius: 19, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  warnStrip: { marginHorizontal: 14, marginTop: 6, backgroundColor: 'rgba(245, 158, 11, 0.14)', borderRadius: 10, padding: 9 },
  switchBtn: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 7, backgroundColor: 'rgba(226,194,133,0.18)' },
  promptChip: { paddingHorizontal: 11, paddingVertical: 8, borderRadius: 12, borderWidth: 1 },
  userBubble: { alignSelf: 'flex-end', maxWidth: '85%', paddingHorizontal: 13, paddingVertical: 9, borderRadius: 16 },
  botCard: { borderRadius: 14, borderWidth: 1, padding: 12 },
  insightBox: { borderRadius: 10, padding: 10, gap: 4 },
  followChip: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10, borderWidth: 1 },
  composer: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderTopWidth: 1 },
  compBtn: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  compInput: { flex: 1, height: 40, borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, fontSize: 13 },
  sendBtn: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  histRow: { flexDirection: 'row', alignItems: 'center', padding: 10, borderRadius: 10, borderWidth: 1, gap: 8 },
});
