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
import { useRouter, useFocusEffect } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import { useTabBarScroll } from '../../context/TabBarScrollContext';
import { Brand, primaryAlpha } from '../../constants/theme';
import { SkeletonLoader } from '../../components/common';
import { connectSocket } from '../../utils/socketClient';
import { hapticFeedback } from '../../utils/haptics';
import { clientPortalService, ClientGrievance } from '../../client';
import {
  ClientSupportHeaderCard,
  ClientSupportFilterBar,
  ClientSupportCard,
  ClientCreateTicketModal,
  ClientSupportDetailModal,
} from '../../components/client/support';

export default function ClientSupportScreen() {
  const router = useRouter();
  const { apiUrl, token } = useAuth();
  const { theme, isDark } = useTheme();
  const { onScroll: onTabBarScroll } = useTabBarScroll();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [tickets, setTickets] = useState<ClientGrievance[]>([]);

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [endDate, setEndDate] = useState<Date | null>(null);

  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<ClientGrievance | null>(null);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (selectedTicket) {
        setSelectedTicket(null);
        return true;
      }
      if (createModalOpen) {
        setCreateModalOpen(false);
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [selectedTicket, createModalOpen]);

  const fetchTickets = useCallback(async () => {
    if (!apiUrl) return;
    try {
      const data = await clientPortalService.getGrievances(apiUrl, token);
      setTickets(data);
    } catch (e) {
      console.warn('Client support tickets fetch error:', e);
    } finally {
      setLoading(false);
    }
  }, [apiUrl, token]);

  useFocusEffect(
    useCallback(() => {
      fetchTickets();
    }, [fetchTickets])
  );

  useEffect(() => {
    if (!token || !apiUrl) return;
    const socket = connectSocket(token, apiUrl);
    const onRealtime = () => fetchTickets();
    socket.on('new_notification', onRealtime);
    return () => {
      socket.off('new_notification', onRealtime);
    };
  }, [token, apiUrl, fetchTickets]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await fetchTickets();
    } finally {
      setRefreshing(false);
    }
  }, [fetchTickets]);

  const stats = useMemo(() => {
    const total = tickets.length;
    const open = tickets.filter((t) => (t.status || '').toUpperCase() === 'OPEN').length;
    const active = tickets.filter(
      (t) => (t.status || '').toUpperCase() === 'IN_PROGRESS'
    ).length;
    const resolved = tickets.filter((t) =>
      ['RESOLVED', 'CLOSED'].includes((t.status || '').toUpperCase())
    ).length;
    return { total, open, active, resolved };
  }, [tickets]);

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { ALL: tickets.length };
    for (const t of tickets) {
      const st = (t.status || '').toUpperCase();
      counts[st] = (counts[st] || 0) + 1;
    }
    return counts;
  }, [tickets]);

  const filteredTickets = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return tickets.filter((t) => {
      if (statusFilter !== 'ALL' && (t.status || '').toUpperCase() !== statusFilter) {
        return false;
      }
      if (startDate || endDate) {
        const d = new Date(t.createdAt);
        if (Number.isNaN(d.getTime())) return false;
        if (startDate && d < startDate) return false;
        if (endDate && d > endDate) return false;
      }
      if (q) {
        return (
          (t.referenceId || t.id || '').toLowerCase().includes(q) ||
          (t.title || '').toLowerCase().includes(q) ||
          (t.cleanDescription || t.description || '').toLowerCase().includes(q) ||
          (t.category || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [tickets, statusFilter, startDate, endDate, searchTerm]);

  const isFiltered = Boolean(
    searchTerm.trim() || statusFilter !== 'ALL' || startDate || endDate
  );

  const handleReset = () => {
    setSearchTerm('');
    setStatusFilter('ALL');
    setStartDate(null);
    setEndDate(null);
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]} edges={['top']}>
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
        <Text style={[styles.topBarTitle, { color: theme.text }]}>Support Tickets</Text>
        <View style={{ width: 38 }} />
      </View>

      <FlatList
        data={loading ? [] : filteredTickets}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <ClientSupportCard
            ticket={item}
            onPress={() => setSelectedTicket(item)}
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
            <ClientSupportHeaderCard
              total={stats.total}
              open={stats.open}
              active={stats.active}
              resolved={stats.resolved}
              onNewTicket={() => setCreateModalOpen(true)}
            />
            <ClientSupportFilterBar
              searchTerm={searchTerm}
              onSearchChange={setSearchTerm}
              selectedStatus={statusFilter}
              onSelectStatus={setStatusFilter}
              statusCounts={statusCounts}
              startDate={startDate}
              endDate={endDate}
              onChangeDateRange={(s, e) => {
                setStartDate(s);
                setEndDate(e);
              }}
              onReset={handleReset}
              isFiltered={isFiltered}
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
                  name="inbox"
                  size={24}
                  color={isDark ? '#94a3b8' : '#64748b'}
                />
              </View>
              <Text style={[styles.emptyTitle, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                No Support Tickets Found
              </Text>
              <Text style={[styles.emptySub, { color: isDark ? '#94a3b8' : '#64748b' }]}>
                You haven&apos;t opened any support tickets yet, or no tickets match your current search criteria.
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
              ) : (
                <TouchableOpacity
                  style={styles.emptyActionBtn}
                  onPress={() => {
                    hapticFeedback.selection();
                    setCreateModalOpen(true);
                  }}
                >
                  <Feather name="plus" size={14} color="#ffffff" />
                  <Text style={styles.emptyActionText}>Open New Ticket</Text>
                </TouchableOpacity>
              )}
            </View>
          )
        }
      />

      <ClientCreateTicketModal
        visible={createModalOpen}
        apiUrl={apiUrl}
        token={token}
        onClose={() => setCreateModalOpen(false)}
        onSuccess={fetchTickets}
      />

      <ClientSupportDetailModal
        ticket={selectedTicket}
        apiUrl={apiUrl}
        token={token}
        onClose={() => setSelectedTicket(null)}
        onUpdated={fetchTickets}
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
  emptyTitle: { fontSize: 16, fontWeight: '800' },
  emptySub: { fontSize: 12.5, textAlign: 'center', lineHeight: 18 },
  clearBtn: {
    marginTop: 6,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  clearBtnText: { fontSize: 12.5, fontWeight: '700' },
  emptyActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Brand.orange,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    marginTop: 6,
  },
  emptyActionText: { color: '#ffffff', fontSize: 13, fontWeight: '800' },
});
