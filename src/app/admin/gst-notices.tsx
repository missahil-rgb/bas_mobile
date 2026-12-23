import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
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
  TallyBottomSheet,
  TallyEmptyState,
  TallyHeaderBar,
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

export default function AdminGstNoticesScreen() {
  const router = useRouter();
  const { apiUrl, token, hasCapability } = useAuth();
  const { theme, isDark } = useTheme();
  const { onScroll } = useTabBarScroll();

  const canView = hasCapability('view_gst_notices');

  const [profiles, setProfiles] = useState<GstSuiteProfile[]>([]);
  const [selectedProfile, setSelectedProfile] = useState<GstSuiteProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [syncingLive, setSyncingLive] = useState(false);
  const [otpOpen, setOtpOpen] = useState(false);
  const [notices, setNotices] = useState<any[]>([]);
  const [detailNotice, setDetailNotice] = useState<any>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const loadProfiles = useCallback(async () => {
    if (!apiUrl || !token || !canView) return;
    try {
      const list = await adminGstSuiteService.getProfiles(apiUrl, token);
      setProfiles(list);
      if (list.length > 0) setSelectedProfile((prev) => prev || list[0]);
    } catch (e) {
      console.warn('GST notices profiles error:', e);
    }
  }, [apiUrl, token, canView]);

  const loadNotices = useCallback(
    async (forceRefresh = false) => {
      if (!apiUrl || !token || !selectedProfile || !canView) {
        setLoading(false);
        return;
      }
      if (forceRefresh) setSyncingLive(true);
      else setLoading(true);
      try {
        const res = await adminGstSuiteService.getNotices(
          apiUrl,
          token,
          selectedProfile.id,
          undefined,
          forceRefresh,
          !forceRefresh
        );
        const list = res?.data?.notices || res?.data?.data || res?.data || [];
        setNotices(Array.isArray(list) ? list : []);
      } catch (e) {
        console.warn('GST notices fetch error:', e);
        setNotices([]);
      } finally {
        setLoading(false);
        setRefreshing(false);
        setSyncingLive(false);
      }
    },
    [apiUrl, token, selectedProfile, canView]
  );

  useEffect(() => {
    loadProfiles();
  }, [loadProfiles]);

  useEffect(() => {
    loadNotices(false);
  }, [loadNotices]);

  const openNoticeDetail = async (notice: any) => {
    hapticFeedback.selection();
    setDetailNotice(notice);
    const refId = notice.refId || notice.reference_id || notice.arn;
    if (!refId || !apiUrl || !token || !selectedProfile) return;
    setLoadingDetail(true);
    try {
      const res = await adminGstSuiteService.getNoticeDetails(
        apiUrl,
        token,
        selectedProfile.id,
        refId,
        false,
        true
      );
      if (res?.data) {
        setDetailNotice({ ...notice, ...res.data });
      }
    } catch {
      // Keep summary notice data
    } finally {
      setLoadingDetail(false);
    }
  };

  if (!canView) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
        <TallyAccessDenied
          capability="view_gst_notices"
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
        title="GST Notices"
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
              loadNotices(false);
            }}
            tintColor={Brand.orange}
            colors={[Brand.orange]}
          />
        }
      >
        <GstHeaderCard
          title="GST Notices"
          subtitle={getProfileDisplayName(selectedProfile)}
          profile={selectedProfile}
        />
        <GstContextBar
          profiles={profiles}
          selectedProfile={selectedProfile}
          onSelectProfile={setSelectedProfile}
          onOpenOtp={() => setOtpOpen(true)}
          onRefreshLive={() => loadNotices(true)}
          refreshingLive={syncingLive}
        />
        {loading ? (
          <SkeletonLoader type="list" count={4} />
        ) : notices.length === 0 ? (
          <TallyEmptyState
            icon="alert-triangle"
            title="No GST Notices Found"
            subtitle="No notices or orders synced for this GSTIN. Tap Live Sync to check the portal."
          />
        ) : (
          notices.map((n, idx) => (
            <TouchableOpacity
              key={`${n.refId || n.arn || idx}`}
              activeOpacity={0.78}
              onPress={() => openNoticeDetail(n)}
              style={[styles.card, { backgroundColor: cardBg, borderColor }]}
            >
              <View style={styles.topRow}>
                <Text style={[styles.ref, { color: Brand.orange }]}>
                  {n.refId || n.reference_id || n.arn || `Notice #${idx + 1}`}
                </Text>
                <View style={[styles.pill, { backgroundColor: primaryAlpha(0.14) }]}>
                  <Text style={styles.pillText}>{n.status || 'OPEN'}</Text>
                </View>
              </View>
              <Text style={[styles.title, { color: theme.text }]} numberOfLines={2}>
                {n.notice_desc || n.description || n.form_type || 'GST Portal Notice'}
              </Text>
              <View style={styles.footRow}>
                <Text style={[styles.sub, { color: theme.textSecondary }]}>
                  Issued: {n.issue_dt || n.date || 'N/A'}
                </Text>
                <Feather name="chevron-right" size={15} color={theme.textSecondary} />
              </View>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>

      <TallyBottomSheet
        visible={Boolean(detailNotice)}
        onClose={() => setDetailNotice(null)}
        title="Notice Details"
      >
        {loadingDetail ? (
          <ActivityIndicator color={Brand.orange} style={{ marginVertical: 20 }} />
        ) : detailNotice ? (
          <View style={{ gap: 10, paddingBottom: 16 }}>
            <Text style={[styles.ref, { color: Brand.orange }]}>
              {detailNotice.refId || detailNotice.reference_id || detailNotice.arn || 'Notice'}
            </Text>
            <Text style={[styles.title, { color: theme.text }]}>
              {detailNotice.notice_desc || detailNotice.description || 'GST Notice'}
            </Text>
            <Text style={[styles.sub, { color: theme.textSecondary }]}>
              Status: {detailNotice.status || 'N/A'} • Issued:{' '}
              {detailNotice.issue_dt || detailNotice.date || 'N/A'}
            </Text>
          </View>
        ) : null}
      </TallyBottomSheet>

      <GstOtpModal
        visible={otpOpen}
        apiUrl={apiUrl}
        token={token}
        profile={selectedProfile}
        onClose={() => setOtpOpen(false)}
        onVerified={() => loadNotices(true)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 110, gap: 10 },
  card: { borderRadius: 14, borderWidth: 1, padding: 13, gap: 6 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  ref: { fontSize: 12.5, fontWeight: '800' },
  pill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  pillText: { fontSize: 10, fontWeight: '800', color: Brand.orange },
  title: { fontSize: 13.5, fontWeight: '700', lineHeight: 19 },
  footRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sub: { fontSize: 11.5, fontWeight: '600' },
});
