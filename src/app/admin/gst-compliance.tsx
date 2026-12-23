import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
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
  formatInrCompact,
} from '../../components/admin/tally-suite';
import {
  GstSuiteProfile,
  adminGstSuiteService,
} from '../../components/admin/gst/adminGstSuiteService';
import {
  GST_MONTHS,
  GstContextBar,
  GstHeaderCard,
  GstOtpModal,
  getCalendarYearFromFy,
  getProfileDisplayName,
} from '../../components/admin/gst/GstSuiteShared';

const sumTaxObj = (obj: any): number => {
  if (!obj || typeof obj !== 'object') return 0;
  return (
    Number(obj.igst || obj.iamt || 0) +
    Number(obj.cgst || obj.camt || 0) +
    Number(obj.sgst || obj.samt || 0) +
    Number(obj.cess || obj.csamt || 0)
  );
};

export default function AdminGstComplianceScreen() {
  const router = useRouter();
  const { apiUrl, token, hasCapability } = useAuth();
  const { theme, isDark } = useTheme();
  const { onScroll } = useTabBarScroll();

  const canView = hasCapability('view_gst_compliance');

  const [profiles, setProfiles] = useState<GstSuiteProfile[]>([]);
  const [selectedProfile, setSelectedProfile] = useState<GstSuiteProfile | null>(null);
  const [year, setYear] = useState('2025-26');
  const [month, setMonth] = useState('04');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [syncingLive, setSyncingLive] = useState(false);
  const [otpOpen, setOtpOpen] = useState(false);

  const [gstr1Data, setGstr1Data] = useState<any>(null);
  const [gstr3bData, setGstr3bData] = useState<any>(null);
  const [gstr2bData, setGstr2bData] = useState<any>(null);
  const [balanceData, setBalanceData] = useState<any>(null);

  const loadProfiles = useCallback(async () => {
    if (!apiUrl || !token || !canView) return;
    try {
      const list = await adminGstSuiteService.getProfiles(apiUrl, token);
      setProfiles(list);
      if (list.length > 0) {
        setSelectedProfile((prev) => prev || list[0]);
      }
    } catch (e) {
      console.warn('GST compliance profiles error:', e);
    }
  }, [apiUrl, token, canView]);

  const loadMetrics = useCallback(
    async (forceRefresh = false) => {
      if (!apiUrl || !token || !selectedProfile || !canView) {
        setLoading(false);
        return;
      }
      if (forceRefresh) setSyncingLive(true);
      else setLoading(true);

      const calYear = getCalendarYearFromFy(year, month);
      try {
        const [r1, r3b, r2b, bal] = await Promise.allSettled([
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
          adminGstSuiteService.getGstr2b(
            apiUrl,
            token,
            selectedProfile.id,
            calYear,
            month,
            forceRefresh,
            !forceRefresh
          ),
          adminGstSuiteService.getCashItcBalance(
            apiUrl,
            token,
            selectedProfile.id,
            calYear,
            month,
            forceRefresh,
            !forceRefresh
          ),
        ]);
        setGstr1Data(r1.status === 'fulfilled' ? r1.value?.data || r1.value : null);
        setGstr3bData(r3b.status === 'fulfilled' ? r3b.value?.data || r3b.value : null);
        setGstr2bData(r2b.status === 'fulfilled' ? r2b.value?.data || r2b.value : null);
        setBalanceData(bal.status === 'fulfilled' ? bal.value?.data || bal.value : null);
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
    loadMetrics(false);
  }, [loadMetrics]);

  const metrics = useMemo(() => {
    const sup = gstr3bData?.sup_details?.osup_det || {};
    const outTax = sumTaxObj(sup);
    const itcElg = gstr3bData?.itc_elg?.itc_net || {};
    const itc3b = sumTaxObj(itcElg);
    const netPayable = Math.max(0, outTax - itc3b);

    const cashBal = sumTaxObj(balanceData?.cash_bal);
    const itcBal = sumTaxObj(balanceData?.itc_bal);

    const r1Secs = Array.isArray(gstr1Data?.sec_sum) ? gstr1Data.sec_sum : [];
    const r1Tax = r1Secs.reduce((s: number, sec: any) => s + sumTaxObj(sec), 0);

    const r2bItc = sumTaxObj(gstr2bData?.data?.itcsumm?.itcavl?.nonrevsup || gstr2bData?.itcsumm?.itcavl?.nonrevsup);

    return { outTax, itc3b, netPayable, cashBal, itcBal, r1Tax, r2bItc };
  }, [gstr1Data, gstr3bData, gstr2bData, balanceData]);

  if (!canView) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
        <TallyAccessDenied
          capability="view_gst_compliance"
          onBack={() => (router.canGoBack() ? router.back() : router.replace('/admin/settings' as any))}
        />
      </SafeAreaView>
    );
  }

  const cardBg = isDark ? '#141414' : '#ffffff';
  const borderColor = isDark ? '#262626' : '#e2e8f0';
  const monthLabel = GST_MONTHS.find((m) => m.value === month)?.label || month;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]} edges={['top', 'left', 'right']}>
      <TallyHeaderBar
        title="GST Compliance"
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
              loadMetrics(false);
            }}
            tintColor={Brand.orange}
            colors={[Brand.orange]}
          />
        }
      >
        <GstHeaderCard
          title="Compliance Dashboard"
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
          onRefreshLive={() => loadMetrics(true)}
          refreshingLive={syncingLive}
        />
        {loading ? (
          <SkeletonLoader type="list" count={4} />
        ) : !selectedProfile ? (
          <TallyEmptyState
            icon="shield"
            title="No GST Profiles Found"
            subtitle="Add a GST profile under GST Management to track compliance."
          />
        ) : (
          <>
            <TallyKpiGrid
              items={[
                {
                  title: 'Output Liability (3B)',
                  value: formatInrCompact(metrics.outTax),
                  icon: 'trending-up',
                  tone: 'rose',
                },
                {
                  title: 'Eligible ITC (3B)',
                  value: formatInrCompact(metrics.itc3b),
                  icon: 'check-circle',
                  tone: 'emerald',
                },
                {
                  title: 'Net Tax Payable',
                  value: formatInrCompact(metrics.netPayable),
                  icon: 'dollar-sign',
                  tone: 'gold',
                },
                {
                  title: 'Cash + ITC Bal',
                  value: formatInrCompact(metrics.cashBal + metrics.itcBal),
                  icon: 'credit-card',
                  tone: 'purple',
                },
              ]}
            />

            {/* Quick Reconciliation Comparison Cards */}
            <View style={[styles.card, { backgroundColor: cardBg, borderColor }]}>
              <Text style={[styles.cardTitle, { color: theme.text }]}>
                Reconciliation Snapshot · {monthLabel.split(' ')[0]} {year}
              </Text>
              <View style={[styles.compareRow, { borderBottomColor: borderColor }]}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.rowLabel, { color: theme.textSecondary }]}>
                    GSTR-1 vs GSTR-3B Output Tax
                  </Text>
                  <Text style={[styles.rowSub, { color: theme.text }]}>
                    1: {formatInrCompact(metrics.r1Tax)} · 3B: {formatInrCompact(metrics.outTax)}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.diffBadge,
                    {
                      color:
                        Math.abs(metrics.r1Tax - metrics.outTax) < 1 ? '#10b981' : '#ef4444',
                    },
                  ]}
                >
                  Diff {formatInrCompact(Math.abs(metrics.r1Tax - metrics.outTax))}
                </Text>
              </View>

              <View style={styles.compareRow}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.rowLabel, { color: theme.textSecondary }]}>
                    GSTR-2B vs GSTR-3B ITC
                  </Text>
                  <Text style={[styles.rowSub, { color: theme.text }]}>
                    2B: {formatInrCompact(metrics.r2bItc)} · 3B: {formatInrCompact(metrics.itc3b)}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.diffBadge,
                    {
                      color:
                        Math.abs(metrics.r2bItc - metrics.itc3b) < 1 ? '#10b981' : '#f59e0b',
                    },
                  ]}
                >
                  Diff {formatInrCompact(Math.abs(metrics.r2bItc - metrics.itc3b))}
                </Text>
              </View>
            </View>

            {/* Quick Navigation to GST Modules */}
            <View style={[styles.card, { backgroundColor: cardBg, borderColor }]}>
              <Text style={[styles.cardTitle, { color: theme.text }]}>GST Modules</Text>
              <View style={styles.navGrid}>
                {[
                  { label: 'GST Hub', icon: 'layers', to: '/admin/gst-hub' },
                  { label: 'Public Search', icon: 'globe', to: '/admin/gst-public-search' },
                  { label: 'API Tracker', icon: 'activity', to: '/admin/gst-api-usage' },
                  { label: 'GST Profiles', icon: 'file-text', to: '/admin/gst' },
                ].map((item) => (
                  <TouchableOpacity
                    key={item.to}
                    activeOpacity={0.78}
                    onPress={() => {
                      hapticFeedback.selection();
                      router.push(item.to as any);
                    }}
                    style={[
                      styles.navTile,
                      {
                        borderColor,
                        backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      },
                    ]}
                  >
                    <View style={[styles.navIcon, { backgroundColor: primaryAlpha(0.14) }]}>
                      <Feather name={item.icon as any} size={15} color={Brand.orange} />
                    </View>
                    <Text style={[styles.navLabel, { color: theme.text }]} numberOfLines={1}>
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                ))}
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
        onVerified={() => {
          loadProfiles();
          loadMetrics(true);
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 110, gap: 14 },
  card: { borderRadius: 16, borderWidth: 1, padding: 14, gap: 12 },
  cardTitle: { fontSize: 14.5, fontWeight: '800' },
  compareRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  rowLabel: { fontSize: 11.5, fontWeight: '600' },
  rowSub: { fontSize: 13.5, fontWeight: '700', marginTop: 2 },
  diffBadge: { fontSize: 12, fontWeight: '800' },
  navGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  navTile: {
    width: '48%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    padding: 11,
    borderRadius: 12,
    borderWidth: 1,
  },
  navIcon: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navLabel: { fontSize: 12.5, fontWeight: '700', flex: 1 },
});
