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

export default function AdminGstGstr1SummaryScreen() {
  const router = useRouter();
  const { apiUrl, token, hasCapability } = useAuth();
  const { theme, isDark } = useTheme();
  const { onScroll } = useTabBarScroll();

  const canView = hasCapability('view_gstr1_summary');

  const [profiles, setProfiles] = useState<GstSuiteProfile[]>([]);
  const [selectedProfile, setSelectedProfile] = useState<GstSuiteProfile | null>(null);
  const [year, setYear] = useState('2025-26');
  const [month, setMonth] = useState('04');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [syncingLive, setSyncingLive] = useState(false);
  const [otpOpen, setOtpOpen] = useState(false);
  const [summaryData, setSummaryData] = useState<any>(null);

  const loadProfiles = useCallback(async () => {
    if (!apiUrl || !token || !canView) return;
    try {
      const list = await adminGstSuiteService.getProfiles(apiUrl, token);
      setProfiles(list);
      if (list.length > 0) setSelectedProfile((prev) => prev || list[0]);
    } catch (e) {
      console.warn('GSTR-1 profiles error:', e);
    }
  }, [apiUrl, token, canView]);

  const loadSummary = useCallback(
    async (forceRefresh = false) => {
      if (!apiUrl || !token || !selectedProfile || !canView) {
        setLoading(false);
        return;
      }
      if (forceRefresh) setSyncingLive(true);
      else setLoading(true);
      const calYear = getCalendarYearFromFy(year, month);
      try {
        const res = await adminGstSuiteService.getGstr1Summary(
          apiUrl,
          token,
          selectedProfile.id,
          calYear,
          month,
          forceRefresh,
          !forceRefresh
        );
        setSummaryData(res?.data || res);
      } catch (e) {
        console.warn('GSTR-1 summary error:', e);
        setSummaryData(null);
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
    loadSummary(false);
  }, [loadSummary]);

  const sections: any[] = useMemo(
    () => (Array.isArray(summaryData?.sec_sum) ? summaryData.sec_sum : []),
    [summaryData]
  );

  const totals = useMemo(() => {
    return sections.reduce(
      (acc, sec) => {
        acc.records += Number(sec.ttl_rec || 0);
        acc.val += Number(sec.ttl_val || 0);
        acc.igst += Number(sec.ttl_igst || 0);
        acc.cgst += Number(sec.ttl_cgst || 0);
        acc.sgst += Number(sec.ttl_sgst || 0);
        acc.cess += Number(sec.ttl_cess || 0);
        return acc;
      },
      { records: 0, val: 0, igst: 0, cgst: 0, sgst: 0, cess: 0 }
    );
  }, [sections]);

  if (!canView) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
        <TallyAccessDenied
          capability="view_gstr1_summary"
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
        title="GSTR-1 Summary"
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
              loadSummary(false);
            }}
            tintColor={Brand.orange}
            colors={[Brand.orange]}
          />
        }
      >
        <GstHeaderCard
          title="GSTR-1 Summary"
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
          onRefreshLive={() => loadSummary(true)}
          refreshingLive={syncingLive}
        />
        {loading ? (
          <SkeletonLoader type="list" count={4} />
        ) : sections.length === 0 ? (
          <TallyEmptyState
            icon="file-text"
            title="No GSTR-1 Summary Data"
            subtitle="Tap Live Sync to fetch GSTR-1 section summary from the GST Portal."
          />
        ) : (
          <>
            <TallyKpiGrid
              items={[
                {
                  title: 'Total Taxable / Val',
                  value: formatInrCompact(totals.val),
                  icon: 'dollar-sign',
                  tone: 'gold',
                },
                {
                  title: 'Total Records',
                  value: String(totals.records),
                  icon: 'layers',
                  tone: 'blue',
                },
                {
                  title: 'IGST',
                  value: formatInrCompact(totals.igst),
                  icon: 'trending-up',
                  tone: 'purple',
                },
                {
                  title: 'CGST + SGST',
                  value: formatInrCompact(totals.cgst + totals.sgst),
                  icon: 'check-circle',
                  tone: 'emerald',
                },
              ]}
            />

            {sections.map((sec, idx) => (
              <View
                key={`${sec.sec_nm || idx}`}
                style={[styles.card, { backgroundColor: cardBg, borderColor }]}
              >
                <View style={styles.cardTop}>
                  <Text style={[styles.secTitle, { color: theme.text }]}>
                    {sec.sec_nm || `Section ${idx + 1}`}
                  </Text>
                  <Text style={styles.recCount}>{sec.ttl_rec || 0} recs</Text>
                </View>
                <View style={styles.gridRow}>
                  <View style={styles.col}>
                    <Text style={[styles.lbl, { color: theme.textSecondary }]}>Total Value</Text>
                    <Text style={[styles.val, { color: theme.text }]}>
                      {formatInrFull(Number(sec.ttl_val || 0))}
                    </Text>
                  </View>
                  <View style={styles.col}>
                    <Text style={[styles.lbl, { color: theme.textSecondary }]}>Tax</Text>
                    <Text style={[styles.val, { color: Brand.orange }]}>
                      {formatInrFull(
                        Number(sec.ttl_igst || 0) +
                          Number(sec.ttl_cgst || 0) +
                          Number(sec.ttl_sgst || 0) +
                          Number(sec.ttl_cess || 0)
                      )}
                    </Text>
                  </View>
                </View>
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
        onVerified={() => loadSummary(true)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 110, gap: 12 },
  card: { borderRadius: 16, borderWidth: 1, padding: 14, gap: 10 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  secTitle: { fontSize: 14.5, fontWeight: '800' },
  recCount: { fontSize: 11.5, fontWeight: '700', color: Brand.orange },
  gridRow: { flexDirection: 'row', gap: 12 },
  col: { flex: 1, gap: 2 },
  lbl: { fontSize: 11, fontWeight: '600' },
  val: { fontSize: 13.5, fontWeight: '800' },
});
