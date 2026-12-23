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
  getProfileDisplayName,
} from '../../components/admin/gst/GstSuiteShared';

export default function AdminGstGstr9Screen() {
  const router = useRouter();
  const { apiUrl, token, hasCapability } = useAuth();
  const { theme, isDark } = useTheme();
  const { onScroll } = useTabBarScroll();

  const canView = hasCapability('view_gstr9_auto');

  const [profiles, setProfiles] = useState<GstSuiteProfile[]>([]);
  const [selectedProfile, setSelectedProfile] = useState<GstSuiteProfile | null>(null);
  const [year, setYear] = useState('2025-26');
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
      console.warn('GSTR-9 profiles error:', e);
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
      try {
        const res = await adminGstSuiteService.getGstr9AutoCalculated(
          apiUrl,
          token,
          selectedProfile.id,
          year,
          forceRefresh,
          !forceRefresh
        );
        setData(res?.data?.data || res?.data || res);
      } catch (e) {
        console.warn('GSTR-9 fetch error:', e);
        setData(null);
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
    loadData(false);
  }, [loadData]);

  if (!canView) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
        <TallyAccessDenied
          capability="view_gstr9_auto"
          onBack={() => (router.canGoBack() ? router.back() : router.replace('/admin/settings' as any))}
        />
      </SafeAreaView>
    );
  }

  const cardBg = isDark ? '#141414' : '#ffffff';
  const borderColor = isDark ? '#262626' : '#e2e8f0';

  const t4 = data?.table4 || {};
  const t6 = data?.table6 || {};
  const outwardVal = Number(t4?.ch_tax?.txval || t4?.b2b?.txval || 0);
  const itcAvail = Number(t6?.itc_3b?.iamt || 0) + Number(t6?.itc_3b?.camt || 0) + Number(t6?.itc_3b?.samt || 0);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]} edges={['top', 'left', 'right']}>
      <TallyHeaderBar
        title="GSTR-9 Auto"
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
          title="GSTR-9 Auto"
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
          onRefreshLive={() => loadData(true)}
          refreshingLive={syncingLive}
        />
        {loading ? (
          <SkeletonLoader type="list" count={4} />
        ) : !data ? (
          <TallyEmptyState
            icon="bar-chart-2"
            title="No GSTR-9 Auto Data"
            subtitle={`Tap Live Sync to fetch auto-calculated GSTR-9 for FY ${year}.`}
          />
        ) : (
          <>
            <TallyKpiGrid
              items={[
                { title: 'Table 4 Outward', value: formatInrCompact(outwardVal), icon: 'trending-up', tone: 'blue' },
                { title: 'Table 6 ITC', value: formatInrCompact(itcAvail), icon: 'check-circle', tone: 'emerald' },
                { title: 'Financial Year', value: year, icon: 'calendar', tone: 'gold' },
                { title: 'GSTIN', value: selectedProfile?.gstin?.slice(0, 6) + '...', icon: 'shield', tone: 'purple' },
              ]}
            />

            <View style={[styles.card, { backgroundColor: cardBg, borderColor }]}>
              <Text style={[styles.cardTitle, { color: theme.text }]}>Annual Return Summary</Text>
              <View style={[styles.row, { borderTopColor: borderColor }]}>
                <Text style={[styles.lbl, { color: theme.textSecondary }]}>Table 4 Outward Taxable</Text>
                <Text style={[styles.val, { color: theme.text }]}>{formatInrFull(outwardVal)}</Text>
              </View>
              <View style={[styles.row, { borderTopColor: borderColor }]}>
                <Text style={[styles.lbl, { color: theme.textSecondary }]}>Table 6 ITC as per 3B</Text>
                <Text style={[styles.val, { color: '#10b981' }]}>{formatInrFull(itcAvail)}</Text>
              </View>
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
