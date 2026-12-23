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
  TallySegmentedTabs,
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

type LedgerKind = 'cash' | 'itc' | 'tax';

const toDdMmYyyy = (d: Date) => {
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
};

export default function AdminGstLedgersScreen() {
  const router = useRouter();
  const { apiUrl, token, hasCapability } = useAuth();
  const { theme, isDark } = useTheme();
  const { onScroll } = useTabBarScroll();

  const canView = hasCapability('view_gst_ledgers');

  const [profiles, setProfiles] = useState<GstSuiteProfile[]>([]);
  const [selectedProfile, setSelectedProfile] = useState<GstSuiteProfile | null>(null);
  const [ledgerType, setLedgerType] = useState<LedgerKind>('cash');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [syncingLive, setSyncingLive] = useState(false);
  const [otpOpen, setOtpOpen] = useState(false);
  const [entries, setEntries] = useState<any[]>([]);

  const loadProfiles = useCallback(async () => {
    if (!apiUrl || !token || !canView) return;
    try {
      const list = await adminGstSuiteService.getProfiles(apiUrl, token);
      setProfiles(list);
      if (list.length > 0) setSelectedProfile((prev) => prev || list[0]);
    } catch (e) {
      console.warn('GST ledger profiles error:', e);
    }
  }, [apiUrl, token, canView]);

  const loadLedger = useCallback(
    async (forceRefresh = false) => {
      if (!apiUrl || !token || !selectedProfile || !canView) {
        setLoading(false);
        return;
      }
      if (forceRefresh) setSyncingLive(true);
      else setLoading(true);
      const end = new Date();
      const start = new Date(end.getTime() - 90 * 24 * 60 * 60 * 1000);
      try {
        const res = await adminGstSuiteService.getLedger(
          apiUrl,
          token,
          selectedProfile.id,
          ledgerType,
          toDdMmYyyy(start),
          toDdMmYyyy(end),
          forceRefresh,
          !forceRefresh
        );
        const d = res?.data?.data || res?.data || res;
        const tr = d?.tr || d?.itcLdgDtls?.tr || d?.cashLdgDtls?.tr || d?.taxLdgDtls || [];
        setEntries(Array.isArray(tr) ? tr : []);
      } catch (e) {
        console.warn('GST ledger fetch error:', e);
        setEntries([]);
      } finally {
        setLoading(false);
        setRefreshing(false);
        setSyncingLive(false);
      }
    },
    [apiUrl, token, selectedProfile, ledgerType, canView]
  );

  useEffect(() => {
    loadProfiles();
  }, [loadProfiles]);

  useEffect(() => {
    loadLedger(false);
  }, [loadLedger]);

  if (!canView) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
        <TallyAccessDenied
          capability="view_gst_ledgers"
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
        title="GST Ledgers"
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
              loadLedger(false);
            }}
            tintColor={Brand.orange}
            colors={[Brand.orange]}
          />
        }
      >
        <GstHeaderCard
          title="GST Ledgers"
          subtitle={getProfileDisplayName(selectedProfile)}
          profile={selectedProfile}
        />
        <GstContextBar
          profiles={profiles}
          selectedProfile={selectedProfile}
          onSelectProfile={setSelectedProfile}
          onOpenOtp={() => setOtpOpen(true)}
          onRefreshLive={() => loadLedger(true)}
          refreshingLive={syncingLive}
        />

        <View style={styles.tabsWrap}>
          <TallySegmentedTabs
            activeTab={ledgerType}
            onChange={(k) => setLedgerType(k as LedgerKind)}
            tabs={[
              { key: 'cash', label: 'Cash Ledger' },
              { key: 'itc', label: 'ITC Ledger' },
              { key: 'tax', label: 'Tax Liability' },
            ]}
          />
        </View>
        {loading ? (
          <SkeletonLoader type="list" count={5} />
        ) : entries.length === 0 ? (
          <TallyEmptyState
            icon="book-open"
            title={`No ${ledgerType.toUpperCase()} Ledger Entries`}
            subtitle="Tap Live Sync to fetch the last 90 days of GST portal ledger transactions."
          />
        ) : (
          entries.slice(0, 60).map((item, idx) => {
            const amt = Number(item.tot_rng_bal || item.tot_tr_amt || item.bal || 0);
            return (
              <View
                key={`${item.ref_no || idx}-${item.dpt_dt || item.dt || idx}`}
                style={[styles.card, { backgroundColor: cardBg, borderColor }]}
              >
                <View style={styles.topRow}>
                  <Text style={[styles.desc, { color: theme.text }]} numberOfLines={1}>
                    {item.desc || item.tr_typ || 'Ledger Entry'}
                  </Text>
                  <Text style={[styles.amt, { color: Brand.orange }]}>
                    {formatInrFull(amt)}
                  </Text>
                </View>
                <Text style={[styles.sub, { color: theme.textSecondary }]}>
                  {item.dpt_dt || item.dt || 'N/A'} {item.ref_no ? `• Ref: ${item.ref_no}` : ''}
                </Text>
              </View>
            );
          })
        )}
      </ScrollView>

      <GstOtpModal
        visible={otpOpen}
        apiUrl={apiUrl}
        token={token}
        profile={selectedProfile}
        onClose={() => setOtpOpen(false)}
        onVerified={() => loadLedger(true)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  tabsWrap: { paddingHorizontal: 16, marginBottom: 8 },
  scrollContent: { padding: 16, paddingBottom: 110, gap: 10 },
  card: { borderRadius: 14, borderWidth: 1, padding: 13, gap: 4 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  desc: { flex: 1, fontSize: 13.5, fontWeight: '700' },
  amt: { fontSize: 13.5, fontWeight: '800' },
  sub: { fontSize: 11.5, fontWeight: '600' },
});
