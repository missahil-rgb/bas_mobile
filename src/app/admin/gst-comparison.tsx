import React, { useCallback, useEffect, useState } from 'react';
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
  getProfileDisplayName,
} from '../../components/admin/gst/GstSuiteShared';

export default function AdminGstComparisonScreen() {
  const router = useRouter();
  const { apiUrl, token, hasCapability } = useAuth();
  const { theme, isDark } = useTheme();
  const { onScroll } = useTabBarScroll();

  const canView = hasCapability('view_gst_liability_itc_comparison');

  const [profiles, setProfiles] = useState<GstSuiteProfile[]>([]);
  const [selectedProfile, setSelectedProfile] = useState<GstSuiteProfile | null>(null);
  const [year, setYear] = useState('2025-26');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [syncingLive, setSyncingLive] = useState(false);
  const [otpOpen, setOtpOpen] = useState(false);
  const [comparisonData, setComparisonData] = useState<any>(null);

  const loadProfiles = useCallback(async () => {
    if (!apiUrl || !token || !canView) return;
    try {
      const list = await adminGstSuiteService.getProfiles(apiUrl, token);
      setProfiles(list);
      if (list.length > 0) setSelectedProfile((prev) => prev || list[0]);
    } catch (e) {
      console.warn('GST comparison profiles error:', e);
    }
  }, [apiUrl, token, canView]);

  const loadComparison = useCallback(
    async (forceRefresh = false) => {
      if (!apiUrl || !token || !selectedProfile || !canView) {
        setLoading(false);
        return;
      }
      if (forceRefresh) setSyncingLive(true);
      else setLoading(true);
      try {
        const res = await adminGstSuiteService.getTaxLiabilityItcComparison(
          apiUrl,
          token,
          selectedProfile.id,
          year,
          forceRefresh,
          !forceRefresh
        );
        setComparisonData(res?.data || res);
      } catch (e) {
        console.warn('GST comparison error:', e);
        setComparisonData(null);
      } finally {
        setLoading(false);
        setRefreshing(false);
        setSyncingLive(false);
      }
    },
    [apiUrl, token, selectedProfile, year, canView]
  );

  useEffect(() => {
    loadProfiles();
  }, [loadProfiles]);

  useEffect(() => {
    loadComparison(false);
  }, [loadComparison]);

  if (!canView) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
        <TallyAccessDenied
          capability="view_gst_liability_itc_comparison"
          onBack={() => (router.canGoBack() ? router.back() : router.replace('/admin/settings' as any))}
        />
      </SafeAreaView>
    );
  }

  const cardBg = isDark ? '#141414' : '#ffffff';
  const borderColor = isDark ? '#262626' : '#e2e8f0';
  const periods: any[] = Array.isArray(comparisonData?.periods)
    ? comparisonData.periods
    : Array.isArray(comparisonData?.data)
      ? comparisonData.data
      : Array.isArray(comparisonData)
        ? comparisonData
        : [];

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]} edges={['top', 'left', 'right']}>
      <TallyHeaderBar
        title="Liability & ITC Comparison"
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
              loadComparison(false);
            }}
            tintColor={Brand.orange}
            colors={[Brand.orange]}
          />
        }
      >
        <GstHeaderCard
          title="Liability & ITC Comparison"
          subtitle={getProfileDisplayName(selectedProfile)}
          profile={selectedProfile}
        />
        <GstContextBar
          profiles={profiles}
          selectedProfile={selectedProfile}
          onSelectProfile={setSelectedProfile}
          selectedYear={year}
          onSelectYear={setYear}
          showMonth={false}
          onOpenOtp={() => setOtpOpen(true)}
          onRefreshLive={() => loadComparison(true)}
          refreshingLive={syncingLive}
        />
        {loading ? (
          <SkeletonLoader type="list" count={4} />
        ) : periods.length === 0 ? (
          <TallyEmptyState
            icon="bar-chart-2"
            title="No Comparison Statement"
            subtitle={`Tap Live Sync to fetch Liability & ITC comparison for FY ${year}.`}
          />
        ) : (
          periods.map((p, idx) => (
            <View
              key={`${p.ret_prd || p.month || idx}`}
              style={[styles.card, { backgroundColor: cardBg, borderColor }]}
            >
              <Text style={[styles.periodTitle, { color: theme.text }]}>
                Period: {p.ret_prd || p.month || `Month ${idx + 1}`}
              </Text>
              <View style={styles.row}>
                <Text style={[styles.lbl, { color: theme.textSecondary }]}>3B Liability</Text>
                <Text style={[styles.val, { color: theme.text }]}>
                  {formatInrFull(Number(p.liab_3b || p.r3bLiab || 0))}
                </Text>
              </View>
              <View style={styles.row}>
                <Text style={[styles.lbl, { color: theme.textSecondary }]}>1 Liability</Text>
                <Text style={[styles.val, { color: theme.text }]}>
                  {formatInrFull(Number(p.liab_1 || p.r1Liab || 0))}
                </Text>
              </View>
              <View style={styles.row}>
                <Text style={[styles.lbl, { color: theme.textSecondary }]}>2B ITC</Text>
                <Text style={[styles.val, { color: '#10b981' }]}>
                  {formatInrFull(Number(p.itc_2b || p.r2bItc || 0))}
                </Text>
              </View>
              <View style={styles.row}>
                <Text style={[styles.lbl, { color: theme.textSecondary }]}>3B ITC Claimed</Text>
                <Text style={[styles.val, { color: Brand.orange }]}>
                  {formatInrFull(Number(p.itc_3b || p.r3bItc || 0))}
                </Text>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      <GstOtpModal
        visible={otpOpen}
        apiUrl={apiUrl}
        token={token}
        profile={selectedProfile}
        onClose={() => setOtpOpen(false)}
        onVerified={() => loadComparison(true)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 110, gap: 12 },
  card: { borderRadius: 16, borderWidth: 1, padding: 14, gap: 8 },
  periodTitle: { fontSize: 14, fontWeight: '800', marginBottom: 2 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  lbl: { fontSize: 12, fontWeight: '600' },
  val: { fontSize: 13, fontWeight: '800' },
});
