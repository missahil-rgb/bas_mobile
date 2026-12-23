import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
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

export default function AdminGstGstr2bScreen() {
  const router = useRouter();
  const { apiUrl, token, hasCapability } = useAuth();
  const { theme, isDark } = useTheme();
  const { onScroll } = useTabBarScroll();

  const canView = hasCapability('view_gstr2b');

  const [profiles, setProfiles] = useState<GstSuiteProfile[]>([]);
  const [selectedProfile, setSelectedProfile] = useState<GstSuiteProfile | null>(null);
  const [year, setYear] = useState('2025-26');
  const [month, setMonth] = useState('04');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [syncingLive, setSyncingLive] = useState(false);
  const [otpOpen, setOtpOpen] = useState(false);
  const [rawData, setRawData] = useState<any>(null);

  const loadProfiles = useCallback(async () => {
    if (!apiUrl || !token || !canView) return;
    try {
      const list = await adminGstSuiteService.getProfiles(apiUrl, token);
      setProfiles(list);
      if (list.length > 0) setSelectedProfile((prev) => prev || list[0]);
    } catch (e) {
      console.warn('GSTR-2B profiles error:', e);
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
        const res = await adminGstSuiteService.getGstr2b(
          apiUrl,
          token,
          selectedProfile.id,
          calYear,
          month,
          forceRefresh,
          !forceRefresh
        );
        setRawData(res?.data?.data || res?.data || res);
      } catch (e) {
        console.warn('GSTR-2B fetch error:', e);
        setRawData(null);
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

  const invoices = useMemo(() => {
    const docdata = rawData?.docdata || rawData?.data?.docdata || {};
    const b2bList: any[] = Array.isArray(docdata?.b2b) ? docdata.b2b : [];
    const flat: Array<{ ctin: string; trdnm: string; inum: string; dt: string; val: number; tax: number }> = [];
    for (const sup of b2bList) {
      const invs = Array.isArray(sup.inv) ? sup.inv : [];
      for (const inv of invs) {
        const tax =
          Number(inv.igst || 0) +
          Number(inv.cgst || 0) +
          Number(inv.sgst || 0) +
          Number(inv.cess || 0);
        flat.push({
          ctin: sup.ctin || 'Supplier',
          trdnm: sup.trdnm || sup.ctin || 'Supplier',
          inum: inv.inum || 'N/A',
          dt: inv.dt || 'N/A',
          val: Number(inv.val || 0),
          tax,
        });
      }
    }
    const q = search.trim().toLowerCase();
    return q
      ? flat.filter(
          (i) =>
            i.ctin.toLowerCase().includes(q) ||
            i.trdnm.toLowerCase().includes(q) ||
            i.inum.toLowerCase().includes(q)
        )
      : flat;
  }, [rawData, search]);

  const itcAvail = useMemo(() => {
    const summ = rawData?.itcsumm?.itcavl?.nonrevsup || {};
    return (
      Number(summ.igst || 0) +
      Number(summ.cgst || 0) +
      Number(summ.sgst || 0) +
      Number(summ.cess || 0)
    );
  }, [rawData]);

  if (!canView) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
        <TallyAccessDenied
          capability="view_gstr2b"
          onBack={() => (router.canGoBack() ? router.back() : router.replace('/admin/settings' as any))}
        />
      </SafeAreaView>
    );
  }

  const cardBg = isDark ? '#141414' : '#ffffff';
  const borderColor = isDark ? '#262626' : '#e2e8f0';
  const totalVal = invoices.reduce((s, i) => s + i.val, 0);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]} edges={['top', 'left', 'right']}>
      <TallyHeaderBar
        title="GSTR-2B"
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
          title="GSTR-2B"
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
        ) : !rawData ? (
          <TallyEmptyState
            icon="check-square"
            title="No GSTR-2B Statement"
            subtitle="Tap Live Sync to fetch auto-drafted GSTR-2B ITC statement."
          />
        ) : (
          <>
            <TallyKpiGrid
              items={[
                { title: 'ITC Available', value: formatInrCompact(itcAvail), icon: 'check-circle', tone: 'emerald' },
                { title: 'B2B Invoices', value: String(invoices.length), icon: 'file-text', tone: 'blue' },
                { title: 'Invoice Value', value: formatInrCompact(totalVal), icon: 'dollar-sign', tone: 'gold' },
                { title: 'Period', value: `${month}/${year}`, icon: 'calendar', tone: 'purple' },
              ]}
            />

            <View style={[styles.searchBox, { backgroundColor: cardBg, borderColor }]}>
              <Feather name="search" size={14} color={theme.textSecondary} />
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Search supplier name, GSTIN, invoice..."
                placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
                style={[styles.searchInput, { color: theme.text }]}
              />
            </View>

            {invoices.slice(0, 50).map((inv, idx) => (
              <View
                key={`${inv.ctin}-${inv.inum}-${idx}`}
                style={[styles.card, { backgroundColor: cardBg, borderColor }]}
              >
                <View style={styles.topRow}>
                  <Text style={[styles.trdnm, { color: theme.text }]} numberOfLines={1}>
                    {inv.trdnm}
                  </Text>
                  <Text style={[styles.valText, { color: '#10b981' }]}>
                    {formatInrFull(inv.val)}
                  </Text>
                </View>
                <Text style={[styles.sub, { color: theme.textSecondary }]}>
                  {inv.ctin} • #{inv.inum} • {inv.dt} • Tax: {formatInrFull(inv.tax)}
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
  card: { borderRadius: 14, borderWidth: 1, padding: 13, gap: 4 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  trdnm: { flex: 1, fontSize: 13.5, fontWeight: '700' },
  valText: { fontSize: 13.5, fontWeight: '800' },
  sub: { fontSize: 11.5, fontWeight: '600' },
});
