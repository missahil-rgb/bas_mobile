import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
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

export function DepartmentPerformance({
  asOf,
  navigate,
}: {
  asOf: string;
  navigate: (route: string) => void;
}) {
  const { apiUrl, token, hasCapability } = useAuth();
  const { theme: t, isDark } = useTheme();
  const workflows = hasCapability('view_work_status_department_report');
  const memos = hasCapability('view_analytical_dashboard_departments');
  const [choice, select] = useState<Report>('workflow');
  const report = workflows && memos ? choice : workflows ? 'workflow' : 'memo';
  const [period, setPeriod] = useState<Period>('month');
  const [attempt, retry] = useState(0);
  const [result, setResult] = useState<{ key: string; rows?: DepartmentResult[]; error?: string }>();
  const asOfDay = new Date(Date.parse(asOf || new Date().toISOString()) + 330 * 60000)
    .toISOString()
    .slice(0, 10);
  const key = [report, period, asOfDay, attempt].join('/');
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
  }, [apiUrl, token, allowed, report, period, asOfDay, key]);
  if (!allowed || !token || !apiUrl) return null;
  const current = result?.key === key ? result : undefined;
  const rows = current?.rows;
  const accent = isDark ? '#FDBA74' : '#A8430B';
  const danger = isDark ? '#FCA5A5' : '#B42318';
  const muted = [s.note, { color: t.textSecondary }];
  const subject = report === 'workflow' ? 'workflow steps' : 'work memos';
  return (
    <View style={[s.card, { borderTopColor: t.border }]}>
      <View style={s.line}>
        <View style={[s.secIconWrap, { backgroundColor: accent + (isDark ? '22' : '16') }]}>
          <Feather name="bar-chart-2" color={accent} size={14} />
        </View>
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
          <ScrollView
            nestedScrollEnabled
            showsVerticalScrollIndicator={rows.length > 6}
            style={rows.length > 6 ? s.listScroll : undefined}
            contentContainerStyle={s.listContent}
          >
            {Array.from({ length: Math.ceil(rows.length / 2) }, (_, rowIdx) => {
              const pair = rows.slice(rowIdx * 2, rowIdx * 2 + 2);
              return (
                <View key={rowIdx} style={s.gridRow}>
                  {pair.map((row) => {
                    const isClickable = report === 'memo';
                    const targetRoute =
                      row.id && row.id !== 'unassigned'
                        ? `memos?departmentId=${encodeURIComponent(row.id)}`
                        : 'memos';
                    const content = (
                      <>
                        <View style={s.line}>
                          <Text style={[s.name, { color: t.text }]} numberOfLines={1}>
                            {row.name}
                          </Text>
                          <Text style={[s.rate, { color: t.text }]}>{row.percent}%</Text>
                          {isClickable && <Feather name="chevron-right" size={14} color={t.textSecondary} />}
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
                        <Text style={[muted, { fontSize: 11, lineHeight: 15 }]} numberOfLines={2}>
                          {row.completed}/{row.total} done · {row.pending} pending
                          {!!row.overdue && (
                            <Text style={{ color: danger, fontWeight: '600' }}>
                              {` · ${row.overdue} overdue`}
                            </Text>
                          )}
                        </Text>
                      </>
                    );
                    return isClickable ? (
                      <View key={row.id} style={s.record}>
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={`${row.name}, ${row.percent}% completed`}
                          onPress={() => navigate(targetRoute)}
                          style={({ pressed }) => [{ gap: 6 }, pressed && { opacity: 0.7 }]}
                        >
                          {content}
                        </Pressable>
                      </View>
                    ) : (
                      <View key={row.id} style={s.record}>
                        {content}
                      </View>
                    );
                  })}
                  {pair.length === 1 && <View style={s.record} />}
                </View>
              );
            })}
          </ScrollView>
        </>
      )}
    </View>
  );
}
const s = StyleSheet.create({
  card: { marginTop: 22, borderTopWidth: 1, paddingTop: 18, gap: 14 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  secIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heading: { flex: 1, fontSize: 16.5, fontWeight: '700', letterSpacing: -0.3 },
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
  gridRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  record: { flex: 1, minWidth: 0, gap: 6 },
  name: { flex: 1, fontSize: 12.5, fontWeight: '600' },
  rate: { fontSize: 13.5, fontWeight: '700', fontVariant: ['tabular-nums'] },
  track: { height: 7, borderRadius: 4, overflow: 'hidden' },
  listScroll: {
    maxHeight: 280,
  },
  listContent: {
    gap: 14,
  },
});
