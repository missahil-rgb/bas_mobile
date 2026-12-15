// Breadcrumb: bas_mobile/src/app/admin/departments.tsx

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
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
import { useRouter, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import { Brand } from '../../constants/theme';
import { SkeletonLoader } from '../../components/common';
import { hapticFeedback } from '../../utils/haptics';
import {
  AdminDepartment,
  DepartmentEmployee,
  DepartmentStats,
  adminDepartmentService,
  AdminDepartmentHeaderCard,
  AdminDepartmentFilterBar,
  DepartmentFilterType,
  AdminDepartmentCard,
  DepartmentFormModal,
  ViewDepartmentSheet,
  DeleteDepartmentModal,
  AddDepartmentMemberModal,
} from '../../components/admin/department';

export default function AdminDepartmentsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { departmentId, departmentName } = useLocalSearchParams<{
    departmentId?: string;
    departmentName?: string;
  }>();
  const handledDeptParam = useRef<string>('');
  const { apiUrl, token } = useAuth();
  const { theme, isDark } = useTheme();

  // Filters state
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<DepartmentFilterType>('ALL');

  // Data states
  const [departments, setDepartments] = useState<AdminDepartment[]>([]);
  const [employees, setEmployees] = useState<DepartmentEmployee[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Modal states
  const [formModalVisible, setFormModalVisible] = useState(false);
  const [selectedDepartment, setSelectedDepartment] = useState<AdminDepartment | null>(null);

  const [viewSheetVisible, setViewSheetVisible] = useState(false);
  const [viewingDepartment, setViewingDepartment] = useState<AdminDepartment | null>(null);

  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [deletingDepartment, setDeletingDepartment] = useState<AdminDepartment | null>(null);

  const [addMemberModalVisible, setAddMemberModalVisible] = useState(false);
  const [addMemberDepartment, setAddMemberDepartment] = useState<AdminDepartment | null>(null);

  // Load all initial data
  const loadAllData = useCallback(
    async (isRefresh = false) => {
      if (!apiUrl || !token) return;

      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const [deptData, empData] = await Promise.all([
          adminDepartmentService.getAllDepartments(apiUrl, token).catch((err) => {
            console.warn('Failed to load departments:', err);
            return [] as AdminDepartment[];
          }),
          adminDepartmentService.fetchActiveEmployees(apiUrl, token).catch((err) => {
            console.warn('Failed to load active employees:', err);
            return [] as DepartmentEmployee[];
          }),
        ]);

        setDepartments(deptData);
        setEmployees(empData);
      } catch (err: any) {
        console.error('Error loading department data:', err);
        Alert.alert('Load Error', 'Failed to retrieve department records. Please check your connection.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [apiUrl, token]
  );

  useEffect(() => {
    loadAllData();
  }, [loadAllData]);

  useEffect(() => {
    const paramKey = `${departmentId || ''}::${departmentName || ''}`;
    if ((!departmentId && !departmentName) || departments.length === 0) return;
    if (handledDeptParam.current === paramKey) return;

    const match = departments.find(
      (d) =>
        (departmentId && d.id === departmentId) ||
        (departmentName && d.name.toLowerCase() === departmentName.toLowerCase()),
    );
    if (match) {
      handledDeptParam.current = paramKey;
      setViewingDepartment(match);
      setViewSheetVisible(true);
    }
  }, [departments, departmentId, departmentName]);

  const handleBack = useCallback(() => {
    hapticFeedback.selection();
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/admin/settings' as any);
    }
  }, [router]);

  // Hardware Back Handler for Android
  useFocusEffect(
    useCallback(() => {
    const onBackPress = () => {
      if (addMemberModalVisible) {
        setAddMemberModalVisible(false);
        setAddMemberDepartment(null);
        return true;
      }
      if (deleteModalVisible) {
        setDeleteModalVisible(false);
        setDeletingDepartment(null);
        return true;
      }
      if (viewSheetVisible) {
        setViewSheetVisible(false);
        setViewingDepartment(null);
        return true;
      }
      if (formModalVisible) {
        setFormModalVisible(false);
        setSelectedDepartment(null);
        return true;
      }
      handleBack();
      return true;
    };

    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, [addMemberModalVisible, deleteModalVisible, viewSheetVisible, formModalVisible, handleBack])
  );

  // Compute live department stats for the Penalties-style grid header
  const stats: DepartmentStats = useMemo(() => {
    const total = departments.length;
    let totalMembers = 0;
    let hasHeadCount = 0;
    let unassignedHeadCount = 0;

    departments.forEach((dept) => {
      const count = dept._count?.employees ?? dept.employees?.length ?? 0;
      totalMembers += count;

      if (dept.headEmployeeId || dept.headEmployee) {
        hasHeadCount++;
      } else {
        unassignedHeadCount++;
      }
    });

    return {
      total,
      totalMembers,
      hasHeadCount,
      unassignedHeadCount,
    };
  }, [departments]);

  // Filtered department list based on search and active filter
  const filteredDepartments = useMemo(() => {
    return departments.filter((dept) => {
      // 1. Text Search matching name, description, or head name
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        const nameMatch = (dept.name || '').toLowerCase().includes(query);
        const descMatch = (dept.description || '').toLowerCase().includes(query);
        const headMatch =
          dept.headEmployee &&
          `${dept.headEmployee.firstName || ''} ${dept.headEmployee.lastName || ''}`
            .toLowerCase()
            .includes(query);

        if (!nameMatch && !descMatch && !headMatch) {
          return false;
        }
      }

      // 2. Filter tabs
      if (activeFilter === 'WITH_MEMBERS') {
        const memberCount = dept._count?.employees ?? dept.employees?.length ?? 0;
        if (memberCount === 0) return false;
      }

      return true;
    });
  }, [departments, searchQuery, activeFilter]);

  // Action handlers
  const handleViewDepartment = (dept: AdminDepartment) => {
    hapticFeedback.selection();
    setViewingDepartment(dept);
    setViewSheetVisible(true);
  };

  const handleOpenAddMember = (dept: AdminDepartment) => {
    hapticFeedback.selection();
    setAddMemberDepartment(dept);
    setAddMemberModalVisible(true);
  };

  const handleCreateDepartment = () => {
    hapticFeedback.selection();
    setSelectedDepartment(null);
    setFormModalVisible(true);
  };

  const handleEditDepartment = async (dept: AdminDepartment) => {
    hapticFeedback.selection();
    setSelectedDepartment(dept);
    setFormModalVisible(true);

    if (apiUrl && token && (!dept.employees || dept.employees.length === 0)) {
      try {
        const fullData = await adminDepartmentService.getDepartmentById(apiUrl, token, dept.id);
        if (fullData) {
          setSelectedDepartment(fullData);
        }
      } catch (err) {
        console.warn('Could not fetch full department for edit:', err);
      }
    }
  };

  const handleDeleteDepartment = (dept: AdminDepartment) => {
    hapticFeedback.medium();
    setDeletingDepartment(dept);
    setDeleteModalVisible(true);
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setActiveFilter('ALL');
  };

  // Render empty state
  const renderEmptyState = () => {
    if (loading) return null;

    const hasFilters = searchQuery.trim().length > 0 || activeFilter !== 'ALL';

    return (
      <View style={styles.emptyContainer}>
        <View
          style={[
            styles.emptyIconCircle,
            { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.05)' : '#f1f5f9' },
          ]}
        >
          <Feather
            name={hasFilters ? 'search' : 'layers'}
            size={36}
            color={isDark ? '#64748b' : '#94a3b8'}
          />
        </View>

        <Text style={[styles.emptyTitle, { color: isDark ? '#f1f5f9' : '#0f172a' }]}>
          {hasFilters ? 'No Matching Departments' : 'No Departments Found'}
        </Text>

        <Text style={[styles.emptySubtitle, { color: isDark ? '#94a3b8' : '#64748b' }]}>
          {hasFilters
            ? 'We couldn\'t find any departments matching your search query or filter criteria.'
            : 'Get started by creating your first organizational unit to organize staff and teams.'}
        </Text>

        {hasFilters ? (
          <TouchableOpacity
            style={styles.emptyResetBtn}
            onPress={handleResetFilters}
            activeOpacity={0.8}
          >
            <Feather name="rotate-ccw" size={14} color="#ffffff" style={{ marginRight: 6 }} />
            <Text style={styles.emptyResetBtnText}>Reset Filters</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={styles.emptyResetBtn}
            onPress={handleCreateDepartment}
            activeOpacity={0.8}
          >
            <Feather name="plus" size={14} color="#ffffff" style={{ marginRight: 6 }} />
            <Text style={styles.emptyResetBtnText}>Create Department</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: isDark ? '#0a0a0a' : '#f8fafc' }]}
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
          style={styles.backBtn}
          activeOpacity={0.7}
        >
          <Feather name="chevron-left" size={20} color={theme.text} />
          <Text style={[styles.backBtnText, { color: theme.textSecondary }]}>Back</Text>
        </TouchableOpacity>

        <View style={styles.navTitleContainer}>
          <Text style={[styles.navTitle, { color: isDark ? '#ffffff' : '#0f172a' }]}>
            Departments
          </Text>
        </View>

        {/* Clean right spacer to keep title centered */}
        <View style={styles.topRightSpacer} />
      </View>

      {/* Main Content Area */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <SkeletonLoader />
        </View>
      ) : (
        <FlatList
          data={filteredDepartments}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <AdminDepartmentCard
              department={item}
              apiUrl={apiUrl}
              onView={handleViewDepartment}
              onAddMember={handleOpenAddMember}
              onEdit={handleEditDepartment}
              onDelete={handleDeleteDepartment}
            />
          )}
          ListHeaderComponent={
            <View style={styles.listHeaderContainer}>
              {/* KPI & Summary Header Card (Penalties 2x2 grid format) */}
              <AdminDepartmentHeaderCard stats={stats} />

              {/* Filter Controls (Search + Filter Chips) */}
              <AdminDepartmentFilterBar
                departmentsCount={filteredDepartments.length}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                activeFilter={activeFilter}
                onFilterChange={(f) => {
                  hapticFeedback.selection();
                  setActiveFilter(f);
                }}
              />
            </View>
          }
          ListEmptyComponent={renderEmptyState() ?? undefined}
          contentContainerStyle={styles.listContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadAllData(true)}
              tintColor={Brand.orange}
              colors={[Brand.orange]}
            />
          }
        />
      )}

      {/* Floating Action Button (FAB) at down center matching Admin Penalties/Users */}
      <View style={[styles.floatingActionContainer, { bottom: Math.max(insets.bottom + 14, 22) }]} pointerEvents="box-none">
        <TouchableOpacity
          style={styles.floatingActionBtn}
          activeOpacity={0.88}
          onPress={handleCreateDepartment}
        >
          <Feather name="plus" size={17} color="#ffffff" />
          <Text style={styles.floatingActionBtnText}>New Department</Text>
        </TouchableOpacity>
      </View>

      {/* 1. Department Form Modal (Create & Edit) */}
      <DepartmentFormModal
        visible={formModalVisible}
        department={selectedDepartment}
        allDepartments={departments}
        employees={employees}
        apiUrl={apiUrl}
        token={token}
        onClose={() => {
          setFormModalVisible(false);
          setSelectedDepartment(null);
        }}
        onSuccess={() => {
          loadAllData(true);
        }}
      />

      {/* 2. View Department Details Sheet */}
      <ViewDepartmentSheet
        visible={viewSheetVisible}
        department={viewingDepartment}
        apiUrl={apiUrl}
        token={token}
        onClose={() => {
          setViewSheetVisible(false);
          setViewingDepartment(null);
        }}
        onEdit={(dept) => {
          setViewSheetVisible(false);
          setViewingDepartment(null);
          setTimeout(() => {
            handleEditDepartment(dept);
          }, 200);
        }}
        onAddMember={(dept) => {
          setViewSheetVisible(false);
          setViewingDepartment(null);
          setTimeout(() => {
            handleOpenAddMember(dept);
          }, 200);
        }}
      />

      {/* 3. Delete Department Confirmation Modal */}
      <DeleteDepartmentModal
        visible={deleteModalVisible}
        department={deletingDepartment}
        apiUrl={apiUrl}
        token={token}
        onClose={() => {
          setDeleteModalVisible(false);
          setDeletingDepartment(null);
        }}
        onSuccess={() => {
          loadAllData(true);
        }}
      />

      {/* 4. Add Department Member Modal */}
      <AddDepartmentMemberModal
        visible={addMemberModalVisible}
        department={addMemberDepartment}
        employees={employees}
        apiUrl={apiUrl}
        token={token}
        onClose={() => {
          setAddMemberModalVisible(false);
          setAddMemberDepartment(null);
        }}
        onSuccess={() => {
          loadAllData(true);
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
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingVertical: 4,
    paddingRight: 8,
  },
  backBtnText: {
    fontSize: 14,
    fontWeight: '500',
  },
  navTitleContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 8,
  },
  navTitle: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  navIconBtn: {
    width: 34,
    height: 34,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topRightSpacer: {
    width: 54,
    height: 32,
  },
  loadingContainer: {
    padding: 16,
  },
  listHeaderContainer: {
    marginBottom: 6,
    paddingTop: 4,
  },
  listContent: {
    paddingBottom: 90,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 48,
  },
  emptyIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 6,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    marginBottom: 20,
    maxWidth: 290,
  },
  emptyResetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Brand.orange,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  emptyResetBtnText: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '600',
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
    shadowRadius: 8,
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
