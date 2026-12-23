import React, { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import { useTabBarScroll } from '../../context/TabBarScrollContext';
import { Brand, primaryAlpha } from '../../constants/theme';
import { SkeletonLoader } from '../../components/common';
import {
  TallyAccessDenied,
  TallyEmptyState,
  TallyHeaderBar,
  TallyKpiGrid,
} from '../../components/admin/tally-suite';
import {
  GstSuiteProfile,
  adminGstSuiteService,
} from '../../components/admin/gst/adminGstSuiteService';
import {
  GstContextBar,
  GstHeaderCard,
  getProfileDisplayName,
} from '../../components/admin/gst/GstSuiteShared';

export default function AdminGstReturnsTrackScreen() {
  const router = useRouter();
  const { apiUrl, token, hasCapability } = useAuth();
  const { theme, isDark } = useTheme();
  const { onScroll } = useTabBarScroll();

  const canView = hasCapability('view_gst_returns_track');

  const [profiles, setProfiles] = useState<GstSuiteProfile[]>([]);
  const [selectedProfile, setSelectedProfile] = useState<GstSuiteProfile | null>(null);
  const [year, setYear] = useState('2025-26');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [syncingLive, setSyncingLive] = useState(false);
  const [filings, setFilings] = useState<any[]>([]);

  const loadProfiles = useCallback(async () => {
    if (!apiUrl || !token || !canView) return;
    try {
      const list = await adminGstSuiteService.getProfiles(apiUrl, token);
      setProfiles(list);
      if (list.length > 0) setSelectedProfile((prev) => prev || list[0]);
    } catch (e) {
      console.warn('GST returns track profiles error:', e);
    }
  }, [apiUrl, token, canView]);

  const loadTrack = useCallback(
    async (forceRefresh = false) => {
      if (!apiUrl || !token || !selectedProfile || !canView) {
        setLoading(false);
        return;
      }
      if (forceRefresh) setSyncingLive(true);
      else setLoading(true);
      try {
        const res = await adminGstSuiteService.trackGstReturnsPublic(
          apiUrl,
          token,
          selectedProfile.gstin,
          year,
          forceRefresh,
          !forceRefresh
        );
        const raw = res?.data?.EFiledlist || res?.data?.data?.EFiledlist || res?.EFiledlist || [];
        setFilings(Array.isArray(raw) ? raw : []);
      } catch (e) {
        console.warn('GST returns track error:', e);
        setFilings([]);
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
    loadTrack(false);
  }, [loadTrack]);

  if (!canView) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
        <TallyAccessDenied
          capability="view_gst_returns_track"
          onBack={() => (router.canGoBack() ? router.back() : router.replace('/admin/settings' as any))}
        />
      </SafeAreaView>
    );
  }

  const cardBg = isDark ? '#141414' : '#ffffff';
  const borderColor = isDark ? '#262626' : '#e2e8f0';
  const gstr1Count = filings.filter((f) => (f.rtntype || '').toUpperCase().includes('GSTR1')).length;
  const gstr3bCount = filings.filter((f) => (f.rtntype || '').toUpperCase().includes('GSTR3B')).length;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]} edges={['top', 'left', 'right']}>
      <TallyHeaderBar
        title="GSTR-Returns Track"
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
              loadTrack(false);
            }}
            tintColor={Brand.orange}
            colors={[Brand.orange]}
          />
        }
      >
        <GstHeaderCard
          title="GSTR-Returns Track"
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
          onRefreshLive={() => loadTrack(true)}
          refreshingLive={syncingLive}
        />
        {loading ? (
          <SkeletonLoader type="list" count={5} />
        ) : filings.length === 0 ? (
          <TallyEmptyState
            icon="calendar"
            title="No Filing History Found"
            subtitle={`Tap Live Sync to track GST return filings for FY ${year}.`}
          />
        ) : (
          <>
            <TallyKpiGrid
              items={[
                { title: 'Total Filings', value: String(filings.length), icon: 'check-circle', tone: 'emerald' },
                { title: 'GSTR-1 Filed', value: String(gstr1Count), icon: 'file-text', tone: 'blue' },
                { title: 'GSTR-3B Filed', value: String(gstr3bCount), icon: 'layers', tone: 'purple' },
                { title: 'Financial Year', value: year, icon: 'calendar', tone: 'gold' },
              ]}
            />

            {filings.map((f, idx) => (
              <View
                key={`${f.arn || idx}-${f.ret_prd || idx}`}
                style={[styles.card, { backgroundColor: cardBg, borderColor }]}
              >
                <View style={styles.topRow}>
                  <Text style={[styles.rtnType, { color: theme.text }]}>
                    {f.rtntype || 'Return'} · {f.ret_prd || 'N/A'}
                  </Text>
                  <View style={[styles.statusPill, { backgroundColor: primaryAlpha(0.14) }]}>
                    <Text style={styles.statusText}>{f.status || 'Filed'}</Text>
                  </View>
                </View>
                <Text style={[styles.subText, { color: theme.textSecondary }]}>
                  ARN: {f.arn || 'N/A'} • Filed: {f.dof || 'N/A'}
                </Text>
              </View>
            ))}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 110, gap: 10 },
  card: { borderRadius: 14, borderWidth: 1, padding: 13, gap: 6 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  rtnType: { fontSize: 14, fontWeight: '800' },
  statusPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  statusText: { fontSize: 10.5, fontWeight: '800', color: Brand.orange },
  subText: { fontSize: 11.5, fontWeight: '600' },
});
