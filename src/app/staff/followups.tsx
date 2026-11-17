// Breadcrumb: bas_mobile/src/app/staff/followups.tsx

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
import { Calendar } from '../../components/common/Calendar';
import {
  CrmFollowup,
  FollowupStatsSummary,
  TargetOption,
  CrmStageInfo,
  crmFollowupService,
} from '../../services/crmFollowupService';
import {
  FollowupHeaderCard,
  FollowupFilterBar,
  FollowupCard,
  FollowupDetailModal,
  ScheduleFollowupModal,
  CompleteFollowupModal,
  RescheduleFollowupModal,
  FollowupTabKey,
} from '../../components/staff/followups';

export default function StaffFollowupsScreen() {
  const router = useRouter();
  const { apiUrl, token, user } = useAuth();
  const { isDark } = useTheme();

  const currentEmployeeId = user?.employeeId || user?.id || '';

  // Data State
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [followups, setFollowups] = useState<CrmFollowup[]>([]);
  const [stats, setStats] = useState<FollowupStatsSummary>({
    pendingCount: 0,
    overdueCount: 0,
    completedCount: 0,
    allCount: 0,
  });

  // Dropdown / Associated Data
  const [leadsOptions, setLeadsOptions] = useState<TargetOption[]>([]);
  const [opportunitiesOptions, setOpportunitiesOptions] = useState<TargetOption[]>([]);
  const [stages, setStages] = useState<CrmStageInfo[]>([]);

  // Pagination & Filtering
  const [activeTab, setActiveTab] = useState<FollowupTabKey>('PENDING');
  const [searchTerm, setSearchTerm] = useState('');
  const [dateRange, setDateRange] = useState<{ start?: string; end?: string }>({});
  const [showDateCalendar, setShowDateCalendar] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);

  // Modals State
  const [selectedFollowup, setSelectedFollowup] = useState<CrmFollowup | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [showRescheduleModal, setShowRescheduleModal] = useState(false);

  // 1. Fetch metadata (stats, leads, opps, stages)
  const loadMetadata = useCallback(async () => {
    if (!apiUrl || !token) return;
    try {
      const [statsRes, leadsRes, oppsRes, stagesRes] = await Promise.all([
        crmFollowupService.fetchStatsSummary(apiUrl, token, currentEmployeeId),
        crmFollowupService.fetchLeadsOptions(apiUrl, token),
        crmFollowupService.fetchOpportunitiesOptions(apiUrl, token),
        crmFollowupService.fetchStages(apiUrl, token),
      ]);
      setStats(statsRes);
      setLeadsOptions(leadsRes);
      setOpportunitiesOptions(oppsRes);
      setStages(stagesRes);
    } catch {
      // Graceful fallback
    }
  }, [apiUrl, token, currentEmployeeId]);

  // 2. Fetch followups list based on active tab
  const loadFollowups = useCallback(
    async (isRefresh = false, pageNum = 1) => {
      if (!apiUrl || !token) return;

      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const res = await crmFollowupService.fetchFollowups(apiUrl, token, activeTab, {
          assignedEmployeeId: currentEmployeeId || undefined,
          page: pageNum,
          limit: 30,
        });

        if (pageNum === 1) {
          setFollowups(res.data);
        } else {
          setFollowups((prev) => [...prev, ...res.data]);
        }

        setPage(pageNum);
        setTotalPages(res.meta.totalPages);
        setTotalRecords(res.meta.total);
      } catch (err: any) {
        Alert.alert('Error', err.message || 'Failed to load follow-ups');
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
    loadFollowups(false, 1);
  }, [loadFollowups]);

  // Hardware Back Button Handler
  const handleBack = useCallback(() => {
    router.replace('/staff/settings' as any);
  }, [router]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      handleBack();
      return true;
    });
    return () => sub.remove();
  }, [handleBack]);

  // Filter list by client search & date range
  const filteredFollowups = useMemo(() => {
    let result = [...followups];

    // Date range filter
    if (dateRange.start) {
      result = result.filter((f) => {
        const rawDate = f.dueAt || f.createdAt;
        if (!rawDate) return false;
        const dt = new Date(rawDate);
        if (isNaN(dt.getTime())) return false;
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
    if (!searchTerm.trim()) return result;
    const q = searchTerm.trim().toLowerCase();
    return result.filter((f) => {
      const labelMatch = f.contextLabel?.toLowerCase().includes(q);
      const companyMatch = f.lead?.companyName?.toLowerCase().includes(q);
      const remarksMatch = f.remarks?.toLowerCase().includes(q);
      const outcomeMatch = f.outcome?.toLowerCase().includes(q);
      return labelMatch || companyMatch || remarksMatch || outcomeMatch;
    });
  }, [followups, searchTerm, dateRange]);

  // --- Actions Handlers ---
  const handleOpenDetail = (followup: CrmFollowup) => {
    setSelectedFollowup(followup);
    setShowDetailModal(true);
  };

  const handleOpenComplete = (followup: CrmFollowup) => {
    setSelectedFollowup(followup);
    setShowCompleteModal(true);
  };

  const handleOpenReschedule = (followup: CrmFollowup) => {
    setSelectedFollowup(followup);
    setShowRescheduleModal(true);
  };

  const handleCancelFollowup = (followup: CrmFollowup) => {
    Alert.alert(
      'Cancel Follow-up',
      `Are you sure you want to cancel the follow-up for "${followup.contextLabel || 'this record'}"?`,
      [
        { text: 'Keep Active', style: 'cancel' },
        {
          text: 'Cancel Follow-up',
          style: 'destructive',
          onPress: async () => {
            if (!apiUrl || !token) return;
            try {
              await crmFollowupService.cancelFollowup(apiUrl, token, followup.id, {
                remarks: 'Cancelled by employee from mobile app',
              });
              Alert.alert('Cancelled', 'Follow-up has been marked as cancelled.');
              loadFollowups(true, 1);
              loadMetadata();
            } catch (err: any) {
              Alert.alert('Error', err.message || 'Failed to cancel follow-up');
            }
          },
        },
      ]
    );
  };

  // Submit: Schedule New
  const handleScheduleSubmit = async (payload: {
    leadId?: string;
    opportunityId?: string;
    assignedEmployeeId: string;
    dueAt: string;
    remarks?: string;
  }) => {
    if (!apiUrl || !token) return;
    await crmFollowupService.createFollowup(apiUrl, token, payload);
    Alert.alert('Success', 'New follow-up scheduled successfully.');
    loadFollowups(true, 1);
    loadMetadata();
  };

  // Submit: Complete Bridge
  const handleCompleteSubmit = async (
    activityData: {
      communicationMode?: string;
      description: string;
      nextDueAt?: string;
    },
    intent: 'REPEAT' | 'ADVANCE'
  ) => {
    if (!apiUrl || !token || !selectedFollowup) return;
    const modePrefix = activityData.communicationMode ? `[${activityData.communicationMode}] ` : '';
    const finalRemarks = modePrefix + activityData.description;

    await crmFollowupService.completeFollowup(apiUrl, token, selectedFollowup.id, {
      remarks: finalRemarks,
      intent,
      nextDueAt: activityData.nextDueAt,
    });

    Alert.alert(
      'Task Completed',
      `Follow-up concluded & record ${intent === 'REPEAT' ? 'maintained in current phase' : 'advanced to next stage'}!`
    );
    loadFollowups(true, 1);
    loadMetadata();
  };

  // Submit: Reschedule
  const handleRescheduleSubmit = async (
    id: string,
    payload: { dueAt: string; remarks?: string }
  ) => {
    if (!apiUrl || !token) return;
    await crmFollowupService.rescheduleFollowup(apiUrl, token, id, payload);
    Alert.alert('Rescheduled', 'Follow-up due date updated successfully.');
    loadFollowups(true, 1);
    loadMetadata();
  };

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor: isDark ? '#0a0a0a' : '#f8fafc' },
      ]}
      edges={['top', 'left', 'right']}
    >
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      {/* Top Navbar - Matches Leave Page */}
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
            Follow-ups
          </Text>
        </View>

        <View style={styles.navRightWrap}>
          <TouchableOpacity
            onPress={() => {
              loadFollowups(true, 1);
              loadMetadata();
            }}
            style={[
              styles.refreshBtn,
              { backgroundColor: isDark ? '#1e1e1e' : '#f1f5f9' },
            ]}
            activeOpacity={0.7}
            disabled={refreshing}
            accessibilityLabel="Refresh Follow-ups"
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
        data={filteredFollowups}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <FollowupCard
            followup={item}
            onPress={handleOpenDetail}
            onComplete={handleOpenComplete}
            onReschedule={handleOpenReschedule}
            onCancel={handleCancelFollowup}
          />
        )}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              loadFollowups(true, 1);
              loadMetadata();
            }}
            tintColor={Brand.orange}
            colors={[Brand.orange]}
          />
        }
        ListHeaderComponent={
          <>
            {/* Header KPI Card */}
            <FollowupHeaderCard
              stats={stats}
            />

            {/* Filter Bar (Search + Date Calendar + Tab Pills) */}
            <FollowupFilterBar
              searchTerm={searchTerm}
              onSearchChange={setSearchTerm}
              activeTab={activeTab}
              onTabChange={(t) => {
                setActiveTab(t);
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
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={Brand.orange} />
              <Text
                style={[
                  styles.loadingText,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                Loading follow-ups...
              </Text>
            </View>
          ) : (
            <View
              style={[
                styles.emptyContainer,
                {
                  backgroundColor: isDark ? '#141414' : '#ffffff',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <View
                style={[
                  styles.emptyIconBox,
                  { backgroundColor: isDark ? '#1e1e1e' : '#ecfdf5' },
                ]}
              >
                <Feather
                  name="check-circle"
                  size={28}
                  color={isDark ? '#34d399' : '#059669'}
                />
              </View>
              <Text
                style={[
                  styles.emptyTitle,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                {searchTerm || dateRange.start
                  ? 'No matching follow-ups'
                  : activeTab === 'OVERDUE'
                  ? 'No overdue follow-ups!'
                  : activeTab === 'PENDING'
                  ? 'You are all caught up!'
                  : 'No follow-up records found'}
              </Text>
              <Text
                style={[
                  styles.emptySubtitle,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                {searchTerm || dateRange.start
                  ? 'Try changing your search terms or date filter.'
                  : activeTab === 'OVERDUE'
                  ? 'Great job keeping all client communications on track.'
                  : 'All client communications are organized and up to date.'}
              </Text>

              {(searchTerm || dateRange.start) && (
                <TouchableOpacity
                  style={[styles.emptyResetBtn, { borderColor: Brand.orange }]}
                  onPress={() => {
                    setSearchTerm('');
                    setDateRange({});
                  }}
                >
                  <Text style={[styles.emptyResetBtnText, { color: Brand.orange }]}>
                    Clear Filters
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          )
        }
      />

      {/* 1. Follow-up Details Modal */}
      <FollowupDetailModal
        visible={showDetailModal}
        followup={selectedFollowup}
        onClose={() => {
          setShowDetailModal(false);
          setSelectedFollowup(null);
        }}
        onComplete={handleOpenComplete}
        onReschedule={handleOpenReschedule}
        onCancel={handleCancelFollowup}
      />

      {/* 2. Schedule Follow-up Modal */}
      <ScheduleFollowupModal
        visible={showScheduleModal}
        onClose={() => setShowScheduleModal(false)}
        onSubmit={handleScheduleSubmit}
        leads={leadsOptions}
        opportunities={opportunitiesOptions}
        currentEmployeeId={currentEmployeeId}
      />

      {/* 3. Complete Task Bridge Modal */}
      <CompleteFollowupModal
        visible={showCompleteModal}
        followup={selectedFollowup}
        onClose={() => {
          setShowCompleteModal(false);
          setSelectedFollowup(null);
        }}
        onSubmit={handleCompleteSubmit}
        stages={stages}
      />

      {/* 4. Reschedule Follow-up Modal */}
      <RescheduleFollowupModal
        visible={showRescheduleModal}
        followup={selectedFollowup}
        onClose={() => {
          setShowRescheduleModal(false);
          setSelectedFollowup(null);
        }}
        onSubmit={handleRescheduleSubmit}
      />

      {/* 5. Date Filter Calendar Modal */}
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
              title="Filter by Follow-up Due Date"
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
    paddingBottom: 32,
  },
  loadingContainer: {
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  loadingText: {
    fontSize: 12,
    fontWeight: '500',
  },
  emptyContainer: {
    marginHorizontal: 16,
    marginTop: 20,
    padding: 28,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyIconBox: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 4,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 17,
    maxWidth: 260,
    marginBottom: 16,
  },
  emptyResetBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    marginTop: 4,
  },
  emptyResetBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  /* Calendar Overlay */
  calendarModalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    zIndex: 9999,
    elevation: 20,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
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
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 25,
  },
});
