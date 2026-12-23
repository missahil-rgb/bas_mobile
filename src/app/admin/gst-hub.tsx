import React, { useCallback, useEffect, useState } from 'react';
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
  GstContextBar,
  GstHeaderCard,
  GstOtpModal,
  getCalendarYearFromFy,
  getProfileDisplayName,
} from '../../components/admin/gst/GstSuiteShared';

const sumBal = (obj: any) =>
  Number(obj?.igst || 0) +
  Number(obj?.cgst || 0) +
  Number(obj?.sgst || 0) +
  Number(obj?.cess || 0);

export default function AdminGstHubScreen() {
  const router = useRouter();
  const { apiUrl, token, hasCapability } = useAuth();
  const { theme, isDark } = useTheme();
  const { onScroll } = useTabBarScroll();

  const canView = hasCapability('view_gst_hub');

  const [profiles, setProfiles] = useState<GstSuiteProfile[]>([]);
  const [selectedProfile, setSelectedProfile] = useState<GstSuiteProfile | null>(null);
  const [year, setYear] = useState('2025-26');
  const [month, setMonth] = useState('04');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [syncingLive, setSyncingLive] = useState(false);
  const [otpOpen, setOtpOpen] = useState(false);
  const [balances, setBalances] = useState<any>(null);
  const [noticesCount, setNoticesCount] = useState(0);

  const loadProfiles = useCallback(async () => {
    if (!apiUrl || !token || !canView) return;
    try {
      const list = await adminGstSuiteService.getProfiles(apiUrl, token);
      setProfiles(list);
      if (list.length > 0) setSelectedProfile((prev) => prev || list[0]);
    } catch (e) {
      console.warn('GST hub profiles error:', e);
    }
  }, [apiUrl, token, canView]);

  const loadHub = useCallback(
    async (forceRefresh = false) => {
      if (!apiUrl || !token || !selectedProfile || !canView) {
        setLoading(false);
        return;
      }
      if (forceRefresh) setSyncingLive(true);
      else setLoading(true);
      const calYear = getCalendarYearFromFy(year, month);
      try {
        const [balRes, noticeRes] = await Promise.allSettled([
          adminGstSuiteService.getCashItcBalance(
            apiUrl,
            token,
            selectedProfile.id,
            calYear,
            month,
            forceRefresh,
            !forceRefresh
          ),
          adminGstSuiteService.getNotices(
            apiUrl,
            token,
            selectedProfile.id,
            undefined,
            forceRefresh,
            !forceRefresh
          ),
        ]);
        setBalances(balRes.status === 'fulfilled' ? balRes.value?.data || balRes.value : null);
        const nList =
          noticeRes.status === 'fulfilled'
            ? noticeRes.value?.data?.notices || noticeRes.value?.data || []
            : [];
        setNoticesCount(Array.isArray(nList) ? nList.length : 0);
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
    loadHub(false);
  }, [loadHub]);

  if (!canView) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
        <TallyAccessDenied
          capability="view_gst_hub"
          onBack={() => (router.canGoBack() ? router.back() : router.replace('/admin/settings' as any))}
        />
      </SafeAreaView>
    );
  }

  const cardBg = isDark ? '#141414' : '#ffffff';
  const borderColor = isDark ? '#262626' : '#e2e8f0';
  const cashTotal = sumBal(balances?.cash_bal);
  const itcTotal = sumBal(balances?.itc_bal);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]} edges={['top', 'left', 'right']}>
      <TallyHeaderBar
        title="GST Hub"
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
              loadHub(false);
            }}
            tintColor={Brand.orange}
            colors={[Brand.orange]}
          />
        }
      >
        <GstHeaderCard
          title="GST Hub"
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
          onRefreshLive={() => loadHub(true)}
          refreshingLive={syncingLive}
        />
        {loading ? (
          <SkeletonLoader type="list" count={4} />
        ) : !selectedProfile ? (
          <TallyEmptyState
            icon="layers"
            title="No GST Profile Selected"
            subtitle="Select or create a GST profile to view the GST Hub."
          />
        ) : (
          <>
            <TallyKpiGrid
              items={[
                {
                  title: 'Cash Ledger Bal',
                  value: formatInrCompact(cashTotal),
                  icon: 'dollar-sign',
                  tone: 'emerald',
                },
                {
                  title: 'ITC Ledger Bal',
                  value: formatInrCompact(itcTotal),
                  icon: 'check-circle',
                  tone: 'purple',
                },
                {
                  title: 'Active Notices',
                  value: String(noticesCount),
                  icon: 'alert-triangle',
                  tone: noticesCount > 0 ? 'rose' : 'neutral',
                },
                {
                  title: 'Portal Session',
                  value:
                    selectedProfile.tokenExpiry &&
                    new Date(selectedProfile.tokenExpiry).getTime() > Date.now()
                      ? 'Active'
                      : 'OTP Needed',
                  icon: 'key',
                  tone: 'gold',
                },
              ]}
            />

            <View style={[styles.card, { backgroundColor: cardBg, borderColor }]}>
              <Text style={[styles.cardTitle, { color: theme.text }]}>Profile Details</Text>
              <View style={styles.detailRow}>
                <Text style={[styles.detailLabel, { color: theme.textSecondary }]}>GSTIN</Text>
                <Text style={[styles.detailVal, { color: theme.text }]}>
                  {selectedProfile.gstin}
                </Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={[styles.detailLabel, { color: theme.textSecondary }]}>Legal Name</Text>
                <Text style={[styles.detailVal, { color: theme.text }]} numberOfLines={1}>
                  {selectedProfile.legalName || getProfileDisplayName(selectedProfile)}
                </Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={[styles.detailLabel, { color: theme.textSecondary }]}>State</Text>
                <Text style={[styles.detailVal, { color: theme.text }]}>
                  {selectedProfile.state || 'N/A'}
                </Text>
              </View>
            </View>

            <View style={[styles.card, { backgroundColor: cardBg, borderColor }]}>
              <Text style={[styles.cardTitle, { color: theme.text }]}>Quick Actions</Text>
              {[
                { label: 'Compliance Dashboard', icon: 'shield', to: '/admin/gst-compliance' },
                { label: 'GST Public Search', icon: 'globe', to: '/admin/gst-public-search' },
                { label: 'GST API Tracker', icon: 'activity', to: '/admin/gst-api-usage' },
              ].map((act) => (
                <TouchableOpacity
                  key={act.to}
                  onPress={() => {
                    hapticFeedback.selection();
                    router.push(act.to as any);
                  }}
                  style={[styles.actionRow, { borderColor }]}
                >
                  <View style={[styles.actIcon, { backgroundColor: primaryAlpha(0.14) }]}>
                    <Feather name={act.icon as any} size={15} color={Brand.orange} />
                  </View>
                  <Text style={[styles.actLabel, { color: theme.text }]}>{act.label}</Text>
                  <Feather name="chevron-right" size={16} color={theme.textSecondary} />
                </TouchableOpacity>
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
        onVerified={() => {
          loadProfiles();
          loadHub(true);
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 110, gap: 14 },
  card: { borderRadius: 16, borderWidth: 1, padding: 14, gap: 10 },
  cardTitle: { fontSize: 14.5, fontWeight: '800' },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  detailLabel: { fontSize: 12, fontWeight: '600' },
  detailVal: { fontSize: 13, fontWeight: '700', flexShrink: 1, textAlign: 'right' },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  actIcon: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actLabel: { flex: 1, fontSize: 13.5, fontWeight: '700' },
});
