import React, { useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  RefreshControl,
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
import { useTabBarScroll } from '../../context/TabBarScrollContext';
import { Brand, primaryAlpha } from '../../constants/theme';
import { SkeletonLoader } from '../../components/common';
import { hapticFeedback } from '../../utils/haptics';
import {
  TallyAccessDenied,
  TallyEmptyState,
  TallyHeaderBar,
  TallyKpiGrid,
} from '../../components/admin/tally-suite';
import {
  GstApiLogItem,
  GstApiLogSummary,
  adminGstSuiteService,
} from '../../components/admin/gst/adminGstSuiteService';

export default function AdminGstApiUsageScreen() {
  const router = useRouter();
  const { apiUrl, token, hasCapability } = useAuth();
  const { theme, isDark } = useTheme();
  const { onScroll } = useTabBarScroll();

  const canView = hasCapability('view_gst_api_tracker');

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [logs, setLogs] = useState<GstApiLogItem[]>([]);
  const [summary, setSummary] = useState<GstApiLogSummary | null>(null);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'SUCCESS' | 'FAILED'>('ALL');
  const [search, setSearch] = useState('');

  const loadLogs = useCallback(
    async (isRefresh = false) => {
      if (!apiUrl || !token || !canView) {
        setLoading(false);
        return;
      }
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      try {
        const res = await adminGstSuiteService.getApiLogs(apiUrl, token, {
          page: 1,
          limit: 50,
          status: statusFilter,
          search,
        });
        setLogs(Array.isArray(res?.logs) ? res.logs : []);
        setSummary(res?.summary || null);
      } catch (e) {
        console.warn('GST API logs error:', e);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [apiUrl, token, canView, statusFilter, search]
  );

  useEffect(() => {
    const t = setTimeout(() => loadLogs(false), 250);
    return () => clearTimeout(t);
  }, [loadLogs]);

  if (!canView) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
        <TallyAccessDenied
          capability="view_gst_api_tracker"
          onBack={() => (router.canGoBack() ? router.back() : router.replace('/admin/settings' as any))}
        />
      </SafeAreaView>
    );
  }

  const cardBg = isDark ? '#141414' : '#ffffff';
  const borderColor = isDark ? '#262626' : '#e2e8f0';

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]} edges={['top', 'left', 'right']}>
      <TallyHeaderBar
        title="GST API Tracker"
        compactNavbarOnly
        onBack={() => (router.canGoBack() ? router.back() : router.replace('/admin/settings' as any))}
        companies={[]}
        selectedCompany=""
      />

      <FlatList
        data={loading ? [] : logs}
        keyExtractor={(item) => item.id}
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadLogs(true)}
            tintColor={Brand.orange}
            colors={[Brand.orange]}
          />
        }
        ListHeaderComponent={
          <View style={styles.headerWrap}>
            {summary && (
              <TallyKpiGrid
                items={[
                  {
                    title: 'Total Calls',
                    value: String(summary.totalCalls ?? 0),
                    icon: 'activity',
                    tone: 'purple',
                  },
                  {
                    title: 'Today',
                    value: String(summary.todayCalls ?? 0),
                    icon: 'clock',
                    tone: 'gold',
                  },
                  {
                    title: 'This Month',
                    value: String(summary.monthCalls ?? 0),
                    icon: 'calendar',
                    tone: 'blue',
                  },
                  {
                    title: 'Success Rate',
                    value: `${Math.round(summary.successRate ?? 0)}%`,
                    icon: 'check-circle',
                    tone: 'emerald',
                  },
                ]}
              />
            )}

            <View style={[styles.searchBox, { backgroundColor: cardBg, borderColor }]}>
              <Feather name="search" size={14} color={theme.textSecondary} />
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Search API name, page, GSTIN..."
                placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
                style={[styles.searchInput, { color: theme.text }]}
              />
              {Boolean(search) && (
                <TouchableOpacity onPress={() => setSearch('')}>
                  <Feather name="x-circle" size={14} color={theme.textSecondary} />
                </TouchableOpacity>
              )}
            </View>

            <View style={styles.chipsRow}>
              {(['ALL', 'SUCCESS', 'FAILED'] as const).map((st) => {
                const active = statusFilter === st;
                return (
                  <TouchableOpacity
                    key={st}
                    onPress={() => {
                      hapticFeedback.selection();
                      setStatusFilter(st);
                    }}
                    style={[
                      styles.chip,
                      {
                        borderColor: active ? Brand.orange : borderColor,
                        backgroundColor: active ? primaryAlpha(0.14) : cardBg,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: active ? Brand.orange : theme.textSecondary },
                      ]}
                    >
                      {st}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        }
        renderItem={({ item }) => {
          const ok = (item.status || '').toUpperCase() === 'SUCCESS';
          return (
            <View style={[styles.logCard, { backgroundColor: cardBg, borderColor }]}>
              <View style={styles.logTop}>
                <Text style={[styles.apiName, { color: theme.text }]} numberOfLines={1}>
                  {item.apiName || item.endpoint}
                </Text>
                <View
                  style={[
                    styles.statusPill,
                    {
                      backgroundColor: ok
                        ? 'rgba(16,185,129,0.14)'
                        : 'rgba(239,68,68,0.14)',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.statusText,
                      { color: ok ? '#10b981' : '#ef4444' },
                    ]}
                  >
                    {item.status} ({item.statusCode})
                  </Text>
                </View>
              </View>
              <Text style={[styles.logSub, { color: theme.textSecondary }]} numberOfLines={1}>
                {item.pageName} {item.gstin ? `• ${item.gstin}` : ''}{' '}
                {item.responseTimeMs ? `• ${item.responseTimeMs}ms` : ''}
              </Text>
              {item.errorMessage ? (
                <Text style={styles.errText} numberOfLines={2}>
                  {item.errorMessage}
                </Text>
              ) : null}
            </View>
          );
        }}
        ListEmptyComponent={
          loading ? (
            <SkeletonLoader type="list" count={5} />
          ) : (
            <TallyEmptyState
              icon="activity"
              title="No API Logs Found"
              subtitle="GST portal API calls will appear here once synced."
            />
          )
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  listContent: { padding: 16, paddingBottom: 110, gap: 10 },
  headerWrap: { gap: 12, marginBottom: 4 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
  },
  searchInput: { flex: 1, fontSize: 13.5, fontWeight: '500', paddingVertical: 0 },
  chipsRow: { flexDirection: 'row', gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  chipText: { fontSize: 11.5, fontWeight: '800' },
  logCard: { borderRadius: 14, borderWidth: 1, padding: 12, gap: 4 },
  logTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  apiName: { flex: 1, fontSize: 13.5, fontWeight: '700' },
  statusPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  statusText: { fontSize: 10, fontWeight: '800' },
  logSub: { fontSize: 11.5, fontWeight: '600' },
  errText: { fontSize: 11.5, color: '#ef4444', fontWeight: '600', marginTop: 2 },
});
