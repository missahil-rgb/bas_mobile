// Breadcrumb: bas_mobile/src/app/admin/users.tsx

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
import { hapticFeedback } from '../../utils/haptics';
import {
  AdminUser,
  RoleDefinition,
  UserLimits,
  UserStats,
  adminUserService,
  AdminUsersHeaderCard,
  AdminUserFilterBar,
  AdminUserCard,
  UserFormModal,
  ResetPasswordModal,
  UserStatusFilter,
  ViewUserSheet,
  UserDeactivationModal,
} from '../../components/admin/users';
import { DeactivationModal } from '../../components/admin/employees/DeactivationModal';
import {
  AdminEmployee,
  adminEmployeeService,
} from '../../services/adminEmployeeService';

export default function AdminUsersScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { apiUrl, token } = useAuth();
  const { theme, isDark } = useTheme();

  // Filters state
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<UserStatusFilter>('ALL');
  const [selectedRoleFilter, setSelectedRoleFilter] = useState('ALL');

  // Data states
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [roles, setRoles] = useState<RoleDefinition[]>([]);
  const [limits, setLimits] = useState<UserLimits | null>(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Modal states
  const [userModalVisible, setUserModalVisible] = useState(false);
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);
  const [resetPasswordModalVisible, setResetPasswordModalVisible] = useState(false);
  const [viewUserSheetVisible, setViewUserSheetVisible] = useState(false);
  const [deactivationEmp, setDeactivationEmp] = useState<AdminEmployee | null>(null);
  const [deactivatingUser, setDeactivatingUser] = useState<AdminUser | null>(null);
  const [viewingUser, setViewingUser] = useState<AdminUser | null>(null);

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
        const [usersData, rolesData, limitsData] = await Promise.all([
          adminUserService.getAllUsers(apiUrl, token, { includeInactive: true }).catch((err) => {
            console.warn('Failed to load users:', err);
            return [] as AdminUser[];
          }),
          adminUserService.getAllRoles(apiUrl, token).catch((err) => {
            console.warn('Failed to load roles:', err);
            return [] as RoleDefinition[];
          }),
          adminUserService.getLimits(apiUrl, token).catch((err) => {
            console.warn('Failed to load user limits:', err);
            return null;
          }),
        ]);

        setUsers(usersData);
        setRoles(rolesData);
        setLimits(limitsData);
      } catch (err: any) {
        console.error('Error fetching user management data:', err);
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

  // Back Navigation Handler
  const handleBack = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/admin/settings' as any);
    }
  }, [router]);

  useFocusEffect(
    useCallback(() => {
    const onBackPress = () => {
      if (viewUserSheetVisible) {
        setViewUserSheetVisible(false);
        setViewingUser(null);
        return true;
      }
      if (resetPasswordModalVisible) {
        setResetPasswordModalVisible(false);
        setSelectedUser(null);
        return true;
      }
      if (userModalVisible) {
        setUserModalVisible(false);
        setSelectedUser(null);
        return true;
      }
      handleBack();
      return true;
    };
    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, [viewUserSheetVisible, resetPasswordModalVisible, userModalVisible, handleBack])
  );

  // Statistics calculation
  const stats: UserStats = useMemo(() => {
    const total = users.length;
    const active = users.filter((u) => u.isActive).length;
    const inactive = total - active;
    const rolesCount = roles.length;
    const maxLimit = limits?.maxLimit ?? null;

    return {
      total,
      active,
      inactive,
      rolesCount,
      maxLimit,
    };
  }, [users, roles, limits]);

  // Filtered Users
  const filteredUsers = useMemo(() => {
    return users.filter((user) => {
      // Search filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const employeeName = user.employee
          ? `${user.employee.firstName || ''} ${user.employee.lastName || ''}`.toLowerCase()
          : '';
        const fullName = `${user.firstName || ''} ${user.lastName || ''}`.toLowerCase();
        const matchUsername = (user.username || '').toLowerCase().includes(q);
        const matchEmail = (user.email || '').toLowerCase().includes(q);
        const matchName = fullName.includes(q) || employeeName.includes(q);
        const userRoles = user.roles || [];
        const matchRole = userRoles.some((r) => r.toLowerCase().includes(q));

        if (!matchUsername && !matchEmail && !matchName && !matchRole) {
          return false;
        }
      }

      // Status filter
      if (statusFilter === 'ACTIVE' && !user.isActive) return false;
      if (statusFilter === 'INACTIVE' && user.isActive) return false;

      // Role filter
      if (selectedRoleFilter !== 'ALL') {
        const userRoles = user.roles || [];
        const hasRole = userRoles.some(
          (r) => r.toLowerCase() === selectedRoleFilter.toLowerCase()
        );
        if (!hasRole) return false;
      }

      return true;
    });
  }, [users, searchQuery, statusFilter, selectedRoleFilter]);

  // Handle Quick Inline Status Toggle (opens Deactivation Modal with open tasks when deactivating)
  const handleToggleUserStatus = async (user: AdminUser) => {
    if (!apiUrl || !token) return;

    hapticFeedback.medium();
    const newStatus = !user.isActive;

    if (!newStatus) {
      const linkedEmpId = user.employeeId || user.employee?.id;
      if (linkedEmpId) {
        setDeactivatingUser(user);
        setDeactivationEmp({
          id: String(linkedEmpId),
          firstName:
            user.employee?.firstName || user.firstName || user.username || 'Employee',
          lastName: user.employee?.lastName || user.lastName || '',
          email: user.email || '',
          designation: user.employee?.designation || user.role || 'Staff',
          department: user.employee?.department,
          status: 'ACTIVE',
        });
      } else {
        setDeactivatingUser(user);
      }
      return;
    }

    // Optimistic UI update when activating
    setUsers((prev) =>
      prev.map((u) => (u.id === user.id ? { ...u, isActive: newStatus } : u))
    );

    try {
      await adminUserService.updateUser(apiUrl, token, user.id, {
        isActive: newStatus,
      });
      hapticFeedback.success();
    } catch (err: any) {
      // Revert on failure
      setUsers((prev) =>
        prev.map((u) => (u.id === user.id ? { ...u, isActive: !newStatus } : u))
      );
      hapticFeedback.error();
      Alert.alert('Status Update Failed', err.message || 'Could not update user status.');
    }
  };

  const handleConfirmEmployeeDeactivation = async (
    emp: AdminEmployee,
    options?: {
      isForced?: boolean;
      forceReason?: string;
      reassignments?: Record<string, Record<string, string>>;
    }
  ) => {
    if (!apiUrl || !token) return;
    await adminEmployeeService.processDeactivation(apiUrl, token, emp.id, {
      isForced: Boolean(options?.isForced),
      forceReason: options?.forceReason || 'Admin portal user deactivation',
      reassignments: options?.reassignments,
    });

    const targetUserId = deactivatingUser?.id;
    if (targetUserId) {
      setUsers((prev) =>
        prev.map((u) => (u.id === targetUserId ? { ...u, isActive: false } : u))
      );
    }
    setDeactivationEmp(null);
    setDeactivatingUser(null);
    Alert.alert('Deactivated', `${emp.firstName} ${emp.lastName} has been deactivated.`);
  };

  // Open User View Details Modal
  const handleViewUser = (u: AdminUser) => {
    hapticFeedback.selection();
    setViewingUser(u);
    setViewUserSheetVisible(true);
  };

  // Open User Edit Modal
  const handleEditUser = (user: AdminUser) => {
    hapticFeedback.selection();
    setSelectedUser(user);
    setUserModalVisible(true);
  };

  // Open Reset Password Modal
  const handleResetPassword = (user: AdminUser) => {
    hapticFeedback.selection();
    setSelectedUser(user);
    setResetPasswordModalVisible(true);
  };

  // Primary Add User Action
  const handlePrimaryAddAction = () => {
    hapticFeedback.selection();
    setSelectedUser(null);
    setUserModalVisible(true);
  };

  // Reset Filters
  const handleResetFilters = () => {
    setSearchQuery('');
    setStatusFilter('ALL');
    setSelectedRoleFilter('ALL');
  };

  // Available roles for filter chips
  const availableRoleNames = useMemo(() => {
    const names = roles.map((r) => r.name);
    return ['ALL', ...Array.from(new Set(names))];
  }, [roles]);

  // Render Empty State
  const renderEmptyState = () => {
    if (loading) return null;

    const hasFilters =
      searchQuery.trim().length > 0 ||
      statusFilter !== 'ALL' ||
      selectedRoleFilter !== 'ALL';

    return (
      <View style={styles.emptyContainer}>
        <View
          style={[
            styles.emptyIconCircle,
            { backgroundColor: isDark ? primaryAlpha(0.12) : Brand.orangeBg },
          ]}
        >
          <Feather name="users" size={28} color={Brand.orange} />
        </View>

        <Text style={[styles.emptyTitle, { color: isDark ? '#ffffff' : '#111827' }]}>
          {hasFilters ? 'No Matching Users' : 'No System Users Found'}
        </Text>

        <Text style={[styles.emptySubtitle, { color: isDark ? '#9ca3af' : '#6b7280' }]}>
          {hasFilters
            ? 'Try adjusting your search query or reset filters to see all user accounts.'
            : 'Get started by creating credentials and roles for your team members.'}
        </Text>

        {hasFilters ? (
          <TouchableOpacity
            style={styles.emptyResetBtn}
            onPress={handleResetFilters}
            activeOpacity={0.8}
          >
            <Feather name="rotate-ccw" size={13} color="#ffffff" style={{ marginRight: 6 }} />
            <Text style={styles.emptyResetBtnText}>Reset Filters</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={styles.emptyResetBtn}
            onPress={handlePrimaryAddAction}
            activeOpacity={0.8}
          >
            <Feather name="plus" size={14} color="#ffffff" style={{ marginRight: 6 }} />
            <Text style={styles.emptyResetBtnText}>Add New User</Text>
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
            Users Management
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
          data={filteredUsers}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <AdminUserCard
              user={item}
              apiUrl={apiUrl}
              onView={handleViewUser}
              onToggleStatus={handleToggleUserStatus}
              onEdit={handleEditUser}
              onResetPassword={handleResetPassword}
            />
          )}
          ListHeaderComponent={
            <View style={styles.listHeaderContainer}>
              {/* KPI & Summary Header Card */}
              <AdminUsersHeaderCard stats={stats} />

              {/* Filter Controls (Search + Status + Role Chips) */}
              <AdminUserFilterBar
                usersCount={filteredUsers.length}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                statusFilter={statusFilter}
                onStatusFilterChange={(s) => {
                  hapticFeedback.selection();
                  setStatusFilter(s);
                }}
                roleFilter={selectedRoleFilter}
                onRoleFilterChange={(r) => {
                  hapticFeedback.selection();
                  setSelectedRoleFilter(r);
                }}
                availableRoles={availableRoleNames}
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

      {/* Floating Action Button (FAB) matching Admin Penalties */}
      <View style={[styles.floatingActionContainer, { bottom: Math.max(insets.bottom + 14, 22) }]} pointerEvents="box-none">
        <TouchableOpacity
          style={styles.floatingActionBtn}
          activeOpacity={0.88}
          onPress={handlePrimaryAddAction}
        >
          <Feather name="plus" size={17} color="#ffffff" />
          <Text style={styles.floatingActionBtnText}>New User</Text>
        </TouchableOpacity>
      </View>

      {/* 1. User Form Modal (Create & Edit) */}
      <UserFormModal
        visible={userModalVisible}
        user={selectedUser}
        availableRoles={roles}
        apiUrl={apiUrl}
        token={token}
        onClose={() => {
          setUserModalVisible(false);
          setSelectedUser(null);
        }}
        onSuccess={() => {
          loadAllData(true);
        }}
      />

      {/* 2. Reset Password Modal */}
      <ResetPasswordModal
        visible={resetPasswordModalVisible}
        user={selectedUser}
        apiUrl={apiUrl}
        token={token}
        onClose={() => {
          setResetPasswordModalVisible(false);
          setSelectedUser(null);
        }}
        onSuccess={() => {
          Alert.alert('Success', 'User password has been reset successfully.');
          loadAllData(true);
        }}
      />

      {/* 3. View User Details Sheet */}
      <ViewUserSheet
        visible={viewUserSheetVisible}
        user={viewingUser}
        rolesList={roles}
        apiUrl={apiUrl}
        onClose={() => {
          setViewUserSheetVisible(false);
          setViewingUser(null);
        }}
        onEdit={(u) => {
          setViewUserSheetVisible(false);
          setViewingUser(null);
          setTimeout(() => handleEditUser(u), 200);
        }}
        onResetPassword={(u) => {
          setViewUserSheetVisible(false);
          setViewingUser(null);
          setTimeout(() => handleResetPassword(u), 200);
        }}
      />

      {/* 4. Employee-linked User Deactivation Modal (shows open tasks for transfer) */}
      <DeactivationModal
        visible={!!deactivationEmp}
        onClose={() => {
          setDeactivationEmp(null);
          setDeactivatingUser(null);
        }}
        onConfirm={handleConfirmEmployeeDeactivation}
        employee={deactivationEmp}
        apiUrl={apiUrl || ''}
        token={token || ''}
      />

      {/* 5. Non-Employee User Deactivation Modal */}
      <UserDeactivationModal
        visible={!!deactivatingUser && !deactivationEmp}
        user={deactivatingUser}
        apiUrl={apiUrl || ''}
        token={token}
        onClose={() => setDeactivatingUser(null)}
        onSuccess={() => {
          setDeactivatingUser(null);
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
    gap: 4,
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
  },
  navTitle: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  navIconBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topRightSpacer: {
    width: 54,
    height: 32,
  },
  loadingContainer: {
    flex: 1,
    padding: 16,
  },
  listContent: {
    paddingBottom: 90,
  },
  listHeaderContainer: {
    marginBottom: 8,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 48,
  },
  emptyIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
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
    maxWidth: 280,
  },
  emptyResetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Brand.orange,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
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
