import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import { useChat } from '../../context/ChatContext';
import { useTabBarScroll } from '../../context/TabBarScrollContext';
import { useTheme } from '../../hooks/useTheme';
import { buildFileUrl, getProductionFileUrl } from '../../utils/fileHelper';
import { connectSocket } from '../../utils/socketClient';
import { SkeletonBox } from '../../components/common/Skeleton';
import { Brand } from '@/constants/theme';
import { clientPortalService } from '../../client';
import {
  ClientHomeData,
  ClientHomeOverview,
} from '../../components/client/home';

export default function ClientDashboardScreen() {
  const { apiUrl, user } = useAuth();
  return <ClientDashboard key={JSON.stringify([apiUrl, user?.userId, user?.username])} />;
}

function ClientDashboard() {
  const {
    user,
    apiUrl,
    token,
    workspaceConfig,
    availablePortals,
    switchPortal,
    refreshPermissions,
    refreshUser,
  } = useAuth();
  const { notifications, unreadCount, openNotificationModal } = useNotifications();
  const { totalUnreadCount: unreadChats } = useChat();
  const { onScroll } = useTabBarScroll();
  const { theme, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [home, setHome] = useState<ClientHomeData>();
  const [error, setError] = useState('');
  const [pull, setPull] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const activeReqRef = useRef(0);

  const load = useCallback(async () => {
    if (!apiUrl || !token) {
      setError(!apiUrl ? 'Connect to a BAS server to load Home.' : 'Sign in to load your dashboard.');
      return;
    }
    const reqId = ++activeReqRef.current;
    setError('');
    try {
      const [
        delRes,
        wfRes,
        chRes,
        payRes,
        payStatsRes,
        memoRes,
        reqRes,
        confRes,
        tktRes,
      ] = await Promise.allSettled([
        clientPortalService.getDelegations(apiUrl),
        clientPortalService.getWorkflowInstances(apiUrl, undefined, token),
        clientPortalService.getChallans(apiUrl),
        clientPortalService.getPayments(apiUrl, { limit: 10 }, token),
        clientPortalService.getPaymentStats(apiUrl, token),
        clientPortalService.getMemos(apiUrl, {}, 1, 15),
        clientPortalService.getAppointmentRequests(apiUrl),
        clientPortalService.getConfirmedAppointments(apiUrl),
        clientPortalService.getGrievances(apiUrl, token),
      ]);

      if (activeReqRef.current !== reqId) return;

      setHome({
        delegations: delRes.status === 'fulfilled' ? delRes.value : [],
        workflows: wfRes.status === 'fulfilled' ? wfRes.value : [],
        challans: chRes.status === 'fulfilled' ? chRes.value.data : [],
        challanStats:
          chRes.status === 'fulfilled'
            ? chRes.value.stats
            : { totalReceived: 0, totalPaid: 0, totalBalance: 0, count: 0 },
        payments: payRes.status === 'fulfilled' ? payRes.value.data : [],
        paymentStats:
          payStatsRes.status === 'fulfilled'
            ? payStatsRes.value
            : { totalPaid: 0, totalCancelled: 0, totalPending: 0 },
        memos: memoRes.status === 'fulfilled' ? memoRes.value.data : [],
        appointmentRequests: reqRes.status === 'fulfilled' ? reqRes.value : [],
        confirmedAppointments: confRes.status === 'fulfilled' ? confRes.value : [],
        tickets: tktRes.status === 'fulfilled' ? tktRes.value : [],
      });
    } catch (e: any) {
      if (activeReqRef.current === reqId) {
        setError(e?.message || 'Unable to refresh.');
      }
    } finally {
      if (activeReqRef.current === reqId) setPull(false);
    }
  }, [apiUrl, token]);

  const latestNotifId = notifications[0]?.id;
  useFocusEffect(
    useCallback(() => {
      const timer = setTimeout(load, latestNotifId ? 200 : 0);
      return () => clearTimeout(timer);
    }, [load, latestNotifId])
  );

  useEffect(() => {
    if (!token || !apiUrl) return;
    const socket = connectSocket(token, apiUrl);
    const onRealtime = () => load();
    socket.on('new_notification', onRealtime);
    socket.on('payment_created', onRealtime);
    socket.on('payment_updated', onRealtime);
    return () => {
      socket.off('new_notification', onRealtime);
      socket.off('payment_created', onRealtime);
      socket.off('payment_updated', onRealtime);
    };
  }, [token, apiUrl, load]);

  const refresh = async () => {
    setPull(true);
    await Promise.allSettled([refreshUser?.(), refreshPermissions?.(), load()]);
    setPull(false);
  };

  const name =
    user?.client?.companyName ||
    user?.firstName ||
    user?.client?.firstName ||
    user?.username ||
    'Client';
  const photo = user?.profilePicture;
  const uri =
    photo && attempt < 2
      ? attempt
        ? getProductionFileUrl(photo)
        : buildFileUrl(photo, apiUrl)
      : null;
  const now = new Date();
  const hour = now.getHours();
  const greet = hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening';
  const otherPortal = availablePortals.find((p) => p !== 'client');

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={{ flex: 1, backgroundColor: isDark ? '#0B0E14' : '#FFFAF0' }}
    >
      <ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        style={{ flex: 1, backgroundColor: isDark ? '#0B0E14' : '#FFFAF0' }}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 8,
          paddingBottom: Math.max(insets.bottom, 12) + 88,
        }}
        refreshControl={
          <RefreshControl
            refreshing={pull}
            onRefresh={refresh}
            tintColor={theme.primary}
            colors={[theme.primary]}
          />
        }
      >
        {/* Top Brand + Actions Bar (matching Admin/Employee Home) */}
        <View style={styles.row}>
          <View style={styles.brandPill}>
            <View style={styles.logo}>
              <Feather name="layers" color="#fff" size={15} />
            </View>
            <Text style={[styles.brandText, { color: theme.text }]}>Client</Text>
          </View>
          <View style={{ flex: 1 }} />
          {otherPortal && (
            <Pressable
              accessibilityLabel={`Switch to ${otherPortal} portal`}
              style={[
                styles.iconAction,
                {
                  backgroundColor: isDark ? 'rgba(255,255,255,0.07)' : 'rgba(18,22,31,0.05)',
                  borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(18,22,31,0.06)',
                },
              ]}
              onPress={async () => {
                await switchPortal(otherPortal);
                router.replace((otherPortal === 'admin' ? '/admin' : '/staff') as any);
              }}
            >
              <Feather name="repeat" size={17} color={theme.text} />
            </Pressable>
          )}
          <Pressable
            accessibilityLabel={`${unreadCount} unread notifications`}
            onPress={openNotificationModal}
            style={[
              styles.iconAction,
              {
                backgroundColor: isDark ? 'rgba(255,255,255,0.07)' : 'rgba(18,22,31,0.05)',
                borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(18,22,31,0.06)',
              },
            ]}
          >
            <Feather name="bell" size={18} color={theme.text} />
            {unreadCount > 0 && (
              <Text style={styles.badge}>{unreadCount > 99 ? '99+' : unreadCount}</Text>
            )}
          </Pressable>
          <Pressable
            accessibilityLabel="My profile"
            onPress={() => router.push('/profile')}
            style={styles.avatarWrap}
          >
            {uri ? (
              <Image
                source={{ uri }}
                style={styles.avatarImg}
                onError={() => setAttempt((a) => a + 1)}
              />
            ) : (
              <View style={[styles.avatarInitial, { backgroundColor: Brand.orange }]}>
                <Text style={styles.avatarInitialText}>
                  {name.slice(0, 2).toUpperCase()}
                </Text>
              </View>
            )}
            <View
              style={[
                styles.onlineDot,
                { borderColor: isDark ? '#0B0E14' : '#ffffff' },
              ]}
            />
          </Pressable>
        </View>

        {/* Hero Greeting */}
        <Text style={[styles.title, { color: theme.text }]} numberOfLines={1}>
          Good {greet}, {name}
        </Text>
        <Text style={[styles.dateSubhead, { color: theme.textSecondary }]}>
          {now.toLocaleDateString('en-IN', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          })}
        </Text>

        {error ? (
          <Pressable
            onPress={load}
            style={{ backgroundColor: theme.card, padding: 18, borderRadius: 16, marginTop: 8 }}
          >
            <Text style={{ color: theme.text }}>{error}</Text>
            <Text style={{ color: theme.primary, fontWeight: '700', marginTop: 12 }}>
              Retry
            </Text>
          </Pressable>
        ) : home ? (
          <ClientHomeOverview
            data={home}
            unreadChats={unreadChats}
            workspaceConfig={workspaceConfig}
            navigate={(path) => router.push(path as any)}
          />
        ) : (
          <View style={{ gap: 14, marginTop: 8 }}>
            {[150, 210, 160].map((h) => (
              <SkeletonBox key={h} width="100%" height={h} borderRadius={16} />
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 25, fontWeight: '800', letterSpacing: -0.7, marginTop: 16, marginBottom: 3 },
  dateSubhead: { fontSize: 12.5, fontWeight: '600', letterSpacing: 0.1, marginBottom: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 4 },
  brandPill: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  brandText: { fontSize: 18, fontWeight: '800', letterSpacing: -0.3 },
  logo: {
    backgroundColor: Brand.darkOrange,
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconAction: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarWrap: { position: 'relative' },
  avatarImg: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: Brand.orange,
  },
  avatarInitial: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitialText: { color: '#ffffff', fontSize: 14, fontWeight: '800' },
  onlineDot: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: '#10b981',
    borderWidth: 2,
  },
  badge: {
    position: 'absolute',
    top: 2,
    right: 2,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: Brand.orange,
    color: '#ffffff',
    fontSize: 9,
    fontWeight: '800',
    textAlign: 'center',
    lineHeight: 16,
    overflow: 'hidden',
    paddingHorizontal: 3,
  },
});
