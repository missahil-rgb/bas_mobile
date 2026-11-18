// Breadcrumb: bas_mobile/src/app/staff/opportunities.tsx

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Alert,
  BackHandler,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import { Brand } from '../../constants/theme';
import {
  CrmOpportunity,
  CrmStage,
  CrmPipeline,
  CrmLostReason,
  crmOpportunityService,
} from '../../services/crmOpportunityService';
import {
  OpportunityHeaderCard,
  OpportunityFilterBar,
  OpportunityKanbanBoard,
  OpportunityClosedDealsView,
  OpportunityDetailModal,
  OpportunityHistoryModal,
} from '../../components/staff/opportunities';

export default function StaffOpportunitiesScreen() {
  const router = useRouter();
  const { apiUrl, token, user } = useAuth();
  const { isDark } = useTheme();

  // Data State
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [opportunities, setOpportunities] = useState<CrmOpportunity[]>([]);
  const [pipelines, setPipelines] = useState<CrmPipeline[]>([]);
  const [stages, setStages] = useState<CrmStage[]>([]);
  const [lostReasons, setLostReasons] = useState<CrmLostReason[]>([]);

  // Filter & View State (matches CrmOpportunityPageEmp)
  const [viewMode, setViewMode] = useState<'OPEN' | 'CLOSED'>('OPEN');
  const [activePipelineId, setActivePipelineId] = useState<string>('ALL');
  const [pipelineSort, setPipelineSort] = useState<'NEWEST' | 'OLDEST'>('NEWEST');
  const [searchQuery, setSearchQuery] = useState('');
  const [closedPage, setClosedPage] = useState(1);

  // Modals State
  const [selectedOpportunity, setSelectedOpportunity] = useState<CrmOpportunity | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);

  // History / Timeline Modal State
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [historyEvents, setHistoryEvents] = useState<any[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [selectedHistoryOpp, setSelectedHistoryOpp] = useState<CrmOpportunity | null>(null);

  const currentUserEmployeeId = user?.employeeId || user?.id;

  // Fetch Base Data (matches fetchBaseData in CrmOpportunityPageEmp)
  const fetchBaseData = useCallback(
    async (isRefresh = false) => {
      if (!apiUrl || !token) return;

      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const [pipes, stagesList, oppsRes, reasons] = await Promise.all([
          crmOpportunityService.fetchPipelines(apiUrl, token),
          crmOpportunityService.fetchStages(apiUrl, token),
          crmOpportunityService.fetchOpportunities(apiUrl, token, {
            ownerEmployeeId: currentUserEmployeeId,
            limit: 500,
          }),
          crmOpportunityService.fetchLostReasons(apiUrl, token),
        ]);

        let sortedStages = [...stagesList];
        sortedStages.sort(
          (a: any, b: any) =>
            (a.orderIndex || a.order || 0) - (b.orderIndex || b.order || 0)
        );

        setPipelines(pipes);
        setStages(sortedStages);
        setOpportunities(oppsRes.data || []);
        setLostReasons(reasons);
      } catch (err: any) {
        Alert.alert('Error', err.message || 'Failed to load pipeline data');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [apiUrl, token, currentUserEmployeeId]
  );

  useEffect(() => {
    fetchBaseData(false);
  }, [fetchBaseData]);

  // Hardware Back Button Handler for Android
  const handleBack = useCallback(() => {
    router.replace('/staff/settings' as any);
  }, [router]);

  useEffect(() => {
    const onBackPress = () => {
      handleBack();
      return true;
    };
    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, [handleBack]);

  // Sorted Pipelines
  const sortedPipelines = useMemo(() => {
    const sorted = [...pipelines];
    sorted.sort((a: any, b: any) => {
      const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      if (dateA === dateB) {
        return pipelineSort === 'NEWEST'
          ? (b.id || '').localeCompare(a.id || '')
          : (a.id || '').localeCompare(b.id || '');
      }
      return pipelineSort === 'NEWEST' ? dateB - dateA : dateA - dateB;
    });
    return sorted;
  }, [pipelines, pipelineSort]);

  // Filtered Open Deals for Kanban
  const openOpportunities = useMemo(() => {
    let result = opportunities.filter((o) => o.status === 'OPEN');
    if (searchQuery && searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase();
      result = result.filter((opp) => {
        const titleMatch = (opp.title || '').toLowerCase().includes(q);
        const clientMatch =
          (opp.client?.companyName || '').toLowerCase().includes(q) ||
          (opp.client?.firstName || '').toLowerCase().includes(q) ||
          (opp.lead?.companyName || '').toLowerCase().includes(q) ||
          (opp.lead?.name || '').toLowerCase().includes(q) ||
          (opp.account?.name || '').toLowerCase().includes(q);
        const amountMatch = String(opp.amount || '').includes(q);
        return titleMatch || clientMatch || amountMatch;
      });
    }
    return result;
  }, [opportunities, searchQuery]);

  // Filtered Closed Deals for Closed Deals View
  const closedOpportunities = useMemo(() => {
    let result = opportunities.filter((o) => o.status !== 'OPEN');
    if (searchQuery && searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase();
      result = result.filter((opp) => {
        const titleMatch = (opp.title || '').toLowerCase().includes(q);
        const clientMatch =
          (opp.client?.companyName || '').toLowerCase().includes(q) ||
          (opp.client?.firstName || '').toLowerCase().includes(q) ||
          (opp.lead?.companyName || '').toLowerCase().includes(q) ||
          (opp.lead?.name || '').toLowerCase().includes(q) ||
          (opp.account?.name || '').toLowerCase().includes(q);
        const amountMatch = String(opp.amount || '').includes(q);
        return titleMatch || clientMatch || amountMatch;
      });
    }

    result.sort((a, b) => {
      const dateA = a.updatedAt || a.createdAt ? new Date(a.updatedAt || a.createdAt!).getTime() : 0;
      const dateB = b.updatedAt || b.createdAt ? new Date(b.updatedAt || b.createdAt!).getTime() : 0;
      return pipelineSort === 'NEWEST' ? dateB - dateA : dateA - dateB;
    });

    return result;
  }, [opportunities, searchQuery, pipelineSort]);

  // View Details Handler
  const handleOpenDetail = (opp: CrmOpportunity) => {
    setSelectedOpportunity(opp);
    setShowDetailModal(true);
  };

  // View History Handler (matches CrmOpportunityPageEmp handleViewHistory)
  const handleViewHistory = async (opp: CrmOpportunity) => {
    setSelectedHistoryOpp(opp);
    setShowHistoryModal(true);
    setHistoryLoading(true);
    setHistoryEvents([]);
    if (!apiUrl || !token) {
      setHistoryLoading(false);
      return;
    }
    try {
      const events = await crmOpportunityService.fetchTimeline(
        apiUrl,
        token,
        opp.id
      );
      setHistoryEvents(events);
    } catch {
      Alert.alert('Error', 'Failed to load timeline history');
    } finally {
      setHistoryLoading(false);
    }
  };

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor: isDark ? '#000000' : '#f8fafc' },
      ]}
      edges={['top']}
    >
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      {/* Top Navigation Bar - Matches Other Pages of bas_mobile */}
      <View
        style={[
          styles.navBar,
          {
            backgroundColor: isDark ? '#000000' : '#f8fafc',
            borderBottomColor: isDark ? '#1f1f1f' : '#e2e8f0',
          },
        ]}
      >
        <TouchableOpacity
          onPress={handleBack}
          style={styles.backBtn}
          activeOpacity={0.7}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessibilityLabel="Go Back"
        >
          <Feather
            name="chevron-left"
            size={20}
            color={isDark ? '#ffffff' : '#0f172a'}
          />
          <Text
            style={[
              styles.backBtnText,
              { color: isDark ? '#a3a3a3' : '#64748b' },
            ]}
          >
            Back
          </Text>
        </TouchableOpacity>

        <View style={styles.navTitleContainer}>
          <Text
            style={[
              styles.navTitle,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
            numberOfLines={1}
          >
            My Deals Pipeline
          </Text>
        </View>

        <View style={styles.navRightWrap}>
          <TouchableOpacity
            onPress={() => fetchBaseData(true)}
            style={[
              styles.headerRefreshBtn,
              { backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9' },
            ]}
            activeOpacity={0.7}
            disabled={refreshing}
            accessibilityLabel="Refresh Opportunities"
          >
            {refreshing ? (
              <ActivityIndicator size="small" color={Brand.orange} />
            ) : (
              <Feather
                name="refresh-cw"
                size={14}
                color={isDark ? '#ffffff' : '#0f172a'}
              />
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* Main Scroll Content */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => fetchBaseData(true)}
            tintColor="#6366f1"
            colors={['#6366f1']}
          />
        }
      >
        {/* 1. Header Card: "My Deals Pipeline" */}
        <OpportunityHeaderCard activeCount={openOpportunities.length} />

        {/* 2. Controls & Filter Bar (Kanban/Closed Deals, Search, Sort, Pipeline Dropdown) */}
        <OpportunityFilterBar
          viewMode={viewMode}
          onViewModeChange={(mode) => {
            setViewMode(mode);
            setClosedPage(1);
          }}
          searchQuery={searchQuery}
          onSearchChange={(q) => {
            setSearchQuery(q);
            setClosedPage(1);
          }}
          pipelineSort={pipelineSort}
          onTogglePipelineSort={() =>
            setPipelineSort((prev) => (prev === 'NEWEST' ? 'OLDEST' : 'NEWEST'))
          }
          activePipelineId={activePipelineId}
          onSelectPipeline={setActivePipelineId}
          pipelines={sortedPipelines}
        />

        {/* 3. Main Views (Kanban vs Closed Deals) */}
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#6366f1" />
            <Text
              style={[
                styles.loadingText,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
            >
              Loading pipeline deals...
            </Text>
          </View>
        ) : viewMode === 'OPEN' ? (
          <OpportunityKanbanBoard
            pipelines={sortedPipelines}
            stages={stages}
            opportunities={openOpportunities}
            activePipelineId={activePipelineId}
            onViewDetails={handleOpenDetail}
            onViewHistory={handleViewHistory}
          />
        ) : (
          <OpportunityClosedDealsView
            opportunities={closedOpportunities}
            page={closedPage}
            limit={10}
            onPageChange={setClosedPage}
            onViewDetails={handleOpenDetail}
            onViewHistory={handleViewHistory}
          />
        )}
      </ScrollView>

      {/* Detail Drawer Modal (Read-Only for Staff with Transfer & Activity History) */}
      <OpportunityDetailModal
        visible={showDetailModal}
        onClose={() => setShowDetailModal(false)}
        opportunity={selectedOpportunity}
        onViewHistory={(opp) => {
          setShowDetailModal(false);
          handleViewHistory(opp);
        }}
        canEdit={false}
      />

      {/* Transfer & Activity History Modal */}
      <OpportunityHistoryModal
        visible={showHistoryModal}
        onClose={() => setShowHistoryModal(false)}
        opportunity={selectedHistoryOpp}
        events={historyEvents}
        loading={historyLoading}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  navBar: {
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minWidth: 60,
  },
  backBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
  navTitleContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  navTitle: {
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
  },
  navRightWrap: {
    minWidth: 60,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  headerRefreshBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingBottom: 40,
  },
  loadingContainer: {
    paddingVertical: 60,
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 13,
    fontWeight: '500',
  },
});
