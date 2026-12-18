// Breadcrumb: bas_mobile/src/app/admin/grievances.tsx

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Platform,
  BackHandler,
  Alert,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../constants/theme';
import { SkeletonLoader } from '../../components/common';
import {
  AdminGrievance,
  adminGrievanceService,
  AdminGrievanceHeaderCard,
  AdminGrievanceFilterBar,
  AdminGrievanceCard,
  AdminGrievanceDetailModal,
  AdminGrievanceActionModal,
  AdminCreateGrievanceModal,
  AdminGrievanceFiltersModal,
} from '../../components/admin/grievance';
import { hapticFeedback } from '../../utils/haptics';

export default function AdminGrievancesScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { apiUrl, token } = useAuth();
  const { theme, isDark } = useTheme();

  // Data states
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [grievances, setGrievances] = useState<AdminGrievance[]>([]);

  // Filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [selectedPriorities, setSelectedPriorities] = useState<string[]>([]);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Modal states
  const [selectedGrievance, setSelectedGrievance] = useState<AdminGrievance | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showActionModal, setShowActionModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showFiltersModal, setShowFiltersModal] = useState(false);

  // Load all grievances
  const loadGrievances = useCallback(
    async (isRefresh = false) => {
      if (!apiUrl || !token) return;

      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const list = await adminGrievanceService.fetchAllGrievances(apiUrl, token);
        setGrievances(list);
      } catch (err: any) {
        console.warn('Failed to load admin grievances:', err?.message || err);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [apiUrl, token]
  );

  useEffect(() => {
    loadGrievances(false);
  }, [loadGrievances]);

  // Aggregate stats
  const stats = useMemo(() => {
    return adminGrievanceService.calculateStats(grievances);
  }, [grievances]);

  // Status counts for filter chips
  const statusCounts = useMemo(() => {
    const counts = {
      ALL: grievances.length,
      OPEN: 0,
      IN_PROGRESS: 0,
      RESOLVED: 0,
      CLOSED: 0,
      REJECTED: 0,
    };

    for (const g of grievances) {
      const s = (g.status || '').toUpperCase();
      if (s === 'OPEN') counts.OPEN++;
      else if (s === 'IN_PROGRESS') counts.IN_PROGRESS++;
      else if (s === 'RESOLVED') counts.RESOLVED++;
      else if (s === 'CLOSED') counts.CLOSED++;
      else if (s === 'REJECTED') counts.REJECTED++;
    }

    return counts;
  }, [grievances]);

  // Filtered grievances list
  const filteredGrievances = useMemo(() => {
    return grievances.filter((item) => {
      const q = searchTerm.toLowerCase().trim();

      const employeeFullName = item.employee
        ? `${item.employee.firstName || ''} ${item.employee.lastName || ''}`.toLowerCase()
        : (item.contactName || '').toLowerCase();
      const ticketRef = (item.referenceId || `#TK-${item.id.slice(0, 6)}`).toLowerCase();
      const cat = (item.category || '').toLowerCase();
      const subcat = (item.subcategory || '').toLowerCase();
      const title = (item.title || '').toLowerCase();
      const desc = (item.cleanDescription || item.description || '').toLowerCase();

      const matchesSearch =
        !q ||
        employeeFullName.includes(q) ||
        ticketRef.includes(q) ||
        cat.includes(q) ||
        subcat.includes(q) ||
        title.includes(q) ||
        desc.includes(q);

      const matchesStatus =
        statusFilter === 'ALL' ||
        (item.status || '').toUpperCase() === statusFilter;

      const matchesCategory =
        categoryFilter === 'ALL' ||
        (item.category || '').toUpperCase() === categoryFilter;

      const matchesPriority =
        selectedPriorities.length === 0 ||
        selectedPriorities.includes((item.priority || 'MEDIUM').toUpperCase());

      let matchesDate = true;
      if (startDate || endDate) {
        const dt = item.createdAt ? new Date(item.createdAt) : null;
        if (!dt || isNaN(dt.getTime())) {
          matchesDate = false;
        } else {
          const itemDate = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
          if (startDate && itemDate < startDate) matchesDate = false;
          if (endDate && itemDate > endDate) matchesDate = false;
        }
      }

      return matchesSearch && matchesStatus && matchesCategory && matchesPriority && matchesDate;
    });
  }, [grievances, searchTerm, statusFilter, categoryFilter, selectedPriorities, startDate, endDate]);

  const activeFilterCount =
    (selectedPriorities.length > 0 ? 1 : 0) + (startDate || endDate ? 1 : 0);

  const togglePriority = (priority: string) => {
    setSelectedPriorities((prev) =>
      prev.includes(priority)
        ? prev.filter((p) => p !== priority)
        : [...prev, priority]
    );
  };

  const handleResetFilters = () => {
    setSearchTerm('');
    setStatusFilter('ALL');
    setCategoryFilter('ALL');
    setSelectedPriorities([]);
    setStartDate('');
    setEndDate('');
  };

  const handleBack = useCallback(() => {
    hapticFeedback.selection();
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/admin/settings' as any);
    }
  }, [router]);

  // Android hardware back handler: return to settings page
  useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        handleBack();
        return true;
      };
      const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
      return () => sub.remove();
    }, [handleBack])
  );

  const handleGrievanceUpdated = (updated: AdminGrievance) => {
    setGrievances((prev) =>
      prev.map((g) => (g.id === updated.id ? { ...g, ...updated } : g))
    );
    if (selectedGrievance && selectedGrievance.id === updated.id) {
      setSelectedGrievance((prev) => (prev ? { ...prev, ...updated } : updated));
    }
  };

  const handleOpenDetail = (g: AdminGrievance) => {
    hapticFeedback.selection();
    setSelectedGrievance(g);
    setShowDetailModal(true);
  };

  const handleOpenAction = (g: AdminGrievance) => {
    hapticFeedback.selection();
    setSelectedGrievance(g);
    setShowActionModal(true);
  };

  // Render Empty State matching Referral screen
  const renderEmpty = () => {
    if (loading) {
      return <SkeletonLoader type="list" count={4} />;
    }

    const hasFilters =
      Boolean(searchTerm) ||
      statusFilter !== 'ALL' ||
      categoryFilter !== 'ALL' ||
      selectedPriorities.length > 0 ||
      Boolean(startDate) ||
      Boolean(endDate);

    return (
      <View
        style={[
          styles.emptyBox,
          {
            backgroundColor: isDark ? '#141414' : '#ffffff',
            borderColor: isDark ? '#262626' : '#e2e8f0',
          },
        ]}
      >
        <View
          style={[
            styles.emptyIconCircle,
            {
              backgroundColor: isDark
                ? primaryAlpha(0.12)
                : Brand.orangeBg,
            },
          ]}
        >
          <Feather name="message-square" size={26} color={Brand.orange} />
        </View>

        <Text
          style={[
            styles.emptyTitle,
            { color: isDark ? '#ffffff' : '#0f172a' },
          ]}
        >
          {hasFilters ? 'No Grievances Found' : 'No Grievance Tickets Yet'}
        </Text>

        <Text
          style={[
            styles.emptySubtitle,
            { color: isDark ? '#8c8c8c' : '#64748b' },
          ]}
        >
          {hasFilters
            ? 'No grievances match your current search and filter criteria.'
            : 'All staff submissions are cleared or none have been filed yet.'}
        </Text>

        {hasFilters ? (
          <TouchableOpacity
            style={styles.emptyActionBtn}
            onPress={handleResetFilters}
            activeOpacity={0.8}
          >
            <Feather
              name="rotate-ccw"
              size={13}
              color="#ffffff"
              style={{ marginRight: 6 }}
            />
            <Text style={styles.emptyActionBtnText}>Clear Filters</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={styles.emptyActionBtn}
            onPress={() => setShowCreateModal(true)}
            activeOpacity={0.8}
          >
            <Feather
              name="plus"
              size={14}
              color="#ffffff"
              style={{ marginRight: 6 }}
            />
            <Text style={styles.emptyActionBtnText}>File Grievance</Text>
          </TouchableOpacity>
        )}
      </View>
    );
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

      {/* Screen Header Bar matching Referral Top Navbar */}
      <View
        style={[
          styles.topNavbar,
          {
            backgroundColor: isDark ? '#0a0a0a' : '#ffffff',
            borderBottomColor: isDark ? '#262626' : '#e2e8f0',
          },
        ]}
      >
        <TouchableOpacity
          onPress={handleBack}
          style={styles.backBtn}
          activeOpacity={0.7}
        >
          <Feather
            name="chevron-left"
            size={20}
            color={theme.text}
          />
          <Text style={[styles.backBtnText, { color: theme.textSecondary }]}>
            Back
          </Text>
        </TouchableOpacity>

        <View style={styles.navTitleContainer}>
          <Text
            style={[
              styles.navTitle,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
          >
            Grievances
          </Text>
        </View>

        {/* Clean right spacer to keep title centered */}
        <View style={styles.topRightSpacer} />
      </View>

      {/* Content Body */}
      <View style={styles.body}>
        <FlatList
          data={filteredGrievances}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <AdminGrievanceCard
              grievance={item}
              onPress={() => handleOpenDetail(item)}
              onUpdateStatus={() => handleOpenAction(item)}
              onAssignHandler={() => handleOpenAction(item)}
            />
          )}
          ListHeaderComponent={
            <>
              {/* Executive Header Card */}
              <AdminGrievanceHeaderCard
                stats={stats}
                totalCount={grievances.length}
              />

              {/* Filter Bar */}
              <AdminGrievanceFilterBar
                searchTerm={searchTerm}
                onSearchChange={setSearchTerm}
                selectedStatus={statusFilter}
                onSelectStatus={setStatusFilter}
                statusCounts={statusCounts}
                selectedCategory={categoryFilter}
                onSelectCategory={setCategoryFilter}
                activeFilterCount={activeFilterCount}
                onOpenFilters={() => setShowFiltersModal(true)}
                onResetFilters={handleResetFilters}
                isFiltered={
                  Boolean(searchTerm.trim()) ||
                  statusFilter !== 'ALL' ||
                  categoryFilter !== 'ALL' ||
                  activeFilterCount > 0
                }
              />
            </>
          }
          ListEmptyComponent={renderEmpty}
          ListFooterComponent={<View style={{ height: 90 }} />}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadGrievances(true)}
              colors={[Brand.orange]}
              tintColor={Brand.orange}
            />
          }
        />

        {/* Floating Action Button (FAB) matching Referral Screen */}
        <View style={[styles.floatingActionContainer, { bottom: Math.max(insets.bottom + 14, 22) }]} pointerEvents="box-none">
          <TouchableOpacity
            style={styles.floatingActionBtn}
            activeOpacity={0.88}
            onPress={() => {
              hapticFeedback.selection();
              setShowCreateModal(true);
            }}
          >
            <Feather name="plus" size={17} color="#ffffff" />
            <Text style={styles.floatingActionBtnText}>File Grievance</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Detail Modal */}
      <AdminGrievanceDetailModal
        visible={showDetailModal}
        grievance={selectedGrievance}
        onClose={() => {
          setShowDetailModal(false);
          setSelectedGrievance(null);
        }}
        apiUrl={apiUrl || ''}
        token={token}
        onOpenStatusModal={() => {
          setShowActionModal(true);
        }}
        onGrievanceUpdated={handleGrievanceUpdated}
      />

      {/* Action / Status Modal */}
      <AdminGrievanceActionModal
        visible={showActionModal}
        grievance={selectedGrievance}
        onClose={() => setShowActionModal(false)}
        apiUrl={apiUrl || ''}
        token={token}
        onStatusUpdated={handleGrievanceUpdated}
      />

      {/* Create Grievance Modal */}
      <AdminCreateGrievanceModal
        visible={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        apiUrl={apiUrl || ''}
        token={token}
        onSuccess={() => loadGrievances(true)}
      />

      {/* Advanced Filters Modal (Priority + Date Range) */}
      <AdminGrievanceFiltersModal
        visible={showFiltersModal}
        onClose={() => setShowFiltersModal(false)}
        selectedPriorities={selectedPriorities}
        onTogglePriority={togglePriority}
        onClearPriorities={() => setSelectedPriorities([])}
        startDate={startDate}
        setStartDate={setStartDate}
        endDate={endDate}
        setEndDate={setEndDate}
        onResetAll={() => {
          setSelectedPriorities([]);
          setStartDate('');
          setEndDate('');
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  topNavbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'android' ? 8 : 4,
    paddingBottom: 12,
    borderBottomWidth: 1,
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
  },
  navRightBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topRightSpacer: {
    width: 54,
    height: 32,
  },
  body: {
    flex: 1,
    position: 'relative',
  },
  emptyBox: {
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 18,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
  },
  emptyIconCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 12,
    lineHeight: 17,
    textAlign: 'center',
    marginBottom: 16,
    maxWidth: 260,
  },
  emptyActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Brand.orange,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 12,
  },
  emptyActionBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
  },
  floatingActionContainer: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 24 : 18,
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatingActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Brand.orange,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 24,
    shadowColor: Brand.orange,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 6,
    gap: 8,
  },
  floatingActionBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
});
