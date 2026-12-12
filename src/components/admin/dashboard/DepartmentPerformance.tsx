import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../../../context/AuthContext';
import { useTheme } from '../../../hooks/useTheme';
import {
  fetchDepartmentPerformance,
  type DepartmentResult,
  type Report,
  type Period,
} from '../../../services/departmentPerformance';

const periods = { month: 'This month', week: 'Last 7 days', all: 'All time' } as const;
const reports = { workflow: 'Workflow steps', memo: 'Work memos' } as const;

export function DepartmentPerformance({ asOf }: { asOf: string }) {
  const { apiUrl, token, hasCapability } = useAuth();
  const { theme: t, isDark } = useTheme();
  const workflows = hasCapability('view_work_status_department_report');
  const memos = hasCapability('view_analytical_dashboard_departments');
  const [choice, select] = useState<Report>('workflow');
  const report = workflows && memos ? choice : workflows ? 'workflow' : 'memo';
  const [period, setPeriod] = useState<Period>('month');
  const [attempt, retry] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [result, setResult] = useState<{ key: string; rows?: DepartmentResult[]; error?: string }>();
  const key = [report, period, asOf, attempt].join('/');
  const allowed = workflows || memos;
  useEffect(() => {
    if (!allowed || !token || !apiUrl) return;
    const request = new AbortController();
    let active = true;
    const timer = setTimeout(() => request.abort(), 15000);
    fetchDepartmentPerformance(apiUrl, token, report, period, asOf, request.signal)
      .then((rows) => {
        if (active) setResult({ key, rows });
      })
      .catch((error) => {
        if (active)
          setResult({
            key,
            error: request.signal.aborted
              ? 'The department report timed out.'
              : error.message || 'Report unavailable.',
          });
      })
      .finally(() => clearTimeout(timer));
    return () => {
      active = false;
      clearTimeout(timer);
      request.abort();
    };
  }, [apiUrl, token, allowed, report, period, asOf, key]);
  if (!allowed || !token || !apiUrl) return null;
  const current = result?.key === key ? result : undefined;
  const rows = current?.rows;
  const accent = isDark ? '#FDBA74' : '#A8430B';
  const danger = isDark ? '#FCA5A5' : '#B42318';
  const muted = [s.note, { color: t.textSecondary }];
  const first = rows?.[0];
  const peak = first?.overdue ?? 0;
  const leaders = peak ? (rows?.filter((row) => row.overdue === peak) ?? []) : [];
  const subject = report === 'workflow' ? 'workflow steps' : 'work memos';
  return (
    <View style={[s.card, { borderTopColor: t.border }]}>
      <View style={s.line}>
        <Feather name="bar-chart-2" color={accent} size={18} />
        <Text accessibilityRole="header" style={[s.heading, { color: t.text }]}>
          Department performance
        </Text>
      </View>
      {workflows && memos && (
        <View style={[s.tabs, { backgroundColor: t.cardAlt }]}>
          {(Object.keys(reports) as Report[]).map((value) => (
            <Pressable
              key={value}
              accessibilityRole="tab"
              accessibilityState={{ selected: report === value }}
              style={[s.tab, report === value && { backgroundColor: t.card }]}
              onPress={() => {
                select(value);
                setExpanded(false);
              }}
            >
              <Text style={[s.control, { color: report === value ? t.text : t.textSecondary }]}>
                {reports[value]}
              </Text>
            </Pressable>
          ))}
        </View>
      )}
      <View style={s.periods}>
        {(Object.keys(periods) as Period[]).map((value) => (
          <Pressable
            key={value}
            accessibilityRole="button"
            accessibilityState={{ selected: value === period }}
            style={[s.period, { borderColor: value === period ? accent : t.border }]}
            onPress={() => {
              setPeriod(value);
              setExpanded(false);
            }}
          >
            <Text style={[s.control, { color: period === value ? accent : t.textSecondary }]}>
              {periods[value]}
            </Text>
          </Pressable>
        ))}
      </View>
      {!current ? (
        <ActivityIndicator color={accent} accessibilityLabel="Loading departments" />
      ) : current.error ? (
        <Pressable onPress={() => retry((n) => n + 1)} accessibilityRole="button" style={s.line}>
          <Text style={[muted, { flex: 1 }]}>{current.error}</Text>
          <Text style={[s.control, { color: accent }]}>Retry</Text>
        </Pressable>
      ) : !rows?.length ? (
        <Text style={muted}>No {subject} to show for this period.</Text>
      ) : (
        <>
          <Text style={muted}>
            {reports[report]} created in this period. Cancelled records are excluded.
          </Text>
          {peak > 0 && (
            <View style={[s.alert, { backgroundColor: danger + '10' }]}>
              <Feather name="alert-circle" size={16} color={danger} />
              <Text style={[s.note, { flex: 1, color: danger, fontWeight: '600' }]}>
                {leaders.length === 1
                  ? leaders[0].name + ' has ' + peak + ' overdue ' + (peak === 1 ? 'step' : 'steps') + '.'
                  : leaders.length +
                    ' groups each have ' +
                    peak +
                    ' overdue ' +
                    (peak === 1 ? 'step' : 'steps') +
                    '.'}
              </Text>
            </View>
          )}
          {rows.slice(0, expanded ? undefined : 4).map((row) => (
            <View key={row.id} style={s.record}>
              <View style={s.line}>
                <Text style={[s.name, { color: t.text }]}>{row.name}</Text>
                <Text style={[s.rate, { color: t.text }]}>{row.percent}%</Text>
              </View>
              <View
                accessible
                accessibilityRole="progressbar"
                accessibilityLabel={row.name + ' completed'}
                accessibilityValue={{ min: 0, max: row.total, now: row.completed }}
                style={[s.track, { backgroundColor: t.border }]}
              >
                <View
                  style={[
                    s.track,
                    {
                      width: `${row.percent}%`,
                      backgroundColor: row.completed === row.total ? '#15976D' : t.primary,
                    },
                  ]}
                />
              </View>
              <Text style={muted}>
                {row.completed} of {row.total} completed · {row.pending} pending
                {!!row.overdue && (
                  <Text style={{ color: danger, fontWeight: '600' }}>
                    {', including ' + row.overdue + ' overdue'}
                  </Text>
                )}
              </Text>
            </View>
          ))}
          {rows.length > 4 && (
            <Pressable
              accessibilityRole="button"
              onPress={() => setExpanded(!expanded)}
              style={[s.more, { borderColor: t.border }]}
            >
              <Text style={[s.control, { color: accent }]}>
                {expanded ? 'Show fewer' : 'View all ' + rows.length + ' groups'}
              </Text>
              <Feather name={expanded ? 'chevron-up' : 'chevron-down'} size={16} color={accent} />
            </Pressable>
          )}
        </>
      )}
    </View>
  );
}
const s = StyleSheet.create({
  card: { marginTop: 22, borderTopWidth: 1, paddingTop: 18, gap: 14 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  heading: { flex: 1, fontSize: 17, fontWeight: '700', letterSpacing: -0.4 },
  tabs: { flexDirection: 'row', padding: 4, borderRadius: 12, gap: 4 },
  tab: { flex: 1, minHeight: 40, justifyContent: 'center', padding: 6, borderRadius: 9 },
  control: { fontSize: 13, fontWeight: '600', textAlign: 'center' },
  periods: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  period: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 8,
    minHeight: 40,
    flexGrow: 1,
    justifyContent: 'center',
  },
  alert: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 10, padding: 10 },
  note: { fontSize: 12, lineHeight: 18 },
  record: { gap: 7 },
  name: { flex: 1, fontSize: 14, fontWeight: '600' },
  rate: { fontSize: 15, fontWeight: '700', fontVariant: ['tabular-nums'] },
  track: { height: 7, borderRadius: 4, overflow: 'hidden' },
  more: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    minHeight: 44,
  },
});
