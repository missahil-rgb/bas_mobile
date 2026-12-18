// Breadcrumb: bas_mobile/src/components/admin/dashboard/MdApprovalsAndFeedSection.tsx

import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import {
  MdApprovalTab,
  MdApprovalsInbox,
  MdRecentPayment,
  MdScheduleEvent,
  formatInrFull,
  formatShortDate,
  formatTimeLabel,
} from './adminDashboardService';
import { hapticFeedback } from '../../../utils/haptics';
import { Brand } from '@/constants/theme';

interface MdApprovalsAndFeedSectionProps {
  approvals: MdApprovalsInbox;
  schedule: MdScheduleEvent[];
  recentPayments: MdRecentPayment[];
  onNavigate: (route: string) => void;
}

const APPROVAL_TABS: { key: MdApprovalTab; label: string; route: string }[] = [
  { key: 'LEAVES', label: 'Leaves', route: '/admin/leaves' },
  { key: 'COMPLAINTS', label: 'Complaints', route: '/admin/complaints' },
  { key: 'CLAIMS', label: 'Claims', route: '/admin/reimbursements' },
  { key: 'HELP', label: 'Help', route: '/admin/help' },
  { key: 'GRIEVANCES', label: 'Grievances', route: '/admin/grievances' },
];

const QUICK_ACTIONS: {
  label: string;
  icon: keyof typeof Feather.glyphMap;
  route: string;
  color: string;
}[] = [
  { label: 'Work Memos', icon: 'clipboard', route: '/admin/memos', color: Brand.orange },
  { label: 'Clients', icon: 'briefcase', route: '/admin/clients', color: '#0284C7' },
  { label: 'GST Portal', icon: 'file-text', route: '/admin/gst', color: '#059669' },
  { label: 'Payments', icon: 'credit-card', route: '/admin/payments', color: '#7C3AED' },
  { label: 'Team Chat', icon: 'message-square', route: '/admin/chat', color: '#EC4899' },
  { label: 'Employees', icon: 'users', route: '/admin/employees', color: '#2563EB' },
  { label: 'Parcels', icon: 'package', route: '/admin/parcels', color: '#D97706' },
  { label: 'FMS Flows', icon: 'git-branch', route: '/admin/approvals', color: '#10B981' },
];

export const MdApprovalsAndFeedSection: React.FC<MdApprovalsAndFeedSectionProps> = ({
  approvals,
  schedule,
  recentPayments,
  onNavigate,
}) => {
  const { theme, isDark } = useTheme();

  // Default to first tab that has pending items, else LEAVES
  const firstActiveTab = useMemo<MdApprovalTab>(() => {
    const found = APPROVAL_TABS.find((t) => approvals.counts[t.key] > 0);
    return found ? found.key : 'LEAVES';
  }, [approvals.counts]);

  const [selectedTab, setSelectedTab] = useState<MdApprovalTab>(firstActiveTab);

  // Sync if selected tab becomes 0 while another tab has items on initial load
  const activeTab: MdApprovalTab =
    approvals.counts[selectedTab] === 0 && approvals.totalPending > 0
      ? firstActiveTab
      : selectedTab;

  const activeTabMeta = APPROVAL_TABS.find((t) => t.key === activeTab) || APPROVAL_TABS[0];
  const activeItems = (approvals.items[activeTab] || []).slice(0, 4);

  return (
    <View>
      {/* 1. Live MD Approvals & Escalations Triage Inbox */}
      <View
        style={[
          styles.card,
          { backgroundColor: theme.card, borderColor: theme.cardBorder },
        ]}
      >
        <View style={styles.headerRow}>
          <View style={styles.titleRow}>
            <View
              style={[
                styles.iconBox,
                {
                  backgroundColor:
                    approvals.totalPending > 0
                      ? isDark
                        ? 'rgba(239,68,68,0.18)'
                        : '#FEF2F2'
                      : isDark
                        ? 'rgba(16,185,129,0.16)'
                        : '#ECFDF5',
                },
              ]}
            >
              <Feather
                name="inbox"
                size={16}
                color={approvals.totalPending > 0 ? '#EF4444' : '#10B981'}
              />
            </View>
            <View>
              <Text style={[styles.title, { color: theme.text }]}>
                Decision & Escalation Queue
              </Text>
              <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
                {approvals.totalPending > 0
                  ? `${approvals.totalPending} live items awaiting leadership action`
                  : 'All operational & HR queues clear'}
              </Text>
            </View>
          </View>
          <TouchableOpacity
            onPress={() => {
              hapticFeedback.selection();
              onNavigate(activeTabMeta.route);
            }}
            activeOpacity={0.7}
          >
            <Text style={styles.linkText}>Open →</Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsScroll}
        >
          {APPROVAL_TABS.map((tab) => {
            const count = approvals.counts[tab.key];
            const isSelected = activeTab === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                style={[
                  styles.tabPill,
                  {
                    backgroundColor: isSelected ? '#0F172A' : theme.cardAlt,
                    borderColor: isSelected ? '#0F172A' : theme.border,
                  },
                ]}
                onPress={() => {
                  hapticFeedback.selection();
                  setSelectedTab(tab.key);
                }}
                activeOpacity={0.78}
              >
                <Text
                  style={[
                    styles.tabLabel,
                    { color: isSelected ? '#FFFFFF' : theme.textSecondary },
                  ]}
                >
                  {tab.label}
                </Text>
                <View
                  style={[
                    styles.tabBadge,
                    {
                      backgroundColor:
                        count > 0
                          ? isSelected
                            ? Brand.orange
                            : '#EF4444'
                          : isDark
                            ? '#334155'
                            : '#CBD5E1',
                    },
                  ]}
                >
                  <Text style={styles.tabBadgeText}>{count}</Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {activeItems.length === 0 ? (
          <View style={[styles.emptyBox, { backgroundColor: theme.cardAlt }]}>
            <Feather name="check-circle" size={18} color="#10B981" />
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
              No pending {activeTabMeta.label.toLowerCase()} right now.
            </Text>
          </View>
        ) : (
          <View style={{ gap: 8 }}>
            {activeItems.map((item) => {
              const urgencyColor =
                item.urgency === 'high'
                  ? '#EF4444'
                  : item.urgency === 'medium'
                    ? '#F59E0B'
                    : '#3B82F6';
              return (
                <TouchableOpacity
                  key={item.id}
                  style={[styles.queueItem, { backgroundColor: theme.cardAlt }]}
                  onPress={() => {
                    hapticFeedback.selection();
                    onNavigate(item.route);
                  }}
                  activeOpacity={0.78}
                >
                  <View
                    style={[styles.urgencyStripe, { backgroundColor: urgencyColor }]}
                  />
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[styles.queueTitle, { color: theme.text }]}
                      numberOfLines={1}
                    >
                      {item.title}
                    </Text>
                    <Text
                      style={[styles.queueSub, { color: theme.textSecondary }]}
                      numberOfLines={1}
                    >
                      {item.subtitle}
                    </Text>
                    {item.meta ? (
                      <Text
                        style={[styles.queueMeta, { color: theme.textMuted }]}
                        numberOfLines={1}
                      >
                        {item.meta}
                      </Text>
                    ) : null}
                  </View>
                  <View style={styles.queueRight}>
                    <View
                      style={[
                        styles.statusChip,
                        { backgroundColor: isDark ? '#1E293B' : '#FFFFFF' },
                      ]}
                    >
                      <Text style={[styles.statusText, { color: urgencyColor }]}>
                        {item.statusLabel}
                      </Text>
                    </View>
                    <Feather
                      name="chevron-right"
                      size={15}
                      color={theme.textSecondary}
                    />
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </View>

      {/* 2. Recent Cash Inflows (Real completed client payments) */}
      {recentPayments.length > 0 ? (
        <View
          style={[
            styles.card,
            { backgroundColor: theme.card, borderColor: theme.cardBorder },
          ]}
        >
          <View style={styles.headerRow}>
            <View style={styles.titleRow}>
              <View
                style={[
                  styles.iconBox,
                  { backgroundColor: isDark ? 'rgba(16,185,129,0.18)' : '#ECFDF5' },
                ]}
              >
                <Feather name="dollar-sign" size={16} color="#059669" />
              </View>
              <View>
                <Text style={[styles.title, { color: theme.text }]}>
                  Latest Cash Inflows
                </Text>
                <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
                  Most recent recorded client fee receipts
                </Text>
              </View>
            </View>
            <TouchableOpacity
              onPress={() => {
                hapticFeedback.selection();
                onNavigate('/admin/payments');
              }}
              activeOpacity={0.7}
            >
              <Text style={styles.linkText}>Ledger →</Text>
            </TouchableOpacity>
          </View>

          <View style={{ gap: 8 }}>
            {recentPayments.map((pay) => (
              <TouchableOpacity
                key={pay.id}
                style={[styles.paymentRow, { backgroundColor: theme.cardAlt }]}
                onPress={() => {
                  hapticFeedback.selection();
                  onNavigate('/admin/payments');
                }}
                activeOpacity={0.78}
              >
                <View style={styles.payIcon}>
                  <Feather name="arrow-down-left" size={15} color="#059669" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    style={[styles.payClient, { color: theme.text }]}
                    numberOfLines={1}
                  >
                    {pay.clientName}
                  </Text>
                  <Text style={[styles.payMeta, { color: theme.textSecondary }]}>
                    {pay.paymentMode} • {formatShortDate(pay.paymentDate)}
                    {pay.receiptNumber ? ` • #${pay.receiptNumber}` : ''}
                  </Text>
                </View>
                <Text style={styles.payAmount}>+{formatInrFull(pay.amount)}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      ) : null}

      {/* 3. Today & Upcoming Schedule */}
      {schedule.length > 0 ? (
        <View
          style={[
            styles.card,
            { backgroundColor: theme.card, borderColor: theme.cardBorder },
          ]}
        >
          <View style={styles.headerRow}>
            <View style={styles.titleRow}>
              <View
                style={[
                  styles.iconBox,
                  { backgroundColor: isDark ? 'rgba(245,158,11,0.18)' : '#FFFBEB' },
                ]}
              >
                <Feather name="calendar" size={16} color="#D97706" />
              </View>
              <View>
                <Text style={[styles.title, { color: theme.text }]}>
                  Executive Calendar (7 Days)
                </Text>
                <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
                  Holidays, deadlines & firm milestones
                </Text>
              </View>
            </View>
          </View>

          <View style={{ gap: 8 }}>
            {schedule.map((ev) => (
              <View
                key={ev.id}
                style={[styles.eventRow, { backgroundColor: theme.cardAlt }]}
              >
                <View
                  style={[
                    styles.eventDatePill,
                    { backgroundColor: ev.isToday ? Brand.orange : '#0F172A' },
                  ]}
                >
                  <Text style={styles.eventDateText}>
                    {ev.isToday ? 'TODAY' : formatShortDate(ev.start)}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    style={[styles.eventTitle, { color: theme.text }]}
                    numberOfLines={1}
                  >
                    {ev.title}
                  </Text>
                  <Text style={[styles.eventMeta, { color: theme.textSecondary }]}>
                    {ev.category}
                    {!ev.isAllDay && formatTimeLabel(ev.start)
                      ? ` • ${formatTimeLabel(ev.start)}`
                      : ' • All Day'}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      {/* 4. Executive Quick-Launch Command Dock */}
      <View
        style={[
          styles.card,
          { backgroundColor: theme.card, borderColor: theme.cardBorder },
        ]}
      >
        <View style={styles.dockHeader}>
          <Text style={[styles.title, { color: theme.text }]}>
            Module Command Dock
          </Text>
          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
            Direct 1-tap access
          </Text>
        </View>
        <View style={styles.dockGrid}>
          {QUICK_ACTIONS.map((act) => (
            <TouchableOpacity
              key={act.route}
              style={[styles.dockItem, { backgroundColor: theme.cardAlt }]}
              onPress={() => {
                hapticFeedback.selection();
                onNavigate(act.route);
              }}
              activeOpacity={0.75}
            >
              <View
                style={[
                  styles.dockIconWrap,
                  { backgroundColor: `${act.color}18` },
                ]}
              >
                <Feather name={act.icon} size={17} color={act.color} />
              </View>
              <Text
                style={[styles.dockLabel, { color: theme.text }]}
                numberOfLines={1}
              >
                {act.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    paddingRight: 8,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 15,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 1,
  },
  linkText: {
    fontSize: 12,
    fontWeight: '800',
    color: Brand.orange,
  },
  tabsScroll: {
    gap: 8,
    paddingBottom: 12,
  },
  tabPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 99,
    borderWidth: 1,
  },
  tabLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  tabBadge: {
    minWidth: 19,
    height: 19,
    borderRadius: 10,
    paddingHorizontal: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  emptyBox: {
    borderRadius: 14,
    paddingVertical: 18,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  emptyText: {
    fontSize: 12,
    fontWeight: '600',
  },
  queueItem: {
    borderRadius: 14,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  urgencyStripe: {
    width: 4,
    height: '100%',
    minHeight: 34,
    borderRadius: 4,
  },
  queueTitle: {
    fontSize: 13,
    fontWeight: '800',
  },
  queueSub: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
  queueMeta: {
    fontSize: 10,
    fontWeight: '500',
    marginTop: 2,
  },
  queueRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusChip: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 7,
  },
  statusText: {
    fontSize: 9,
    fontWeight: '800',
  },
  paymentRow: {
    borderRadius: 14,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  payIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  payClient: {
    fontSize: 13,
    fontWeight: '800',
  },
  payMeta: {
    fontSize: 10,
    fontWeight: '600',
    marginTop: 2,
  },
  payAmount: {
    fontSize: 14,
    fontWeight: '900',
    color: '#059669',
  },
  eventRow: {
    borderRadius: 13,
    padding: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  eventDatePill: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
    minWidth: 56,
    alignItems: 'center',
  },
  eventDateText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  eventTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  eventMeta: {
    fontSize: 10,
    fontWeight: '600',
    marginTop: 1,
  },
  dockHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 12,
  },
  dockGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  dockItem: {
    width: '23%',
    flexGrow: 1,
    minWidth: 74,
    borderRadius: 14,
    paddingVertical: 11,
    paddingHorizontal: 6,
    alignItems: 'center',
  },
  dockIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  dockLabel: {
    fontSize: 10,
    fontWeight: '700',
    textAlign: 'center',
  },
});

