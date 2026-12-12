import { DepartmentPerformance } from './DepartmentPerformance';
import { EmployeeAccountability } from './EmployeeAccountability';
import { homeCounts, type InboxFilter } from '../../../services/adminHomeCounts';
import React, { useState } from 'react';
import { Modal, ScrollView, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useNotifications } from '../../../context/NotificationContext';
import { useTheme } from '../../../hooks/useTheme';
import type { AdminHome } from '../../../services/adminHome';
import { HomeInbox } from './HomeInbox';
import { Brand } from '@/constants/theme';

const money = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});
const officeDay = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  timeZone: 'Asia/Kolkata',
});
const time = (date: string) =>
  new Date(date).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Kolkata',
  });
type Props = {
  data: AdminHome;
  navigate: (route: string) => void;
  retry: () => void;
  onInboxLayout: (y: number) => void;
  showInbox: () => void;
};
export function HomeOverview({ data, navigate, retry, onInboxLayout, showInbox }: Props) {
  const { theme: t, isDark } = useTheme();
  const { notifications, openNotificationModal } = useNotifications();
  const [workView, setWorkView] = useState<'completion' | 'overdue' | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [allEvents, setAllEvents] = useState(false);
  const { work, groups, agenda, workforce: people, followUps, finance, unavailable } = data;
  const asOf = Date.parse(data.asOf);
  const today = officeDay.format(asOf);
  const tomorrow = officeDay.format(asOf + 86400000);
  const accent = isDark ? '#FDBA74' : '#B45309';
  const danger = isDark ? '#FCA5A5' : '#B42318';
  const card = s.card;
  const muted = [s.muted, { color: t.textSecondary }];
  const label = [s.label, { color: t.text }];
  const divider = { borderColor: t.border, borderBottomWidth: StyleSheet.hairlineWidth };
  const sectionLine = <View style={{ height: 1, backgroundColor: t.border, marginTop: 20 }} />;
  const heading = (title: string, detail?: string, go?: () => void) => (
    <View style={[s.row, { marginTop: 18, marginBottom: 10 }]}>
      <Text style={[s.heading, { color: t.text }]}>{title}</Text>
      {detail && (
        <Pressable hitSlop={10} disabled={!go} onPress={go}>
          <Text style={{ fontSize: 13, fontWeight: '600', color: go ? accent : t.textSecondary }}>
            {detail}
          </Text>
        </Pressable>
      )}
    </View>
  );
  const overdue = work.filter((w) => w.overdue);
  const [filter, setFilter] = useState<InboxFilter>('All');
  const { counts, loaded, missing, work: totals } = homeCounts(data);
  const inboxEnabled = loaded || missing.length > 0;
  const warnings = notifications.filter((n) => !n.isRead && ['ERROR', 'WARNING'].includes(n.type));
  const alerts = [
    ...overdue.map((w) => ({
      title: w.label + ' · ' + w.overdue + ' overdue',
      open: () =>
        navigate(
          w.route === 'memos'
            ? 'memos?queue=overdue'
            : w.route === 'workflows'
              ? 'web:FMS dashboard → Overdue steps'
              : w.route,
        ),
    })),
    ...groups
      .filter((g) => g.urgent)
      .map((g) => ({ title: g.label + ' · ' + g.count, open: () => navigate(g.route) })),
    ...(warnings.length
      ? [{ title: warnings.length + ' unread system warnings', open: openNotificationModal }]
      : []),
  ];
  const metrics: {
    name: string;
    value: string;
    detail: string;
    go: () => void;
    icon: React.ComponentProps<typeof Feather>['name'];
    tint: string;
    urgent?: boolean;
  }[] = [];
  const formatCount = (value: number) => value.toLocaleString('en-IN');
  if (people) {
    metrics.push({
      name: 'Present today',
      value: formatCount(people.present),
      detail: people.late ? formatCount(people.late) + ' arrived late' : 'No late arrivals',
      go: () => navigate('attendance'),
      icon: 'users',
      tint: isDark ? '#93C5FD' : '#2563AC',
    });
  }
  if (work.length) {
    const allTime = data.source === 'modules';
    metrics.push({
      name: 'Completion',
      value: totals.due ? Math.floor((100 * totals.done) / totals.due) + '%' : '—',
      detail: totals.due
        ? formatCount(totals.done) +
          ' of ' +
          formatCount(totals.due) +
          (allTime ? ' · all time' : ' due today')
        : allTime
          ? 'No work recorded'
          : 'No work due today',
      go: () => setWorkView('completion'),
      icon: 'check-circle',
      tint: isDark ? '#6EE7B7' : '#047857',
    });
  }
  if (loaded) {
    metrics.push({
      name: 'Pending actions',
      value: formatCount(counts.All),
      detail: missing.length
        ? 'Loaded categories only'
        : counts.All
          ? 'Across ' + groups.length + (groups.length === 1 ? ' category' : ' categories')
          : 'Inbox clear',
      go: () => {
        setFilter('All');
        showInbox();
      },
      icon: 'inbox',
      tint: accent,
    });
  }
  if (work.length) {
    metrics.push({
      name: 'Overdue work',
      value: formatCount(totals.overdue),
      detail: overdue.length
        ? overdue.length + ' affected ' + (overdue.length === 1 ? 'module' : 'modules')
        : 'No overdue records',
      go: () => setWorkView('overdue'),
      icon: 'clock',
      tint: totals.overdue ? danger : t.textSecondary,
      urgent: totals.overdue > 0,
    });
  }
  const { width } = useWindowDimensions();
  const [contentHeights, setContentHeights] = useState<Record<string, number>>({});
  const tallest = Math.max(0, ...metrics.map(({ name }) => contentHeights[name] ?? 0));
  const columns = 2;
  const cardRows = Array.from({ length: Math.ceil(metrics.length / columns) }, (_, index) =>
    metrics.slice(index * columns, (index + 1) * columns),
  );
  const max = Math.max(1, ...(finance?.daily ?? []));
  return (
    <>
      {!!unavailable.length && (
        <Pressable style={[card, { marginTop: 12 }]} onPress={retry}>
          <Text style={[label, { color: accent }]}>Partial results · Retry</Text>
          <Text style={muted}>Unavailable — {unavailable.join(', ')}</Text>
        </Pressable>
      )}
      {!data.sections.length && (
        <Text style={muted}>No dashboard modules are available for this account.</Text>
      )}
      {!!alerts.length && (
        <>
          {sectionLine}
          <View style={{ paddingTop: 16 }}>
            <Pressable
              onPress={() => (alerts.length === 1 ? alerts[0].open() : setExpanded(!expanded))}
              style={s.row}
            >
              <Feather name="alert-triangle" size={19} color={danger} />
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={[label, { color: danger }]}>
                  {alerts.length === 1 ? alerts[0].title : alerts.length + ' areas need attention'}
                </Text>
                {!expanded && alerts.length > 1 && (
                  <Text style={{ color: danger, fontSize: 12 }}>{alerts[0].title}</Text>
                )}
              </View>
              <Feather
                name={alerts.length === 1 ? 'chevron-right' : expanded ? 'chevron-up' : 'chevron-down'}
                color={danger}
                size={18}
              />
            </Pressable>
            {expanded &&
              alerts.length > 1 &&
              alerts.map((a) => (
                <Pressable key={a.title} onPress={a.open} style={[s.row, { paddingTop: 14 }]}>
                  <Text style={[label, { flex: 1 }]}>{a.title}</Text>
                  <Feather name="arrow-up-right" color={danger} size={16} />
                </Pressable>
              ))}
          </View>
        </>
      )}
      {metrics.length > 0 && (
        <View style={s.section}>
          {sectionLine}
          {heading('Organization overview', unavailable.length ? 'Partial' : undefined)}
          <View style={s.metrics}>
            {cardRows.map((row) => (
              <View key={row[0].name} style={s.metricRow}>
                {row.map((metric) => (
                  <View
                    key={metric.name}
                    accessibilityLabel={[metric.name, metric.value, metric.detail].join(', ')}
                    style={[card, s.metric, width < 390 && s.compactMetric]}
                  >
                    <View style={{ minHeight: tallest }}>
                      {/* Measure natural content, so the grid can also shrink after rotation. */}
                      <View
                        style={s.metricContent}
                        onLayout={({ nativeEvent }) => {
                          const height = Math.ceil(nativeEvent.layout.height);
                          setContentHeights((prev) =>
                            prev[metric.name] === height ? prev : { ...prev, [metric.name]: height },
                          );
                        }}
                      >
                        <View style={s.metricTop}>
                          <View
                            style={[
                              s.metricIcon,
                              { backgroundColor: metric.tint + (isDark ? '26' : '14') },
                            ]}
                          >
                            <Feather name={metric.icon} color={metric.tint} size={16} />
                          </View>
                        </View>
                        <Text
                          adjustsFontSizeToFit
                          numberOfLines={1}
                          style={[s.metricText, s.metricValue, { color: metric.urgent ? danger : t.text }]}
                        >
                          {metric.value}
                        </Text>
                        <Text style={[s.metricText, s.metricName, { color: t.text }]}>{metric.name}</Text>
                        <Text style={[s.metricText, muted]}>{metric.detail}</Text>
                      </View>
                    </View>
                  </View>
                ))}
                {row.length === 1 && (
                  <View
                    pointerEvents="none"
                    style={[s.metric, card, width < 390 && s.compactMetric, { opacity: 0 }]}
                  />
                )}
              </View>
            ))}
          </View>
        </View>
      )}
      {inboxEnabled && (
        <View style={s.section} onLayout={(e) => onInboxLayout(e.nativeEvent.layout.y)}>
          <HomeInbox data={data} navigate={navigate} filter={filter} onFilter={setFilter} />
        </View>
      )}
      <DepartmentPerformance asOf={data.asOf} />
      {workView && (
        <Modal visible transparent animationType="fade" onRequestClose={() => setWorkView(null)}>
          <View
            style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: 18 }}
          >
            <View style={{ backgroundColor: t.card, borderColor: t.border, borderWidth: 1, borderRadius: 16, padding: 16, maxHeight: '80%' }}>
              <View style={s.row}>
                <Text style={[s.heading, { color: t.text }]}>
                  {workView === 'overdue' ? 'Overdue work' : 'Work completed'}
                </Text>
                <Pressable accessibilityLabel="Close" hitSlop={12} onPress={() => setWorkView(null)}>
                  <Feather name="x" color={t.text} size={22} />
                </Pressable>
              </View>
              <Text style={[muted, { marginVertical: 12 }]}>
                {workView === 'overdue'
                  ? overdue.length
                    ? 'Includes overdue records from earlier days.'
                    : 'No overdue records in the loaded modules.'
                  : data.source === 'modules'
                    ? 'Completed out of all eligible records'
                    : 'Completed out of records due today'}
              </Text>
              <ScrollView>
                {(workView === 'overdue' ? overdue : work).map((w) => (
                  <Pressable
                    key={w.route}
                    accessibilityRole="button"
                    style={[s.row, { paddingVertical: 14 }, divider]}
                    onPress={() => {
                      setWorkView(null);
                      if (workView === 'overdue' && w.route === 'workflows')
                        navigate('web:FMS dashboard → Overdue steps');
                      else
                        navigate(
                          workView === 'overdue' && w.route === 'memos' ? 'memos?queue=overdue' : w.route,
                        );
                    }}
                  >
                    <Text style={[label, { flex: 1 }]}>{w.label}</Text>
                    <Text style={label}>
                      {workView === 'overdue'
                        ? formatCount(w.overdue)
                        : formatCount(w.done) + ' / ' + formatCount(w.due)}
                    </Text>
                    <Feather name="chevron-right" color={t.textSecondary} size={16} />
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          </View>
        </Modal>
      )}
      {followUps && (
        <>
          {sectionLine}
          <View style={{ paddingTop: 16 }}>
            <View style={s.row}>
              <Feather name="phone-outgoing" size={18} color={accent} />
              <Text style={[s.heading, { color: t.text }]}>Upcoming sales follow-ups</Text>
            </View>
          {followUps.items.length ? (
            <>
              <View style={[s.row, divider, { marginTop: 16, paddingBottom: 15 }]}>
                <View style={{ flex: 1, gap: 3 }}>
                  <Text style={muted}>Due today</Text>
                  <Text style={[s.number, { color: followUps.today ? accent : t.text }]}>
                    {followUps.today}
                  </Text>
                </View>
                <View
                  style={{ flex: 1, gap: 3, paddingLeft: 14, borderLeftWidth: 1, borderColor: t.border }}
                >
                  <Text style={muted}>Next 6 days</Text>
                  <Text style={[s.number, { color: t.text }]}>{followUps.later}</Text>
                </View>
              </View>
              {followUps.items.map((item) => {
                const dueDay = officeDay.format(new Date(item.dueAt));
                const sameDay = dueDay === today;
                const day = sameDay ? 'Today' : dueDay === tomorrow ? 'Tomorrow' : dueDay;
                return (
                  <View key={item.id} style={[s.row, divider, { paddingVertical: 13, flexWrap: 'wrap' }]}>
                    <View style={{ flexBasis: 130, flexGrow: 1, flexShrink: 1, minWidth: 0, gap: 4 }}>
                      <Text style={label}>{item.target}</Text>
                      <Text style={muted}>
                        {item.owner === 'Owner unavailable' ? item.owner : 'Assigned to ' + item.owner}
                      </Text>
                    </View>
                    <View style={{ gap: 3 }}>
                      <Text style={[label, { color: sameDay ? accent : t.text }]}>{day}</Text>
                      <Text style={muted}>{time(item.dueAt)}</Text>
                    </View>
                  </View>
                );
              })}
              <Pressable
                accessibilityRole="button"
                onPress={() => navigate('web:CRM → Follow-ups')}
                style={[s.row, { paddingTop: 14, minHeight: 44 }]}
              >
                <Feather name="monitor" size={16} color={accent} />
                <Text style={[label, { flex: 1, color: accent }]}>Find all follow-ups in BAS web</Text>
                <Feather name="chevron-right" size={16} color={accent} />
              </Pressable>
            </>
          ) : (
            <Text style={[muted, { marginTop: 12 }]}>
              No sales follow-ups scheduled for the next 7 days.
            </Text>
          )}
          </View>
        </>
      )}
      {finance && (
        <>
          {sectionLine}
          {heading('Collections', 'Payments ›', () => navigate('payments'))}
          <Pressable
            onPress={() => navigate('payments')}
            style={s.card}
          >
            <Text style={muted}>Confirmed this month</Text>
            <Text
              adjustsFontSizeToFit
              numberOfLines={1}
              style={[s.number, { fontSize: 29, color: t.text, marginTop: 5 }]}
            >
              {money.format(finance.month)}
            </Text>
            <View
              style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10, height: 66, marginTop: 12 }}
            >
              {finance.daily.map((n, i) => (
                <View
                  key={i}
                  accessible
                  accessibilityLabel={6 - i + ' days ago ' + money.format(n)}
                  style={{
                    flex: 1,
                    height: Math.max(2, (n / max) * 64),
                    borderRadius: 4,
                    backgroundColor: i === 6 ? Brand.darkOrange : t.border,
                  }}
                />
              ))}
            </View>
            <View style={[s.row, { marginTop: 12 }]}>
              <Text style={[muted, { flex: 1 }]}>Last 7 days</Text>
              <Text style={label}>Today {money.format(finance.today)}</Text>
            </View>
          </Pressable>
        </>
      )}
      <EmployeeAccountability asOf={data.asOf} navigate={navigate} />
      {!!notifications.length && (
        <>
          {sectionLine}
          {heading('Recent updates', 'Notifications ›', openNotificationModal)}
          <View style={card}>
            {notifications.slice(0, 3).map((n) => (
              <View
                key={n.id}
                style={[s.row, { paddingVertical: 10 }]}
              >
                <View
                  style={{
                    width: 7,
                    height: 7,
                    borderRadius: 4,
                    backgroundColor: n.isRead ? t.border : t.primary,
                  }}
                />
                <Text style={[label, { flex: 1 }]} numberOfLines={2}>
                  {n.title}
                </Text>
                <Text style={muted}>
                  {new Date(n.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                </Text>
              </View>
            ))}
          </View>
        </>
      )}
      <Text style={[muted, { textAlign: 'center', marginVertical: 22 }]}>
        Updated {time(data.asOf)} IST · Pull to refresh
      </Text>
    </>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  card: { paddingVertical: 4 },

  section: { flexShrink: 0, width: '100%' },
  metrics: { rowGap: 12 },
  metricRow: { flexDirection: 'row', alignItems: 'stretch', columnGap: 12 },
  metric: {
    flexBasis: 0,
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 0,
    alignItems: 'stretch',
    overflow: 'hidden',
    paddingTop: 12,
    paddingBottom: 10,
    paddingHorizontal: 13,
  },
  metricContent: { flexShrink: 0, gap: 3 },
  compactMetric: { paddingHorizontal: 10 },
  metricText: { width: '100%', flexShrink: 0, flexWrap: 'wrap' },
  metricTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  metricIcon: { width: 30, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  metricName: { fontSize: 13.5, fontWeight: '600', lineHeight: 18 },
  metricValue: {
    fontSize: 24,
    lineHeight: 28,
    fontWeight: '700',
    letterSpacing: -0.6,
    fontVariant: ['tabular-nums'],
  },
  number: { fontSize: 24, fontWeight: '700', letterSpacing: -0.6, fontVariant: ['tabular-nums'] },
  muted: { fontSize: 12, lineHeight: 17 },
  label: { fontSize: 14, fontWeight: '600', lineHeight: 19, fontVariant: ['tabular-nums'] },
  heading: {
    flexShrink: 1,
    flexGrow: 1,
    minWidth: 0,
    fontSize: 17,
    letterSpacing: -0.4,
    fontWeight: '700',
  },
  track: { height: 6, borderRadius: 4, overflow: 'hidden' },
  trackFill: { height: '100%', borderRadius: 4 },
});
