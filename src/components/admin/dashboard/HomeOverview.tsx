import { DepartmentPerformance } from './DepartmentPerformance';
import { EmployeeAccountability } from './EmployeeAccountability';
import { MonthlyAttendanceOverview } from './MonthlyAttendanceOverview';
import { homeCounts } from '../../../services/adminHomeCounts';
import React, { useState } from 'react';
import { Modal, Platform, ScrollView, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useNotifications } from '../../../context/NotificationContext';
import { useTheme } from '../../../hooks/useTheme';
import type { AdminHome } from '../../../services/adminHome';
import { Brand, primaryAlpha } from '@/constants/theme';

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
  const sectionLine = <View style={{ height: 1, backgroundColor: t.border, marginTop: 22 }} />;
  const surfaceBg = isDark ? 'rgba(255,255,255,0.035)' : 'rgba(18,22,31,0.025)';
  const surfaceBorder = isDark ? 'rgba(255,255,255,0.07)' : 'rgba(18,22,31,0.06)';
  const heading = (
    title: string,
    detail?: string,
    go?: () => void,
    icon?: React.ComponentProps<typeof Feather>['name'],
    iconTint?: string,
  ) => (
    <View style={[s.row, { marginTop: 18, marginBottom: 12 }]}>
      {icon && (
        <View style={[s.secIconWrap, { backgroundColor: (iconTint || accent) + (isDark ? '22' : '16') }]}>
          <Feather name={icon} size={14} color={iconTint || accent} />
        </View>
      )}
      <Text style={[s.heading, { color: t.text }]}>{title}</Text>
      {detail && (
        <Pressable hitSlop={10} disabled={!go} onPress={go} style={go ? s.headerPill : undefined}>
          <Text style={{ fontSize: 12.5, fontWeight: '700', color: go ? accent : t.textSecondary }}>
            {detail}
          </Text>
        </Pressable>
      )}
    </View>
  );
  const overdue = work.filter((w) => w.overdue);
  const { counts, loaded, missing, work: totals } = homeCounts(data);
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
    subDetail?: string;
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
  const completionWork = work.filter((w) => ['checklists', 'memos', 'delegation'].includes(w.route));
  const completionTotals = completionWork.reduce(
    (sum, w) => ({ done: sum.done + w.done, due: sum.due + w.due }),
    { done: 0, due: 0 },
  );
  const completionBreakdown = completionWork
    .map((w) => {
      const short =
        w.route === 'checklists'
          ? 'Checklists'
          : w.route === 'memos'
            ? 'Memos'
            : 'Delegations';
      return `${short} ${formatCount(w.done)}/${formatCount(w.due)}`;
    })
    .join(' · ');
  if (completionWork.length || work.length) {
    metrics.push({
      name: 'Completion',
      value: completionTotals.due
        ? Math.floor((100 * completionTotals.done) / completionTotals.due) + '%'
        : '—',
      detail: completionTotals.due
        ? formatCount(completionTotals.done) +
        ' of ' +
        formatCount(completionTotals.due) +
        ' due today'
        : 'No work due today',
      subDetail: completionBreakdown || undefined,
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
      go: () => showInbox(),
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
          <View
            style={[
              s.alertBanner,
              {
                backgroundColor: isDark ? 'rgba(252,165,165,0.08)' : 'rgba(180,35,24,0.05)',
                borderColor: isDark ? 'rgba(252,165,165,0.18)' : 'rgba(180,35,24,0.14)',
              },
            ]}
            onLayout={(e) => onInboxLayout(e.nativeEvent.layout.y)}
          >
            <Pressable
              onPress={() => (alerts.length === 1 ? alerts[0].open() : setExpanded(!expanded))}
              style={s.row}
            >
              <View style={[s.secIconWrap, { backgroundColor: danger + (isDark ? '26' : '18') }]}>
                <Feather name="alert-triangle" size={14} color={danger} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[label, { color: danger }]}>
                  {alerts.length === 1 ? alerts[0].title : alerts.length + ' areas need attention'}
                </Text>
                {!expanded && alerts.length > 1 && (
                  <Text style={{ color: danger, fontSize: 12, opacity: 0.85 }}>{alerts[0].title}</Text>
                )}
              </View>
              <Feather
                name={alerts.length === 1 ? 'chevron-right' : expanded ? 'chevron-up' : 'chevron-down'}
                color={danger}
                size={17}
              />
            </Pressable>
            {expanded &&
              alerts.length > 1 &&
              alerts.map((a) => (
                <Pressable
                  key={a.title}
                  onPress={a.open}
                  style={[s.row, s.alertChildRow, { borderTopColor: isDark ? 'rgba(252,165,165,0.14)' : 'rgba(180,35,24,0.1)' }]}
                >
                  <Text style={[label, { flex: 1 }]}>{a.title}</Text>
                  <Feather name="arrow-up-right" color={danger} size={15} />
                </Pressable>
              ))}
          </View>
        </>
      )}
      {metrics.length > 0 && (
        <View style={s.section}>
          {sectionLine}
          {heading('Organization overview', unavailable.length ? 'Partial' : undefined, undefined, 'grid', isDark ? '#93C5FD' : '#2563EB')}
          <View style={s.metrics}>
            {cardRows.map((row) => (
              <View key={row[0].name} style={s.metricRow}>
                {row.map((metric) => (
                  <View
                    key={metric.name}
                    accessibilityLabel={[metric.name, metric.value, metric.detail].join(', ')}
                    style={[
                      s.metricTile,
                      {
                        backgroundColor: isDark ? '#1a1614' : Brand.orangeBg,
                        borderColor: isDark ? primaryAlpha(0.28) : '#fed7aa',
                      },
                      width < 390 && s.compactMetric,
                    ]}
                  >
                    <View style={s.metricContent}>
                      <View style={s.metricTop}>
                        <View
                          style={[
                            s.metricIcon,
                            { backgroundColor: metric.tint + (isDark ? '26' : '16') },
                          ]}
                        >
                          <Feather name={metric.icon} color={metric.tint} size={13} />
                        </View>
                        <Text
                          adjustsFontSizeToFit
                          numberOfLines={1}
                          style={[s.metricValue, { color: metric.urgent ? danger : t.text }]}
                        >
                          {metric.value}
                        </Text>
                      </View>
                      <Text style={[s.metricText, s.metricName, { color: t.text }]} numberOfLines={1}>
                        {metric.name}
                      </Text>
                      <Text style={[s.metricText, muted]} numberOfLines={1}>
                        {metric.detail}
                      </Text>
                      {metric.subDetail ? (
                        <Text
                          style={[
                            s.metricText,
                            { color: t.textSecondary, fontSize: 10.5, lineHeight: 14, marginTop: 2 },
                          ]}
                          numberOfLines={2}
                        >
                          {metric.subDetail}
                        </Text>
                      ) : null}
                    </View>
                  </View>
                ))}
                {row.length === 1 && (
                  <View
                    pointerEvents="none"
                    style={[s.metricTile, width < 390 && s.compactMetric, { opacity: 0 }]}
                  />
                )}
              </View>
            ))}
          </View>
        </View>
      )}

      <View style={s.section}>
        <MonthlyAttendanceOverview asOf={data.asOf} onChanged={retry} />
      </View>

      <DepartmentPerformance asOf={data.asOf} navigate={navigate} />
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
                {(workView === 'overdue' ? overdue : completionWork).map((w) => (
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
          <View>
            {heading('Upcoming sales follow-ups', undefined, undefined, 'phone-outgoing', accent)}
            {followUps.items.length ? (
              <>
                <View
                  style={[
                    s.kpiStrip,
                    { backgroundColor: surfaceBg, borderColor: surfaceBorder },
                  ]}
                >
                  <View style={{ flex: 1, gap: 3 }}>
                    <Text style={[muted, { fontWeight: '600' }]}>Due today</Text>
                    <Text style={[s.number, { color: followUps.today ? accent : t.text }]}>
                      {followUps.today}
                    </Text>
                  </View>
                  <View
                    style={{ flex: 1, gap: 3, paddingLeft: 14, borderLeftWidth: 1, borderColor: t.border }}
                  >
                    <Text style={[muted, { fontWeight: '600' }]}>Next 6 days</Text>
                    <Text style={[s.number, { color: t.text }]}>{followUps.later}</Text>
                  </View>
                </View>
                {followUps.items.map((item) => {
                  const dueDay = officeDay.format(new Date(item.dueAt));
                  const sameDay = dueDay === today;
                  const day = sameDay ? 'Today' : dueDay === tomorrow ? 'Tomorrow' : dueDay;
                  return (
                    <View key={item.id} style={[s.row, divider, { paddingVertical: 12, flexWrap: 'wrap' }]}>
                      <View style={{ flexBasis: 130, flexGrow: 1, flexShrink: 1, minWidth: 0, gap: 3 }}>
                        <Text style={label}>{item.target}</Text>
                        <Text style={muted}>
                          {item.owner === 'Owner unavailable' ? item.owner : 'Assigned to ' + item.owner}
                        </Text>
                      </View>
                      <View style={{ alignItems: 'flex-end', gap: 3 }}>
                        <View
                          style={[
                            s.dayBadge,
                            {
                              backgroundColor: sameDay
                                ? accent + (isDark ? '24' : '16')
                                : surfaceBg,
                            },
                          ]}
                        >
                          <Text style={[s.dayBadgeText, { color: sameDay ? accent : t.text }]}>{day}</Text>
                        </View>
                        <Text style={muted}>{time(item.dueAt)}</Text>
                      </View>
                    </View>
                  );
                })}
                <Pressable
                  accessibilityRole="button"
                  onPress={() => navigate('web:CRM → Follow-ups')}
                  style={[s.row, { paddingTop: 14, minHeight: 42 }]}
                >
                  <Feather name="monitor" size={15} color={accent} />
                  <Text style={[label, { flex: 1, color: accent, fontSize: 13 }]}>
                    Find all follow-ups in BAS web
                  </Text>
                  <Feather name="chevron-right" size={15} color={accent} />
                </Pressable>
              </>
            ) : (
              <Text style={[muted, { marginTop: 4 }]}>
                No sales follow-ups scheduled for the next 7 days.
              </Text>
            )}
          </View>
        </>
      )}
      {finance && (
        <>
          {sectionLine}
          {heading('Collections', 'Payments ›', () => navigate('payments'), 'trending-up', '#10B981')}
          <Pressable
            onPress={() => navigate('payments')}
            style={[
              s.financeBox,
              {
                backgroundColor: isDark ? '#1a1614' : Brand.orangeBg,
                borderColor: isDark ? primaryAlpha(0.28) : '#fed7aa',
              },
            ]}
          >
            <View style={s.row}>
              <View style={{ flex: 1 }}>
                <Text style={[muted, { fontWeight: '600' }]}>Confirmed this month</Text>
                <Text
                  adjustsFontSizeToFit
                  numberOfLines={1}
                  style={[s.number, { fontSize: 28, color: t.text, marginTop: 3 }]}
                >
                  {money.format(finance.month)}
                </Text>
              </View>
              <View style={[s.todayPill, { backgroundColor: isDark ? 'rgba(16,185,129,0.16)' : '#ECFDF5' }]}>
                <Text style={{ fontSize: 11.5, fontWeight: '700', color: '#059669' }}>
                  Today {money.format(finance.today)}
                </Text>
              </View>
            </View>
            <View
              style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 9, height: 64, marginTop: 14 }}
            >
              {finance.daily.map((n, i) => (
                <View
                  key={i}
                  accessible
                  accessibilityLabel={6 - i + ' days ago ' + money.format(n)}
                  style={{
                    flex: 1,
                    height: Math.max(4, (n / max) * 62),
                    borderRadius: 6,
                    backgroundColor:
                      i === 6
                        ? Brand.darkOrange
                        : isDark
                          ? 'rgba(255,255,255,0.14)'
                          : 'rgba(18,22,31,0.12)',
                  }}
                />
              ))}
            </View>
            <Text style={[muted, { marginTop: 10 }]}>Last 7 days collection trend</Text>
          </Pressable>
        </>
      )}
      <EmployeeAccountability asOf={data.asOf} navigate={navigate} />
      {!!notifications.length && (
        <>
          {sectionLine}
          {heading('Recent updates', 'Notifications ›', openNotificationModal, 'bell', isDark ? '#A78BFA' : '#7C3AED')}
          <View style={card}>
            {notifications.slice(0, 3).map((n, idx) => (
              <View
                key={n.id}
                style={[
                  s.row,
                  { paddingVertical: 10 },
                  idx > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.border },
                ]}
              >
                <View
                  style={{
                    width: 7,
                    height: 7,
                    borderRadius: 4,
                    backgroundColor: n.isRead ? t.border : t.primary,
                  }}
                />
                <Text style={[label, { flex: 1, fontSize: 13.5 }]} numberOfLines={2}>
                  {n.title}
                </Text>
                <Text style={[muted, { fontWeight: '600' }]}>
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
  secIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  alertBanner: {
    marginTop: 16,
    borderWidth: 1,
    borderRadius: 14,
    padding: 13,
    gap: 10,
  },
  alertChildRow: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 10,
  },
  section: { flexShrink: 0, width: '100%' },
  metrics: { rowGap: 10 },
  metricRow: { flexDirection: 'row', alignItems: 'stretch', columnGap: 10 },
  metricTile: {
    flexBasis: 0,
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 0,
    alignItems: 'stretch',
    overflow: 'hidden',
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 12,
    ...Platform.select({
      ios: {
        shadowColor: Brand.darkOrange,
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.08,
        shadowRadius: 8,
      },
      android: {
        elevation: 2,
      },
      web: {
        boxShadow: '0 3px 12px rgba(234, 88, 12, 0.07)',
      },
    }),
  },
  metricContent: { flexShrink: 0, gap: 3 },
  compactMetric: { paddingHorizontal: 10 },
  metricText: { width: '100%', flexShrink: 0, flexWrap: 'wrap' },
  metricTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  metricIcon: { width: 26, height: 26, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  metricName: { fontSize: 13, fontWeight: '700', lineHeight: 17 },
  metricValue: {
    flexShrink: 1,
    fontSize: 22,
    lineHeight: 26,
    fontWeight: '800',
    letterSpacing: -0.6,
    fontVariant: ['tabular-nums'],
  },
  kpiStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginBottom: 4,
  },
  dayBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 7,
  },
  dayBadgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  financeBox: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    ...Platform.select({
      ios: {
        shadowColor: Brand.darkOrange,
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.08,
        shadowRadius: 8,
      },
      android: {
        elevation: 2,
      },
      web: {
        boxShadow: '0 3px 12px rgba(234, 88, 12, 0.07)',
      },
    }),
  },
  todayPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 9,
  },
  number: { fontSize: 24, fontWeight: '800', letterSpacing: -0.6, fontVariant: ['tabular-nums'] },
  muted: { fontSize: 12, lineHeight: 17 },
  label: { fontSize: 14, fontWeight: '600', lineHeight: 19, fontVariant: ['tabular-nums'] },
  heading: {
    flexShrink: 1,
    flexGrow: 1,
    minWidth: 0,
    fontSize: 16.5,
    letterSpacing: -0.3,
    fontWeight: '700',
  },
  track: { height: 7, borderRadius: 4, overflow: 'hidden' },
  trackFill: { height: '100%', borderRadius: 4 },
});
