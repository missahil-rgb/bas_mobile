import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { hapticFeedback } from '../../../utils/haptics';
import {
  ClientAppointmentRequest,
  ClientCalendarEvent,
  ClientChallan,
  ClientChallanStats,
  ClientConfirmedAppointment,
  ClientDelegation,
  ClientFmsInstance,
  ClientGrievance,
  ClientMemo,
  ClientPayment,
  ClientPaymentStats,
} from '../../../client';
import { computeWorkflowProgress } from '../workflow';
import { downloadPaymentReceipt } from '../../staff/payment/paymentReceiptPdfHelper';

export interface ClientHomeData {
  delegations: ClientDelegation[];
  workflows: ClientFmsInstance[];
  challans: ClientChallan[];
  challanStats: ClientChallanStats;
  payments: ClientPayment[];
  paymentStats: ClientPaymentStats;
  memos: ClientMemo[];
  appointmentRequests: ClientAppointmentRequest[];
  confirmedAppointments: ClientConfirmedAppointment[];
  tickets: ClientGrievance[];
}

export interface ClientHomeOverviewProps {
  data: ClientHomeData;
  unreadChats: number;
  workspaceConfig?: any;
  navigate: (path: string) => void;
}

const formatInr = (amount: number): string => {
  const n = Number(amount || 0);
  if (n >= 10000000) return `₹${(n / 10000000).toFixed(2)} Cr`;
  if (n >= 100000) return `₹${(n / 100000).toFixed(2)} L`;
  return `₹${n.toLocaleString('en-IN')}`;
};

const formatDate = (dateStr?: string | Date | null) => {
  if (!dateStr) return 'N/A';
  const d = dateStr instanceof Date ? dateStr : new Date(dateStr);
  if (Number.isNaN(d.getTime())) return 'N/A';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
};

const formatTime = (dateStr?: string | Date | null) => {
  if (!dateStr) return '';
  const d = dateStr instanceof Date ? dateStr : new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
};

export const ClientHomeOverview: React.FC<ClientHomeOverviewProps> = ({
  data,
  unreadChats,
  workspaceConfig,
  navigate,
}) => {
  const { theme, isDark } = useTheme();
  const [downloadingReceipt, setDownloadingReceipt] = useState(false);

  const nowMs = Date.now();
  // 1. Pending Delegations (sorted by earliest dueDate)
  const pendingDelegations = data.delegations
    .filter((d) => ['PENDING', 'IN_PROGRESS', 'RETURNED'].includes((d.status || '').toUpperCase()))
    .sort((a, b) => {
      const aTime = a.dueDate ? new Date(a.dueDate).getTime() : Number.MAX_SAFE_INTEGER;
      const bTime = b.dueDate ? new Date(b.dueDate).getTime() : Number.MAX_SAFE_INTEGER;
      return aTime - bTime;
    });

  // 2. Financial Snapshot calculations
  const latestReceipt =
    data.payments.find((p) => (p.status || '').toUpperCase() === 'COMPLETED') ||
    data.payments[0];

  const handleDownloadReceipt = async () => {
    if (!latestReceipt || downloadingReceipt) return;
    hapticFeedback.selection();
    setDownloadingReceipt(true);
    try {
      await downloadPaymentReceipt(latestReceipt as any, { workspaceConfig });
    } catch (err: any) {
      Alert.alert('Download Error', err?.message || 'Unable to download receipt.');
    } finally {
      setDownloadingReceipt(false);
    }
  };

  // 3. Live Work & Compliance Progress (IN_PROGRESS on top, then highest %)
  const activeWorkflows = data.workflows
    .filter((w) => ['IN_PROGRESS', 'PENDING'].includes((w.status || '').toUpperCase()))
    .sort((a, b) => {
      const aInProg = (a.status || '').toUpperCase() === 'IN_PROGRESS' ? 1 : 0;
      const bInProg = (b.status || '').toUpperCase() === 'IN_PROGRESS' ? 1 : 0;
      if (aInProg !== bInProg) return bInProg - aInProg;
      return computeWorkflowProgress(b) - computeWorkflowProgress(a);
    });
  const dueMemos = data.memos.filter((m) =>
    ['PENDING', 'IN_PROGRESS', 'OVERDUE'].includes((m.status || '').toUpperCase())
  );

  const go = (path: string) => {
    hapticFeedback.selection();
    navigate(path);
  };

  const cardBg = isDark ? '#141821' : '#ffffff';
  const subCardBg = isDark ? 'rgba(255,255,255,0.035)' : '#f8fafc';
  const borderColor = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)';
  const balanceDue = Number(data.challanStats.totalBalance || 0);

  return (
    <View style={styles.wrap}>
      {/* 1. Pending Delegations (Top Priority Action Items) */}
      <View style={[styles.flatSection, { borderTopWidth: 0, paddingTop: 2, marginTop: 0 }]}>
        <View style={styles.sectionTitleRow}>
          <View style={[styles.secIconWrap, { backgroundColor: 'rgba(245,158,11,0.14)' }]}>
            <Feather name="check-square" size={14} color="#f59e0b" />
          </View>
          <Text style={[styles.cardHeading, { color: theme.text, flex: 1 }]}>
            Pending Delegations
          </Text>
          <Text style={[styles.countBadge, { color: theme.textSecondary }]}>
            {pendingDelegations.length}
          </Text>
        </View>
        {pendingDelegations.length === 0 ? (
          <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
            All delegated tasks are completed.
          </Text>
        ) : (
          <ScrollView
            nestedScrollEnabled
            showsVerticalScrollIndicator={pendingDelegations.length > 3}
            style={pendingDelegations.length > 3 ? styles.listScroll : undefined}
            contentContainerStyle={styles.listContent}
          >
            {pendingDelegations.map((task) => {
              const statusUpper = (task.status || 'PENDING').toUpperCase();
              const isOverdue = Boolean(task.dueDate && new Date(task.dueDate).getTime() < nowMs);
              const isReturned = statusUpper === 'RETURNED';
              const badgeColor = isOverdue || isReturned ? '#ef4444' : Brand.orange;
              const badgeBg = isOverdue || isReturned ? 'rgba(239,68,68,0.14)' : primaryAlpha(0.14);

              return (
                <Pressable
                  key={task.id}
                  onPress={() => go('/client/delegations')}
                  style={({ pressed }) => [styles.flatRecord, pressed && { opacity: 0.7 }]}
                >
                  <View style={styles.wfTitleRow}>
                    <Text style={[styles.rowTitle, { color: theme.text, flex: 1 }]} numberOfLines={1}>
                      {task.title}
                    </Text>
                    <Feather name="chevron-right" size={15} color={theme.textSecondary} />
                  </View>
                  <View style={styles.memoSubRow}>
                    <Text
                      style={[
                        styles.rowSub,
                        { color: isOverdue ? '#ef4444' : theme.textSecondary, flex: 1, marginTop: 0 },
                      ]}
                      numberOfLines={1}
                    >
                      Due {formatDate(task.dueDate)} • {task.priority || 'MEDIUM'}
                    </Text>
                    <View style={[styles.pill, { backgroundColor: badgeBg }]}>
                      <Text style={[styles.pillText, { color: badgeColor }]}>
                        {statusUpper.replace(/_/g, ' ')}
                      </Text>
                    </View>
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>
        )}
      </View>

      {/* 2. Financial Snapshot (Due & Latest Proof) */}
      <View style={[styles.sectionCard, { backgroundColor: cardBg, borderColor }]}>
        <View style={styles.cardHeaderRow}>
          <Text style={[styles.cardHeading, { color: theme.text }]}>
            Financial Snapshot
          </Text>
          <Pressable onPress={() => go('/client/challans')}>
            <Text style={styles.seeAll}>Challans</Text>
          </Pressable>
        </View>

        <Pressable
          onPress={() => go('/client/challans')}
          style={[
            styles.challanRow,
            { backgroundColor: subCardBg, borderColor },
          ]}
        >
          <View style={styles.challanStat}>
            <Text style={[styles.statLabel, { color: theme.textSecondary }]}>
              Balance Due
            </Text>
            <Text
              style={[
                styles.statValue,
                { color: balanceDue > 0 ? '#ef4444' : '#10b981' },
              ]}
              numberOfLines={1}
            >
              {formatInr(balanceDue)}
            </Text>
          </View>
          <View style={[styles.vertDivider, { backgroundColor: borderColor }]} />
          <View style={styles.challanStat}>
            <Text style={[styles.statLabel, { color: theme.textSecondary }]}>
              Paid
            </Text>
            <Text style={[styles.statValue, { color: theme.text }]} numberOfLines={1}>
              {formatInr(data.challanStats.totalPaid)}
            </Text>
          </View>
          <View style={[styles.vertDivider, { backgroundColor: borderColor }]} />
          <View style={styles.challanStat}>
            <Text style={[styles.statLabel, { color: theme.textSecondary }]}>
              Received
            </Text>
            <Text style={[styles.statValue, { color: theme.text }]} numberOfLines={1}>
              {formatInr(data.challanStats.totalReceived)}
            </Text>
          </View>
        </Pressable>

        {latestReceipt ? (
          <View
            style={[
              styles.receiptCard,
              { backgroundColor: subCardBg, borderColor },
            ]}
          >
            <Pressable
              onPress={() => go('/client/payments')}
              style={{ flex: 1, gap: 2 }}
            >
              <View style={styles.receiptTopRow}>
                <Feather name="check-circle" size={13} color="#10b981" />
                <Text style={[styles.receiptNo, { color: theme.text }]} numberOfLines={1}>
                  {latestReceipt.receiptNo || 'Latest Receipt'}
                </Text>
                <Text style={styles.receiptAmount}>
                  {formatInr(latestReceipt.amount)}
                </Text>
              </View>
              <Text style={[styles.rowSub, { color: theme.textSecondary }]} numberOfLines={1}>
                {formatDate(latestReceipt.createdAt)} • {latestReceipt.modeOfPayment || 'Payment'}
              </Text>
            </Pressable>
            <Pressable
              onPress={handleDownloadReceipt}
              disabled={downloadingReceipt}
              style={[styles.downloadBtn, { backgroundColor: primaryAlpha(0.14) }]}
            >
              {downloadingReceipt ? (
                <ActivityIndicator size="small" color={Brand.orange} />
              ) : (
                <>
                  <Feather name="download" size={14} color={Brand.orange} />
                  <Text style={styles.downloadBtnText}>Receipt</Text>
                </>
              )}
            </Pressable>
          </View>
        ) : (
          <Pressable
            onPress={() => go('/client/payments')}
            style={[styles.receiptCard, { backgroundColor: subCardBg, borderColor }]}
          >
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
              No confirmed payment receipts yet.
            </Text>
            <Feather name="chevron-right" size={16} color={theme.textMuted} />
          </Pressable>
        )}
      </View>

      {/* 3. Live Work & Compliance Progress (Flat scrollable sections matching Department Performance) */}
      <View style={[styles.flatSection, { borderTopColor: borderColor }]}>
        <View style={styles.sectionTitleRow}>
          <View style={[styles.secIconWrap, { backgroundColor: primaryAlpha(0.14) }]}>
            <Feather name="git-branch" size={14} color={Brand.orange} />
          </View>
          <Text style={[styles.cardHeading, { color: theme.text, flex: 1 }]}>
            Active Workflows
          </Text>
          <Text style={[styles.countBadge, { color: theme.textSecondary }]}>
            {activeWorkflows.length}
          </Text>
        </View>
        {activeWorkflows.length === 0 ? (
          <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
            No active service workflows right now.
          </Text>
        ) : (
          <ScrollView
            nestedScrollEnabled
            showsVerticalScrollIndicator={activeWorkflows.length > 3}
            style={activeWorkflows.length > 3 ? styles.listScroll : undefined}
            contentContainerStyle={styles.listContent}
          >
            {activeWorkflows.map((wf) => {
              const pct = computeWorkflowProgress(wf);
              const currentTask = wf.tasks?.find(
                (t) => !['COMPLETED', 'DONE', 'SKIPPED'].includes((t.status || '').toUpperCase())
              );
              const stepLabel = currentTask?.name || (wf.status || 'IN PROGRESS').replace(/_/g, ' ');
              return (
                <Pressable
                  key={wf.id}
                  onPress={() => go('/client/workflows')}
                  style={({ pressed }) => [styles.flatRecord, pressed && { opacity: 0.7 }]}
                >
                  <View style={styles.wfTitleRow}>
                    <Text style={[styles.rowTitle, { color: theme.text, flex: 1 }]} numberOfLines={1}>
                      {wf.template?.name || 'Workflow'}
                    </Text>
                    <Text style={styles.wfPct}>{pct}%</Text>
                    <Feather name="chevron-right" size={15} color={theme.textSecondary} />
                  </View>
                  <View
                    style={[
                      styles.progressTrack,
                      { backgroundColor: isDark ? '#27272a' : '#e2e8f0' },
                    ]}
                  >
                    <View style={[styles.progressFill, { width: `${pct}%` }]} />
                  </View>
                  <Text style={[styles.rowSub, { color: theme.textSecondary }]} numberOfLines={1}>
                    Step: {stepLabel}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        )}
      </View>

      {/* Due / Overdue Work Memos */}
      <View style={[styles.flatSection, { borderTopColor: borderColor }]}>
        <View style={styles.sectionTitleRow}>
          <View style={[styles.secIconWrap, { backgroundColor: 'rgba(139,92,246,0.14)' }]}>
            <Feather name="file-text" size={14} color="#8b5cf6" />
          </View>
          <Text style={[styles.cardHeading, { color: theme.text, flex: 1 }]}>
            Due &amp; Active Memos
          </Text>
          <Text style={[styles.countBadge, { color: theme.textSecondary }]}>
            {dueMemos.length}
          </Text>
        </View>
        {dueMemos.length === 0 ? (
          <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
            No pending or overdue work memos.
          </Text>
        ) : (
          <ScrollView
            nestedScrollEnabled
            showsVerticalScrollIndicator={dueMemos.length > 3}
            style={dueMemos.length > 3 ? styles.listScroll : undefined}
            contentContainerStyle={styles.listContent}
          >
            {dueMemos.map((memo) => {
              const feeBalance = Math.max(
                0,
                Number(memo.tentativeFees || 0) - Number(memo.advance || 0)
              );
              const isOverdue = (memo.status || '').toUpperCase() === 'OVERDUE';
              return (
                <Pressable
                  key={memo.id}
                  onPress={() => go('/client/memos')}
                  style={({ pressed }) => [styles.flatRecord, pressed && { opacity: 0.7 }]}
                >
                  <View style={styles.wfTitleRow}>
                    <Text style={[styles.rowTitle, { color: theme.text, flex: 1 }]} numberOfLines={1}>
                      {memo.workType || memo.memoNo}
                    </Text>
                    <Feather name="chevron-right" size={15} color={theme.textSecondary} />
                  </View>
                  <View style={styles.memoSubRow}>
                    <Text style={[styles.rowSub, { color: theme.textSecondary, flex: 1, marginTop: 0 }]} numberOfLines={1}>
                      Due {formatDate(memo.dueDate)} • Fee Bal: {formatInr(feeBalance)}
                    </Text>
                    <View
                      style={[
                        styles.pill,
                        {
                          backgroundColor: isOverdue
                            ? 'rgba(239,68,68,0.14)'
                            : primaryAlpha(0.14),
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.pillText,
                          { color: isOverdue ? '#ef4444' : Brand.orange },
                        ]}
                      >
                        {(memo.status || 'PENDING').replace(/_/g, ' ')}
                      </Text>
                    </View>
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>
        )}
      </View>

      {/* 5. Max 3 Direct CTAs (No 8-tile Quick Access Grid) */}
      <View style={styles.ctaRow}>
        <Pressable
          onPress={() => go('/client/appointments')}
          style={[styles.ctaBtn, { backgroundColor: cardBg, borderColor }]}
        >
          <Feather name="calendar" size={15} color={Brand.orange} />
          <Text style={[styles.ctaLabel, { color: theme.text }]} numberOfLines={1}>
            Book Appointment
          </Text>
        </Pressable>

        <Pressable
          onPress={() => go('/client/support')}
          style={[styles.ctaBtn, { backgroundColor: cardBg, borderColor }]}
        >
          <Feather name="plus-circle" size={15} color="#6366f1" />
          <Text style={[styles.ctaLabel, { color: theme.text }]} numberOfLines={1}>
            Open Ticket
          </Text>
        </Pressable>

        <Pressable
          onPress={() => go('/client/chat')}
          style={[styles.ctaBtn, { backgroundColor: cardBg, borderColor }]}
        >
          <Feather name="message-square" size={15} color="#3b82f6" />
          <Text style={[styles.ctaLabel, { color: theme.text }]} numberOfLines={1}>
            Message Team
          </Text>
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { gap: 14 },
  alertsStack: { gap: 8 },
  attentionBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 13,
    borderRadius: 16,
    borderWidth: 1,
  },
  attentionIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  attentionTitle: { fontSize: 13, fontWeight: '800' },
  attentionSub: { fontSize: 12, fontWeight: '600', marginTop: 1 },
  sectionCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardHeading: { fontSize: 15, fontWeight: '800' },
  seeAll: { fontSize: 12.5, fontWeight: '700', color: Brand.orange },
  challanRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 11,
    paddingHorizontal: 10,
  },
  challanStat: { flex: 1, alignItems: 'center', gap: 2 },
  vertDivider: { width: 1, height: 28 },
  statLabel: { fontSize: 10.5, fontWeight: '700', letterSpacing: 0.3 },
  statValue: { fontSize: 15, fontWeight: '800' },
  receiptCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
  },
  receiptTopRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  receiptNo: { fontSize: 13, fontWeight: '700', flexShrink: 1 },
  receiptAmount: { fontSize: 13, fontWeight: '800', color: '#10b981' },
  downloadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 10,
  },
  downloadBtnText: { fontSize: 12, fontWeight: '800', color: Brand.orange },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 9,
    gap: 10,
  },
  rowTitle: { fontSize: 13.5, fontWeight: '700' },
  rowSub: { fontSize: 11.5, marginTop: 2 },
  emptyText: { fontSize: 12.5, paddingVertical: 4 },
  wfTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  wfPct: { fontSize: 13, fontWeight: '800', color: Brand.orange, fontVariant: ['tabular-nums'] },
  progressTrack: { height: 7, borderRadius: 4, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: Brand.orange, borderRadius: 4 },
  flatSection: {
    marginTop: 4,
    borderTopWidth: 1,
    paddingTop: 16,
    gap: 12,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  secIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countBadge: {
    fontSize: 13,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  listScroll: {
    maxHeight: 240,
  },
  listContent: {
    gap: 14,
  },
  flatRecord: {
    gap: 6,
  },
  memoSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  pill: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999 },
  pillText: { fontSize: 10, fontWeight: '800', textTransform: 'uppercase' },
  apptBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
  },
  joinBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#10b981',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  joinBtnText: { color: '#fff', fontSize: 12, fontWeight: '800' },
  commRow: { flexDirection: 'row', gap: 10 },
  commTile: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 14,
    borderWidth: 1,
    padding: 11,
  },
  commIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  commCount: { fontSize: 16, fontWeight: '800' },
  commLabel: { fontSize: 11, fontWeight: '600' },
  calAlertRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 4,
  },
  calDot: { width: 7, height: 7, borderRadius: 4 },
  calAlertTitle: { flex: 1, fontSize: 12.5, fontWeight: '600' },
  calAlertDate: { fontSize: 11.5, fontWeight: '700' },
  ctaRow: { flexDirection: 'row', gap: 8 },
  ctaBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 11,
    paddingHorizontal: 8,
    borderRadius: 14,
    borderWidth: 1,
  },
  ctaLabel: { fontSize: 11.5, fontWeight: '700' },
});
