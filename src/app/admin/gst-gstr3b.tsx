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

const sumTax = (o: any) =>
  Number(o?.iamt || o?.igst || 0) +
  Number(o?.camt || o?.cgst || 0) +
  Number(o?.samt || o?.sgst || 0) +
  Number(o?.csamt || o?.cess || 0);

export default function AdminGstGstr3bScreen() {
  const router = useRouter();
  const { apiUrl, token, hasCapability } = useAuth();
  const { theme, isDark } = useTheme();
  const { onScroll } = useTabBarScroll();

  const canView = hasCapability('view_gstr3b');

  const [profiles, setProfiles] = useState<GstSuiteProfile[]>([]);
  const [selectedProfile, setSelectedProfile] = useState<GstSuiteProfile | null>(null);
  const [year, setYear] = useState('2025-26');
  const [month, setMonth] = useState('04');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [syncingLive, setSyncingLive] = useState(false);
  const [otpOpen, setOtpOpen] = useState(false);
  const [data, setData] = useState<any>(null);

  const loadProfiles = useCallback(async () => {
    if (!apiUrl || !token || !canView) return;
    try {
      const list = await adminGstSuiteService.getProfiles(apiUrl, token);
      setProfiles(list);
      if (list.length > 0) setSelectedProfile((prev) => prev || list[0]);
    } catch (e) {
      console.warn('GSTR-3B profiles error:', e);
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
        const res = await adminGstSuiteService.getGstr3bDetails(
          apiUrl,
          token,
          selectedProfile.id,
          calYear,
          month,
          forceRefresh,
          !forceRefresh
        );
        setData(res?.data || res);
      } catch (e) {
        console.warn('GSTR-3B fetch error:', e);
        setData(null);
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

  if (!canView) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
        <TallyAccessDenied
          capability="view_gstr3b"
          onBack={() => (router.canGoBack() ? router.back() : router.replace('/admin/settings' as any))}
        />
      </SafeAreaView>
    );
  }

  const cardBg = isDark ? '#141414' : '#ffffff';
  const borderColor = isDark ? '#262626' : '#e2e8f0';

  const osup = data?.sup_details?.osup_det || {};
  const outTax = sumTax(osup);
  const itcNet = sumTax(data?.itc_elg?.itc_net || {});
  const cashPaid = sumTax(data?.tx_pmt?.tx_py?.[0] || {});

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]} edges={['top', 'left', 'right']}>
      <TallyHeaderBar
        title="GSTR-3B"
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
          title="GSTR-3B"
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
        ) : !data ? (
          <TallyEmptyState
            icon="check-circle"
            title="No GSTR-3B Details"
            subtitle="Tap Live Sync to fetch filed GSTR-3B return summary."
          />
        ) : (
          <>
            <TallyKpiGrid
              items={[
                { title: 'Taxable Outward', value: formatInrCompact(Number(osup.txval || 0)), icon: 'trending-up', tone: 'blue' },
                { title: 'Output Tax', value: formatInrCompact(outTax), icon: 'dollar-sign', tone: 'rose' },
                { title: 'Net ITC Claimed', value: formatInrCompact(itcNet), icon: 'check-circle', tone: 'emerald' },
                { title: 'Cash Paid', value: formatInrCompact(cashPaid), icon: 'credit-card', tone: 'gold' },
              ]}
            />

            <View style={[styles.card, { backgroundColor: cardBg, borderColor }]}>
              <Text style={[styles.cardTitle, { color: theme.text }]}>3.1 Outward Supplies Tax</Text>
              {[
                { label: 'Taxable Value', val: Number(osup.txval || 0) },
                { label: 'IGST', val: Number(osup.iamt || 0) },
                { label: 'CGST', val: Number(osup.camt || 0) },
                { label: 'SGST', val: Number(osup.samt || 0) },
                { label: 'Cess', val: Number(osup.csamt || 0) },
              ].map((r) => (
                <View key={r.label} style={[styles.row, { borderTopColor: borderColor }]}>
                  <Text style={[styles.lbl, { color: theme.textSecondary }]}>{r.label}</Text>
                  <Text style={[styles.val, { color: theme.text }]}>{formatInrFull(r.val)}</Text>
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
  card: { borderRadius: 16, borderWidth: 1, padding: 14, gap: 8 },
  cardTitle: { fontSize: 14.5, fontWeight: '800' },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 9,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  lbl: { fontSize: 12.5, fontWeight: '600' },
  val: { fontSize: 13.5, fontWeight: '800' },
});
