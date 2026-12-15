import React, { useCallback, useRef, useState } from 'react';
import { Image, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import { useTabBarScroll } from '../../context/TabBarScrollContext';
import { useTheme } from '../../hooks/useTheme';
import { buildFileUrl, getProductionFileUrl } from '../../utils/fileHelper';
import { SkeletonBox } from '../../components/common/Skeleton';
import { MdSelfAttendanceSection } from '../../components/admin/dashboard/MdSelfAttendanceSection';
import { HomeOverview } from '../../components/admin/dashboard/HomeOverview';
import { AdminHome, fetchAdminHome, openHomeItem } from '../../services/adminHome';
import { Brand } from '@/constants/theme';

export default function AdminDashboardScreen() {
  const { apiUrl, user } = useAuth();
  // Remount on account or server changes, so old figures never cross sessions.
  return <Dashboard key={JSON.stringify([apiUrl, user?.userId, user?.username])} />;
}

function Dashboard() {
  const {
    user,
    apiUrl,
    token,
    hasCapability,
    availablePortals,
    switchPortal,
    refreshPermissions,
    refreshUser,
  } = useAuth();
  const { notifications, unreadCount, openNotificationModal } = useNotifications();
  const { onScroll } = useTabBarScroll();
  const { theme, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [home, setHome] = useState<AdminHome>();
  const [error, setError] = useState('');
  const [pull, setPull] = useState(false);
  const [tick, setTick] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const current = useRef<AbortController | null>(null);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const inboxY = useRef(0);
  const load = useCallback(async () => {
    if (!apiUrl || !token) {
      setError(!apiUrl ? 'Connect to a BAS server to load Home.' : 'Sign in to load your dashboard.');
      return;
    }
    current.current?.abort();
    const request = new AbortController();
    current.current = request;
    setError('');
    const timer = setTimeout(() => request.abort(), 25000);
    try {
      const next = await fetchAdminHome(apiUrl, token, request.signal, hasCapability);
      if (current.current === request) setHome(next);
    } catch (e) {
      if (current.current === request) {
        setHome(undefined);
        setError(
          request.signal.aborted
            ? 'The request timed out.'
            : e instanceof Error
              ? e.message
              : 'Unable to refresh.',
        );
      }
    } finally {
      clearTimeout(timer);
      if (current.current === request) setPull(false);
    }
  }, [apiUrl, token, hasCapability]);
  const latest = notifications[0]?.id;
  useFocusEffect(
    useCallback(() => {
      // Coalesce bursts of socket notifications into one summary request.
      const timer = setTimeout(load, latest ? 200 : 0);
      return () => {
        clearTimeout(timer);
        current.current?.abort();
        current.current = null;
      };
    }, [load, latest]),
  );
  const refresh = async () => {
    setPull(true);
    setTick((t) => t + 1);
    await Promise.allSettled([refreshUser?.(), refreshPermissions?.(), load()]);
    setPull(false);
  };
  const name = user?.firstName || user?.username || 'Admin';
  const photo = user?.profilePicture;
  const uri =
    photo && attempt < 2 ? (attempt ? getProductionFileUrl(photo) : buildFileUrl(photo, apiUrl)) : null;
  const now = new Date();
  const hour = now.getHours();
  const greet = hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening';
  const staff = availablePortals.includes('staff') || availablePortals.includes('employee');
  const route = (path: string) => openHomeItem(router, path);

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={{ flex: 1, backgroundColor: isDark ? '#0B0E14' : '#FFFAF0' }}
    >
      <ScrollView
        ref={scroll}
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
        <View style={styles.row}>
          <View style={styles.brandPill}>
            <View style={styles.logo}>
              <Feather name="layers" color="#fff" size={15} />
            </View>
            <Text style={[styles.brandText, { color: theme.text }]}>Admin</Text>
          </View>
          <View style={{ flex: 1 }} />
          {staff && (
            <Pressable
              accessibilityLabel="Switch to staff portal"
              style={[
                styles.iconAction,
                {
                  backgroundColor: isDark ? 'rgba(255,255,255,0.07)' : 'rgba(18,22,31,0.05)',
                  borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(18,22,31,0.06)',
                },
              ]}
              onPress={async () => {
                await switchPortal('staff');
                router.replace('/staff');
              }}
            >
              <Feather name="repeat" size={17} color={theme.text} />
            </Pressable>
          )}
          <Pressable
            accessibilityLabel={unreadCount + ' unread notifications'}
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
            {unreadCount > 0 && <Text style={styles.badge}>{unreadCount > 99 ? '99+' : unreadCount}</Text>}
          </Pressable>
          <Pressable
            accessibilityLabel="My profile"
            onPress={() => router.push('/profile')}
            style={styles.avatarWrap}
          >
            {uri ? (
              <Image source={{ uri }} style={styles.avatarImg} onError={() => setAttempt((a) => a + 1)} />
            ) : (
              <View style={[styles.avatarInitial, { backgroundColor: Brand.orange }]}>
                <Text style={styles.avatarInitialText}>
                  {name.slice(0, 2).toUpperCase()}
                </Text>
              </View>
            )}
            <View style={[styles.onlineDot, { borderColor: isDark ? '#0B0E14' : '#ffffff' }]} />
          </Pressable>
        </View>
        <Text style={[styles.title, { color: theme.text }]}>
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
        <MdSelfAttendanceSection refreshSignal={tick} onAttendanceChanged={load} />
        {error ? (
          <Pressable
            onPress={load}
            style={{ backgroundColor: theme.card, padding: 18, borderRadius: 16, marginTop: 16 }}
          >
            <Text style={{ color: theme.text }}>{error}</Text>
            <Text style={{ color: theme.primary, fontWeight: '700', marginTop: 12 }}>Retry</Text>
          </Pressable>
        ) : home ? (
          <HomeOverview
            data={home}
            navigate={route}
            retry={load}
            onInboxLayout={(y) => {
              inboxY.current = y;
            }}
            showInbox={() => scroll.current?.scrollTo({ y: inboxY.current, animated: true })}
          />
        ) : (
          <View style={{ gap: 16, marginTop: 16 }}>
            {[150, 240, 160].map((h) => (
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
  avatarWrap: {
    position: 'relative',
  },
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
    borderWidth: 2,
    borderColor: Brand.orange,
  },
  avatarInitialText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '900',
  },
  onlineDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#10b981',
    position: 'absolute',
    bottom: 0,
    right: 0,
    borderWidth: 1.5,
    borderColor: '#ffffff',
  },
  badge: {
    position: 'absolute',
    top: -3,
    right: -3,
    backgroundColor: '#DC2626',
    color: 'white',
    fontSize: 9.5,
    fontWeight: '800',
    minWidth: 17,
    paddingHorizontal: 4,
    textAlign: 'center',
    lineHeight: 16,
    borderRadius: 9,
    overflow: 'hidden',
  },
});
