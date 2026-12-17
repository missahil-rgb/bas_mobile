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
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import { useTabBarScroll } from '../../context/TabBarScrollContext';
import { Brand } from '../../constants/theme';
import { SkeletonLoader } from '../../components/common';
import { connectSocket } from '../../utils/socketClient';
import { hapticFeedback } from '../../utils/haptics';
import { clientPortalService, ClientComplaint } from '../../client';
import {
  ClientComplaintHeaderCard,
  ClientComplaintFilterBar,
  ClientComplaintCard,
  ClientCreateComplaintModal,
  ClientComplaintDetailModal,
} from '../../components/client/complaint';

export default function ClientComplaintsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { apiUrl, token } = useAuth();
  const { theme, isDark } = useTheme();
  const { onScroll: onTabBarScroll } = useTabBarScroll();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [complaints, setComplaints] = useState<ClientComplaint[]>([]);

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [selectedComplaint, setSelectedComplaint] = useState<ClientComplaint | null>(null);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (selectedComplaint) {
        setSelectedComplaint(null);
        return true;
      }
      if (createModalOpen) {
        setCreateModalOpen(false);
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [selectedComplaint, createModalOpen]);

  const fetchComplaints = useCallback(async () => {
    if (!apiUrl) return;
    try {
      const data = await clientPortalService.getComplaints(apiUrl, { limit: 50 }, token);
      setComplaints(data);
    } catch (e) {
      console.warn('Client complaints fetch error:', e);
    } finally {
      setLoading(false);
    }
  }, [apiUrl, token]);

  useFocusEffect(
    useCallback(() => {
      fetchComplaints();
    }, [fetchComplaints])
  );

  useEffect(() => {
    if (!token || !apiUrl) return;
    const socket = connectSocket(token, apiUrl);
    const onRealtime = () => fetchComplaints();
    socket.on('new_notification', onRealtime);
    return () => {
      socket.off('new_notification', onRealtime);
    };
  }, [token, apiUrl, fetchComplaints]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await fetchComplaints();
    } finally {
      setRefreshing(false);
    }
  }, [fetchComplaints]);

  const stats = useMemo(() => {
    const total = complaints.length;
    const open = complaints.filter((c) =>
      ['OPEN', 'IN_PROGRESS'].includes((c.status || '').toUpperCase())
    ).length;
    const resolved = complaints.filter((c) =>
      ['RESOLVED', 'CLOSED'].includes((c.status || '').toUpperCase())
    ).length;
    return { total, open, resolved };
  }, [complaints]);

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { ALL: complaints.length };
    for (const c of complaints) {
      const st = (c.status || '').toUpperCase();
      counts[st] = (counts[st] || 0) + 1;
    }
    return counts;
  }, [complaints]);

  const filteredComplaints = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return complaints.filter((c) => {
      const st = (c.status || '').toUpperCase();
      if (statusFilter !== 'ALL' && st !== statusFilter) return false;
      if (q) {
        return (
          (c.ticketNo || '').toLowerCase().includes(q) ||
          (c.description || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [complaints, statusFilter, searchTerm]);

  const isFiltered = Boolean(searchTerm.trim() || statusFilter !== 'ALL');

  const handleReset = () => {
    setSearchTerm('');
    setStatusFilter('ALL');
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
            else router.replace('/client/settings' as any);
          }}
        >
          <Feather name="arrow-left" size={18} color={theme.text} />
        </TouchableOpacity>
        <Text style={[styles.topBarTitle, { color: theme.text }]}>Complaints &amp; Help</Text>
        <View style={{ width: 38 }} />
      </View>

      <FlatList
        data={loading ? [] : filteredComplaints}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <ClientComplaintCard
            complaint={item}
            onPress={() => setSelectedComplaint(item)}
          />
        )}
        contentContainerStyle={styles.listContent}
        onScroll={onTabBarScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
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
            <ClientComplaintHeaderCard
              total={stats.total}
              open={stats.open}
              resolved={stats.resolved}
              activeStatus={statusFilter}
              onSelectStatus={setStatusFilter}
              onNewTicket={() => setCreateModalOpen(true)}
            />
            <ClientComplaintFilterBar
              searchTerm={searchTerm}
              onSearchChange={setSearchTerm}
              selectedStatus={statusFilter}
              onSelectStatus={setStatusFilter}
              statusCounts={statusCounts}
              isFiltered={isFiltered}
              onResetFilters={handleReset}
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
                  name="message-square"
                  size={24}
                  color={isDark ? '#94a3b8' : '#64748b'}
                />
              </View>
              <Text style={[styles.emptyTitle, { color: theme.text }]}>
                No support tickets found
              </Text>
              <Text style={[styles.emptySub, { color: theme.textSecondary }]}>
                Have an issue or inquiry? Click &apos;New Ticket&apos; to request assistance.
              </Text>
              <TouchableOpacity
                style={styles.emptyBtn}
                onPress={() => {
                  hapticFeedback.selection();
                  if (isFiltered) handleReset();
                  else setCreateModalOpen(true);
                }}
              >
                <Text style={styles.emptyBtnText}>
                  {isFiltered ? 'Reset Filters' : 'New Ticket'}
                </Text>
              </TouchableOpacity>
            </View>
          )
        }
      />

      {/* Floating Action Button matching AdminComplaintsScreen */}
      <View
        style={[styles.fabWrap, { bottom: Math.max(insets.bottom + 14, 22) }]}
        pointerEvents="box-none"
      >
        <TouchableOpacity
          style={styles.fab}
          activeOpacity={0.88}
          onPress={() => {
            hapticFeedback.selection();
            setCreateModalOpen(true);
          }}
        >
          <Feather name="plus" size={17} color="#ffffff" />
          <Text style={styles.fabText}>New Ticket</Text>
        </TouchableOpacity>
      </View>

      <ClientCreateComplaintModal
        visible={createModalOpen}
        apiUrl={apiUrl}
        token={token}
        onClose={() => setCreateModalOpen(false)}
        onCreated={fetchComplaints}
      />

      <ClientComplaintDetailModal
        visible={Boolean(selectedComplaint)}
        complaint={selectedComplaint}
        onClose={() => setSelectedComplaint(null)}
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
    paddingVertical: 10,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarTitle: { fontSize: 17, fontWeight: '800' },
  listContent: { paddingBottom: 110 },
  emptyCard: {
    marginHorizontal: 16,
    marginTop: 8,
    borderRadius: 18,
    borderWidth: 1,
    padding: 28,
    alignItems: 'center',
    gap: 10,
  },
  emptyIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: { fontSize: 16, fontWeight: '800' },
  emptySub: { fontSize: 12.5, textAlign: 'center', lineHeight: 18 },
  emptyBtn: {
    marginTop: 4,
    backgroundColor: Brand.orange,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
  },
  emptyBtnText: { color: '#ffffff', fontSize: 13, fontWeight: '800' },
  fabWrap: {
    position: 'absolute',
    right: 16,
  },
  fab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Brand.orange,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 999,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.22,
    shadowRadius: 8,
    elevation: 6,
  },
  fabText: { color: '#ffffff', fontSize: 13, fontWeight: '800' },
});
