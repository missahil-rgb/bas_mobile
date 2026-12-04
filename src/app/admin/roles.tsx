// Breadcrumb: bas_mobile/src/app/admin/roles.tsx

import React, {
  useState,
  useEffect,
  useMemo,
  useCallback,
  useRef,
} from 'react';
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
  ScrollView,
  Dimensions,
  Animated,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import { Brand } from '../../constants/theme';
import { SkeletonLoader } from '../../components/common';
import { hapticFeedback } from '../../utils/haptics';
import {
  RoleDefinition,
  GroupedCapabilities,
  AdminUserRoleItem,
  UserSortKey,
  adminRoleService,
  AdminRoleHeaderCard,
  AdminRoleFilterBar,
  AdminRoleCard,
  AdminUserRoleCard,
  AdminRoleFormModal,
  AdminDeleteRoleModal,
  AdminRolePermissionsModal,
  AdminRoleDetailModal,
  AdminAssignUserRolesModal,
} from '../../components/admin/roles';

type ActiveMainTab = 'roles' | 'users';

export default function AdminRolesScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { apiUrl, token, hasCapability, refreshPermissions } = useAuth();
  const { theme, isDark } = useTheme();

  // Viewport width for dual swipeable tabs (matching AdminPayrollScreen)
  const [screenWidth, setScreenWidth] = useState(
    Dimensions.get('window').width
  );
  useEffect(() => {
    const sub = Dimensions.addEventListener(
      'change',
      ({ window }: { window: { width: number; height: number } }) => {
        setScreenWidth(window.width);
      }
    );
    return () => sub?.remove();
  }, []);

  // Main Tabs: Roles vs Users (matching Web RolePage.tsx)
  const [activeMainTab, setActiveMainTab] = useState<ActiveMainTab>('roles');
  const scrollRef = useRef<any>(null);
  const scrollX = useRef(new Animated.Value(0)).current;
  const [outerScrollEnabled, setOuterScrollEnabled] = useState(true);

  // Server Data State
  const [roles, setRoles] = useState<RoleDefinition[]>([]);
  const [capabilities, setCapabilities] = useState<GroupedCapabilities>({});
  const [portalGroups, setPortalGroups] = useState<string[]>(
    adminRoleService.getDefaultPortalGroups()
  );
  const [users, setUsers] = useState<AdminUserRoleItem[]>([]);

  const [loadingRoles, setLoadingRoles] = useState(true);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [rolesPermissionDenied, setRolesPermissionDenied] = useState(false);
  const [usersPermissionDenied, setUsersPermissionDenied] = useState(false);
  const [rolesError, setRolesError] = useState<string | null>(null);
  const [capsError, setCapsError] = useState<string | null>(null);
  const [usersError, setUsersError] = useState<string | null>(null);

  // Filters & Sorting
  const [roleSearch, setRoleSearch] = useState('');
  const [activePortalFilter, setActivePortalFilter] = useState<string>('All');
  const [includeInactiveRoles, setIncludeInactiveRoles] = useState(false);

  const [userSearch, setUserSearch] = useState('');
  const [userSortKey, setUserSortKey] = useState<UserSortKey>('createdAt');
  const [userSortDir, setUserSortDir] = useState<'asc' | 'desc'>('desc');
  const [includeInactiveUsers, setIncludeInactiveUsers] = useState(false);

  // Modals
  const [showRoleFormModal, setShowRoleFormModal] = useState(false);
  const [roleToEdit, setRoleToEdit] = useState<RoleDefinition | null>(null);

  const [detailRole, setDetailRole] = useState<RoleDefinition | null>(null);
  const [showRoleDetailModal, setShowRoleDetailModal] = useState(false);

  const [editingPermsRole, setEditingPermsRole] =
    useState<RoleDefinition | null>(null);
  const [showPermsModal, setShowPermsModal] = useState(false);

  const [roleToDelete, setRoleToDelete] = useState<RoleDefinition | null>(null);
  const [showDeleteRoleModal, setShowDeleteRoleModal] = useState(false);

  const [assigningUser, setAssigningUser] = useState<AdminUserRoleItem | null>(
    null
  );
  const [showAssignUserModal, setShowAssignUserModal] = useState(false);

  const canManageCapabilities = hasCapability('delete_capability');

  // Dual Tab Switching
  const handleTabPress = useCallback(
    (target: ActiveMainTab) => {
      if (activeMainTab === target) return;
      hapticFeedback.selection();
      setActiveMainTab(target);
      scrollRef.current?.scrollTo({
        x: target === 'roles' ? 0 : screenWidth,
        animated: true,
      });
    },
    [activeMainTab, screenWidth]
  );

  const handleScrollEnd = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const offsetX = e.nativeEvent.contentOffset.x;
      const pageIndex = Math.round(offsetX / screenWidth);
      const nextTab: ActiveMainTab = pageIndex === 0 ? 'roles' : 'users';
      if (activeMainTab !== nextTab) {
        hapticFeedback.selection();
        setActiveMainTab(nextTab);
      }
    },
    [activeMainTab, screenWidth]
  );

  const indicatorTranslateX = scrollX.interpolate({
    inputRange: [0, screenWidth],
    outputRange: [0, screenWidth / 2],
    extrapolate: 'clamp',
  });

  // Load Roles, Capabilities & Portal Groups
  const loadRolesData = useCallback(
    async (isRefresh = false) => {
      if (!apiUrl || !token) return;
      if (isRefresh) setRefreshing(true);
      else setLoadingRoles(true);

      setRolesError(null);
      setCapsError(null);

      try {
        const [rolesResult, capsResult, groupsResult] = await Promise.allSettled([
          adminRoleService.getAllRoles(apiUrl, token, includeInactiveRoles),
          adminRoleService.getAllCapabilities(apiUrl, token),
          adminRoleService.getPortalGroups(apiUrl, token),
        ]);

        if (rolesResult.status === 'fulfilled') {
          const rolesRes = rolesResult.value;
          setRoles(rolesRes);
          setRolesPermissionDenied(false);
          setRolesError(null);

          // Keep open editing role fresh after capability edits
          setEditingPermsRole((prev) =>
            prev ? rolesRes.find((r) => r.id === prev.id) || prev : null
          );
          setDetailRole((prev) =>
            prev ? rolesRes.find((r) => r.id === prev.id) || prev : null
          );
        } else {
          const msg = String(rolesResult.reason?.message || 'Failed to load roles');
          console.warn('Failed to fetch roles:', msg);
          if (msg.includes('[403]')) {
            setRolesPermissionDenied(true);
          } else {
            setRolesError(msg);
          }
        }

        if (capsResult.status === 'fulfilled') {
          setCapabilities(capsResult.value);
          setCapsError(null);
        } else {
          const msg = String(
            capsResult.reason?.message || 'Failed to load capabilities'
          );
          console.warn('Failed to fetch capabilities:', msg);
          setCapsError(msg);
        }

        if (
          groupsResult.status === 'fulfilled' &&
          Array.isArray(groupsResult.value) &&
          groupsResult.value.length > 0
        ) {
          setPortalGroups(groupsResult.value);
        }
      } finally {
        setLoadingRoles(false);
        setRefreshing(false);
      }
    },
    [apiUrl, token, includeInactiveRoles]
  );

  // Load Users for Access Control Tab
  const loadUsersData = useCallback(
    async (isRefresh = false) => {
      if (!apiUrl || !token) return;
      if (isRefresh) setRefreshing(true);
      else setLoadingUsers(true);

      setUsersError(null);

      try {
        const list = await adminRoleService.getAllUsers(
          apiUrl,
          token,
          includeInactiveUsers
        );
        setUsers(list);
        setUsersPermissionDenied(false);
      } catch (err: any) {
        const msg = String(err?.message || 'Failed to load users');
        console.warn('Failed to fetch users:', msg);
        if (msg.includes('[403]')) {
          setUsersPermissionDenied(true);
        } else {
          setUsersError(msg);
        }
      } finally {
        setLoadingUsers(false);
        setRefreshing(false);
      }
    },
    [apiUrl, token, includeInactiveUsers]
  );

  const loadAll = useCallback(
    async (isRefresh = false) => {
      await Promise.all([loadRolesData(isRefresh), loadUsersData(isRefresh)]);
    },
    [loadRolesData, loadUsersData]
  );

  useEffect(() => {
    loadRolesData(false);
  }, [loadRolesData]);

  useEffect(() => {
    loadUsersData(false);
  }, [loadUsersData]);

  const handleRefreshActive = useCallback(() => {
    hapticFeedback.selection();
    loadAll(true);
  }, [loadAll]);

  // Back Handling matching AdminReferralsScreen & AdminPayrollScreen
  const handleBack = useCallback(() => {
    hapticFeedback.selection();
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/admin/settings' as any);
    }
  }, [router]);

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

  // Stats Calculations
  const roleStats = useMemo(
    () => adminRoleService.calculateRoleStats(roles, capabilities),
    [roles, capabilities]
  );
  const userStats = useMemo(
    () => adminRoleService.calculateUserStats(users),
    [users]
  );

  // Portal Group Filter Counts
  const portalCounts = useMemo(() => {
    const counts: Record<string, number> = { All: roles.length };
    portalGroups.forEach((group) => {
      counts[group] = roles.filter((r) =>
        adminRoleService.matchesPortalFilter(r.portalGroup, group)
      ).length;
    });
    return counts;
  }, [roles, portalGroups]);

  // Filtered Roles
  const filteredRoles = useMemo(() => {
    const q = roleSearch.trim().toLowerCase();
    return roles.filter((r) => {
      const matchesSearch =
        !q ||
        (r.name || '').toLowerCase().includes(q) ||
        (r.description || '').toLowerCase().includes(q) ||
        (r.capabilities || []).some((c) => c.toLowerCase().includes(q));

      const matchesPortal = adminRoleService.matchesPortalFilter(
        r.portalGroup,
        activePortalFilter
      );
      return matchesSearch && matchesPortal;
    });
  }, [roles, roleSearch, activePortalFilter]);

  // Filtered & Sorted Users
  const sortedUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    const filtered = users.filter((u) => {
      if (!q) return true;
      const fullName = `${u.firstName || ''} ${u.lastName || ''}`.toLowerCase();
      return (
        (u.username || '').toLowerCase().includes(q) ||
        fullName.includes(q) ||
        (u.designation || '').toLowerCase().includes(q) ||
        (u.roles || []).some((r) => r.toLowerCase().includes(q))
      );
    });

    const sorted = [...filtered];
    sorted.sort((a, b) => {
      if (userSortKey === 'sessions') {
        const countA = a.activeSessionsCount || 0;
        const countB = b.activeSessionsCount || 0;
        return userSortDir === 'asc' ? countA - countB : countB - countA;
      }
      if (userSortKey === 'identity') {
        const nameA = (a.firstName || a.username || '').toLowerCase();
        const nameB = (b.firstName || b.username || '').toLowerCase();
        if (nameA < nameB) return userSortDir === 'asc' ? -1 : 1;
        if (nameA > nameB) return userSortDir === 'asc' ? 1 : -1;
        return 0;
      }
      const dateA = new Date(a.createdAt || 0).getTime();
      const dateB = new Date(b.createdAt || 0).getTime();
      return userSortDir === 'asc' ? dateA - dateB : dateB - dateA;
    });
    return sorted;
  }, [users, userSearch, userSortKey, userSortDir]);

  const handleToggleUserSort = (key: UserSortKey) => {
    if (userSortKey === key) {
      setUserSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setUserSortKey(key);
      setUserSortDir(key === 'identity' ? 'asc' : 'desc');
    }
  };

  // Delete Role Action
  const handleConfirmDeleteRole = async (role: RoleDefinition) => {
    if (!apiUrl || !token) return;
    try {
      await adminRoleService.deleteRole(apiUrl, token, role.id);
      await loadRolesData(true);
      Alert.alert('Role Deleted', `"${role.name}" has been deleted.`);
    } catch (err: any) {
      Alert.alert('Delete Failed', err?.message || 'Could not delete role.');
      throw err;
    }
  };

  const renderStatusBox = (opts: {
    icon: keyof typeof Feather.glyphMap;
    iconColor: string;
    iconBg: string;
    title: string;
    subtitle: string;
    actionLabel?: string;
    actionIcon?: keyof typeof Feather.glyphMap;
    onAction?: () => void;
  }) => (
    <View
      style={[
        styles.emptyBox,
        {
          backgroundColor: isDark ? '#141414' : '#ffffff',
          borderColor: isDark ? '#262626' : '#e2e8f0',
        },
      ]}
    >
      <View style={[styles.emptyIconCircle, { backgroundColor: opts.iconBg }]}>
        <Feather name={opts.icon} size={24} color={opts.iconColor} />
      </View>
      <Text style={[styles.emptyTitle, { color: isDark ? '#ffffff' : '#0f172a' }]}>
        {opts.title}
      </Text>
      <Text
        style={[
          styles.emptySubtitle,
          { color: isDark ? '#8c8c8c' : '#64748b' },
        ]}
      >
        {opts.subtitle}
      </Text>
      {opts.actionLabel && opts.onAction ? (
        <TouchableOpacity
          style={styles.emptyActionBtn}
          onPress={opts.onAction}
          activeOpacity={0.8}
        >
          {opts.actionIcon ? (
            <Feather
              name={opts.actionIcon}
              size={13}
              color="#ffffff"
              style={{ marginRight: 6 }}
            />
          ) : null}
          <Text style={styles.emptyActionBtnText}>{opts.actionLabel}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );

  // Empty States
  const renderRolesEmpty = () => {
    if (loadingRoles) {
      return (
        <View style={{ paddingHorizontal: 16 }}>
          <SkeletonLoader type="list" count={4} />
        </View>
      );
    }

    if (rolesPermissionDenied) {
      return renderStatusBox({
        icon: 'lock',
        iconColor: '#ef4444',
        iconBg: 'rgba(239, 68, 68, 0.12)',
        title: 'Permission Required',
        subtitle:
          'Your account does not hold the list_roles capability required to inspect security roles.',
      });
    }

    if (rolesError) {
      return renderStatusBox({
        icon: 'alert-triangle',
        iconColor: '#ef4444',
        iconBg: 'rgba(239, 68, 68, 0.12)',
        title: 'Could Not Load Roles',
        subtitle: rolesError,
        actionLabel: 'Retry',
        actionIcon: 'refresh-cw',
        onAction: () => loadRolesData(true),
      });
    }

    const hasFilters = Boolean(roleSearch || activePortalFilter !== 'All');
    return renderStatusBox({
      icon: 'shield',
      iconColor: Brand.orange,
      iconBg: isDark ? 'rgba(249, 115, 22, 0.12)' : '#fff7ed',
      title: hasFilters ? 'No Matching Roles' : 'No Roles Defined',
      subtitle: hasFilters
        ? `No ${
            activePortalFilter !== 'All' ? activePortalFilter + ' ' : ''
          }roles match your current search or portal filter.`
        : 'Create your first RBAC role and assign capabilities to manage portal access.',
      actionLabel: hasFilters ? 'Clear Filters' : 'Create Role',
      actionIcon: hasFilters ? 'rotate-ccw' : 'plus',
      onAction: hasFilters
        ? () => {
            setRoleSearch('');
            setActivePortalFilter('All');
          }
        : () => {
            setRoleToEdit(null);
            setShowRoleFormModal(true);
          },
    });
  };

  const renderUsersEmpty = () => {
    if (loadingUsers) {
      return (
        <View style={{ paddingHorizontal: 16 }}>
          <SkeletonLoader type="list" count={4} />
        </View>
      );
    }

    if (usersPermissionDenied) {
      return renderStatusBox({
        icon: 'lock',
        iconColor: '#ef4444',
        iconBg: 'rgba(239, 68, 68, 0.12)',
        title: 'User Directory Restricted',
        subtitle:
          'Your account does not hold the list_users capability required to manage user role assignments.',
      });
    }

    if (usersError) {
      return renderStatusBox({
        icon: 'alert-triangle',
        iconColor: '#ef4444',
        iconBg: 'rgba(239, 68, 68, 0.12)',
        title: 'Could Not Load Users',
        subtitle: usersError,
        actionLabel: 'Retry',
        actionIcon: 'refresh-cw',
        onAction: () => loadUsersData(true),
      });
    }

    return renderStatusBox({
      icon: 'users',
      iconColor: Brand.orange,
      iconBg: isDark ? 'rgba(249, 115, 22, 0.12)' : '#fff7ed',
      title: 'No Users Found',
      subtitle: userSearch
        ? `No accounts matched "${userSearch}". Try another name or username.`
        : 'No user accounts are available in the directory.',
      actionLabel: userSearch ? 'Clear Search' : undefined,
      actionIcon: userSearch ? 'rotate-ccw' : undefined,
      onAction: userSearch ? () => setUserSearch('') : undefined,
    });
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

      {/* Top Navbar matching AdminReferralsScreen & AdminPayrollScreen */}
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
            numberOfLines={1}
          >
            Roles & Permissions
          </Text>
        </View>

        <View style={styles.navRightActions}>
          <TouchableOpacity
            style={[
              styles.navRightBtn,
              { backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9' },
            ]}
            onPress={handleRefreshActive}
            hitSlop={{ top: 8, bottom: 8, left: 6, right: 8 }}
          >
            <Feather
              name="refresh-cw"
              size={15}
              color={isDark ? '#d4d4d4' : '#475569'}
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* Dual Tab Switcher: Roles vs Users (matching Web RolePage.tsx) */}
      <View
        style={[
          styles.textTabBarContainer,
          {
            backgroundColor: isDark ? '#0a0a0a' : '#ffffff',
            borderBottomColor: isDark ? '#262626' : '#e2e8f0',
          },
        ]}
      >
        <TouchableOpacity
          style={styles.textTabBtn}
          activeOpacity={0.75}
          onPress={() => handleTabPress('roles')}
        >
          <View style={styles.textTabContent}>
            <Feather
              name="shield"
              size={13}
              color={
                activeMainTab === 'roles'
                  ? Brand.orange
                  : isDark
                  ? '#737373'
                  : '#94a3b8'
              }
              style={{ marginRight: 6 }}
            />
            <Text
              style={[
                styles.textTabLabel,
                {
                  color:
                    activeMainTab === 'roles'
                      ? isDark
                        ? '#ffffff'
                        : '#0f172a'
                      : isDark
                      ? '#737373'
                      : '#94a3b8',
                  fontWeight: activeMainTab === 'roles' ? '800' : '600',
                },
              ]}
            >
              Roles
            </Text>
            <View
              style={[
                styles.tabCountPill,
                {
                  backgroundColor:
                    activeMainTab === 'roles'
                      ? isDark
                        ? 'rgba(249, 115, 22, 0.18)'
                        : '#fff7ed'
                      : isDark
                      ? '#222222'
                      : '#f1f5f9',
                },
              ]}
            >
              <Text
                style={[
                  styles.tabCountPillText,
                  {
                    color:
                      activeMainTab === 'roles'
                        ? Brand.orange
                        : isDark
                        ? '#a3a3a3'
                        : '#64748b',
                  },
                ]}
              >
                {roles.length}
              </Text>
            </View>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.textTabBtn}
          activeOpacity={0.75}
          onPress={() => handleTabPress('users')}
        >
          <View style={styles.textTabContent}>
            <Feather
              name="users"
              size={13}
              color={
                activeMainTab === 'users'
                  ? Brand.orange
                  : isDark
                  ? '#737373'
                  : '#94a3b8'
              }
              style={{ marginRight: 6 }}
            />
            <Text
              style={[
                styles.textTabLabel,
                {
                  color:
                    activeMainTab === 'users'
                      ? isDark
                        ? '#ffffff'
                        : '#0f172a'
                      : isDark
                      ? '#737373'
                      : '#94a3b8',
                  fontWeight: activeMainTab === 'users' ? '800' : '600',
                },
              ]}
            >
              Users
            </Text>
            <View
              style={[
                styles.tabCountPill,
                {
                  backgroundColor:
                    activeMainTab === 'users'
                      ? isDark
                        ? 'rgba(249, 115, 22, 0.18)'
                        : '#fff7ed'
                      : isDark
                      ? '#222222'
                      : '#f1f5f9',
                },
              ]}
            >
              <Text
                style={[
                  styles.tabCountPillText,
                  {
                    color:
                      activeMainTab === 'users'
                        ? Brand.orange
                        : isDark
                        ? '#a3a3a3'
                        : '#64748b',
                  },
                ]}
              >
                {users.length}
              </Text>
            </View>
          </View>
        </TouchableOpacity>

        <Animated.View
          style={[
            styles.animatedIndicatorBar,
            {
              width: screenWidth / 2,
              backgroundColor: Brand.orange,
              transform: [{ translateX: indicatorTranslateX }],
            },
          ]}
        />
      </View>

      {/* Main Content */}
      <View style={styles.body}>
        <ScrollView
          ref={scrollRef}
          horizontal
          pagingEnabled
          scrollEnabled={outerScrollEnabled}
          nestedScrollEnabled
          showsHorizontalScrollIndicator={false}
          bounces={false}
          scrollEventThrottle={16}
          onScroll={Animated.event(
            [{ nativeEvent: { contentOffset: { x: scrollX } } }],
            { useNativeDriver: false }
          )}
          onMomentumScrollEnd={handleScrollEnd}
          onScrollEndDrag={handleScrollEnd}
          keyboardShouldPersistTaps="handled"
          style={styles.horizontalScrollView}
          contentContainerStyle={{ width: screenWidth * 2, flexGrow: 1 }}
        >
          {/* PAGE 1: ROLES */}
          <View style={[styles.tabPage, { width: screenWidth }]}>
            <FlatList
              data={filteredRoles}
              keyExtractor={(item) => item.id}
              nestedScrollEnabled
              renderItem={({ item }) => (
                <AdminRoleCard
                  role={item}
                  onPress={() => {
                    setDetailRole(item);
                    setShowRoleDetailModal(true);
                  }}
                  onConfigurePermissions={() => {
                    setEditingPermsRole(item);
                    setShowPermsModal(true);
                  }}
                  onDelete={
                    !item.isSystem
                      ? () => {
                          setRoleToDelete(item);
                          setShowDeleteRoleModal(true);
                        }
                      : undefined
                  }
                />
              )}
              ListHeaderComponent={
                <>
                  <AdminRoleHeaderCard
                    mode="roles"
                    roleStats={roleStats}
                    userStats={userStats}
                    filteredCount={filteredRoles.length}
                  />
                  <AdminRoleFilterBar
                    mode="roles"
                    searchTerm={roleSearch}
                    onSearchChange={setRoleSearch}
                    portalGroups={portalGroups}
                    activePortalFilter={activePortalFilter}
                    onSelectPortalFilter={setActivePortalFilter}
                    portalCounts={portalCounts}
                    includeInactiveRoles={includeInactiveRoles}
                    onToggleIncludeInactiveRoles={() =>
                      setIncludeInactiveRoles((prev) => !prev)
                    }
                    onInteractionStart={() => setOuterScrollEnabled(false)}
                    onInteractionEnd={() => setOuterScrollEnabled(true)}
                  />
                </>
              }
              ListEmptyComponent={renderRolesEmpty}
              ListFooterComponent={<View style={{ height: 96 }} />}
              showsVerticalScrollIndicator={false}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={() => loadAll(true)}
                  colors={[Brand.orange]}
                  tintColor={Brand.orange}
                />
              }
            />
          </View>

          {/* PAGE 2: USERS */}
          <View style={[styles.tabPage, { width: screenWidth }]}>
            <FlatList
              data={sortedUsers}
              keyExtractor={(item) => item.id}
              nestedScrollEnabled
              renderItem={({ item }) => (
                <AdminUserRoleCard
                  user={item}
                  roles={roles}
                  apiUrl={apiUrl || ''}
                  onModifyAccess={() => {
                    setAssigningUser(item);
                    setShowAssignUserModal(true);
                  }}
                />
              )}
              ListHeaderComponent={
                <>
                  <AdminRoleHeaderCard
                    mode="users"
                    roleStats={roleStats}
                    userStats={userStats}
                    filteredCount={sortedUsers.length}
                  />
                  <AdminRoleFilterBar
                    mode="users"
                    searchTerm={userSearch}
                    onSearchChange={setUserSearch}
                    userSortKey={userSortKey}
                    userSortDir={userSortDir}
                    onToggleUserSort={handleToggleUserSort}
                    includeInactiveUsers={includeInactiveUsers}
                    onToggleIncludeInactiveUsers={() =>
                      setIncludeInactiveUsers((prev) => !prev)
                    }
                    onInteractionStart={() => setOuterScrollEnabled(false)}
                    onInteractionEnd={() => setOuterScrollEnabled(true)}
                  />
                </>
              }
              ListEmptyComponent={renderUsersEmpty}
              ListFooterComponent={<View style={{ height: 48 }} />}
              showsVerticalScrollIndicator={false}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={() => loadAll(true)}
                  colors={[Brand.orange]}
                  tintColor={Brand.orange}
                />
              }
            />
          </View>
        </ScrollView>

        {/* Bottom-Center Pill FAB on Roles Tab matching AdminReferralsScreen */}
        {activeMainTab === 'roles' && !rolesPermissionDenied ? (
          <View style={[styles.floatingActionContainer, { bottom: Math.max(insets.bottom + 14, 22) }]}
            pointerEvents="box-none"
          >
            <TouchableOpacity
              style={styles.floatingActionBtn}
              activeOpacity={0.88}
              onPress={() => {
                hapticFeedback.selection();
                setRoleToEdit(null);
                setShowRoleFormModal(true);
              }}
            >
              <Feather name="plus" size={16} color="#ffffff" />
              <Text style={styles.floatingActionBtnText}>Create Role</Text>
            </TouchableOpacity>
          </View>
        ) : null}
      </View>

      {/* 1. Create / Edit Role Modal */}
      <AdminRoleFormModal
        visible={showRoleFormModal}
        onClose={() => {
          setShowRoleFormModal(false);
          setRoleToEdit(null);
        }}
        apiUrl={apiUrl || ''}
        token={token}
        portalGroups={portalGroups}
        roleToEdit={roleToEdit}
        onSuccess={async () => {
          await loadRolesData(true);
        }}
      />

      {/* 2. Role Details & Assigned Members Modal */}
      <AdminRoleDetailModal
        visible={showRoleDetailModal}
        role={detailRole}
        apiUrl={apiUrl || ''}
        token={token}
        onClose={() => setShowRoleDetailModal(false)}
        onConfigurePermissions={(r) => {
          setEditingPermsRole(r);
          setShowPermsModal(true);
        }}
        onEditRole={(r) => {
          setRoleToEdit(r);
          setShowRoleFormModal(true);
        }}
        onDeleteRole={(r) => {
          setRoleToDelete(r);
          setShowDeleteRoleModal(true);
        }}
      />

      {/* 3. Role Capabilities Matrix Modal (includes Create & 5s Delete Capability) */}
      <AdminRolePermissionsModal
        visible={showPermsModal}
        role={editingPermsRole}
        capabilities={capabilities}
        capsError={capsError}
        loadingCaps={loadingRoles}
        canManageCapabilities={canManageCapabilities}
        apiUrl={apiUrl || ''}
        token={token}
        onClose={() => setShowPermsModal(false)}
        onRefreshData={async () => {
          await loadRolesData(true);
          try {
            await refreshPermissions?.();
          } catch {}
        }}
      />

      {/* 4. Delete Role Confirmation Modal */}
      <AdminDeleteRoleModal
        visible={showDeleteRoleModal}
        role={roleToDelete}
        onClose={() => setShowDeleteRoleModal(false)}
        onConfirm={handleConfirmDeleteRole}
      />

      {/* 5. Assign Roles to User Modal */}
      <AdminAssignUserRolesModal
        visible={showAssignUserModal}
        user={assigningUser}
        roles={roles}
        portalGroups={portalGroups}
        apiUrl={apiUrl || ''}
        token={token}
        onClose={() => setShowAssignUserModal(false)}
        onSuccess={async () => {
          await loadAll(true);
          try {
            await refreshPermissions?.();
          } catch {}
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
    marginHorizontal: 6,
  },
  navTitle: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  navRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  navRightBtn: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textTabBarContainer: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    position: 'relative',
  },
  textTabBtn: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textTabContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  textTabLabel: {
    fontSize: 13.5,
    letterSpacing: -0.1,
  },
  tabCountPill: {
    marginLeft: 6,
    paddingHorizontal: 7,
    paddingVertical: 1.5,
    borderRadius: 10,
  },
  tabCountPillText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  animatedIndicatorBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    height: 2.5,
    borderRadius: 2,
  },
  body: {
    flex: 1,
    position: 'relative',
  },
  horizontalScrollView: {
    flex: 1,
  },
  tabPage: {
    flex: 1,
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

