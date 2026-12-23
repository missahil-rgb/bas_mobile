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
import { clientPortalService, ClientFmsInstance } from '../../client';
import {
  ClientWorkflowHeaderCard,
  ClientWorkflowFilterBar,
  ClientWorkflowCard,
  ClientWorkflowDetailModal,
  computeWorkflowProgress,
} from '../../components/client/workflow';

export default function ClientWorkflowsScreen() {
  const router = useRouter();
  const { apiUrl, token } = useAuth();
  const { theme, isDark } = useTheme();
  const { onScroll: onTabBarScroll } = useTabBarScroll();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [instances, setInstances] = useState<ClientFmsInstance[]>([]);

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [templateFilter, setTemplateFilter] = useState('ALL');
  const [selectedInstance, setSelectedInstance] = useState<ClientFmsInstance | null>(null);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (selectedInstance) {
        setSelectedInstance(null);
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [selectedInstance]);

  const fetchWorkflows = useCallback(async () => {
    if (!apiUrl) return;
    try {
      const data = await clientPortalService.getWorkflowInstances(apiUrl, undefined, token);
      setInstances(data);
    } catch (e) {
      console.warn('Client workflows fetch error:', e);
    } finally {
      setLoading(false);
    }
  }, [apiUrl, token]);

  useFocusEffect(
    useCallback(() => {
      fetchWorkflows();
    }, [fetchWorkflows])
  );

  useEffect(() => {
    if (!token || !apiUrl) return;
    const socket = connectSocket(token, apiUrl);
    const onRealtime = () => fetchWorkflows();
    socket.on('new_notification', onRealtime);
    return () => {
      socket.off('new_notification', onRealtime);
    };
  }, [token, apiUrl, fetchWorkflows]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await fetchWorkflows();
    } finally {
      setRefreshing(false);
    }
  }, [fetchWorkflows]);

  const stats = useMemo(() => {
    const total = instances.length;
    const inProgress = instances.filter((i) =>
      ['IN_PROGRESS', 'PENDING'].includes((i.status || '').toUpperCase())
    ).length;
    const completed = instances.filter(
      (i) => (i.status || '').toUpperCase() === 'COMPLETED'
    ).length;
    const overallProgress =
      total > 0
        ? Math.round(
            instances.reduce((sum, i) => sum + computeWorkflowProgress(i), 0) / total
          )
        : 0;
    return { overallProgress, total, inProgress, completed };
  }, [instances]);

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { ALL: instances.length };
    for (const i of instances) {
      const st = (i.status || '').toUpperCase();
      counts[st] = (counts[st] || 0) + 1;
    }
    return counts;
  }, [instances]);

  const templateCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const i of instances) {
      const name = i.template?.name;
      if (name) map[name] = (map[name] || 0) + 1;
    }
    return Object.entries(map).map(([name, count]) => ({ name, count }));
  }, [instances]);

  const filteredInstances = useMemo(() => {
    let list = instances;
    if (statusFilter !== 'ALL') {
      list = list.filter((i) => (i.status || '').toUpperCase() === statusFilter);
    }
    if (templateFilter !== 'ALL') {
      list = list.filter((i) => i.template?.name === templateFilter);
    }
    if (searchTerm.trim()) {
      const q = searchTerm.trim().toLowerCase();
      list = list.filter((i) => {
        const headerStr = JSON.stringify(i.headerData || {}).toLowerCase();
        return (
          (i.template?.name || '').toLowerCase().includes(q) ||
          (i.id || '').toLowerCase().includes(q) ||
          headerStr.includes(q)
        );
      });
    }
    const statusRank = (status?: string) => {
      switch ((status || '').toUpperCase()) {
        case 'IN_PROGRESS':
        case 'ACTIVE':
          return 4;
        case 'PENDING':
          return 3;
        case 'COMPLETED':
          return 2;
        case 'ON_HOLD':
          return 1;
        default:
          return 0;
      }
    };

    return [...list].sort((a, b) => {
      const pctDiff = computeWorkflowProgress(b) - computeWorkflowProgress(a);
      if (pctDiff !== 0) return pctDiff;
      const rankDiff = statusRank(b.status) - statusRank(a.status);
      if (rankDiff !== 0) return rankDiff;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [instances, statusFilter, templateFilter, searchTerm]);

  const isFiltered = Boolean(
    searchTerm.trim() || statusFilter !== 'ALL' || templateFilter !== 'ALL'
  );

  const handleReset = () => {
    setSearchTerm('');
    setStatusFilter('ALL');
    setTemplateFilter('ALL');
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
        <Text style={[styles.topBarTitle, { color: theme.text }]}>My Workflows</Text>
        <View style={{ width: 38 }} />
      </View>

      <FlatList
        data={loading ? [] : filteredInstances}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <ClientWorkflowCard
            instance={item}
            onPress={() => setSelectedInstance(item)}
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
            <ClientWorkflowHeaderCard
              overallProgress={stats.overallProgress}
              total={stats.total}
              inProgress={stats.inProgress}
              completed={stats.completed}
            />
            <ClientWorkflowFilterBar
              searchTerm={searchTerm}
              onSearchChange={setSearchTerm}
              selectedStatus={statusFilter}
              onSelectStatus={setStatusFilter}
              selectedTemplate={templateFilter}
              onSelectTemplate={setTemplateFilter}
              templateCounts={templateCounts}
              statusCounts={statusCounts}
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
                  name="git-branch"
                  size={24}
                  color={isDark ? '#94a3b8' : '#64748b'}
                />
              </View>
              <Text style={[styles.emptyTitle, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                No workflows found
              </Text>
              <Text style={[styles.emptySub, { color: isDark ? '#94a3b8' : '#64748b' }]}>
                Try adjusting your search or status filters.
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

      <ClientWorkflowDetailModal
        instance={selectedInstance}
        apiUrl={apiUrl}
        token={token}
        onClose={() => setSelectedInstance(null)}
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
  emptySub: { fontSize: 12.5, textAlign: 'center' },
  clearBtn: {
    marginTop: 6,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  clearBtnText: { fontSize: 12.5, fontWeight: '700' },
});
