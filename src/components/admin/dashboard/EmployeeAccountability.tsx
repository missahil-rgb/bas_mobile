// Breadcrumb: bas_mobile/src/components/admin/dashboard/EmployeeAccountability.tsx

import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../../../context/AuthContext';
import { useTheme } from '../../../hooks/useTheme';
import { authFetch } from '../../../utils/authFetch';

interface LowScoreRow {
  id: string;
  name: string;
  role?: string;
  score: number;
  totalTasks: number;
}

interface OverdueDoerRow {
  id: string;
  name: string;
  overdue: number;
  pending: number;
  total: number;
}

type AccountabilityTab = 'scores' | 'overdue';

export function EmployeeAccountability({
  asOf,
  navigate,
}: {
  asOf: string;
  navigate: (route: string) => void;
}) {
  const { apiUrl, token, hasCapability } = useAuth();
  const { theme: t, isDark } = useTheme();
  const canDoer = hasCapability('view_work_status_doer_report');
  const [tab, setTab] = useState<AccountabilityTab>('scores');
  const [expanded, setExpanded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [lowScores, setLowScores] = useState<LowScoreRow[]>([]);
  const [overdueStaff, setOverdueStaff] = useState<OverdueDoerRow[]>([]);
  const [error, setError] = useState<string | null>(null);

  const asOfDay = new Date(Date.parse(asOf || new Date().toISOString()) + 330 * 60000)
    .toISOString()
    .slice(0, 10);

  useEffect(() => {
    if (!token || !apiUrl) return;
    const controller = new AbortController();
    let active = true;
    const root = apiUrl.replace(/\/+$/, '').replace(/\/api$/, '');

    setLoading(true);
    setError(null);

    const scorePromise = authFetch(`${root}/api/admin-score/overview`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: controller.signal,
    })
      .then(async (res) => {
        if (!res.ok) return [];
        const json = await res.json();
        const list = Array.isArray(json?.data?.employees)
          ? json.data.employees
          : Array.isArray(json?.employees)
            ? json.employees
            : [];
        return list
          .filter((emp: any) => Number(emp?.overallScore) < -20)
          .sort((a: any, b: any) => Number(a.overallScore) - Number(b.overallScore))
          .map(
            (emp: any): LowScoreRow => ({
              id: String(emp.id || emp.dbId || Math.random()),
              name: String(emp.name || 'Employee'),
              role: emp.role ? String(emp.role) : undefined,
              score: Math.round(Number(emp.overallScore) * 10) / 10,
              totalTasks: Number(emp.totalTasks) || 0,
            }),
          );
      })
      .catch(() => []);

    const doerPromise = canDoer
      ? authFetch(`${root}/api/dashboard/work-status/doer-report`, {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        })
          .then(async (res) => {
            if (!res.ok) return [];
            const json = await res.json();
            const list = Array.isArray(json?.data) ? json.data : [];
            return list
              .filter((d: any) => Boolean(d.assignedTo) && (Number(d.overdueTasks) || 0) > 0)
              .sort((a: any, b: any) => (Number(b.overdueTasks) || 0) - (Number(a.overdueTasks) || 0))
              .map(
                (d: any): OverdueDoerRow => ({
                  id: String(d.assignedTo),
                  name: String(d.assigneeName || 'Employee'),
                  overdue: Number(d.overdueTasks) || 0,
                  pending: Number(d.pendingTasks) || 0,
                  total: Number(d.totalTasks) || 0,
                }),
              );
          })
          .catch(() => [])
      : Promise.resolve([]);

    Promise.all([scorePromise, doerPromise])
      .then(([scores, doers]) => {
        if (!active) return;
        setLowScores(scores);
        setOverdueStaff(doers);
      })
      .catch((err: any) => {
        if (active && !controller.signal.aborted) {
          setError(err?.message || 'Unable to load accountability report.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [apiUrl, token, canDoer, asOfDay]);

  if (!token || !apiUrl) return null;

  const accent = isDark ? '#FDBA74' : '#A8430B';
  const danger = isDark ? '#FCA5A5' : '#B42318';
  const muted = [s.note, { color: t.textSecondary }];

  const activeRows = tab === 'scores' ? lowScores : overdueStaff;
  const visibleRows = expanded ? activeRows : activeRows.slice(0, 4);

  return (
    <View style={[s.section, { borderTopColor: t.border }]}>
      <View style={s.headingRow}>
        <View style={s.headingLeft}>
          <View style={[s.secIconWrap, { backgroundColor: danger + (isDark ? '22' : '14') }]}>
            <Feather name="shield" size={14} color={danger} />
          </View>
          <Text style={[s.heading, { color: t.text }]}>Employee Accountability</Text>
        </View>
        <Pressable hitSlop={10} onPress={() => navigate('employees')}>
          <Text style={{ fontSize: 12.5, fontWeight: '700', color: accent }}>View all ›</Text>
        </Pressable>
      </View>

      <View style={s.card}>
        <View style={s.tabsRow}>
          <Pressable
            onPress={() => {
              setTab('scores');
              setExpanded(false);
            }}
            style={[
              s.tabChip,
              {
                backgroundColor: tab === 'scores' ? t.text : t.cardAlt,
                borderColor: tab === 'scores' ? t.text : t.border,
              },
            ]}
          >
            <Text style={[s.tabText, { color: tab === 'scores' ? t.card : t.text }]}>
              Low scores (&lt;-20) · {lowScores.length}
            </Text>
          </Pressable>

          {canDoer && (
            <Pressable
              onPress={() => {
                setTab('overdue');
                setExpanded(false);
              }}
              style={[
                s.tabChip,
                {
                  backgroundColor: tab === 'overdue' ? t.text : t.cardAlt,
                  borderColor: tab === 'overdue' ? t.text : t.border,
                },
              ]}
            >
              <Text style={[s.tabText, { color: tab === 'overdue' ? t.card : t.text }]}>
                Overdue staff · {overdueStaff.length}
              </Text>
            </Pressable>
          )}
        </View>

        {loading ? (
          <View style={s.loadingWrap}>
            <ActivityIndicator size="small" color={t.primary} />
          </View>
        ) : error ? (
          <Text style={muted}>{error}</Text>
        ) : visibleRows.length === 0 ? (
          <View style={s.emptyRow}>
            <Feather name="check-circle" size={18} color="#15976D" />
            <Text style={[muted, { flex: 1 }]}>
              {tab === 'scores'
                ? 'No employees currently scoring below -20.'
                : 'No employees have overdue workflow tasks.'}
            </Text>
          </View>
        ) : (
          <>
            {tab === 'scores'
              ? (visibleRows as LowScoreRow[]).map((emp, idx) => (
                  <View
                    key={emp.id}
                    style={[
                      s.row,
                      idx > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: t.border },
                    ]}
                  >
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={[s.name, { color: t.text }]} numberOfLines={1}>
                        {emp.name}
                      </Text>
                      <Text style={muted} numberOfLines={1}>
                        {(emp.role ? emp.role + ' · ' : '') + emp.totalTasks + ' tasks'}
                      </Text>
                    </View>
                    <View
                      style={[
                        s.badge,
                        { backgroundColor: isDark ? 'rgba(252,165,165,0.14)' : '#FEF2F2' },
                      ]}
                    >
                      <Text style={[s.badgeText, { color: danger }]}>{emp.score}</Text>
                    </View>
                  </View>
                ))
              : (visibleRows as OverdueDoerRow[]).map((emp, idx) => (
                  <View
                    key={emp.id}
                    style={[
                      s.row,
                      idx > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: t.border },
                    ]}
                  >
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={[s.name, { color: t.text }]} numberOfLines={1}>
                        {emp.name}
                      </Text>
                      <Text style={muted} numberOfLines={1}>
                        {emp.pending} pending · {emp.total} total tasks
                      </Text>
                    </View>
                    <View
                      style={[
                        s.badge,
                        { backgroundColor: isDark ? 'rgba(252,165,165,0.14)' : '#FEF2F2' },
                      ]}
                    >
                      <Text style={[s.badgeText, { color: danger }]}>{emp.overdue} overdue</Text>
                    </View>
                  </View>
                ))}

            {activeRows.length > 4 && (
              <Pressable
                accessibilityRole="button"
                onPress={() => setExpanded(!expanded)}
                style={[s.footer, { borderColor: t.border }]}
              >
                <Text style={[s.tabText, { color: accent }]}>
                  {expanded ? 'Show fewer' : `View all ${activeRows.length} staff`}
                </Text>
                <Feather name={expanded ? 'chevron-up' : 'chevron-down'} size={16} color={accent} />
              </Pressable>
            )}
          </>
        )}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  section: { marginTop: 22, borderTopWidth: 1, paddingTop: 18 },
  headingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  headingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    flex: 1,
  },
  secIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heading: { fontSize: 16.5, fontWeight: '700', letterSpacing: -0.3 },
  card: { paddingVertical: 4, gap: 8 },
  tabsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 4 },
  tabChip: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  tabText: { fontSize: 12.5, fontWeight: '600' },
  loadingWrap: { paddingVertical: 16, alignItems: 'center' },
  emptyRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 11,
  },
  name: { fontSize: 14, fontWeight: '600' },
  note: { fontSize: 12, lineHeight: 17 },
  badge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  badgeText: { fontSize: 12, fontWeight: '700', fontVariant: ['tabular-nums'] },
  footer: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
});
