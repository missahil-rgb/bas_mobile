  // Breadcrumb: bas_mobile/src/app/staff/activities.tsx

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
import { useRouter, useFocusEffect } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useTabBarScroll } from '../../context/TabBarScrollContext';
import { useTheme } from '../../hooks/useTheme';
import { Brand } from '../../constants/theme';
import { Calendar } from '../../components/common/Calendar';
import { SkeletonLoader } from '../../components/common';
import {
  CrmActivity,
  ActivityTabKey,
  ActivityTabCounts,
  ActivityConfigItem,
  EntityLookupItem,
  EmployeeLiteItem,
  CreateActivityPayload,
  crmActivityService,
} from '../../services/crmActivityService';
import {
  ActivityHeaderCard,
  ActivityFilterBar,
  ActivityCard,
  ActivityDetailModal,
  LogActivityModal,
  CompleteActivityModal,
} from '../../components/staff/activities';

export default function StaffActivitiesScreen() {
  const router = useRouter();
  const { apiUrl, token, user } = useAuth();
  const { isDark } = useTheme();
  const { onScroll: onTabBarScroll } = useTabBarScroll();

  const currentEmployeeId =
    user?.employeeId || (user as any)?.employee?.id || user?.id || '';

  // Data State
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activities, setActivities] = useState<CrmActivity[]>([]);
  const [stats, setStats] = useState<ActivityTabCounts>({
    PENDING: 0,
    COMPLETED: 0,
    ALL: 0,
    OVERDUE: 0,
  });

  // Dropdown Sources
  const [activityTypes, setActivityTypes] = useState<ActivityConfigItem[]>([]);
  const [outcomes, setOutcomes] = useState<ActivityConfigItem[]>([]);
  const [leads, setLeads] = useState<EntityLookupItem[]>([]);
  const [opportunities, setOpportunities] = useState<EntityLookupItem[]>([]);
  const [contacts, setContacts] = useState<EntityLookupItem[]>([]);
  const [employees, setEmployees] = useState<EmployeeLiteItem[]>([]);

  // Filtering & Pagination
  const [activeTab, setActiveTab] = useState<ActivityTabKey>('PENDING');
  const [searchTerm, setSearchTerm] = useState('');
  const [dateRange, setDateRange] = useState<{ start?: string; end?: string }>({});
  const [showDateCalendar, setShowDateCalendar] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);

  // Modals
  const [selectedActivity, setSelectedActivity] = useState<CrmActivity | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showLogModal, setShowLogModal] = useState(false);
  const [completingActivity, setCompletingActivity] = useState<CrmActivity | null>(null);
  const [showCompleteModal, setShowCompleteModal] = useState(false);

  // 1. Fetch metadata (dropdowns & stats)
  const loadMetadata = useCallback(async () => {
    if (!apiUrl || !token) return;
    try {
      const [statsRes, typesRes, outcomesRes, leadsRes, oppsRes, contactsRes, empRes] =
        await Promise.all([
          crmActivityService.fetchTabCounts(apiUrl, token, currentEmployeeId),
          crmActivityService.fetchActivityTypes(apiUrl, token),
          crmActivityService.fetchOutcomes(apiUrl, token),
          crmActivityService.fetchLeads(apiUrl, token),
          crmActivityService.fetchOpportunities(apiUrl, token),
          crmActivityService.fetchContacts(apiUrl, token),
          crmActivityService.fetchEmployees(apiUrl, token),
        ]);

      setStats(statsRes);
      setActivityTypes(typesRes);
      setOutcomes(outcomesRes);
      setLeads(leadsRes);
      setOpportunities(oppsRes);
      setContacts(contactsRes);
      setEmployees(empRes);
    } catch {
      // Graceful fallback
    }
  }, [apiUrl, token, currentEmployeeId]);

  // 2. Fetch activities list
  const loadActivities = useCallback(
    async (isRefresh = false, pageNum = 1) => {
      if (!apiUrl || !token) return;

      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const res = await crmActivityService.fetchActivities(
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
          setActivities(res.data);
        } else {
          setActivities((prev) => [...prev, ...res.data]);
        }

        setPage(pageNum);
        setTotalPages(res.meta.totalPages);
        setTotalRecords(res.meta.total);

        // Compute overdue count from pending activities
        const now = Date.now();
        const overdueCount = res.data.filter(
          (a) => a.status === 'PENDING' && a.dueAt && new Date(a.dueAt).getTime() < now
        ).length;
        setStats((prev) => ({
          ...prev,
          [activeTab]: res.meta.total,
          OVERDUE: overdueCount,
        }));
      } catch (err: any) {
        Alert.alert('Error', err.message || 'Failed to load activities');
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
    loadActivities(false, 1);
  }, [loadActivities]);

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

  // Resolve entity names for all activities
  const enrichedActivities = useMemo(() => {
    return activities.map((item) => {
      let resolvedName = 'CRM Record';
      let resolvedSub: string | undefined;

      const id = item.entityId;
      if (item.entityType === 'LEAD') {
        const found = leads.find((l) => l.id === id);
        if (found) {
          resolvedName = found.label;
          resolvedSub = found.subLabel;
        }
      } else if (item.entityType === 'OPPORTUNITY') {
        const found = opportunities.find((o) => o.id === id);
        if (found) {
          resolvedName = found.label;
          resolvedSub = found.subLabel;
        }
      } else if (item.entityType === 'CONTACT') {
        const found = contacts.find((c) => c.id === id);
        if (found) {
          resolvedName = found.label;
          resolvedSub = found.subLabel;
        }
      }

      return {
        ...item,
        resolvedEntityName: resolvedName,
        resolvedEntitySub: resolvedSub,
      };
    });
  }, [activities, leads, opportunities, contacts]);

  // Filtered Activities based on Search and Date Range
  const filteredActivities = useMemo(() => {
    let result = [...enrichedActivities];

    // Date range filter
    if (dateRange.start) {
      result = result.filter((a) => {
        const dateTarget = a.dueAt || a.createdAt;
        if (!dateTarget) return false;
        const dt = new Date(dateTarget);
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
      result = result.filter((a) => {
        const typeMatch = (a.activityTypeName || '').toLowerCase().includes(q);
        const remarksMatch = (a.remarks || '').toLowerCase().includes(q);
        const entityMatch = (a.resolvedEntityName || '').toLowerCase().includes(q);
        const empMatch = (a.assignedEmployeeName || '').toLowerCase().includes(q);
        const outcomeMatch = (a.outcomeName || '').toLowerCase().includes(q);
        return typeMatch || remarksMatch || entityMatch || empMatch || outcomeMatch;
      });
    }

    return result;
  }, [enrichedActivities, searchTerm, dateRange]);

  // Modal triggers
  const handleOpenDetail = (activity: CrmActivity) => {
    setSelectedActivity(activity);
    setShowDetailModal(true);
  };

  const handleOpenComplete = (activity: CrmActivity) => {
    setCompletingActivity(activity);
    setShowCompleteModal(true);
  };

  const handleCancelActivity = (activity: CrmActivity) => {
    Alert.alert(
      'Cancel Activity',
      `Are you sure you want to cancel this ${activity.activityTypeName || 'activity'}?`,
      [
        { text: 'Keep Active', style: 'cancel' },
        {
          text: 'Cancel Activity',
          style: 'destructive',
          onPress: async () => {
            if (!apiUrl || !token) return;
            try {
              await crmActivityService.cancelActivity(apiUrl, token, activity.id, {
                remarks: 'Cancelled from mobile app',
              });
              Alert.alert('Cancelled', 'Activity marked as cancelled.');
              loadActivities(true, 1);
              loadMetadata();
            } catch (err: any) {
              Alert.alert('Error', err.message || 'Failed to cancel activity');
            }
          },
        },
      ]
    );
  };

  const handleLogSubmit = async (payload: CreateActivityPayload) => {
    if (!apiUrl || !token) return;
    await crmActivityService.createActivity(apiUrl, token, payload);
    Alert.alert(
      'Success',
      payload.status === 'COMPLETED'
        ? 'Activity logged successfully!'
        : 'New task scheduled successfully!'
    );
    loadActivities(true, 1);
    loadMetadata();
  };

  const handleCompleteSubmit = async (data: { outcomeId?: string; remarks?: string }) => {
    if (!apiUrl || !token || !completingActivity) return;
    await crmActivityService.completeActivity(
      apiUrl,
      token,
      completingActivity.id,
      data
    );
    Alert.alert('Completed', 'Activity marked as completed successfully!');
    loadActivities(true, 1);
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
            Activities
          </Text>
        </View>

        <View style={styles.navRightWrap}>
          <TouchableOpacity
            onPress={() => {
              loadActivities(true, 1);
              loadMetadata();
            }}
            style={[
              styles.refreshBtn,
              { backgroundColor: isDark ? '#1e1e1e' : '#f1f5f9' },
            ]}
            activeOpacity={0.7}
            disabled={refreshing}
            accessibilityLabel="Refresh Activities"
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
        data={filteredActivities}
        keyExtractor={(item) => item.id}
        onScroll={onTabBarScroll}
        scrollEventThrottle={16}
        renderItem={({ item }) => (
          <ActivityCard
            activity={item}
            onPress={handleOpenDetail}
            onComplete={handleOpenComplete}
            onCancel={handleCancelActivity}
          />
        )}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              loadActivities(true, 1);
              loadMetadata();
            }}
            tintColor={Brand.orange}
            colors={[Brand.orange]}
          />
        }
        ListHeaderComponent={
          <>
            {/* KPI Header Card */}
            <ActivityHeaderCard
              stats={stats}
            />

            {/* Filter Bar (Search, Date Filter, Tab Pills) */}
            <ActivityFilterBar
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
                  name="activity"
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
                No Activities Found
              </Text>
              <Text
                style={[
                  styles.emptySubtitle,
                  { color: isDark ? '#737373' : '#64748b' },
                ]}
              >
                {searchTerm || dateRange.start
                  ? 'No records match your active search or date filter.'
                  : activeTab === 'PENDING'
                    ? 'You have no pending tasks or upcoming follow-ups.'
                    : activeTab === 'COMPLETED'
                      ? 'No completed interactions logged yet.'
                      : 'No CRM activity records found.'}
              </Text>

              {searchTerm || dateRange.start ? (
                <TouchableOpacity
                  style={[styles.emptyActionBtn, { borderColor: '#6366f1' }]}
                  onPress={() => {
                    setSearchTerm('');
                    setDateRange({});
                  }}
                >
                  <Text style={[styles.emptyActionText, { color: '#6366f1' }]}>
                    Clear Filters
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>
          )
        }
        onEndReached={() => {
          if (!loading && page < totalPages) {
            loadActivities(false, page + 1);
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
      <ActivityDetailModal
        visible={showDetailModal}
        activity={selectedActivity}
        onClose={() => {
          setShowDetailModal(false);
          setSelectedActivity(null);
        }}
        onComplete={(act) => {
          setShowDetailModal(false);
          handleOpenComplete(act);
        }}
        onCancel={(act) => {
          setShowDetailModal(false);
          handleCancelActivity(act);
        }}
      />

      {/* --- Log Activity Modal --- */}
      <LogActivityModal
        visible={showLogModal}
        onClose={() => setShowLogModal(false)}
        onSubmit={handleLogSubmit}
        activityTypes={activityTypes}
        outcomes={outcomes}
        leads={leads}
        opportunities={opportunities}
        contacts={contacts}
        employees={employees}
        currentEmployeeId={currentEmployeeId}
      />

      {/* --- Complete Activity Modal --- */}
      <CompleteActivityModal
        visible={showCompleteModal}
        activity={completingActivity}
        outcomes={outcomes}
        onClose={() => {
          setShowCompleteModal(false);
          setCompletingActivity(null);
        }}
        onSubmit={handleCompleteSubmit}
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
              title="Filter by Activity Date"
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

