// Breadcrumb: bas_mobile/src/app/staff/proposals.tsx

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
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useTabBarScroll } from '../../context/TabBarScrollContext';
import { useTheme } from '../../hooks/useTheme';
import { Brand } from '../../constants/theme';
import { Calendar } from '../../components/common/Calendar';
import { SkeletonLoader } from '../../components/common';
import {
  CrmProposalRequest,
  ProposalTabKey,
  ProposalTabCounts,
  DropdownItem,
  EmployeeLiteItem,
  CreateProposalPayload,
  ProcessProposalActionPayload,
  crmProposalService,
} from '../../services/crmProposalService';
import {
  ProposalHeaderCard,
  ProposalFilterBar,
  ProposalCard,
  ProposalDetailModal,
  CreateProposalModal,
  ProposalActionModal,
  ProposalActionType,
} from '../../components/staff/proposals';

export default function StaffProposalsScreen() {
  const router = useRouter();
  const { apiUrl, token, user } = useAuth();
  const { isDark } = useTheme();
  const { onScroll: onTabBarScroll } = useTabBarScroll();

  const currentEmployeeId = user?.employeeId || user?.id || '';

  // Data State
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [proposals, setProposals] = useState<CrmProposalRequest[]>([]);
  const [stats, setStats] = useState<ProposalTabCounts>({
    ACTIVE: 0,
    PENDING_REVIEW: 0,
    MY_REQUESTS: 0,
    COMPLETED: 0,
    ALL: 0,
  });

  // Dropdown Sources
  const [leads, setLeads] = useState<DropdownItem[]>([]);
  const [opportunities, setOpportunities] = useState<DropdownItem[]>([]);
  const [employees, setEmployees] = useState<EmployeeLiteItem[]>([]);

  // Filtering & Pagination
  const [activeTab, setActiveTab] = useState<ProposalTabKey>('ACTIVE');
  const [searchTerm, setSearchTerm] = useState('');
  const [dateRange, setDateRange] = useState<{ start?: string; end?: string }>({});
  const [showDateCalendar, setShowDateCalendar] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);

  // Modals
  const [selectedProposal, setSelectedProposal] = useState<CrmProposalRequest | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [actionModal, setActionModal] = useState<{
    visible: boolean;
    proposal: CrmProposalRequest | null;
    actionType: ProposalActionType;
  }>({
    visible: false,
    proposal: null,
    actionType: 'SUBMIT',
  });

  // 1. Fetch metadata (stats, leads, opps, employees)
  const loadMetadata = useCallback(async () => {
    if (!apiUrl || !token) return;
    try {
      const [statsRes, leadsRes, oppsRes, empRes] = await Promise.all([
        crmProposalService.fetchTabCounts(apiUrl, token, currentEmployeeId),
        crmProposalService.fetchLeadsOptions(apiUrl, token),
        crmProposalService.fetchOpportunitiesOptions(apiUrl, token),
        crmProposalService.fetchEmployeesOptions(apiUrl, token),
      ]);
      setStats(statsRes);
      setLeads(leadsRes);
      setOpportunities(oppsRes);
      setEmployees(empRes);
    } catch {
      // Graceful fallback
    }
  }, [apiUrl, token, currentEmployeeId]);

  // 2. Fetch proposals list for active tab
  const loadProposals = useCallback(
    async (isRefresh = false, pageNum = 1) => {
      if (!apiUrl || !token) return;

      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const res = await crmProposalService.fetchProposals(
          apiUrl,
          token,
          activeTab,
          currentEmployeeId,
          {
            page: pageNum,
            limit: 30,
          }
        );

        if (pageNum === 1) {
          setProposals(res.data);
        } else {
          setProposals((prev) => [...prev, ...res.data]);
        }

        setPage(pageNum);
        setTotalPages(res.meta.totalPages);
        setTotalRecords(res.meta.total);
      } catch (err: any) {
        Alert.alert('Error', err.message || 'Failed to load proposals');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [apiUrl, token, activeTab, currentEmployeeId]
  );

  useEffect(() => {
    loadMetadata();
  }, [loadMetadata]);

  useEffect(() => {
    loadProposals(false, 1);
  }, [loadProposals]);

  // Hardware Back Button Handler
  const handleBack = useCallback(() => {
    router.replace('/staff/settings' as any);
  }, [router]);

  useFocusEffect(
    useCallback(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      handleBack();
      return true;
    });
    return () => sub.remove();
  }, [handleBack])
  );

  // Client Filtered Proposals (Search & Date Range)
  const filteredProposals = useMemo(() => {
    let result = [...proposals];

    // Date range filter
    if (dateRange.start) {
      result = result.filter((p) => {
        if (!p.dueAt) return false;
        const dt = new Date(p.dueAt);
        const yyyy = dt.getFullYear();
        const mm = String(dt.getMonth() + 1).padStart(2, '0');
        const dd = String(dt.getDate()).padStart(2, '0');
        const fDate = `${yyyy}-${mm}-${dd}`;

        if (dateRange.end) {
          return fDate >= dateRange.start! && fDate <= dateRange.end!;
        }
        return fDate >= dateRange.start!;
      });
    }

    // Search query filter
    if (searchTerm.trim() !== '') {
      const q = searchTerm.trim().toLowerCase();
      result = result.filter((p) => {
        const subMatch = (p.subject || '').toLowerCase().includes(q);
        const leadMatch = (p.lead?.name || '').toLowerCase().includes(q);
        const oppMatch = (p.opportunity?.title || '').toLowerCase().includes(q);
        const detailsMatch = (p.details || '').toLowerCase().includes(q);
        const noMatch = (p.requestNo || '').toLowerCase().includes(q);
        const empMatch = (p.assignedToEmployeeName || '').toLowerCase().includes(q);
        return subMatch || leadMatch || oppMatch || detailsMatch || noMatch || empMatch;
      });
    }

    return result;
  }, [proposals, searchTerm, dateRange]);

  // --- Modal Triggers ---
  const handleOpenDetail = (proposal: CrmProposalRequest) => {
    setSelectedProposal(proposal);
    setShowDetailModal(true);
  };

  const handleOpenSubmitDraft = (proposal: CrmProposalRequest) => {
    setActionModal({
      visible: true,
      proposal,
      actionType: 'SUBMIT',
    });
  };

  const handleOpenApprove = (proposal: CrmProposalRequest) => {
    setActionModal({
      visible: true,
      proposal,
      actionType: 'APPROVE',
    });
  };

  const handleOpenReject = (proposal: CrmProposalRequest) => {
    setActionModal({
      visible: true,
      proposal,
      actionType: 'REJECT',
    });
  };

  // --- Submissions ---
  const handleCreateSubmit = async (payload: CreateProposalPayload) => {
    if (!apiUrl || !token) return;
    await crmProposalService.createProposal(apiUrl, token, payload);
    Alert.alert('Success', 'Proposal requested successfully!');
    loadProposals(true, 1);
    loadMetadata();
  };

  const handleProcessAction = async (payload: ProcessProposalActionPayload) => {
    if (!apiUrl || !token || !actionModal.proposal) return;
    await crmProposalService.processAction(
      apiUrl,
      token,
      actionModal.proposal.id,
      payload
    );

    const actionText =
      actionModal.actionType === 'SUBMIT'
        ? 'Proposal submitted for requester verification!'
        : actionModal.actionType === 'APPROVE'
          ? 'Proposal approved and marked as completed!'
          : 'Proposal rejected and sent back for rework.';

    Alert.alert('Success', actionText);
    loadProposals(true, 1);
    loadMetadata();
  };

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor: isDark ? '#121212' : '#f8fafc' },
      ]}
      edges={['top', 'left', 'right']}
    >
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      {/* Top Navigation Bar - Matches Leave Page */}
      <View
        style={[
          styles.navbar,
          {
            backgroundColor: isDark ? '#121212' : '#ffffff',
            borderBottomColor: isDark ? '#262626' : '#e2e8f0',
          },
        ]}
      >
        <TouchableOpacity
          onPress={handleBack}
          style={styles.navBackBtn}
          activeOpacity={0.7}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessibilityLabel="Go Back"
        >
          <Feather
            name="chevron-left"
            size={20}
            color={isDark ? '#ffffff' : '#0f172a'}
          />
          <Text style={[styles.backBtnText, { color: isDark ? '#a3a3a3' : '#64748b' }]}>Back</Text>
        </TouchableOpacity>

        <View style={styles.navTitleContainer}>
          <Text
            style={[styles.navTitle, { color: isDark ? '#ffffff' : '#0f172a' }]}
            numberOfLines={1}
          >
            Proposals
          </Text>
        </View>

        <View style={styles.navRightWrap}>
          <TouchableOpacity
            onPress={() => {
              loadProposals(true, 1);
              loadMetadata();
            }}
            style={[
              styles.refreshBtn,
              { backgroundColor: isDark ? '#1e1e1e' : '#f1f5f9' },
            ]}
            activeOpacity={0.7}
            disabled={refreshing}
            accessibilityLabel="Refresh Proposals"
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

      {/* Main FlatList */}
      <FlatList
        data={filteredProposals}
        keyExtractor={(item) => item.id}
        onScroll={onTabBarScroll}
        scrollEventThrottle={16}
        renderItem={({ item }) => (
          <ProposalCard
            proposal={item}
            currentEmployeeId={currentEmployeeId}
            apiUrl={apiUrl || ''}
            token={token || undefined}
            onPress={handleOpenDetail}
            onSubmitDraft={handleOpenSubmitDraft}
            onApprove={handleOpenApprove}
            onReject={handleOpenReject}
          />
        )}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              loadProposals(true, 1);
              loadMetadata();
            }}
            tintColor={Brand.orange}
            colors={[Brand.orange]}
          />
        }
        ListHeaderComponent={
          <>
            {/* KPI Header Card */}
            <ProposalHeaderCard
              stats={stats}
              onRequestProposal={() => setShowCreateModal(true)}
            />

            {/* Filter Bar (Search, Date Filter, Tab Pills) */}
            <ProposalFilterBar
              searchTerm={searchTerm}
              onSearchChange={setSearchTerm}
              activeTab={activeTab}
              onTabChange={(tab) => {
                setActiveTab(tab);
                setPage(1);
              }}
              stats={stats}
              startDate={dateRange.start}
              endDate={dateRange.end}
              onOpenCalendar={() => setShowDateCalendar(true)}
              onClearDateRange={() => setDateRange({})}
            />
          </>
        }
        ListEmptyComponent={
          loading ? (
            <SkeletonLoader type="list" count={4} />
          ) : (
            <View style={styles.emptyContainer}>
              <View
                style={[
                  styles.emptyIconCircle,
                  {
                    backgroundColor: isDark ? '#1e1e1e' : '#f1f5f9',
                    borderColor: isDark ? '#333333' : '#e2e8f0',
                  },
                ]}
              >
                <Feather
                  name="file-text"
                  size={32}
                  color={isDark ? '#525252' : '#94a3b8'}
                />
              </View>
              <Text
                style={[
                  styles.emptyTitle,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                No Proposals Found
              </Text>
              <Text
                style={[
                  styles.emptySubtitle,
                  { color: isDark ? '#737373' : '#64748b' },
                ]}
              >
                {searchTerm || dateRange.start
                  ? 'No records match your active search or date filter.'
                  : activeTab === 'ACTIVE'
                    ? 'You have no active or rework proposals assigned.'
                    : activeTab === 'PENDING_REVIEW'
                      ? 'No proposals currently waiting for your review.'
                      : activeTab === 'MY_REQUESTS'
                        ? 'You have not requested any proposals yet.'
                        : 'No proposals recorded under this filter.'}
              </Text>

              {searchTerm || dateRange.start ? (
                <TouchableOpacity
                  style={[styles.emptyActionBtn, { borderColor: '#8b5cf6' }]}
                  onPress={() => {
                    setSearchTerm('');
                    setDateRange({});
                  }}
                >
                  <Text style={[styles.emptyActionText, { color: '#8b5cf6' }]}>
                    Clear Filters
                  </Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  style={[
                    styles.emptyActionBtn,
                    { backgroundColor: Brand.orange, borderWidth: 0 },
                  ]}
                  onPress={() => setShowCreateModal(true)}
                >
                  <Feather name="plus" size={14} color="#ffffff" style={{ marginRight: 6 }} />
                  <Text style={[styles.emptyActionText, { color: '#ffffff' }]}>
                    Request Proposal
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          )
        }
        onEndReached={() => {
          if (!loading && page < totalPages) {
            loadProposals(false, page + 1);
          }
        }}
        onEndReachedThreshold={0.4}
        ListFooterComponent={
          loading && page > 1 ? (
            <View style={{ paddingVertical: 20 }}>
              <ActivityIndicator size="small" color={Brand.orange} />
            </View>
          ) : (
            <View style={{ height: 40 }} />
          )
        }
      />

      {/* --- Detail Modal --- */}
      <ProposalDetailModal
        visible={showDetailModal}
        proposal={selectedProposal}
        currentEmployeeId={currentEmployeeId}
        apiUrl={apiUrl || ''}
        token={token || undefined}
        onClose={() => {
          setShowDetailModal(false);
          setSelectedProposal(null);
        }}
        onSubmitDraft={handleOpenSubmitDraft}
        onApprove={handleOpenApprove}
        onReject={handleOpenReject}
      />

      {/* --- Create Proposal Modal --- */}
      <CreateProposalModal
        visible={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSubmit={handleCreateSubmit}
        leads={leads}
        opportunities={opportunities}
        employees={employees}
      />

      {/* --- Peer-to-Peer Action Modal --- */}
      <ProposalActionModal
        visible={actionModal.visible}
        proposal={actionModal.proposal}
        actionType={actionModal.actionType}
        onClose={() =>
          setActionModal({ visible: false, proposal: null, actionType: 'SUBMIT' })
        }
        onSubmit={handleProcessAction}
      />

      {/* --- Date Filter Calendar Modal --- */}
      {showDateCalendar && (
        <View style={styles.calendarModalOverlay}>
          <TouchableOpacity
            style={styles.calendarDismissArea}
            activeOpacity={1}
            onPress={() => setShowDateCalendar(false)}
          />
          <View
            style={[
              styles.calendarCard,
              {
                backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
              },
            ]}
          >
            <Calendar
              selectedDate={dateRange.start || new Date().toISOString().split('T')[0]}
              onSelectDate={(dt) => {
                setDateRange({ start: dt });
                setShowDateCalendar(false);
              }}
              onClose={() => setShowDateCalendar(false)}
              title="Filter by Target Due Date"
            />
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  navbar: {
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  navBackBtn: {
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
  refreshBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContent: {
    paddingBottom: 110,
  },
  centerLoading: {
    paddingTop: 80,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 13,
    fontWeight: '500',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingTop: 60,
  },
  emptyIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 12.5,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 20,
  },
  emptyActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
  },
  emptyActionText: {
    fontSize: 12.5,
    fontWeight: '700',
  },

  /* Calendar Overlay */
  calendarModalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
    zIndex: 999,
  },
  calendarDismissArea: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  calendarCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 20,
    borderWidth: 1,
    padding: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 8,
  },
});

