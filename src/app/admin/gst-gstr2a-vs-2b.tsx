import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import { useTabBarScroll } from '../../context/TabBarScrollContext';
import { Brand } from '../../constants/theme';
import { SkeletonLoader } from '../../components/common';
import {
  TallyAccessDenied,
  TallyEmptyState,
  TallyHeaderBar,
  TallyKpiGrid,
  formatInrCompact,
  formatInrFull,
} from '../../components/admin/tally-suite';
import {
  GstSuiteProfile,
  adminGstSuiteService,
} from '../../components/admin/gst/adminGstSuiteService';
import {
  GstContextBar,
  GstHeaderCard,
  GstOtpModal,
  getCalendarYearFromFy,
  getProfileDisplayName,
} from '../../components/admin/gst/GstSuiteShared';

export default function AdminGstGstr2aVs2bScreen() {
  const router = useRouter();
  const { apiUrl, token, hasCapability } = useAuth();
  const { theme, isDark } = useTheme();
  const { onScroll } = useTabBarScroll();

  const canView = hasCapability('view_gstr2a_vs_2b');

  const [profiles, setProfiles] = useState<GstSuiteProfile[]>([]);
  const [selectedProfile, setSelectedProfile] = useState<GstSuiteProfile | null>(null);
  const [year, setYear] = useState('2025-26');
  const [month, setMonth] = useState('04');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [syncingLive, setSyncingLive] = useState(false);
  const [otpOpen, setOtpOpen] = useState(false);
  const [r2aData, setR2aData] = useState<any>(null);
  const [r2bData, setR2bData] = useState<any>(null);

  const loadProfiles = useCallback(async () => {
    if (!apiUrl || !token || !canView) return;
    try {
      const list = await adminGstSuiteService.getProfiles(apiUrl, token);
      setProfiles(list);
      if (list.length > 0) setSelectedProfile((prev) => prev || list[0]);
    } catch (e) {
      console.warn('2A vs 2B profiles error:', e);
    }
  }, [apiUrl, token, canView]);

  const loadData = useCallback(
    async (forceRefresh = false) => {
      if (!apiUrl || !token || !selectedProfile || !canView) {
        setLoading(false);
        return;
      }
      if (forceRefresh) setSyncingLive(true);
      else setLoading(true);
      const calYear = getCalendarYearFromFy(year, month);
      try {
        const [aRes, bRes] = await Promise.allSettled([
          adminGstSuiteService.getGstr2a(apiUrl, token, selectedProfile.id, calYear, month, forceRefresh, !forceRefresh),
          adminGstSuiteService.getGstr2b(apiUrl, token, selectedProfile.id, calYear, month, forceRefresh, !forceRefresh),
        ]);
        setR2aData(aRes.status === 'fulfilled' ? aRes.value?.data?.data || aRes.value?.data || aRes.value : null);
        setR2bData(bRes.status === 'fulfilled' ? bRes.value?.data?.data || bRes.value?.data || bRes.value : null);
      } finally {
        setLoading(false);
        setRefreshing(false);
        setSyncingLive(false);
      }
    },
    [apiUrl, token, selectedProfile, year, month, canView]
  );

  useEffect(() => {
    loadProfiles();
  }, [loadProfiles]);

  useEffect(() => {
    loadData(false);
  }, [loadData]);

  const diffList = useMemo(() => {
    const map2a: Record<string, { val: number; count: number }> = {};
    for (const sup of Array.isArray(r2aData?.b2b) ? r2aData.b2b : []) {
      const ctin = sup.ctin || 'Unknown';
      const invs = Array.isArray(sup.inv) ? sup.inv : [];
      const sum = invs.reduce((s: number, i: any) => s + Number(i.val || 0), 0);
      map2a[ctin] = { val: (map2a[ctin]?.val || 0) + sum, count: (map2a[ctin]?.count || 0) + invs.length };
    }

    const map2b: Record<string, { val: number; count: number }> = {};
    const b2b2b = r2bData?.docdata?.b2b || [];
    for (const sup of Array.isArray(b2b2b) ? b2b2b : []) {
      const ctin = sup.ctin || 'Unknown';
      const invs = Array.isArray(sup.inv) ? sup.inv : [];
      const sum = invs.reduce((s: number, i: any) => s + Number(i.val || 0), 0);
      map2b[ctin] = { val: (map2b[ctin]?.val || 0) + sum, count: (map2b[ctin]?.count || 0) + invs.length };
    }

    const allCtins = Array.from(new Set([...Object.keys(map2a), ...Object.keys(map2b)]));
    return allCtins.map((ctin) => {
      const a = map2a[ctin] || { val: 0, count: 0 };
      const b = map2b[ctin] || { val: 0, count: 0 };
      return {
        ctin,
        val2a: a.val,
        val2b: b.val,
        diff: a.val - b.val,
        matched: Math.abs(a.val - b.val) < 1,
      };
    });
  }, [r2aData, r2bData]);

  if (!canView) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
        <TallyAccessDenied
          capability="view_gstr2a_vs_2b"
          onBack={() => (router.canGoBack() ? router.back() : router.replace('/admin/settings' as any))}
        />
      </SafeAreaView>
    );
  }

  const cardBg = isDark ? '#141414' : '#ffffff';
  const borderColor = isDark ? '#262626' : '#e2e8f0';
  const matchedCount = diffList.filter((d) => d.matched).length;
  const total2a = diffList.reduce((s, d) => s + d.val2a, 0);
  const total2b = diffList.reduce((s, d) => s + d.val2b, 0);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]} edges={['top', 'left', 'right']}>
      <TallyHeaderBar
        title="GSTR-2A x 2B"
        compactNavbarOnly
        onBack={() => (router.canGoBack() ? router.back() : router.replace('/admin/settings' as any))}
        companies={[]}
        selectedCompany=""
      />

      <ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadData(false);
            }}
            tintColor={Brand.orange}
            colors={[Brand.orange]}
          />
        }
      >
        <GstHeaderCard
          title="GSTR-2A x 2B"
          subtitle={getProfileDisplayName(selectedProfile)}
          profile={selectedProfile}
        />
        <GstContextBar
          profiles={profiles}
          selectedProfile={selectedProfile}
          onSelectProfile={setSelectedProfile}
          selectedYear={year}
          onSelectYear={setYear}
          selectedMonth={month}
          onSelectMonth={setMonth}
          onOpenOtp={() => setOtpOpen(true)}
          onRefreshLive={() => loadData(true)}
          refreshingLive={syncingLive}
        />
        {loading ? (
          <SkeletonLoader type="list" count={4} />
        ) : diffList.length === 0 ? (
          <TallyEmptyState
            icon="repeat"
            title="No 2A vs 2B Comparison"
            subtitle="Tap Live Sync to compare supplier-wise GSTR-2A and GSTR-2B."
          />
        ) : (
          <>
            <TallyKpiGrid
              items={[
                { title: 'GSTR-2A Total', value: formatInrCompact(total2a), icon: 'list', tone: 'blue' },
                { title: 'GSTR-2B Total', value: formatInrCompact(total2b), icon: 'check-square', tone: 'purple' },
                { title: 'Matched GSTINs', value: `${matchedCount}/${diffList.length}`, icon: 'check-circle', tone: 'emerald' },
                { title: 'Net Variance', value: formatInrCompact(Math.abs(total2a - total2b)), icon: 'alert-triangle', tone: 'gold' },
              ]}
            />

            {diffList.slice(0, 50).map((d) => (
              <View key={d.ctin} style={[styles.card, { backgroundColor: cardBg, borderColor }]}>
                <View style={styles.topRow}>
                  <Text style={[styles.ctin, { color: theme.text }]}>{d.ctin}</Text>
                  <Text style={[styles.badge, { color: d.matched ? '#10b981' : '#ef4444' }]}>
                    {d.matched ? 'MATCHED' : `DIFF ${formatInrCompact(Math.abs(d.diff))}`}
                  </Text>
                </View>
                <Text style={[styles.sub, { color: theme.textSecondary }]}>
                  2A: {formatInrFull(d.val2a)} • 2B: {formatInrFull(d.val2b)}
                </Text>
              </View>
            ))}
          </>
        )}
      </ScrollView>

      <GstOtpModal
        visible={otpOpen}
        apiUrl={apiUrl}
        token={token}
        profile={selectedProfile}
        onClose={() => setOtpOpen(false)}
        onVerified={() => loadData(true)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 110, gap: 10 },
  card: { borderRadius: 14, borderWidth: 1, padding: 13, gap: 4 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  ctin: { fontSize: 13, fontWeight: '800' },
  badge: { fontSize: 11, fontWeight: '800' },
  sub: { fontSize: 11.5, fontWeight: '600' },
});
