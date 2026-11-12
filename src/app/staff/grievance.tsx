// Breadcrumb: bas_mobile/src/app/staff/grievance.tsx

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Platform,
  BackHandler,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import { Brand } from '../../constants/theme';
import {
  Grievance,
  GrievanceStats,
  grievanceService,
} from '../../components/staff/grievance/grievanceService';
import { GrievanceHeaderCard } from '../../components/staff/grievance/GrievanceHeaderCard';
import { GrievanceFilterBar } from '../../components/staff/grievance/GrievanceFilterBar';
import { GrievanceCard } from '../../components/staff/grievance/GrievanceCard';
import { GrievanceDetailModal } from '../../components/staff/grievance/GrievanceDetailModal';
import { CreateGrievanceModal } from '../../components/staff/grievance/CreateGrievanceModal';

export default function GrievanceScreen() {
  const router = useRouter();
  const { apiUrl, token, user } = useAuth();
  const { isDark } = useTheme();

  // Data States
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [grievances, setGrievances] = useState<Grievance[]>([]);

  // Filter States
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Modal States
  const [selectedGrievance, setSelectedGrievance] = useState<Grievance | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Fetch grievances from API
  const loadGrievances = useCallback(
    async (isRefresh = false) => {
      if (!apiUrl || !token) return;

      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const list = await grievanceService.fetchMyGrievances(apiUrl, token);
        setGrievances(list);

        // If detail modal is open, refresh selected grievance in place
        if (selectedGrievance) {
          const updated = list.find((g) => g.id === selectedGrievance.id);
          if (updated) {
            setSelectedGrievance(updated);
          }
        }
      } catch (err: any) {
        console.warn('Failed to load grievances:', err.message);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [apiUrl, token, selectedGrievance]
  );

  useEffect(() => {
    loadGrievances(false);
  }, []);

  // Calculated Stats
  const stats: GrievanceStats = useMemo(() => {
    return grievanceService.calculateStats(grievances);
  }, [grievances]);

  // Status Counts for Filter Chips
  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {
      ALL: grievances.length,
      OPEN: 0,
      IN_PROGRESS: 0,
      RESOLVED: 0,
      CLOSED: 0,
      REJECTED: 0,
    };

    for (const g of grievances) {
      const s = (g.status || '').toUpperCase();
      if (counts[s] !== undefined) {
        counts[s]++;
      }
    }
    return counts;
  }, [grievances]);

  // Filtered List
  const filteredGrievances = useMemo(() => {
    return grievances.filter((item) => {
      const q = searchTerm.toLowerCase().trim();
      const ref = item.referenceId ? item.referenceId.toLowerCase() : '';
      const fallbackRef = `#tk-${String(item.id).slice(-5).toLowerCase()}`;
      const title = (item.title || '').toLowerCase();
      const desc = (item.cleanDescription || item.description || '').toLowerCase();
      const category = (item.category || '').toLowerCase();
      const subcategory = (item.cleanSubcategory || item.subcategory || '').toLowerCase();

      const matchesSearch =
        !q ||
        ref.includes(q) ||
        fallbackRef.includes(q) ||
        title.includes(q) ||
        desc.includes(q) ||
        category.includes(q) ||
        subcategory.includes(q);

      const matchesStatus =
        statusFilter === 'ALL' ||
        (item.status || '').toUpperCase() === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [grievances, searchTerm, statusFilter]);

  const handleResetFilters = () => {
    setSearchTerm('');
    setStatusFilter('ALL');
  };

  const handleBack = useCallback(() => {
    router.replace('/staff/settings' as any);
  }, [router]);

  // Android hardware back button handler: returns to settings page
  useEffect(() => {
    const onBackPress = () => {
      handleBack();
      return true;
    };
    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, [handleBack]);

  // Render Empty State
  const renderEmpty = () => {
    if (loading) {
      return (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Brand.orange} />
          <Text
            style={[
              styles.loadingText,
              { color: isDark ? '#a3a3a3' : '#64748b' },
            ]}
          >
            Loading your grievances...
          </Text>
        </View>
      );
    }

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
                ? 'rgba(239, 68, 68, 0.12)'
                : '#fef2f2',
            },
          ]}
        >
          <Feather name="shield" size={26} color="#ef4444" />
        </View>

        <Text
          style={[
            styles.emptyTitle,
            { color: isDark ? '#ffffff' : '#0f172a' },
          ]}
        >
          {searchTerm || statusFilter !== 'ALL'
            ? 'No Grievances Found'
            : 'No Grievances Filed'}
        </Text>

        <Text
          style={[
            styles.emptySubtitle,
            { color: isDark ? '#8c8c8c' : '#64748b' },
          ]}
        >
          {searchTerm || statusFilter !== 'ALL'
            ? 'No recorded grievance concerns match your search or status filter.'
            : 'You have not submitted any workplace grievances. All concerns are strictly confidential and escalated directly to HR leadership.'}
        </Text>

        {searchTerm || statusFilter !== 'ALL' ? (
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
            <Text style={styles.emptyActionBtnText}>File a Concern</Text>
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

      {/* Screen Header Bar */}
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
          style={[
            styles.navBackBtn,
            { backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9' },
          ]}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Feather
            name="chevron-left"
            size={20}
            color={isDark ? '#ffffff' : '#0f172a'}
          />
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
          <Text
            style={[
              styles.navSub,
              { color: isDark ? '#737373' : '#94a3b8' },
            ]}
          >
            {grievances.length} {grievances.length === 1 ? 'concern' : 'concerns'}
          </Text>
        </View>

        <TouchableOpacity
          style={[
            styles.navRightBtn,
            { backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9' },
          ]}
          onPress={() => loadGrievances(true)}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Feather
            name="refresh-cw"
            size={16}
            color={isDark ? '#d4d4d4' : '#475569'}
          />
        </TouchableOpacity>
      </View>

      {/* Content Container */}
      <View style={styles.body}>
        <FlatList
          data={filteredGrievances}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <GrievanceCard
              grievance={item}
              onPress={() => {
                setSelectedGrievance(item);
                setShowDetailModal(true);
              }}
            />
          )}
          ListHeaderComponent={
            <>
              {/* Header Card with Stats in Text Form */}
              <GrievanceHeaderCard stats={stats} />

              {/* Filter & Search Bar */}
              <GrievanceFilterBar
                searchTerm={searchTerm}
                onSearchChange={setSearchTerm}
                selectedStatus={statusFilter}
                onSelectStatus={setStatusFilter}
                statusCounts={statusCounts}
                onReset={handleResetFilters}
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

        {/* Floating Action Button (FAB) matching Leave/Referral module */}
        <View style={styles.floatingActionContainer} pointerEvents="box-none">
          <TouchableOpacity
            style={styles.floatingActionBtn}
            activeOpacity={0.88}
            onPress={() => setShowCreateModal(true)}
          >
            <Feather name="shield" size={16} color="#ffffff" />
            <Text style={styles.floatingActionBtnText}>File Grievance</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Grievance Details Modal */}
      <GrievanceDetailModal
        visible={showDetailModal}
        onClose={() => {
          setShowDetailModal(false);
          setSelectedGrievance(null);
        }}
        grievance={selectedGrievance}
        apiUrl={apiUrl || ''}
        token={token || ''}
        currentUserId={user?.id}
        onActionComplete={() => loadGrievances(true)}
      />

      {/* Create Grievance Modal */}
      <CreateGrievanceModal
        visible={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        apiUrl={apiUrl || ''}
        token={token || ''}
        onCreated={() => loadGrievances(true)}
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
  navBackBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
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
  navSub: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 1,
  },
  navRightBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
    position: 'relative',
  },
  loadingContainer: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 10,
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
    maxWidth: 270,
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
