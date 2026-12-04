// Breadcrumb: bas_mobile/src/pages/staff/ChallanPage.tsx

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  TouchableOpacity,
  BackHandler,
  Alert,
  Platform,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useRouter, useFocusEffect } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import { Brand } from '../../constants/theme';
import {
  TaxChallan,
  ChallanStats,
  ClientOption,
  challanService,
  ChallanHeader,
  ChallanFilterBar,
  ChallanList,
  ChallanDetailsModal,
  ChallanFormModal,
} from '../../components/staff/challan';

export default function ChallanPage() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { token, apiUrl, user, hasCapability } = useAuth();
  const { theme, isDark } = useTheme();

  // Hardware back button handler
  useFocusEffect(
    useCallback(() => {
    const onBackPress = () => {
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace('/staff/settings' as any);
      }
      return true;
    };
    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, [router])
  );

  // Capabilities & Permissions
  const canList =
    hasCapability('list_challans') || hasCapability('list_own_challans');
  const canCreate = hasCapability('create_challan');
  const canEdit = hasCapability('edit_challan');
  const canDelete = hasCapability('delete_challan');

  // Main Data States
  const [challans, setChallans] = useState<TaxChallan[]>([]);
  const [stats, setStats] = useState<ChallanStats>({
    totalReceived: 0,
    totalPaid: 0,
    totalBalance: 0,
    count: 0,
  });
  const [clients, setClients] = useState<ClientOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // Filters State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState('');
  const [selectedMonth, setSelectedMonth] = useState('');
  const [selectedYear, setSelectedYear] = useState<string | number>('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Modals
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingChallan, setEditingChallan] = useState<TaxChallan | null>(null);
  const [viewingChallan, setViewingChallan] = useState<TaxChallan | null>(null);

  // Check if any filter is active
  const isFiltered = useMemo(() => {
    return (
      searchQuery.trim().length > 0 ||
      selectedType !== '' ||
      selectedMonth !== '' ||
      selectedYear !== '' ||
      (startDate !== '' && endDate !== '')
    );
  }, [searchQuery, selectedType, selectedMonth, selectedYear, startDate, endDate]);

  // Calculate quick type counts from list or stats
  const typeCounts = useMemo(() => {
    const counts: Record<string, number> = { all: totalCount || challans.length };
    challans.forEach((c) => {
      if (c.challanType) {
        counts[c.challanType] = (counts[c.challanType] || 0) + 1;
      }
    });
    return counts;
  }, [challans, totalCount]);

  // Fetch Clients
  const fetchClients = useCallback(async () => {
    if (!token || (!canCreate && !canEdit)) return;
    try {
      const data = await challanService.fetchClients(apiUrl, token);
      setClients(data);
    } catch (err) {
      console.warn('Failed to load clients for challan:', err);
    }
  }, [apiUrl, token, canCreate, canEdit]);

  // Fetch Challans
  const fetchChallansData = useCallback(
    async (force: boolean = false) => {
      if (!token || !canList) return;
      try {
        const res = await challanService.getAll(
          apiUrl,
          token,
          {
            search: searchQuery.trim() || undefined,
            challanType: selectedType || undefined,
            month: selectedMonth || undefined,
            year: selectedYear !== '' ? selectedYear : undefined,
            startDate: startDate || undefined,
            endDate: endDate || undefined,
            page,
            limit: 20,
          },
          force
        );

        setChallans(res.data);
        setTotalPages(res.totalPages);
        setTotalCount(res.total);
        if (res.stats) {
          setStats(res.stats);
        }
      } catch (err: any) {
        console.warn('Fetch challans error:', err.message || err);
      }
    },
    [
      apiUrl,
      token,
      canList,
      searchQuery,
      selectedType,
      selectedMonth,
      selectedYear,
      startDate,
      endDate,
      page,
    ]
  );

  // Initial load
  useEffect(() => {
    let isMounted = true;
    (async () => {
      setLoading(true);
      await Promise.all([fetchChallansData(false), fetchClients()]);
      if (isMounted) setLoading(false);
    })();
    return () => {
      isMounted = false;
    };
  }, [fetchChallansData, fetchClients]);

  // Pull to refresh
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    challanService.invalidateCache();
    await Promise.all([fetchChallansData(true), fetchClients()]);
    setRefreshing(false);
  }, [fetchChallansData, fetchClients]);

  // Reset Filters
  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedType('');
    setSelectedMonth('');
    setSelectedYear('');
    setStartDate('');
    setEndDate('');
    setPage(1);
  };

  // Handlers for Modals
  const handleCreate = () => {
    if (!canCreate) {
      Alert.alert('Permission Denied', 'You do not have permission to create challans.');
      return;
    }
    setEditingChallan(null);
    setIsFormOpen(true);
  };

  const handleEdit = (item: TaxChallan) => {
    if (!canEdit) {
      Alert.alert('Permission Denied', 'You do not have permission to edit challans.');
      return;
    }
    setEditingChallan(item);
    setIsFormOpen(true);
  };

  const handleView = (item: TaxChallan) => {
    setViewingChallan(item);
  };

  const handleDelete = (item: TaxChallan) => {
    if (!canDelete) {
      Alert.alert('Permission Denied', 'You do not have permission to delete challans.');
      return;
    }

    Alert.alert(
      'Delete Challan Entry',
      `Are you sure you want to delete the challan record for "${item.firmName}"? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            if (!token) return;
            try {
              setLoading(true);
              await challanService.delete(apiUrl, token, item.id);
              Alert.alert('Success', 'Challan record deleted successfully.');
              await fetchChallansData(true);
            } catch (err: any) {
              Alert.alert('Error', err.message || 'Failed to delete challan.');
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  const handleFormSubmit = async (data: any) => {
    if (!token) return;
    if (editingChallan) {
      await challanService.update(apiUrl, token, editingChallan.id, data);
      Alert.alert('Success', 'Challan updated successfully.');
    } else {
      await challanService.create(apiUrl, token, {
        ...data,
        challanById: user?.userId || user?.id,
      });
      Alert.alert('Success', 'Challan created successfully.');
    }
    setIsFormOpen(false);
    setEditingChallan(null);
    await fetchChallansData(true);
  };

  // Access Denied Screen
  if (!canList) {
    return (
      <SafeAreaView
        style={[
          styles.safeArea,
          { backgroundColor: isDark ? '#0d0d0d' : '#f8fafc' },
        ]}
        edges={['top']}
      >
        <View style={styles.navBar}>
          <View style={styles.navSideWrap}>
            <TouchableOpacity
              style={styles.backBtn}
              activeOpacity={0.7}
              onPress={() => {
                if (router.canGoBack()) {
                  router.back();
                } else {
                  router.replace('/staff/settings' as any);
                }
              }}
            >
              <Feather name="chevron-left" size={20} color={theme.text} />
              <Text style={[styles.backBtnText, { color: theme.textSecondary }]}>Back</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.navTitleContainer}>
            <Text style={[styles.navTitle, { color: theme.text }]}>Tax Challans</Text>
          </View>
          <View style={styles.navSideWrap} />
        </View>

        <View style={styles.accessDeniedBox}>
          <View style={styles.lockIconCircle}>
            <Feather name="lock" size={32} color="#ef4444" />
          </View>
          <Text style={[styles.accessDeniedTitle, { color: theme.text }]}>
            Access Denied
          </Text>
          <Text style={[styles.accessDeniedDesc, { color: theme.textMuted }]}>
            You do not have permission to view Tax Challans. Please contact your
            administrator for access.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor: isDark ? '#0d0d0d' : '#f8fafc' },
      ]}
      edges={['top']}
    >
      <View style={styles.mainWrapper}>
        {/* Top App Header with Back navigation */}
        <View
          style={[
            styles.navBar,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderBottomColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
        >
          <View style={styles.navSideWrap}>
            <TouchableOpacity
              style={styles.backBtn}
              onPress={() => {
                if (router.canGoBack()) {
                  router.back();
                } else {
                  router.replace('/staff/settings' as any);
                }
              }}
              activeOpacity={0.7}
            >
              <Feather name="chevron-left" size={20} color={theme.text} />
              <Text style={[styles.backBtnText, { color: theme.textSecondary }]}>Back</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.navTitleContainer}>
            <Text style={[styles.navTitle, { color: theme.text }]}>
              Tax Challans
            </Text>
          </View>

          <View style={[styles.navSideWrap, { alignItems: 'flex-end' }]}>
            <TouchableOpacity
              style={[
                styles.navRightBtn,
                { backgroundColor: isDark ? '#222222' : '#f1f5f9' },
              ]}
              onPress={onRefresh}
              activeOpacity={0.7}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Feather
                name="refresh-cw"
                size={15}
                color={refreshing ? Brand.orange : theme.textSecondary}
              />
            </TouchableOpacity>
          </View>
        </View>

        {/* Main Scrollable View */}
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={['#10b981', Brand.orange]}
              tintColor="#10b981"
            />
          }
        >
          {/* 1. Hero Card with Stats */}
          <ChallanHeader
            stats={stats}
            isLoading={loading}
          />

          {/* 2. Filter Bar with Single Line Pills & Search */}
          <ChallanFilterBar
            searchQuery={searchQuery}
            onSearchChange={(q) => {
              setSearchQuery(q);
              setPage(1);
            }}
            selectedType={selectedType}
            onTypeChange={(t) => {
              setSelectedType(t);
              setPage(1);
            }}
            selectedMonth={selectedMonth}
            onMonthChange={(m) => {
              setSelectedMonth(m);
              setPage(1);
            }}
            selectedYear={selectedYear}
            onYearChange={(y) => {
              setSelectedYear(y);
              setPage(1);
            }}
            startDate={startDate}
            endDate={endDate}
            onDateRangeChange={(range) => {
              setStartDate(range.startDate);
              setEndDate(range.endDate);
              setPage(1);
            }}
            onReset={handleResetFilters}
            onRefresh={onRefresh}
            loading={loading}
            isFiltered={isFiltered}
            typeCounts={typeCounts}
          />

          {/* 3. Challans List */}
          <ChallanList
            challans={challans}
            isLoading={loading}
            onView={handleView}
            onEdit={handleEdit}
            onDelete={handleDelete}
            canEdit={canEdit}
            canDelete={canDelete}
            page={page}
            totalPages={totalPages}
            onPageChange={setPage}
            totalCount={totalCount}
          />
        </ScrollView>

        {/* Floating Action Button (FAB) for fast one-hand tap */}
        {canCreate && (
          <View style={[styles.fabWrap, { bottom: Math.max(insets.bottom + 14, 22) }]} pointerEvents="box-none">
            <TouchableOpacity
              style={styles.fabBtn}
              activeOpacity={0.88}
              onPress={handleCreate}
            >
              <Feather name="plus" size={17} color="#ffffff" />
              <Text style={styles.fabBtnText}>New Entry</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Details Modal */}
        <ChallanDetailsModal
          visible={!!viewingChallan}
          challan={viewingChallan}
          onClose={() => setViewingChallan(null)}
          onEdit={(item) => {
            setViewingChallan(null);
            handleEdit(item);
          }}
          onDelete={(item) => {
            setViewingChallan(null);
            handleDelete(item);
          }}
          canEdit={canEdit}
          canDelete={canDelete}
        />

        {/* Form Modal (Create / Edit) */}
        <ChallanFormModal
          visible={isFormOpen}
          onClose={() => {
            setIsFormOpen(false);
            setEditingChallan(null);
          }}
          onSubmit={handleFormSubmit}
          initialData={editingChallan}
          clients={clients}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  mainWrapper: {
    flex: 1,
    position: 'relative',
  },
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'android' ? 8 : 4,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  navSideWrap: {
    width: 60,
    justifyContent: 'center',
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingRight: 8,
  },
  backBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  navTitleContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    marginHorizontal: 8,
  },
  navTitle: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.2,
    textAlign: 'center',
  },
  navSubtitle: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 1,
    textAlign: 'center',
  },
  navRightBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingBottom: 80,
  },
  fabWrap: {
    position: 'absolute',
    bottom: 24,
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fabBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: Brand.orange,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 24,
    shadowColor: Brand.orange,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 6,
  },
  fabBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  accessDeniedBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  lockIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  accessDeniedTitle: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 8,
  },
  accessDeniedDesc: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
    maxWidth: 280,
  },
});
