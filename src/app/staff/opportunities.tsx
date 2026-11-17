// Breadcrumb: bas_mobile/src/app/staff/opportunities.tsx

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  FlatList,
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
  OpportunityStatsSummary,
  crmOpportunityService,
} from '../../services/crmOpportunityService';
import {
  OpportunityHeaderCard,
  OpportunityFilterBar,
  OpportunityCard,
  OpportunityDetailModal,
  EditOpportunityModal,
  CloseOpportunityModal,
  ChangeStageModal,
  ConvertToClientModal,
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
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);

  // Filters State
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('ALL');

  // Modals State
  const [selectedOpportunity, setSelectedOpportunity] = useState<CrmOpportunity | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showCloseModal, setShowCloseModal] = useState(false);
  const [closeAction, setCloseAction] = useState<'WON' | 'LOST'>('WON');
  const [showChangeStageModal, setShowChangeStageModal] = useState(false);
  const [showConvertModal, setShowConvertModal] = useState(false);

  const currentUserEmployeeId = user?.employeeId || user?.id;

  // Load config data (pipelines, stages, lost reasons)
  const loadConfigData = useCallback(async () => {
    if (!apiUrl || !token) return;
    try {
      const [pipeList, stageList, reasonList] = await Promise.all([
        crmOpportunityService.fetchPipelines(apiUrl, token),
        crmOpportunityService.fetchStages(apiUrl, token),
        crmOpportunityService.fetchLostReasons(apiUrl, token),
      ]);
      setPipelines(pipeList);
      setStages(stageList);
      setLostReasons(reasonList);
    } catch {
      // Handled with fallbacks in service layer
    }
  }, [apiUrl, token]);

  // Load opportunities from backend
  const loadOpportunities = useCallback(
    async (isRefresh = false, pageNum = 1) => {
      if (!apiUrl || !token) return;

      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const res = await crmOpportunityService.fetchOpportunities(apiUrl, token, {
          search: searchTerm.trim() || undefined,
          status: selectedStatus,
          ownerEmployeeId: currentUserEmployeeId,
          page: pageNum,
          limit: 25,
        });

        if (pageNum === 1) {
          setOpportunities(res.data);
        } else {
          setOpportunities((prev) => [...prev, ...res.data]);
        }

        setPage(pageNum);
        setTotalPages(res.meta.totalPages);
        setTotalRecords(res.meta.total);
      } catch (err: any) {
        Alert.alert('Error', err.message || 'Failed to load opportunities');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [apiUrl, token, currentUserEmployeeId, searchTerm, selectedStatus]
  );

  // Initial Data Fetch
  useEffect(() => {
    loadConfigData();
  }, [loadConfigData]);

  useEffect(() => {
    loadOpportunities(false, 1);
  }, [loadOpportunities]);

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

  // Computed metrics
  const stats: OpportunityStatsSummary = useMemo(() => {
    return crmOpportunityService.calculateStats(opportunities);
  }, [opportunities]);

  // Status Counts for Filter Bar Pills
  const statusCounts = useMemo(() => {
    let openCount = 0;
    let wonCount = 0;
    let lostCount = 0;

    for (const opp of opportunities) {
      if (opp.status === 'WON') wonCount++;
      else if (opp.status === 'LOST') lostCount++;
      else openCount++;
    }

    return {
      ALL: opportunities.length,
      OPEN: openCount,
      WON: wonCount,
      LOST: lostCount,
    };
  }, [opportunities]);

  // Filtered List on Frontend for instant search response
  const filteredOpportunities = useMemo(() => {
    return opportunities.filter((opp) => {
      const q = searchTerm.trim().toLowerCase();
      if (selectedStatus !== 'ALL' && opp.status !== selectedStatus) {
        return false;
      }
      if (!q) return true;

      const titleMatch = (opp.title || '').toLowerCase().includes(q);
      const clientMatch =
        (opp.client?.companyName || '').toLowerCase().includes(q) ||
        (opp.client?.firstName || '').toLowerCase().includes(q) ||
        (opp.lead?.companyName || '').toLowerCase().includes(q) ||
        (opp.lead?.name || '').toLowerCase().includes(q);
      const stageMatch = (opp.stage?.name || '').toLowerCase().includes(q);
      const amountMatch = String(opp.amount || '').includes(q);

      return titleMatch || clientMatch || stageMatch || amountMatch;
    });
  }, [opportunities, searchTerm, selectedStatus]);

  // Handlers for Modals
  const handleOpenEdit = (opp: CrmOpportunity) => {
    setSelectedOpportunity(opp);
    setShowEditModal(true);
  };

  const handleOpenDetail = (opp: CrmOpportunity) => {
    setSelectedOpportunity(opp);
    setShowDetailModal(true);
  };

  const handleOpenCloseModal = (opp: CrmOpportunity, action: 'WON' | 'LOST') => {
    setSelectedOpportunity(opp);
    setCloseAction(action);
    setShowCloseModal(true);
  };

  const handleOpenChangeStage = (opp: CrmOpportunity) => {
    setSelectedOpportunity(opp);
    setShowChangeStageModal(true);
  };

  const handleOpenConvert = (opp: CrmOpportunity) => {
    setSelectedOpportunity(opp);
    setShowConvertModal(true);
  };

  // Submit Handler: Update Deal
  const handleUpdateSubmit = async (payload: Partial<CrmOpportunity>) => {
    if (!apiUrl || !token || !selectedOpportunity?.id) return;
    await crmOpportunityService.updateOpportunity(
      apiUrl,
      token,
      selectedOpportunity.id,
      payload
    );
    loadOpportunities(true, 1);
  };

  // Submit Handler: Close Won / Lost
  const handleCloseSubmit = async (
    id: string,
    payload: { status: 'WON' | 'LOST'; lostReasonId?: string; remarks?: string }
  ) => {
    if (!apiUrl || !token) return;
    await crmOpportunityService.closeOpportunity(apiUrl, token, id, payload);
    loadOpportunities(true, 1);
  };

  // Submit Handler: Change Stage
  const handleChangeStageSubmit = async (
    id: string,
    stageId: string,
    timelineRemark?: string
  ) => {
    if (!apiUrl || !token) return;
    await crmOpportunityService.changeStage(apiUrl, token, id, stageId, undefined, timelineRemark);
    loadOpportunities(true, 1);
  };

  // Submit Handler: Convert to Client
  const handleConvertToClientSubmit = async (id: string, payload: any) => {
    if (!apiUrl || !token) return;
    await crmOpportunityService.convertToClient(apiUrl, token, id, payload);
    Alert.alert('Success', 'Opportunity successfully converted into client account.');
    loadOpportunities(true, 1);
  };

  // Delete Handler
  const handleDeleteOpportunity = async (id: string) => {
    if (!apiUrl || !token) return;
    try {
      await crmOpportunityService.deleteOpportunity(apiUrl, token, id);
      setShowDetailModal(false);
      loadOpportunities(true, 1);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to delete opportunity');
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

      {/* Top Navigation Bar - Matches Leave Page */}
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
          <Feather name="chevron-left" size={20} color={isDark ? '#ffffff' : '#0f172a'} />
          <Text style={[styles.backBtnText, { color: isDark ? '#a3a3a3' : '#64748b' }]}>Back</Text>
        </TouchableOpacity>

        <View style={styles.navTitleContainer}>
          <Text style={[styles.navTitle, { color: isDark ? '#ffffff' : '#0f172a' }]} numberOfLines={1}>
            Opportunities
          </Text>
        </View>

        <View style={styles.navRightWrap}>
          <TouchableOpacity
            onPress={() => loadOpportunities(true, 1)}
            style={[styles.headerRefreshBtn, { backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9' }]}
            activeOpacity={0.7}
            disabled={refreshing}
            accessibilityLabel="Refresh Opportunities"
          >
            {refreshing ? (
              <ActivityIndicator size="small" color={Brand.orange} />
            ) : (
              <Feather name="refresh-cw" size={14} color={isDark ? '#ffffff' : '#0f172a'} />
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* Virtualized Opportunities List */}
      <FlatList
        data={filteredOpportunities}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadOpportunities(true, 1)}
            tintColor="#6366f1"
            colors={['#6366f1']}
          />
        }
        ListHeaderComponent={
          <>
            {/* Header Metrics Card */}
            <OpportunityHeaderCard stats={stats} />

            {/* Filter Bar with Search & Status Pills */}
            <OpportunityFilterBar
              searchTerm={searchTerm}
              onSearchChange={setSearchTerm}
              selectedStatus={selectedStatus}
              onStatusChange={setSelectedStatus}
              statusCounts={statusCounts}
            />
          </>
        }
        renderItem={({ item, index }) => (
          <OpportunityCard
            opportunity={item}
            index={index}
            onPress={() => handleOpenDetail(item)}
            onEdit={() => handleOpenEdit(item)}
            onClose={(action) => handleOpenCloseModal(item, action)}
            onChangeStage={() => handleOpenChangeStage(item)}
            onConvertToClient={() => handleOpenConvert(item)}
          />
        )}
        ListEmptyComponent={
          loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#6366f1" />
              <Text style={[styles.loadingText, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
                Loading opportunities...
              </Text>
            </View>
          ) : (
            <View style={styles.emptyContainer}>
              <View style={[styles.emptyIconCircle, { backgroundColor: isDark ? '#1a1a1a' : '#eef2ff' }]}>
                <Feather name="trending-up" size={28} color="#6366f1" />
              </View>
              <Text style={[styles.emptyTitle, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                No Opportunities Found
              </Text>
              <Text style={[styles.emptySubtitle, { color: isDark ? '#737373' : '#64748b' }]}>
                {searchTerm || selectedStatus !== 'ALL'
                  ? 'No deals match your current search or status filter criteria.'
                  : 'You have zero deals registered in your sales pipeline.'}
              </Text>
            </View>
          )
        }
      />

      {/* 1. Detail Drawer Modal */}
      <OpportunityDetailModal
        visible={showDetailModal}
        onClose={() => setShowDetailModal(false)}
        opportunity={selectedOpportunity}
        onEdit={(opp) => {
          setShowDetailModal(false);
          handleOpenEdit(opp);
        }}
        onCloseOpportunity={(opp, act) => {
          setShowDetailModal(false);
          handleOpenCloseModal(opp, act);
        }}
        onChangeStage={(opp) => {
          setShowDetailModal(false);
          handleOpenChangeStage(opp);
        }}
        onConvertToClient={(opp) => {
          setShowDetailModal(false);
          handleOpenConvert(opp);
        }}
        onDelete={handleDeleteOpportunity}
      />

      {/* 2. Edit Deal Modal */}
      <EditOpportunityModal
        visible={showEditModal}
        onClose={() => setShowEditModal(false)}
        onSubmit={handleUpdateSubmit}
        opportunity={selectedOpportunity}
        stages={stages}
        pipelines={pipelines}
      />

      {/* 3. Close Opportunity (Won / Lost) Modal */}
      <CloseOpportunityModal
        visible={showCloseModal}
        onClose={() => setShowCloseModal(false)}
        onSubmit={handleCloseSubmit}
        opportunity={selectedOpportunity}
        initialAction={closeAction}
        lostReasons={lostReasons}
      />

      {/* 4. Move Pipeline Stage Modal */}
      <ChangeStageModal
        visible={showChangeStageModal}
        onClose={() => setShowChangeStageModal(false)}
        onSubmit={handleChangeStageSubmit}
        opportunity={selectedOpportunity}
        stages={stages}
      />

      {/* 5. Convert to Client Modal */}
      <ConvertToClientModal
        visible={showConvertModal}
        onClose={() => setShowConvertModal(false)}
        onSubmit={handleConvertToClientSubmit}
        opportunity={selectedOpportunity}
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
  listContent: {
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
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 50,
    paddingHorizontal: 30,
  },
  emptyIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 12.5,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 18,
  },
});
