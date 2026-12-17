import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Modal,
  TextInput,
  Image,
  Switch,
  Platform,
  ActivityIndicator,
  Linking,
  RefreshControl,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Brand, primaryAlpha } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { useTabBarScroll } from '../../context/TabBarScrollContext';
import { useTheme, ThemeMode } from '../../hooks/useTheme';
import {
  buildDockTabFromSettingsItem,
  DockTabConfig,
} from '../../context/DockCustomizationContext';
import {
  DockHoldOnboardingBanner,
} from '../../components/navigation/DockDragAndHintUI';
import { useSettingsDockDrag } from '../../hooks/useSettingsDockDrag';
import { buildFileUrl, getProductionFileUrl } from '../../utils/fileHelper';
import {
  extractHostname,
  APP_NAME,
  COMPANY_FULL_NAME,
  COMPANY_CONTACT_EMAIL,
} from '../../config/api';
import { WorkspaceSetupModal } from '../../components/workspace/WorkspaceSetupModal';
import { storage } from '../../utils/storage';

interface SettingItem {
  id: string;
  title: string;
  icon: string;
  value?: string;
  badgeDot?: boolean;
  isSwitch?: boolean;
  switchValue?: boolean;
  dockCandidate?: DockTabConfig;
  onToggle?: (val: boolean) => void;
  onPress?: () => void;
  destructive?: boolean;
}

interface SettingSection {
  id: string;
  title: string;
  items: SettingItem[];
}

export default function StaffSettingsScreen() {
  const { user, portal, logout, apiUrl, updateApiUrl, hasCapability, refreshPermissions, refreshUser } = useAuth();
  const { theme, isDark, themePreference, setThemePreference } = useTheme();
  const { onScroll: onTabBarScroll } = useTabBarScroll();
  const dockDrag = useSettingsDockDrag('staff');
  const router = useRouter();
  const insets = useSafeAreaInsets();

  // Search state
  const [search, setSearch] = useState('');

  // Toggles
  const [hapticsEnabled, setHapticsEnabled] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Sync latest capabilities on mount
  useEffect(() => {
    if (refreshPermissions) {
      refreshPermissions();
    }
  }, [refreshPermissions]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      if (refreshUser) await refreshUser();
      if (refreshPermissions) await refreshPermissions();
    } catch (e) {
      console.warn('Staff settings refresh error:', e);
    } finally {
      setRefreshing(false);
    }
  }, [refreshUser, refreshPermissions]);

  // Modals
  const [showThemeModal, setShowThemeModal] = useState(false);
  const [showApiModal, setShowApiModal] = useState(false);
  const [tempApiUrl, setTempApiUrl] = useState(apiUrl);
  const [testingApi, setTestingApi] = useState(false);
  const [apiStatus, setApiStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [apiStatusMsg, setApiStatusMsg] = useState('');
  const [loggingOut, setLoggingOut] = useState(false);

  // Quick HR module sheet
  const [activeModule, setActiveModule] = useState<{
    title: string;
    subtitle: string;
    icon: string;
    tag: string;
    details: { label: string; value: string }[];
    actionLabel?: string;
  } | null>(null);

  const fullName = user?.firstName
    ? `${user.firstName} ${user.lastName || ''}`.trim()
    : user?.name || user?.username || 'Staff Member';

  const [avatarError, setAvatarError] = useState(false);
  const [triedProd, setTriedProd] = useState(false);

  const avatarUrl = useMemo(() => {
    if (!user?.profilePicture || avatarError) return null;
    if (triedProd) return getProductionFileUrl(user.profilePicture);
    return buildFileUrl(user.profilePicture, apiUrl);
  }, [user?.profilePicture, apiUrl, avatarError, triedProd]);

  const userEmail = user?.email || `${user?.username || 'user'}@bas.internal`;
  const employeeId = user?.employeeId || user?.id?.substring(0, 8).toUpperCase() || 'EMP-2026';
  const roleDisplay = (portal || 'staff').toUpperCase();
  const cleanApiHost = extractHostname(apiUrl) || 'localhost';

  // Professional Orange Accent Tokens (Harmonized with Profile screen)
  const orangeAccent = Brand.orange; // #F97316
  const orangeIconColor = isDark ? Brand.lightOrange : Brand.darkOrange;
  const avatarBorderColor = isDark ? primaryAlpha(0.45) : '#fed7aa';
  const avatarFallbackBg = isDark ? primaryAlpha(0.12) : Brand.orangeBg;
  const pillBg = isDark ? primaryAlpha(0.10) : Brand.orangeBg;
  const pillBorder = isDark ? primaryAlpha(0.22) : Brand.orangeBorder;
  const pillText = isDark ? Brand.lightOrange : Brand.deepOrange;

  const handleLogout = async () => {
    const performSignOut = async () => {
      setLoggingOut(true);
      try {
        await logout();
        router.replace('/');
      } catch (e) {
        console.error('Logout error', e);
      } finally {
        setLoggingOut(false);
      }
    };

    if (Platform.OS === 'web') {
      if (window.confirm('Are you sure you want to log out of your account?')) {
        await performSignOut();
      }
    } else {
      Alert.alert(
        'Log Out',
        'Are you sure you want to log out of your account?',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Log Out',
            style: 'destructive',
            onPress: performSignOut,
          },
        ]
      );
    }
  };

  const handleTestApi = async () => {
    setTestingApi(true);
    setApiStatus('idle');
    setApiStatusMsg('');
    try {
      const cleanUrl = tempApiUrl.trim().replace(/\/+$/, '');
      const res = await fetch(`${cleanUrl}/auth/login`, {
        method: 'HEAD',
      }).catch(() => null);

      if (res && res.status !== 404) {
        setApiStatus('success');
        setApiStatusMsg('Server reachable and responding.');
      } else {
        const probe = await fetch(cleanUrl).catch(() => null);
        if (probe) {
          setApiStatus('success');
          setApiStatusMsg('Server reachable.');
        } else {
          setApiStatus('error');
          setApiStatusMsg('Could not establish connection to server.');
        }
      }
    } catch {
      setApiStatus('error');
      setApiStatusMsg('Server unreachable. Please verify host and network.');
    } finally {
      setTestingApi(false);
    }
  };

  const handleSaveApiUrl = async () => {
    if (!tempApiUrl.trim()) return;
    await updateApiUrl(tempApiUrl.trim());
    setShowApiModal(false);
    if (Platform.OS === 'web') {
      window.alert('API Server URL updated successfully.');
    } else {
      Alert.alert('Saved', 'API Server URL updated successfully.');
    }
  };

  // const handleClearCache = () => {
  //   const clear = () => {
  //     if (Platform.OS === 'web') {
  //       window.alert('Cache cleared.');
  //     } else {
  //       Alert.alert('Cache Cleared', '14.2 MB of local offline data has been cleared.');
  //     }
  //   };

  //   if (Platform.OS === 'web') {
  //     if (window.confirm('Clear local app cache? You will remain signed in.')) {
  //       clear();
  //     }
  //   } else {
  //     Alert.alert(
  //       'Clear Cache',
  //       'This will clear cached data (~14.2 MB). You will remain signed in.',
  //       [
  //         { text: 'Cancel', style: 'cancel' },
  //         { text: 'Clear', style: 'destructive', onPress: clear },
  //       ]
  //     );
  //   }
  // };

  const getThemeLabel = (pref: ThemeMode) => {
    switch (pref) {
      case 'dark':
        return 'Dark';
      case 'light':
        return 'Light';
      case 'system':
      default:
        return 'System';
    }
  };

  // Capability checker strictly matching bas_frontend Sidebar RBAC
  const hasCap = (cap?: string) => {
    if (!cap) return true;
    return hasCapability ? hasCapability(cap) : false;
  };

  // Master Menu Sections matching bas_frontend Employee Dashboard Sidebar (Clean Flat Instagram Style)
  const sections: SettingSection[] = useMemo(() => {
    const rawSections: SettingSection[] = [
      {
        id: 'dashboards',
        title: 'Dashboards',
        items: [
          {
            id: 'overview',
            title: 'Overview',
            icon: 'grid',
            dockCandidate: buildDockTabFromSettingsItem(
              { id: 'overview', title: 'Overview', icon: 'home', to: '/staff' },
              'staff'
            ),
            onPress: () => router.push('/staff' as any),
          },
          {
            id: 'calendar',
            title: 'My Calendar',
            icon: 'calendar',
            dockCandidate: buildDockTabFromSettingsItem(
              { id: 'calendar', title: 'My Calendar', icon: 'calendar', to: '/staff/calendar' },
              'staff'
            ),
            onPress: () => router.push('/staff/calendar' as any),
          },
        ].filter((i) => (i.id === 'calendar' ? hasCap('view_calendar') : true)),
      },
      {
        id: 'work',
        title: 'My Work',
        items: [
          {
            id: 'checklists',
            title: 'Tasks / Checklist',
            icon: 'check-square',
            dockCandidate: buildDockTabFromSettingsItem(
              {
                id: 'checklists',
                title: 'Tasks / Checklist',
                icon: 'check-square',
                to: '/staff/tasks',
                params: { tab: 'checklist' },
              },
              'staff'
            ),
            onPress: () =>
              router.push({
                pathname: '/staff/tasks',
                params: { tab: 'checklist', _t: Date.now().toString() },
              } as any),
          },
          {
            id: 'fms-tasks',
            title: 'FMS Tasks',
            icon: 'layers',
            dockCandidate: buildDockTabFromSettingsItem(
              {
                id: 'fms-tasks',
                title: 'FMS Tasks',
                icon: 'layers',
                to: '/staff/tasks',
                params: { tab: 'fms' },
              },
              'staff'
            ),
            onPress: () =>
              router.push({
                pathname: '/staff/tasks',
                params: { tab: 'fms', _t: Date.now().toString() },
              } as any),
          },
          {
            id: 'memos',
            title: 'Memos',
            icon: 'file-text',
            dockCandidate: buildDockTabFromSettingsItem(
              { id: 'memos', title: 'Memos', icon: 'file-text', to: '/staff/memo' },
              'staff'
            ),
            onPress: () => router.push('/staff/memo' as any),
          },
          {
            id: 'delegation',
            title: 'Delegation',
            icon: 'user-check',
            dockCandidate: buildDockTabFromSettingsItem(
              {
                id: 'delegation',
                title: 'Delegation',
                icon: 'user-check',
                to: '/staff/tasks',
                params: { tab: 'delegation' },
              },
              'staff'
            ),
            onPress: () =>
              router.push({
                pathname: '/staff/tasks',
                params: { tab: 'delegation', _t: Date.now().toString() },
              } as any),
          },
          {
            id: 'consumer-delegation',
            title: 'Client Delegation',
            icon: 'users',
            dockCandidate: buildDockTabFromSettingsItem(
              {
                id: 'consumer-delegation',
                title: 'Client Delegation',
                icon: 'users',
                to: '/staff/client-delegation',
              },
              'staff'
            ),
            onPress: () => router.push('/staff/client-delegation' as any),
          },
        ].filter((i) => {
          if (i.id === 'checklists') return hasCap('view_own_tasks');
          if (i.id === 'fms-tasks') return hasCap('view_my_tasks');
          if (i.id === 'memos') return hasCap('view_own_memos');
          if (i.id === 'delegation') return hasCap('view_assigned_delegations');
          if (i.id === 'consumer-delegation') return hasCap('get_all_consumer_delegation_sheets');
          return true;
        }),
      },
      {
        id: 'crm',
        title: 'CRM & Sales',
        items: [
          {
            id: 'leads',
            title: 'Leads',
            icon: 'target',
            dockCandidate: buildDockTabFromSettingsItem(
              { id: 'leads', title: 'Leads', icon: 'target', to: '/staff/leads' },
              'staff'
            ),
            onPress: () => router.push('/staff/leads' as any),
          },
          {
            id: 'opportunities',
            title: 'Opportunities',
            icon: 'trending-up',
            dockCandidate: buildDockTabFromSettingsItem(
              { id: 'opportunities', title: 'Opportunities', icon: 'trending-up', to: '/staff/opportunities' },
              'staff'
            ),
            onPress: () => router.push('/staff/opportunities' as any),
          },
          {
            id: 'contacts',
            title: 'Contacts',
            icon: 'book-open',
            dockCandidate: buildDockTabFromSettingsItem(
              { id: 'contacts', title: 'Contacts', icon: 'book-open', to: '/staff/contacts' },
              'staff'
            ),
            onPress: () => router.push('/staff/contacts' as any),
          },
          {
            id: 'followups',
            title: 'Follow-ups',
            icon: 'phone-call',
            dockCandidate: buildDockTabFromSettingsItem(
              { id: 'followups', title: 'Follow-ups', icon: 'phone-call', to: '/staff/followups' },
              'staff'
            ),
            onPress: () => router.push('/staff/followups' as any),
          },
          {
            id: 'proposals',
            title: 'Proposals',
            icon: 'file-text',
            dockCandidate: buildDockTabFromSettingsItem(
              { id: 'proposals', title: 'Proposals', icon: 'file-text', to: '/staff/proposals' },
              'staff'
            ),
            onPress: () => router.push('/staff/proposals' as any),
          },
          {
            id: 'activities',
            title: 'Activities',
            icon: 'activity',
            dockCandidate: buildDockTabFromSettingsItem(
              { id: 'activities', title: 'Activities', icon: 'activity', to: '/staff/activities' },
              'staff'
            ),
            onPress: () => router.push('/staff/activities' as any),
          },
        ].filter((i) => {
          if (i.id === 'leads') return hasCap('list_crm_leads');
          if (i.id === 'opportunities') return hasCap('list_crm_opportunities');
          if (i.id === 'contacts') return hasCap('list_crm_contacts');
          if (i.id === 'followups') return hasCap('list_crm_followups');
          if (i.id === 'proposals') return hasCap('list_crm_proposal_requests');
          if (i.id === 'activities') return hasCap('list_crm_activities');
          return true;
        }),
      },
      {
        id: 'hr',
        title: 'HR & Attendance',
        items: [
          {
            id: 'attendance',
            title: 'Attendance',
            icon: 'clock',
            value: 'Live',
            dockCandidate: buildDockTabFromSettingsItem(
              { id: 'attendance', title: 'Attendance', icon: 'clock', to: '/staff/attendance' },
              'staff'
            ),
            onPress: () => router.push('/staff/attendance' as any),
          },
          {
            id: 'leave',
            title: 'Leave Requests',
            icon: 'compass',
            dockCandidate: buildDockTabFromSettingsItem(
              { id: 'leave', title: 'Leave Requests', icon: 'compass', to: '/staff/leave' },
              'staff'
            ),
            onPress: () => router.push('/staff/leave' as any),
          },
          {
            id: 'penalties',
            title: 'My Penalties',
            icon: 'alert-triangle',
            dockCandidate: buildDockTabFromSettingsItem(
              { id: 'penalties', title: 'My Penalties', icon: 'alert-triangle', to: '/staff/penalty' },
              'staff'
            ),
            onPress: () => router.push('/staff/penalty' as any),
          },
        ].filter((i) => {
          if (i.id === 'attendance') return hasCap('mark_attendance');
          if (i.id === 'leave') return hasCap('create_leave_request');
          if (i.id === 'penalties') return hasCap('view_own_penalties');
          return true;
        }),
      },
      {
        id: 'communication',
        title: 'Communication',
        items: [
          {
            id: 'chat',
            title: 'Messages',
            icon: 'message-square',
            dockCandidate: buildDockTabFromSettingsItem(
              { id: 'chat', title: 'Messages', icon: 'message-square', to: '/staff/chat' },
              'staff'
            ),
            onPress: () => router.push('/staff/chat' as any),
          },
          {
            id: 'referral',
            title: 'Referrals',
            icon: 'share-2',
            dockCandidate: buildDockTabFromSettingsItem(
              { id: 'referral', title: 'Referrals', icon: 'share-2', to: '/staff/referral' },
              'staff'
            ),
            onPress: () => router.push('/staff/referral' as any),
          },
          {
            id: 'grievance',
            title: 'Grievances',
            icon: 'flag',
            dockCandidate: buildDockTabFromSettingsItem(
              { id: 'grievance', title: 'Grievances', icon: 'flag', to: '/staff/grievance' },
              'staff'
            ),
            onPress: () => router.push('/staff/grievance' as any),
          },
          {
            id: 'complaints',
            title: 'Client Complaints',
            icon: 'alert-circle',
            dockCandidate: buildDockTabFromSettingsItem(
              { id: 'complaints', title: 'Client Complaints', icon: 'alert-circle', to: '/staff/complaints' },
              'staff'
            ),
            onPress: () => router.push('/staff/complaints' as any),
          },
          {
            id: 'help',
            title: 'Help Desk',
            icon: 'life-buoy',
            dockCandidate: buildDockTabFromSettingsItem(
              { id: 'help', title: 'Help Desk', icon: 'life-buoy', to: '/staff/help' },
              'staff'
            ),
            onPress: () => router.push('/staff/help' as any),
          },
        ].filter((i) => {
          if (i.id === 'chat') return hasCap('list_my_conversations');
          if (i.id === 'referral') return hasCap('create_referral');
          if (i.id === 'grievance') return hasCap('create_grievance');
          if (i.id === 'complaints') return hasCap('list_complaints');
          if (i.id === 'help') return hasCap('create_help_request');
          return true;
        }),
      },
      {
        id: 'finance',
        title: 'Finance & Assets',
        items: [
          {
            id: 'payroll',
            title: 'My Payroll',
            icon: 'credit-card',
            dockCandidate: buildDockTabFromSettingsItem(
              { id: 'payroll', title: 'My Payroll', icon: 'credit-card', to: '/staff/payroll' },
              'staff'
            ),
            onPress: () => router.push('/staff/payroll' as any),
          },
          {
            id: 'appointments',
            title: 'Appointments',
            icon: 'calendar',
            dockCandidate: buildDockTabFromSettingsItem(
              { id: 'appointments', title: 'Appointments', icon: 'calendar', to: '/staff/appointment' },
              'staff'
            ),
            onPress: () => router.push('/staff/appointment' as any),
          },
          {
            id: 'payments',
            title: 'Payments',
            icon: 'dollar-sign',
            dockCandidate: buildDockTabFromSettingsItem(
              { id: 'payments', title: 'Payments', icon: 'dollar-sign', to: '/staff/payments' },
              'staff'
            ),
            onPress: () => router.push('/staff/payments' as any),
          },
          {
            id: 'reimbursement',
            title: 'Reimbursement',
            icon: 'file-text',
            dockCandidate: buildDockTabFromSettingsItem(
              { id: 'reimbursement', title: 'Reimbursement', icon: 'file-text', to: '/staff/reimbursement' },
              'staff'
            ),
            onPress: () => router.push('/staff/reimbursement' as any),
          },
          {
            id: 'assets',
            title: 'My Assets',
            icon: 'box',
            dockCandidate: buildDockTabFromSettingsItem(
              { id: 'assets', title: 'My Assets', icon: 'box', to: '/staff/assets' },
              'staff'
            ),
            onPress: () => router.push('/staff/assets' as any),
          },
        ].filter((i) => {
          if (i.id === 'payroll') return hasCap('view_payroll_run');
          if (i.id === 'appointments') return hasCap('list_appointments');
          if (i.id === 'payments') return hasCap('list_payments');
          if (i.id === 'reimbursement') return hasCap('create_reimbursement');
          if (i.id === 'assets') return hasCap('list_assets');
          return true;
        }),
      },
      {
        id: 'docs',
        title: 'Documents',
        items: [
          {
            id: 'office-docs',
            title: 'Office Docs',
            icon: 'folder',
            dockCandidate: buildDockTabFromSettingsItem(
              { id: 'office-docs', title: 'Office Docs', icon: 'folder', to: '/staff/office-docs' },
              'staff'
            ),
            onPress: () => router.push('/staff/office-docs' as any),
          },
          {
            id: 'challans',
            title: 'Tax Challans',
            icon: 'layers',
            dockCandidate: buildDockTabFromSettingsItem(
              { id: 'challans', title: 'Tax Challans', icon: 'layers', to: '/staff/challan' },
              'staff'
            ),
            onPress: () => router.push('/staff/challan' as any),
          },
        ].filter((i) => {
          if (i.id === 'office-docs') return hasCap('list_office_docs');
          if (i.id === 'challans') return hasCap('list_own_challans');
          return true;
        }),
      },
      {
        id: 'preferences',
        title: 'App Settings & Preferences',
        items: [
          {
            id: 'appearance',
            title: 'Appearance',
            icon: isDark ? 'moon' : 'sun',
            value: getThemeLabel(themePreference),
            onPress: () => setShowThemeModal(true),
          },
          {
            id: 'api-server',
            title: 'Server Endpoint',
            icon: 'server',
            value: cleanApiHost,
            badgeDot: true,
            onPress: () => {
              setTempApiUrl(apiUrl);
              setApiStatus('idle');
              setApiStatusMsg('');
              setShowApiModal(true);
            },
          },
          {
            id: 'reset-dock',
            title: 'Reset Liquid Crystal Glass',
            icon: 'rotate-ccw',
            onPress: dockDrag.handleResetDefaults,
          },

          {
            id: 'about',
            title: `About ${APP_NAME}`,
            icon: 'info',
            value: 'v1.4.2',
            onPress: () =>
              Alert.alert(
                APP_NAME,
                `${COMPANY_FULL_NAME} Enterprise Mobile Platform.\n\nVersion 1.4.2\nAll rights reserved.`
              ),
          },
        ],
      },
      {
        id: 'account-actions',
        title: 'Account',
        items: [
          {
            id: 'logout',
            title: loggingOut ? 'Logging out...' : `Log out ${user?.username || ''}`.trim(),
            icon: 'log-out',
            destructive: true,
            onPress: handleLogout,
          },
        ],
      },
    ];

    // Exclude sections that have no accessible items
    return rawSections.filter((sec) => sec.items.length > 0);
  }, [
    themePreference,
    isDark,
    hapticsEnabled,
    apiUrl,
    cleanApiHost,
    loggingOut,
    user?.username,
    user?.capabilities,
    router,
    hasCapability,
    dockDrag.handleResetDefaults,
  ]);

  // Search filtering
  const filteredSections = useMemo(() => {
    if (!search.trim()) return sections;
    const q = search.toLowerCase();
    return sections
      .map((sec) => ({
        ...sec,
        items: sec.items.filter((item) => item.title.toLowerCase().includes(q)),
      }))
      .filter((sec) => sec.items.length > 0);
  }, [sections, search]);

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.background }]}
      edges={['top']}
      {...dockDrag.containerTouchProps}
    >
      {/* Header with Title */}
      <View style={[styles.header, { backgroundColor: theme.background }]}>
        <Text style={[styles.headerTitle, { color: theme.text }]}>Settings and activity</Text>
      </View>

      {/* Clean Minimal Search Input (Instagram style with warm orange icon) */}
      <View style={[styles.searchWrapper, { backgroundColor: theme.background }]}>
        <View
          style={[
            styles.searchBar,
            {
              backgroundColor: isDark ? '#141414' : '#f8fafc',
              borderColor: search ? orangeAccent : isDark ? '#262626' : '#e2e8f0',
              borderWidth: 1,
            },
          ]}
        >
          <Feather name="search" size={16} color={orangeIconColor} style={styles.searchIcon} />
          <TextInput
            style={[styles.searchInput, { color: theme.text }]}
            placeholder="Search modules, CRM, finance..."
            placeholderTextColor={theme.textMuted}
            value={search}
            onChangeText={setSearch}
            autoCorrect={false}
            clearButtonMode="while-editing"
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Feather name="x" size={16} color={theme.textMuted} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <ScrollView
        style={[styles.scrollView, { backgroundColor: theme.background }]}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(130, insets.bottom + 95) },
        ]}
        scrollEnabled={!dockDrag.isDragging}
        showsVerticalScrollIndicator={false}
        onScroll={onTabBarScroll}
        scrollEventThrottle={16}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={Brand.orange}
            colors={[Brand.orange]}
          />
        }
      >
        {/* 3-Time Onboarding Hint Banner for Liquid Crystal Glass Hold & Drop */}
        {!search && (
          <DockHoldOnboardingBanner
            visible={dockDrag.bannerVisible}
            tipNumber={dockDrag.bannerTipNumber}
            portal="staff"
            onDismiss={dockDrag.dismissBanner}
            onResetDock={dockDrag.handleResetDefaults}
          />
        )}

        {/* Instagram Accounts Center Row (Pure Flat, no outer card) */}
        {!search && (
          <View style={styles.accountsCenterSection}>
            <View style={styles.sectionHeadingRow}>
              <View style={styles.headingAccentBar} />
              <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>Your Account</Text>
            </View>
            <TouchableOpacity
              activeOpacity={0.65}
              onPress={() => router.push('/staff/profile' as any)}
              style={styles.accountRow}
            >
              {/* Profile Avatar with Warm Accent Ring */}
              <View style={styles.avatarWrapper}>
                {avatarUrl ? (
                  <Image
                    key={avatarUrl}
                    source={{ uri: avatarUrl }}
                    style={[styles.avatarImg, { borderColor: avatarBorderColor }]}
                    onError={() => {
                      if (!triedProd) {
                        setTriedProd(true);
                      } else {
                        setAvatarError(true);
                      }
                    }}
                  />
                ) : (
                  <View style={[styles.avatarFallback, { backgroundColor: avatarFallbackBg, borderColor: avatarBorderColor }]}>
                    <Text style={[styles.avatarText, { color: orangeIconColor }]}>
                      {fullName.charAt(0).toUpperCase()}
                    </Text>
                  </View>
                )}
              </View>

              <View style={styles.accountInfoCol}>
                <View style={styles.nameRow}>
                  <Text style={[styles.accountFullName, { color: theme.text }]} numberOfLines={1}>
                    {fullName}
                  </Text>
                  <Feather name="check-circle" size={14} color={orangeAccent} style={{ marginLeft: 5 }} />
                </View>
                <Text style={[styles.accountSubText, { color: theme.textSecondary }]} numberOfLines={1}>
                  {userEmail}
                </Text>
                <View style={styles.badgeRow}>
                  <View style={[styles.tagPill, { backgroundColor: pillBg, borderColor: pillBorder }]}>
                    <Text style={[styles.tagText, { color: pillText }]}>
                      #{employeeId} • {roleDisplay}
                    </Text>
                  </View>
                </View>
              </View>

              <Feather name="chevron-right" size={20} color={theme.textMuted} />
            </TouchableOpacity>

            {/* Flat Divider Line */}
            <View style={[styles.sectionDividerLine, { backgroundColor: theme.border }]} />
          </View>
        )}

        {/* Flat Settings Sections (Instagram Clean List with Subtle Orange Accents) */}
        {filteredSections.map((section, sIdx) => (
          <View key={section.id} style={styles.sectionBlock}>
            {/* Clean Section Header with Warm Vertical Orange Accent Bar */}
            <View style={styles.sectionHeadingRow}>
              <View style={styles.headingAccentBar} />
              <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>{section.title}</Text>
            </View>

            {/* List Rows - Completely Flat, NO outer card box */}
            {section.items.map((item) => {
              const isPinned = item.dockCandidate
                ? dockDrag.isRoutePinned(item.dockCandidate)
                : false;

              return (
              <TouchableOpacity
                key={item.id}
                activeOpacity={item.isSwitch ? 1 : 0.65}
                delayLongPress={300}
                onPress={() => {
                  if (!dockDrag.isDragging) item.onPress?.();
                }}
                onLongPress={
                  !item.isSwitch && item.dockCandidate
                    ? (evt) => dockDrag.beginHold(evt, item.dockCandidate!)
                    : undefined
                }
                disabled={item.isSwitch}
                style={styles.itemRow}
              >
                {/* Clean Warm Monochrome Icon */}
                <View style={styles.iconCol}>
                  <Feather
                    name={item.icon as any}
                    size={22}
                    color={item.destructive ? '#ef4444' : orangeIconColor}
                  />
                </View>

                {/* Title */}
                <Text
                  style={[
                    styles.itemTitle,
                    { color: item.destructive ? '#ef4444' : theme.text },
                  ]}
                  numberOfLines={1}
                >
                  {item.title}
                </Text>

                {/* Right Side: Pinned/Hold chip, Switch, Value, Dot, Chevron */}
                <View style={styles.rightCol}>
                  {item.isSwitch ? (
                    <Switch
                      value={item.switchValue}
                      onValueChange={item.onToggle}
                      trackColor={{ false: theme.border, true: Brand.orange }}
                      thumbColor="#ffffff"
                      ios_backgroundColor={theme.border}
                    />
                  ) : (
                    <>
                      {isPinned && item.dockCandidate ? (
                        <TouchableOpacity
                          onPress={() => dockDrag.handleUnpinCandidate(item.dockCandidate!)}
                          hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                          style={[
                            styles.dockChipBadge,
                            {
                              backgroundColor: isDark ? '#1C1E21' : Brand.orangeBg,
                              borderColor: isDark ? primaryAlpha(0.35) : Brand.orangeBorder,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.dockChipBadgeText,
                              { color: isDark ? Brand.lightOrange : Brand.orange },
                            ]}
                          >
                            Pinned ×
                          </Text>
                        </TouchableOpacity>
                      ) : dockDrag.showHoldPillOnRows && item.dockCandidate ? (
                        <View
                          style={[
                            styles.dockChipBadge,
                            {
                              backgroundColor: isDark ? '#18181b' : '#f8fafc',
                              borderColor: isDark ? '#27272a' : '#e2e8f0',
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.dockChipBadgeText,
                              { color: isDark ? '#a1a1aa' : '#64748b' },
                            ]}
                          >
                            Hold
                          </Text>
                        </View>
                      ) : null}

                      {item.value ? (
                        <Text style={[styles.itemValueText, { color: theme.textSecondary }]}>
                          {item.value}
                        </Text>
                      ) : null}
                      {item.badgeDot ? (
                        <View style={[styles.blueDot, { backgroundColor: Brand.orange }]} />
                      ) : null}
                      <Feather name="chevron-right" size={20} color={theme.textMuted} />
                    </>
                  )}
                </View>
              </TouchableOpacity>
              );
            })}

            {/* Thin Separation Line Between Sections */}
            {sIdx < filteredSections.length - 1 && (
              <View style={[styles.sectionDividerLine, { backgroundColor: theme.border }]} />
            )}
          </View>
        ))}

        {/* Empty Search State */}
        {filteredSections.length === 0 && search.trim().length > 0 && (
          <View style={styles.emptyContainer}>
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
              No results for "{search}"
            </Text>
          </View>
        )}
      </ScrollView>

      {/* 1. THEME SELECTION MODAL */}
      {showThemeModal && (
        <Modal
          visible={showThemeModal}
          transparent
          animationType="fade"
          onRequestClose={() => setShowThemeModal(false)}
        >
          <View style={styles.modalBackdrop}>
            <TouchableOpacity
              style={styles.modalDismissOverlay}
              activeOpacity={1}
              onPress={() => setShowThemeModal(false)}
            />
            <View style={[styles.modalSheet, { backgroundColor: theme.card }]}>
              <View style={styles.modalGrabber} />

              <View style={styles.modalHeaderRow}>
                <Text style={[styles.modalTitle, { color: theme.text }]}>Appearance</Text>
                <TouchableOpacity onPress={() => setShowThemeModal(false)}>
                  <Feather name="x" size={20} color={theme.textMuted} />
                </TouchableOpacity>
              </View>

              <View style={styles.themeOptionsWrapper}>
                {(['system', 'dark', 'light'] as ThemeMode[]).map((mode) => {
                  const isSelected = themePreference === mode;
                  const title =
                    mode === 'system'
                      ? 'System Default'
                      : mode === 'dark'
                        ? 'Dark Mode'
                        : 'Light Mode';
                  const iconName = mode === 'dark' ? 'moon' : mode === 'light' ? 'sun' : 'smartphone';

                  return (
                    <TouchableOpacity
                      key={mode}
                      activeOpacity={0.7}
                      onPress={async () => {
                        await setThemePreference(mode);
                        setShowThemeModal(false);
                      }}
                      style={[styles.themeOptionRow, { borderBottomColor: theme.border }]}
                    >
                      <View style={styles.themeOptionLeft}>
                        <Feather name={iconName} size={20} color={theme.text} style={{ marginRight: 12 }} />
                        <Text style={[styles.themeOptionTitle, { color: theme.text }]}>{title}</Text>
                      </View>
                      <View
                        style={[
                          styles.radioCircle,
                          { borderColor: isSelected ? Brand.orange : theme.textMuted },
                          isSelected && { backgroundColor: Brand.orange },
                        ]}
                      >
                        {isSelected && <View style={styles.radioInnerDot} />}
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          </View>
        </Modal>
      )}

      {/* 2. WORKSPACE / QR SETUP MODAL */}
      <WorkspaceSetupModal
        visible={showApiModal}
        onClose={() => setShowApiModal(false)}
        canDismiss={true}
      />

      {/* 3. QUICK HR MODULE SHEET */}
      {activeModule && (
        <Modal
          visible={!!activeModule}
          transparent
          animationType="fade"
          onRequestClose={() => setActiveModule(null)}
        >
          <View style={styles.modalBackdrop}>
            <TouchableOpacity
              style={styles.modalDismissOverlay}
              activeOpacity={1}
              onPress={() => setActiveModule(null)}
            />
            <View style={[styles.modalSheet, { backgroundColor: theme.card }]}>
              <View style={styles.modalGrabber} />

              <View style={styles.modalHeaderRow}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <View style={[styles.moduleIconBox, { backgroundColor: avatarFallbackBg, borderColor: avatarBorderColor }]}>
                    <Feather name={activeModule.icon as any} size={20} color={orangeIconColor} />
                  </View>
                  <View>
                    <Text style={[styles.modalTitle, { color: theme.text }]}>{activeModule.title}</Text>
                    <View style={[styles.tagPill, { backgroundColor: pillBg, borderColor: pillBorder, marginTop: 2 }]}>
                      <Text style={[styles.tagText, { color: pillText }]}>{activeModule.tag}</Text>
                    </View>
                  </View>
                </View>
                <TouchableOpacity onPress={() => setActiveModule(null)}>
                  <Feather name="x" size={20} color={theme.textMuted} />
                </TouchableOpacity>
              </View>

              <Text style={[styles.modalDesc, { color: theme.textSecondary }]}>
                {activeModule.subtitle}
              </Text>

              <View style={styles.moduleDetailsList}>
                {activeModule.details.map((d, i) => (
                  <View key={i} style={[styles.moduleDetailRow, { borderBottomColor: theme.border }]}>
                    <Text style={[styles.moduleDetailLabel, { color: theme.textSecondary }]}>{d.label}</Text>
                    <Text style={[styles.moduleDetailValue, { color: theme.text }]}>{d.value}</Text>
                  </View>
                ))}
              </View>

              <TouchableOpacity
                activeOpacity={0.88}
                style={[styles.moduleActionBtn, { backgroundColor: Brand.orange }]}
                onPress={() => {
                  setActiveModule(null);
                  Alert.alert('Notice', `Request for ${activeModule.title} logged with Administration.`);
                }}
              >
                <Text style={styles.moduleActionBtnText}>{activeModule.actionLabel || 'Proceed'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}

      {/* Dock Customization Feedback Toast */}
      {dockDrag.toastMessage ? (
        <View style={styles.dockToastWrap} pointerEvents="none">
          <View
            style={[
              styles.dockToastPill,
              {
                backgroundColor:
                  dockDrag.toastType === 'warning' ? '#dc2626' : '#0f172a',
              },
            ]}
          >
            <Feather
              name={dockDrag.toastType === 'warning' ? 'lock' : 'check-circle'}
              size={14}
              color={dockDrag.toastType === 'warning' ? '#ffffff' : Brand.orange}
            />
            <Text style={styles.dockToastText}>{dockDrag.toastMessage}</Text>
          </View>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },

  /* Header */
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: -0.3,
  },

  /* Instagram Search Bar */
  searchWrapper: {
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 42,
    borderRadius: 12,
    paddingHorizontal: 12,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    height: '100%',
    padding: 0,
  },

  /* ScrollView */
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 130,
  },

  /* Instagram Accounts Center Row */
  accountsCenterSection: {
    paddingTop: 4,
  },
  accountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  avatarWrapper: {
    marginRight: 14,
  },
  avatarImg: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1.5,
  },
  avatarFallback: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 20,
    fontWeight: '700',
  },
  accountInfoCol: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  accountFullName: {
    fontSize: 17,
    fontWeight: '700',
  },
  accountSubText: {
    fontSize: 13.5,
    marginTop: 2,
  },
  badgeRow: {
    flexDirection: 'row',
    marginTop: 5,
  },
  tagPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  tagText: {
    fontSize: 11.5,
    fontWeight: '700',
    letterSpacing: 0.2,
  },

  /* Section Block */
  sectionBlock: {
    paddingTop: 6,
  },
  sectionHeadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 6,
  },
  headingAccentBar: {
    width: 3.5,
    height: 14,
    borderRadius: 2,
    backgroundColor: Brand.orange,
    marginRight: 7,
  },
  sectionTitle: {
    fontSize: 14.5,
    fontWeight: '700',
    letterSpacing: 0.1,
  },

  /* Item Row - Pure Flat, No Outer Boxes */
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  iconCol: {
    width: 30,
    alignItems: 'flex-start',
    marginRight: 12,
  },
  itemTitle: {
    flex: 1,
    fontSize: 16.5,
    fontWeight: '500',
    letterSpacing: -0.1,
  },
  rightCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  itemValueText: {
    fontSize: 14.5,
    fontWeight: '500',
    marginRight: 4,
  },
  blueDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#0095f6', // Instagram signature blue dot
    marginRight: 4,
  },

  /* Section Separation Line */
  sectionDividerLine: {
    height: StyleSheet.hairlineWidth,
    marginVertical: 8,
  },

  /* Empty Search */
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 15,
    fontWeight: '500',
  },

  /* Modal Sheets */
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalDismissOverlay: {
    flex: 1,
  },
  modalSheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: Platform.OS === 'ios' ? 34 : 20,
  },
  modalGrabber: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#a8a8a8',
    alignSelf: 'center',
    marginBottom: 14,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  modalDesc: {
    fontSize: 14,
    marginBottom: 16,
    lineHeight: 20,
  },

  /* Theme Radio Rows */
  themeOptionsWrapper: {
    marginTop: 4,
    marginBottom: 10,
  },
  themeOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 15,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  themeOptionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  themeOptionTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  radioCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioInnerDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#ffffff',
  },

  /* API Modal Elements */
  apiInputWrapper: {
    height: 48,
    borderRadius: 10,
    paddingHorizontal: 12,
    justifyContent: 'center',
    marginBottom: 14,
  },
  apiInput: {
    fontSize: 15,
    height: '100%',
  },
  apiAlertBox: {
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 8,
    marginBottom: 10,
  },
  apiAlertSuccess: {
    backgroundColor: '#f0fdf4',
  },
  apiAlertError: {
    backgroundColor: '#fef2f2',
  },
  apiAlertText: {
    fontSize: 13,
    fontWeight: '600',
  },
  apiActionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  apiTestBtn: {
    flex: 1,
    height: 46,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  apiTestBtnText: {
    fontSize: 14.5,
    fontWeight: '600',
  },
  apiSaveBtn: {
    flex: 1,
    height: 46,
    borderRadius: 10,
    backgroundColor: Brand.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  apiSaveBtnText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },

  /* Module Sheet Elements */
  moduleIconBox: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moduleDetailsList: {
    marginBottom: 16,
  },
  moduleDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  moduleDetailLabel: {
    fontSize: 14,
  },
  moduleDetailValue: {
    fontSize: 14.5,
    fontWeight: '600',
  },
  moduleActionBtn: {
    height: 48,
    borderRadius: 10,
    backgroundColor: Brand.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moduleActionBtnText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
  dockChipBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 7,
    borderWidth: 1,
    marginRight: 6,
  },
  dockChipBadgeText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  dockToastWrap: {
    position: 'absolute',
    top: 64,
    left: 20,
    right: 20,
    alignItems: 'center',
    zIndex: 999,
  },
  dockToastPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 99,
    elevation: 6,
  },
  dockToastText: {
    color: '#ffffff',
    fontSize: 12.5,
    fontWeight: '700',
  },
});
