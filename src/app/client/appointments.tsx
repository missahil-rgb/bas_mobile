import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Platform,
  BackHandler,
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
  clientPortalService,
  ClientAppointmentRequest,
  ClientConfirmedAppointment,
} from '../../client';
import {
  ClientAppointmentHeaderCard,
  ClientAppointmentFilterBar,
  ClientAppointmentCard,
  ClientBookAppointmentModal,
  ClientAppointmentDetailModal,
  ClientAppointmentTab,
  ClientAppointmentStats,
} from '../../components/client/appointment';

export default function ClientAppointmentsScreen() {
  const router = useRouter();
  const { apiUrl } = useAuth();
  const { theme, isDark } = useTheme();
  const { onScroll: onTabBarScroll } = useTabBarScroll();

  const [activeTab, setActiveTab] = useState<ClientAppointmentTab>('REQUESTS');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [requests, setRequests] = useState<ClientAppointmentRequest[]>([]);
  const [scheduled, setScheduled] = useState<ClientConfirmedAppointment[]>([]);

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [endDate, setEndDate] = useState<Date | null>(null);

  const [bookModalOpen, setBookModalOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<
    ClientAppointmentRequest | ClientConfirmedAppointment | null
  >(null);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (selectedItem) {
        setSelectedItem(null);
        return true;
      }
      if (bookModalOpen) {
        setBookModalOpen(false);
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [selectedItem, bookModalOpen]);

  const fetchData = useCallback(async () => {
    if (!apiUrl) return;
    try {
      const [reqRes, schRes] = await Promise.allSettled([
        clientPortalService.getAppointmentRequests(apiUrl),
        clientPortalService.getConfirmedAppointments(apiUrl),
      ]);
      if (reqRes.status === 'fulfilled') setRequests(reqRes.value);
      if (schRes.status === 'fulfilled') setScheduled(schRes.value);
    } catch (e) {
      console.warn('Client appointments fetch error:', e);
    } finally {
      setLoading(false);
    }
  }, [apiUrl]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await fetchData();
    } finally {
      setRefreshing(false);
    }
  }, [fetchData]);

  const stats: ClientAppointmentStats = useMemo(() => {
    const pending = requests.filter(
      (r) => (r.status || '').toUpperCase() === 'PENDING'
    ).length;
    const rejected = requests.filter(
      (r) => (r.status || '').toUpperCase() === 'REJECTED'
    ).length;
    const confirmed = scheduled.filter((s) =>
      ['CONFIRMED', 'SCHEDULED', 'COMPLETED'].includes((s.status || '').toUpperCase())
    ).length;

    return {
      total: requests.length + scheduled.length,
      pending,
      confirmed,
      rejected,
    };
  }, [requests, scheduled]);

  const statusCounts = useMemo(() => {
    const list = activeTab === 'REQUESTS' ? requests : scheduled;
    const counts: Record<string, number> = { ALL: list.length };
    for (const item of list) {
      const st = (item.status || '').toUpperCase();
      counts[st] = (counts[st] || 0) + 1;
    }
    return counts;
  }, [activeTab, requests, scheduled]);

  const handleTabChange = (tab: ClientAppointmentTab) => {
    setActiveTab(tab);
    setStatusFilter('ALL');
  };

  const isFiltered = Boolean(
    searchTerm.trim() || statusFilter !== 'ALL' || startDate || endDate
  );

  const handleReset = () => {
    setSearchTerm('');
    setStatusFilter('ALL');
    setStartDate(null);
    setEndDate(null);
  };

  const filteredList = useMemo(() => {
    const raw: Array<ClientAppointmentRequest | ClientConfirmedAppointment> =
      activeTab === 'REQUESTS' ? requests : scheduled;

    const q = searchTerm.trim().toLowerCase();

    const filtered = raw.filter((item) => {
      if (statusFilter !== 'ALL' && (item.status || '').toUpperCase() !== statusFilter) {
        return false;
      }

      const dateVal =
        activeTab === 'REQUESTS'
          ? (item as ClientAppointmentRequest).preferredStart || item.createdAt
          : (item as ClientConfirmedAppointment).startTime || item.createdAt;
      if (startDate || endDate) {
        const d = new Date(dateVal);
        if (Number.isNaN(d.getTime())) return false;
        if (startDate && d < startDate) return false;
        if (endDate && d > endDate) return false;
      }

      if (q) {
        const staff =
          activeTab === 'REQUESTS'
            ? (item as ClientAppointmentRequest).preferredEmployee
            : (item as ClientConfirmedAppointment).employee;
        const staffName = staff
          ? `${staff.firstName} ${staff.lastName}`.toLowerCase()
          : '';
        const idStr = (
          (item as any).requestNo ||
          (item as any).appointmentNo ||
          item.id ||
          ''
        ).toLowerCase();
        return (
          (item.title || '').toLowerCase().includes(q) ||
          (item.description || '').toLowerCase().includes(q) ||
          idStr.includes(q) ||
          staffName.includes(q)
        );
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      const ta = new Date(
        activeTab === 'REQUESTS'
          ? (a as ClientAppointmentRequest).preferredStart || a.createdAt
          : (a as ClientConfirmedAppointment).startTime || a.createdAt
      ).getTime();
      const tb = new Date(
        activeTab === 'REQUESTS'
          ? (b as ClientAppointmentRequest).preferredStart || b.createdAt
          : (b as ClientConfirmedAppointment).startTime || b.createdAt
      ).getTime();
      return sortOrder === 'newest' ? tb - ta : ta - tb;
    });
  }, [
    activeTab,
    requests,
    scheduled,
    searchTerm,
    statusFilter,
    startDate,
    endDate,
    sortOrder,
  ]);

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]} edges={['top']}>
      {/* Top Navbar */}
      <View style={styles.topBar}>
        <TouchableOpacity
          style={[
            styles.backBtn,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
          onPress={() => {
            hapticFeedback.selection();
            if (router.canGoBack()) router.back();
            else router.replace('/client' as any);
          }}
        >
          <Feather name="arrow-left" size={18} color={theme.text} />
        </TouchableOpacity>
        <Text style={[styles.topBarTitle, { color: theme.text }]}>Appointments</Text>
        <View style={{ width: 38 }} />
      </View>

      <FlatList
        data={loading ? [] : filteredList}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <ClientAppointmentCard
            item={item}
            kind={activeTab === 'REQUESTS' ? 'REQUEST' : 'SCHEDULED'}
            onPress={() => setSelectedItem(item)}
          />
        )}
        contentContainerStyle={styles.listContent}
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
        ListHeaderComponent={
          <View>
            <ClientAppointmentHeaderCard
              stats={stats}
              activeTab={activeTab}
              requestsCount={requests.length}
              scheduledCount={scheduled.length}
              onSelectTab={handleTabChange}
              onBookPress={() => setBookModalOpen(true)}
            />
            <ClientAppointmentFilterBar
              activeTab={activeTab}
              searchTerm={searchTerm}
              onSearchChange={setSearchTerm}
              selectedStatus={statusFilter}
              onSelectStatus={setStatusFilter}
              sortOrder={sortOrder}
              onToggleSort={() =>
                setSortOrder((prev) => (prev === 'newest' ? 'oldest' : 'newest'))
              }
              startDate={startDate}
              endDate={endDate}
              onChangeDateRange={(s, e) => {
                setStartDate(s);
                setEndDate(e);
              }}
              onReset={handleReset}
              isFiltered={isFiltered}
              statusCounts={statusCounts}
            />
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <SkeletonLoader type="list" count={4} />
          ) : (
            <View
              style={[
                styles.emptyCard,
                {
                  backgroundColor: isDark ? '#141414' : '#ffffff',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <View
                style={[
                  styles.emptyIconCircle,
                  { backgroundColor: isDark ? '#1e293b' : '#f1f5f9' },
                ]}
              >
                <Feather
                  name="clock"
                  size={24}
                  color={isDark ? '#94a3b8' : '#64748b'}
                />
              </View>
              <Text style={[styles.emptyTitle, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                No appointments found.
              </Text>
              {isFiltered ? (
                <TouchableOpacity
                  style={[
                    styles.clearBtn,
                    {
                      backgroundColor: isDark ? primaryAlpha(0.16) : Brand.orangeBg,
                      borderColor: Brand.orange,
                    },
                  ]}
                  onPress={handleReset}
                >
                  <Text style={[styles.clearBtnText, { color: Brand.orange }]}>
                    Reset Filters
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>
          )
        }
      />

      <ClientBookAppointmentModal
        visible={bookModalOpen}
        apiUrl={apiUrl}
        onClose={() => setBookModalOpen(false)}
        onSuccess={fetchData}
      />

      <ClientAppointmentDetailModal
        item={selectedItem}
        kind={activeTab === 'REQUESTS' ? 'REQUEST' : 'SCHEDULED'}
        apiUrl={apiUrl}
        onClose={() => setSelectedItem(null)}
        onCancelled={fetchData}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 10,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarTitle: { fontSize: 16, fontWeight: '800' },
  listContent: { paddingHorizontal: 16, paddingBottom: 110 },
  emptyCard: {
    borderRadius: 18,
    borderWidth: 1,
    paddingVertical: 44,
    paddingHorizontal: 24,
    alignItems: 'center',
    gap: 8,
  },
  emptyIconCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: { fontSize: 15, fontWeight: '700' },
  clearBtn: {
    marginTop: 6,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  clearBtnText: { fontSize: 12.5, fontWeight: '700' },
});
