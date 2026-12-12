import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import type { AdminHome } from '../../../services/adminHome';
import { homeCounts, type InboxFilter } from '../../../services/adminHomeCounts';

type Props = {
  data: AdminHome;
  navigate: (route: string) => void;
  expanded?: boolean;
  filter?: InboxFilter;
  onFilter?: (filter: InboxFilter) => void;
};
type Group = AdminHome['groups'][number];
const filters = {
  All: 'All items',
  Review: 'Approvals',
  Issues: 'Follow-ups',
  Verify: 'Confirmations',
} as const;
const kinds = Object.keys(filters) as InboxFilter[];
const icons = { Review: 'inbox', Issues: 'alert-circle', Verify: 'check-circle' } as const;

// Each count belongs to the noun in the task, not to the number of categories.
const actions: Record<string, [string, string, string]> = {
  'Leave requests': ['Review', 'leave request', 'leave requests'],
  'Expense claims': ['Review', 'expense claim', 'expense claims'],
  'Approved claims awaiting payout': ['Arrange payment for', 'approved claim', 'approved claims'],
  'Asset requests': ['Review', 'asset request', 'asset requests'],
  'Asset returns': ['Check', 'asset return', 'asset returns'],
  'Reported asset issues': ['Investigate', 'reported asset issue', 'reported asset issues'],
  'Appointment requests': ['Review', 'appointment request', 'appointment requests'],
  'Open complaints': ['Follow up on', 'open complaint', 'open complaints'],
  'Unresolved grievances': ['Follow up on', 'employee grievance', 'employee grievances'],
  'Support requests': ['Respond to', 'support request', 'support requests'],
  'Critical support': ['Respond to', 'critical support request', 'critical support requests'],
  'Memos awaiting transfer': ['Transfer', 'work memo to a workflow', 'work memos to workflows'],
  'Support resolutions': ['Confirm resolution of', 'support request', 'support requests'],
  'Submitted delegations': ['Check', 'submitted staff assignment', 'submitted staff assignments'],
  'Client submissions': ['Check', 'client submission', 'client submissions'],
  'Checklist submissions': ['Check', 'submitted checklist item', 'submitted checklist items'],
  'Overdue CRM follow-ups': ['Complete', 'overdue sales follow-up', 'overdue sales follow-ups'],
  'Payroll awaiting payment confirmation': ['Confirm', 'salary payment', 'salary payments'],
  'Unassigned tasks': ['Assign', 'queued task', 'queued tasks'],
  'Submitted tasks': ['Check', 'submitted task', 'submitted tasks'],
  'Hiring requisitions': ['Review', 'hiring request', 'hiring requests'],
  'Job offers': ['Review', 'job offer', 'job offers'],
  'Blocked or quarantined batches': [
    'Inspect',
    'blocked or quarantined stock batch',
    'blocked or quarantined stock batches',
  ],
};

function describe(group: Group) {
  const action = actions[group.label];
  const count = group.count.toLocaleString('en-IN');
  return action
    ? [action[0], count, group.count === 1 ? action[1] : action[2]].join(' ')
    : group.label + ' (' + count + ')';
}

function created(group: Group, asOf: string) {
  if (!group.since) return '';
  const hours = Math.floor((Date.parse(asOf) - Date.parse(group.since)) / 3600000);
  if (!Number.isFinite(hours) || hours < 0) return '';
  const days = Math.floor(hours / 24);
  const age =
    days > 0
      ? days + (days === 1 ? ' day ago' : ' days ago')
      : hours > 0
        ? hours + (hours === 1 ? ' hour ago' : ' hours ago')
        : 'less than an hour ago';
  return (group.count === 1 ? 'Created ' : 'Oldest created ') + age;
}

export function HomeInbox({ data, navigate, expanded = false, filter: controlled, onFilter }: Props) {
  const { theme: t, isDark } = useTheme();
  const [local, setLocal] = useState<InboxFilter>('Review');
  const { counts, loaded, missing } = homeCounts(data);
  const available = kinds.filter((key) => key !== 'All' && counts[key] > 0);
  const selected = controlled ?? local;
  const filter: InboxFilter =
    selected !== 'All' && counts[selected] > 0
      ? selected
      : available[0] ?? 'All';
  const rows = data.groups.filter((g) => filter === 'All' || g.kind === filter);
  const visible = expanded ? rows : rows.slice(0, 5);
  const remaining = rows.slice(visible.length).reduce((n, g) => n + g.count, 0);
  const alert = isDark ? '#FCA5A5' : '#B42318';
  const accent = isDark ? '#FDBA74' : '#A8430B';
  const card = [
    s.card,
    expanded
      ? { backgroundColor: t.card, borderColor: t.border, borderWidth: 1, borderRadius: 16, paddingHorizontal: 16 }
      : { borderTopWidth: 1, borderTopColor: t.border },
  ];
  const partial = missing.length > 0;
  const summary =
    counts[filter].toLocaleString('en-IN') +
    (counts[filter] === 1 ? ' item' : ' items') +
    (filter === 'All' ? ' needing attention' : ' for ' + filters[filter].toLowerCase());
  return (
    <View style={[...card, !expanded && s.homeCard]}>
      {!expanded && (
        <Text accessibilityRole="header" style={[s.heading, { color: t.text }]}>
          Action inbox
        </Text>
      )}
      {partial && (
        <Text style={[s.note, { color: accent }]}>
          Couldn’t load {missing.join(', ')}. Totals include only the categories that loaded.
        </Text>
      )}
      {visible.length > 0 ? (
        <>
          <Text style={[s.note, { color: t.textSecondary }]}>{summary}</Text>
          {available.length > 1 && (
            <View style={s.filters}>
              {available.map((key) => {
                const active = key === filter;
                return (
                  <Pressable
                    key={key}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    onPress={() => {
                      setLocal(key);
                      onFilter?.(key);
                    }}
                    style={[
                      s.tab,
                      {
                        backgroundColor: active ? t.text : t.card,
                        borderColor: active ? t.text : t.border,
                      },
                    ]}
                  >
                    <Text style={[s.tabText, { color: active ? t.card : t.text }]}>
                      {filters[key]} ({counts[key]})
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          )}
          {visible.map((g) => {
            const web = g.route.startsWith('web:');
            const title = describe(g);
            const age = created(g, data.asOf);
            const color = g.urgent ? alert : accent;
            const destination = web ? 'View instructions for BAS web' : 'Open ' + g.label.toLowerCase();
            return (
              <Pressable
                key={g.label}
                accessibilityRole="button"
                accessibilityLabel={[g.urgent ? 'Urgent' : '', title, age].filter(Boolean).join('. ')}
                accessibilityHint={destination}
                onPress={() => navigate(g.route)}
                style={({ pressed }) => [
                  { borderColor: t.border },
                  s.row,
                  pressed && { backgroundColor: t.cardAlt },
                ]}
              >
                <View style={[s.icon, { backgroundColor: color + '16' }]}>
                  <Feather name={g.urgent ? 'alert-triangle' : icons[g.kind]} size={18} color={color} />
                </View>
                <View style={s.copy}>
                  {g.urgent && <Text style={[s.flag, { color: alert }]}>Urgent</Text>}
                  <Text style={[s.title, { color: t.text }]}>{title}</Text>
                  {!!age && <Text style={[s.note, { color: t.textSecondary }]}>{age}</Text>}
                  {web && <Text style={[s.note, { color: accent }]}>Web only · Show where to go</Text>}
                </View>
                {web ? (
                  <Feather name="monitor" size={17} color={t.textSecondary} />
                ) : null}
              </Pressable>
            );
          })}
          {remaining > 0 && (
            <Pressable
              accessibilityRole="button"
              onPress={() => navigate('approvals?filter=' + filter)}
              style={[s.footer, { borderColor: t.border }]}
            >
              <Text style={[s.tabText, { color: accent }]}>
                View all {counts[filter]} {filter === 'All' ? 'items' : filters[filter].toLowerCase()}
              </Text>
              <Feather name="arrow-right" size={16} color={accent} />
            </Pressable>
          )}
        </>
      ) : (
        <View style={[s.row, { borderColor: t.border }]}>
          <Feather
            name={partial || !loaded ? 'info' : 'check-circle'}
            size={20}
            color={partial ? accent : t.textSecondary}
          />
          <Text style={[s.note, { flex: 1, color: t.textSecondary }]}>
            {partial
              ? 'Refresh to check the missing categories.'
              : !loaded
                ? 'No inbox categories are enabled for your account.'
                : 'You’re up to date. Nothing needs your attention.'}
          </Text>
        </View>
      )}
    </View>
  );
}
const s = StyleSheet.create({
  homeCard: { marginTop: 20 },
  heading: { fontSize: 17, fontWeight: '700', letterSpacing: -0.4 },
  card: {
    paddingTop: 18,
    paddingBottom: 4,
    gap: 14,
  },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 4 },
  tab: {
    flexGrow: 1,
    maxWidth: '100%',
    borderWidth: 1,
    borderRadius: 12,
    minHeight: 42,
    paddingHorizontal: 10,
    paddingVertical: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabText: { fontWeight: '600', fontSize: 13, lineHeight: 18, textAlign: 'center' },
  row: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  copy: { flex: 1, minWidth: 0, gap: 6 },
  title: { fontSize: 15, lineHeight: 21, fontWeight: '600' },
  flag: { fontSize: 12, fontWeight: '700' },
  note: { fontSize: 13, lineHeight: 19 },
  icon: { width: 36, height: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  footer: {
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    gap: 8,
  },
});
