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

const sumTaxes = (obj: any) =>
  Number(obj?.igst || obj?.iamt || obj?.ttl_igst || 0) +
  Number(obj?.cgst || obj?.camt || obj?.ttl_cgst || 0) +
  Number(obj?.sgst || obj?.samt || obj?.ttl_sgst || 0) +
  Number(obj?.cess || obj?.csamt || obj?.ttl_cess || 0);

export default function AdminGstOutwardSummaryScreen() {
  const router = useRouter();
  const { apiUrl, token, hasCapability } = useAuth();
  const { theme, isDark } = useTheme();
  const { onScroll } = useTabBarScroll();

  const canView = hasCapability('view_gst_outward_summary');

  const [profiles, setProfiles] = useState<GstSuiteProfile[]>([]);
  const [selectedProfile, setSelectedProfile] = useState<GstSuiteProfile | null>(null);
  const [year, setYear] = useState('2025-26');
  const [month, setMonth] = useState('04');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [syncingLive, setSyncingLive] = useState(false);
  const [otpOpen, setOtpOpen] = useState(false);
  const [r1Data, setR1Data] = useState<any>(null);
  const [r3bData, setR3bData] = useState<any>(null);

  const loadProfiles = useCallback(async () => {
    if (!apiUrl || !token || !canView) return;
    try {
      const list = await adminGstSuiteService.getProfiles(apiUrl, token);
      setProfiles(list);
      if (list.length > 0) setSelectedProfile((prev) => prev || list[0]);
    } catch (e) {
      console.warn('Outward summary profiles error:', e);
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
        const [r1, r3b] = await Promise.allSettled([
          adminGstSuiteService.getGstr1Summary(
            apiUrl,
            token,
            selectedProfile.id,
            calYear,
            month,
            forceRefresh,
            !forceRefresh
          ),
          adminGstSuiteService.getGstr3bDetails(
            apiUrl,
            token,
            selectedProfile.id,
            calYear,
            month,
            forceRefresh,
            !forceRefresh
          ),
        ]);
        setR1Data(r1.status === 'fulfilled' ? r1.value?.data || r1.value : null);
        setR3bData(r3b.status === 'fulfilled' ? r3b.value?.data || r3b.value : null);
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

  const comparison = useMemo(() => {
    const secs = Array.isArray(r1Data?.sec_sum) ? r1Data.sec_sum : [];
    const r1Taxable = secs.reduce((s: number, x: any) => s + Number(x.ttl_val || 0), 0);
    const r1Tax = secs.reduce((s: number, x: any) => s + sumTaxes(x), 0);

    const sup = r3bData?.sup_details?.osup_det || {};
    const r3bTaxable = Number(sup.txval || 0);
    const r3bTax = sumTaxes(sup);

    return {
      r1Taxable,
      r1Tax,
      r3bTaxable,
      r3bTax,
      diffTaxable: r1Taxable - r3bTaxable,
      diffTax: r1Tax - r3bTax,
    };
  }, [r1Data, r3bData]);

  if (!canView) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
        <TallyAccessDenied
          capability="view_gst_outward_summary"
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
        title="Outward Supply (1 vs 3B)"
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
          title="Outward Supply (1 vs 3B)"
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
          <SkeletonLoader type="list" count={3} />
        ) : !r1Data && !r3bData ? (
          <TallyEmptyState
            icon="repeat"
            title="No Outward Data"
            subtitle="Tap Live Sync to compare GSTR-1 and GSTR-3B outward supplies."
          />
        ) : (
          <>
            <TallyKpiGrid
              items={[
                { title: 'GSTR-1 Tax', value: formatInrCompact(comparison.r1Tax), icon: 'file-text', tone: 'blue' },
                { title: 'GSTR-3B Tax', value: formatInrCompact(comparison.r3bTax), icon: 'check-circle', tone: 'purple' },
                {
                  title: 'Tax Variance',
                  value: formatInrCompact(Math.abs(comparison.diffTax)),
                  icon: 'alert-triangle',
                  tone: Math.abs(comparison.diffTax) < 1 ? 'emerald' : 'rose',
                },
                {
                  title: 'Value Variance',
                  value: formatInrCompact(Math.abs(comparison.diffTaxable)),
                  icon: 'activity',
                  tone: 'gold',
                },
              ]}
            />

            <View style={[styles.card, { backgroundColor: cardBg, borderColor }]}>
              <Text style={[styles.cardTitle, { color: theme.text }]}>GSTR-1 vs GSTR-3B Breakdown</Text>
              {[
                { label: 'GSTR-1 Taxable / Value', val: comparison.r1Taxable },
                { label: 'GSTR-3B Taxable Value', val: comparison.r3bTaxable },
                { label: 'GSTR-1 Output Tax', val: comparison.r1Tax },
                { label: 'GSTR-3B Output Tax', val: comparison.r3bTax },
              ].map((row) => (
                <View key={row.label} style={[styles.row, { borderTopColor: borderColor }]}>
                  <Text style={[styles.lbl, { color: theme.textSecondary }]}>{row.label}</Text>
                  <Text style={[styles.val, { color: theme.text }]}>{formatInrFull(row.val)}</Text>
                </View>
              ))}
            </View>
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
  scrollContent: { padding: 16, paddingBottom: 110, gap: 14 },
  card: { borderRadius: 16, borderWidth: 1, padding: 14, gap: 10 },
  cardTitle: { fontSize: 14.5, fontWeight: '800' },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  lbl: { fontSize: 12.5, fontWeight: '600' },
  val: { fontSize: 13.5, fontWeight: '800' },
});
