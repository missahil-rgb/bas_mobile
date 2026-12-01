// Breadcrumb: bas_mobile/src/app/admin/index.tsx

import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  RefreshControl,
  Text,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { AdminHeader } from '../../components/admin';
import { HomeGradientBackground } from '../../components/staff/home/HomeGradientBackground';
import {
  MdTimeframe,
  MdDashboardSnapshot,
  fetchMdDashboardSnapshot,
  MdExecutiveHeroCard,
  MdRiskRadarStrip,
  MdWorkforcePulseCard,
  MdOperationsAndDeptCard,
  MdGrowthAndPortfolioCard,
  MdApprovalsAndFeedSection,
  MdSelfAttendanceSection,
} from '../../components/admin/dashboard';
import { SkeletonBox } from '../../components/common/Skeleton';
import { useTheme } from '../../hooks/useTheme';
import { useAuth } from '../../context/AuthContext';
import { useChat } from '../../context/ChatContext';
import { useNotifications } from '../../context/NotificationContext';
import { useTabBarScroll } from '../../context/TabBarScrollContext';
import { Brand } from '../../constants/theme';
import { hapticFeedback } from '../../utils/haptics';

export default function AdminDashboardScreen() {
  const router = useRouter();
  const { theme, isDark } = useTheme();
  const {
    user,
    apiUrl,
    token,
    isAdministrator,
    hasCapability,
    refreshUser,
    refreshPermissions,
  } = useAuth();
  const { totalUnreadCount: unreadChatCount } = useChat();
  const { notifications } = useNotifications();
  const { onScroll: onTabBarScroll } = useTabBarScroll();

  const [timeframe, setTimeframe] = useState<MdTimeframe>('MONTH');
  const [snapshot, setSnapshot] = useState<MdDashboardSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [attendanceRefreshTick, setAttendanceRefreshTick] = useState(0);

  const hasMountedRef = useRef(false);
  const notifCountRef = useRef(notifications.length);

  const hasCap = useCallback(
    (cap: string) => {
      if (isAdministrator) return true;
      if (!user?.capabilities || user.capabilities.length === 0) return true;
      return hasCapability ? hasCapability(cap) : true;
    },
    [isAdministrator, user?.capabilities, hasCapability]
  );

  const loadSnapshot = useCallback(
    async (opts?: { tf?: MdTimeframe; silent?: boolean; isPull?: boolean }) => {
      if (!apiUrl || !token) return;
      const targetTf = opts?.tf ?? timeframe;

      if (opts?.isPull) {
        setRefreshing(true);
      } else if (!opts?.silent && !snapshot) {
        setLoading(true);
      }

      try {
        const data = await fetchMdDashboardSnapshot(apiUrl, token, {
          timeframe: targetTf,
          hasCap,
        });
        setSnapshot(data);
        setErrorMsg(null);
      } catch (err: any) {
        console.warn('MD Executive Dashboard load failed:', err?.message || err);
        if (!snapshot) {
          setErrorMsg(err?.message || 'Unable to load executive telemetry.');
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [apiUrl, token, timeframe, hasCap, snapshot]
  );

  useEffect(() => {
    loadSnapshot({ tf: timeframe });
    hasMountedRef.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiUrl, token, timeframe]);

  useFocusEffect(
    useCallback(() => {
      if (hasMountedRef.current) {
        loadSnapshot({ silent: true });
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [timeframe])
  );

  useEffect(() => {
    if (notifications.length !== notifCountRef.current) {
      notifCountRef.current = notifications.length;
      if (hasMountedRef.current) {
        loadSnapshot({ silent: true });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notifications.length]);

  const onRefresh = useCallback(async () => {
    hapticFeedback.selection();
    setRefreshing(true);
    try {
      if (refreshUser) await refreshUser();
      if (refreshPermissions) await refreshPermissions();
      setAttendanceRefreshTick((t) => t + 1);
      await loadSnapshot({ isPull: true });
    } catch (e) {
      console.warn('Admin dashboard refresh error:', e);
    } finally {
      setRefreshing(false);
    }
  }, [refreshUser, refreshPermissions, loadSnapshot]);

  const handleNavigate = useCallback(
    (route: string) => {
      router.push(route as any);
    },
    [router]
  );

  const handleTimeframeChange = useCallback(
    (tf: MdTimeframe) => {
      setTimeframe(tf);
    },
    []
  );

  const executiveName =
    user?.firstName && user?.lastName
      ? `${user.firstName} ${user.lastName}`
      : user?.firstName || user?.username || 'Director';

  const lastSyncedLabel = snapshot?.fetchedAt
    ? new Date(snapshot.fetchedAt).toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      })
    : undefined;

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor: isDark ? theme.background : 'transparent' },
      ]}
      edges={['top', 'left', 'right']}
    >
      <HomeGradientBackground isDark={isDark} />
      <AdminHeader
        transparentBg={true}
        pendingCount={snapshot?.approvals.totalPending ?? 0}
      />

      <ScrollView
        style={[
          styles.container,
          { backgroundColor: isDark ? theme.background : 'transparent' },
        ]}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        onScroll={onTabBarScroll}
        scrollEventThrottle={16}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={Brand.orange}
            colors={[Brand.orange]}
          />
        }
      >
        {loading && !snapshot ? (
          <View style={styles.skeletonWrap}>
            <SkeletonBox width="100%" height={240} borderRadius={24} />
            <View style={styles.skeletonRow}>
              <SkeletonBox width="48%" height={92} borderRadius={16} />
              <SkeletonBox width="48%" height={92} borderRadius={16} />
            </View>
            <SkeletonBox width="100%" height={160} borderRadius={20} />
            <SkeletonBox width="100%" height={200} borderRadius={20} />
          </View>
        ) : errorMsg && !snapshot ? (
          <View
            style={[
              styles.errorCard,
              { backgroundColor: theme.card, borderColor: theme.cardBorder },
            ]}
          >
            <Feather name="wifi-off" size={28} color="#EF4444" />
            <Text style={[styles.errorTitle, { color: theme.text }]}>
              Executive Feed Unavailable
            </Text>
            <Text style={[styles.errorBody, { color: theme.textSecondary }]}>
              {errorMsg}
            </Text>
            <TouchableOpacity
              style={styles.retryBtn}
              onPress={() => loadSnapshot()}
              activeOpacity={0.8}
            >
              <Text style={styles.retryText}>Retry Sync</Text>
            </TouchableOpacity>
          </View>
        ) : snapshot ? (
          <>
            <MdSelfAttendanceSection
              refreshSignal={attendanceRefreshTick}
              onAttendanceChanged={() => loadSnapshot({ silent: true })}
            />

            <MdExecutiveHeroCard
              executiveName={executiveName}
              timeframe={timeframe}
              onTimeframeChange={handleTimeframeChange}
              financial={snapshot.financial}
              pendingApprovalsCount={snapshot.approvals.totalPending}
              onOpenPayments={() => handleNavigate('/admin/payments')}
              onOpenMemos={() => handleNavigate('/admin/memos')}
              lastSyncedAt={lastSyncedLabel}
            />

            <MdRiskRadarStrip
              signals={snapshot.riskSignals}
              onNavigate={handleNavigate}
            />

            <MdWorkforcePulseCard
              workforce={snapshot.workforce}
              onNavigate={handleNavigate}
            />

            <MdOperationsAndDeptCard
              operations={snapshot.operations}
              departments={snapshot.departments}
              onNavigate={handleNavigate}
            />

            <MdGrowthAndPortfolioCard
              growth={snapshot.growth}
              unreadChatCount={unreadChatCount}
              onNavigate={handleNavigate}
            />

            <MdApprovalsAndFeedSection
              approvals={snapshot.approvals}
              schedule={snapshot.schedule}
              recentPayments={snapshot.recentPayments}
              onNavigate={handleNavigate}
            />
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 96,
  },
  skeletonWrap: {
    gap: 14,
  },
  skeletonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  errorCard: {
    borderRadius: 20,
    padding: 28,
    alignItems: 'center',
    borderWidth: 1,
    gap: 10,
    marginTop: 24,
  },
  errorTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  errorBody: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
  },
  retryBtn: {
    marginTop: 6,
    backgroundColor: '#F97316',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
  },
  retryText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
});
