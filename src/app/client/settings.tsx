import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TouchableHighlight,
  Alert,
  Modal,
  TextInput,
  Image,
  Platform,
  RefreshControl,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Brand, primaryAlpha } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { useChat } from '../../context/ChatContext';
import { useTabBarScroll } from '../../context/TabBarScrollContext';
import { useTheme, ThemeMode } from '../../hooks/useTheme';
import {
  buildDockTabFromSettingsItem,
  DockTabConfig,
} from '../../context/DockCustomizationContext';
import { DockHoldOnboardingBanner } from '../../components/navigation/DockDragAndHintUI';
import { useSettingsDockDrag } from '../../hooks/useSettingsDockDrag';
import { buildFileUrl, getProductionFileUrl } from '../../utils/fileHelper';
import { hapticFeedback } from '../../utils/haptics';
import {
  extractHostname,
  APP_NAME,
  COMPANY_FULL_NAME,
} from '../../config/api';
import { WorkspaceSetupModal } from '../../components/workspace/WorkspaceSetupModal';

interface ClientMenuItem {
  id: string;
  label: string;
  subtitle: string;
  icon: string;
  to?: string;
  badge?: string;
  badgeDot?: boolean;
  value?: string;
  destructive?: boolean;
  dockCandidate?: DockTabConfig;
  onPress?: () => void;
}

interface ClientSettingCategory {
  category: string;
  icon: string;
  items: ClientMenuItem[];
}

const IMPLEMENTED_CLIENT_ROUTES = new Set([
  '/client',
  '/client/chat',
  '/client/calendar',
  '/client/appointments',
  '/client/payments',
  '/client/delegations',
  '/client/workflows',
  '/client/support',
  '/client/complaints',
  '/client/tally',
  '/client/tally-ledgers',
  '/client/tally-vouchers',
  '/client/fss',
  '/client/gp-sheet',
  '/client/cash-flow',
  '/client/funds-flow',
  '/client/net-worth',
  '/client/debtors-recovery',
  '/client/creditors-analysis',
  '/client/stock-analytics',
  '/client/tally-auto-entry',
  '/client/tally-agent',
  '/client/challans',
  '/client/memos',
  '/client/settings',
]);

export default function ClientSettingsScreen() {
  const {
    user,
    portal,
    logout,
    logoutAll,
    apiUrl,
    refreshUser,
    refreshPermissions,
    availablePortals,
    switchPortal,
  } = useAuth();
  const { totalUnreadCount: chatUnreadCount } = useChat();
  const { theme, isDark, themePreference, setThemePreference } = useTheme();
  const { onScroll: onTabBarScroll } = useTabBarScroll();
  const dockDrag = useSettingsDockDrag('client');
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [showThemeModal, setShowThemeModal] = useState(false);
  const [showApiModal, setShowApiModal] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [activeModule, setActiveModule] = useState<{
    item: ClientMenuItem;
    category: string;
  } | null>(null);

  useEffect(() => {
    refreshPermissions?.();
  }, [refreshPermissions]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([refreshUser?.(), refreshPermissions?.()]);
    } catch (e) {
      console.warn('Client settings refresh error:', e);
    } finally {
      setRefreshing(false);
    }
  }, [refreshUser, refreshPermissions]);

  const fullName = useMemo(() => {
    const company = user?.client?.companyName;
    const person = [
      user?.firstName || user?.client?.firstName,
      user?.lastName || user?.client?.lastName,
    ]
      .filter(Boolean)
      .join(' ');
    return company || person || user?.username || 'Client';
  }, [user]);

  const [avatarError, setAvatarError] = useState(false);
  const [triedProd, setTriedProd] = useState(false);

  const avatarUrl = useMemo(() => {
    if (!user?.profilePicture || avatarError) return null;
    if (triedProd) return getProductionFileUrl(user.profilePicture);
    return buildFileUrl(user.profilePicture, apiUrl);
  }, [user?.profilePicture, apiUrl, avatarError, triedProd]);

  const userEmail =
    user?.email || user?.client?.emailId || `${user?.username || 'client'}@bas.internal`;
  const clientIdLabel =
    user?.client?.displayId || user?.clientId || user?.id?.substring(0, 8).toUpperCase() || 'CLIENT-01';
  const roleDisplay = (portal || 'client').toUpperCase();
  const cleanApiHost = extractHostname(apiUrl) || 'localhost';

  const orangeAccent = Brand.orange;
  const orangeIconColor = isDark ? Brand.lightOrange : Brand.darkOrange;
  const avatarBorderColor = isDark ? primaryAlpha(0.45) : '#fed7aa';
  const avatarFallbackBg = isDark ? primaryAlpha(0.12) : Brand.orangeBg;
  const pillBg = isDark ? primaryAlpha(0.10) : Brand.orangeBg;
  const pillBorder = isDark ? primaryAlpha(0.22) : Brand.orangeBorder;
  const pillText = isDark ? Brand.lightOrange : Brand.deepOrange;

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

  const handleItemPress = useCallback(
    (item: ClientMenuItem, categoryName: string) => {
      hapticFeedback.selection();
      if (item.to && item.to !== '/client/settings' && IMPLEMENTED_CLIENT_ROUTES.has(item.to)) {
        router.push(item.to as any);
        return;
      }
      setActiveModule({ item, category: categoryName });
    },
    [router]
  );

  const handleLogout = useCallback(async () => {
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
      if (window.confirm('Sign out of Client Portal?')) {
        await performSignOut();
      }
    } else {
      Alert.alert('Sign Out', 'Sign out of Client Portal?', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign Out', style: 'destructive', onPress: performSignOut },
      ]);
    }
  }, [logout, router]);

  const handleLogoutAll = useCallback(() => {
    Alert.alert(
      'Sign Out Everywhere',
      'This will sign you out from all active devices. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out All',
          style: 'destructive',
          onPress: async () => {
            setLoggingOut(true);
            try {
              await logoutAll();
              router.replace('/');
            } finally {
              setLoggingOut(false);
            }
          },
        },
      ]
    );
  }, [logoutAll, router]);

  const sections: ClientSettingCategory[] = useMemo(() => {
    const clientModules: ClientSettingCategory[] = [
      {
        category: 'Communication & Schedule',
        icon: 'message-square',
        items: [
          {
            id: 'messages-chat',
            label: 'Messages & Chat',
            subtitle: 'Direct messages, group chats & updates',
            icon: 'message-square',
            to: '/client/chat',
            badge:
              chatUnreadCount > 0
                ? `${chatUnreadCount > 99 ? '99+' : chatUnreadCount} New`
                : undefined,
            badgeDot: chatUnreadCount > 0 ? true : undefined,
          },
          {
            id: 'calendar',
            label: 'Calendar',
            subtitle: 'Deadlines, tax dates & scheduled events',
            icon: 'calendar',
            to: '/client/calendar',
          },
          {
            id: 'appointments',
            label: 'Appointments',
            subtitle: 'Book & manage consultations with our team',
            icon: 'clock',
            to: '/client/appointments',
          },
        ],
      },
      {
        category: 'Billing & Compliance',
        icon: 'credit-card',
        items: [
          {
            id: 'my-payments',
            label: 'My Payments',
            subtitle: 'Invoices, payment history & receipts',
            icon: 'credit-card',
            to: '/client/payments',
          },
          {
            id: 'tax-challans',
            label: 'Tax Challans',
            subtitle: 'GST, TDS, Income Tax & PT challan records',
            icon: 'file-text',
            to: '/client/challans',
          },
        ],
      },
      {
        category: 'Work & Support',
        icon: 'briefcase',
        items: [
          {
            id: 'delegations',
            label: 'Delegations',
            subtitle: 'Assigned client tasks & document submissions',
            icon: 'check-square',
            to: '/client/delegations',
          },
          {
            id: 'workflow',
            label: 'Workflow',
            subtitle: 'Track live FMS workflows & deliverables',
            icon: 'git-branch',
            to: '/client/workflows',
          },
          {
            id: 'work-memos',
            label: 'Work Memos',
            subtitle: 'Track status, fees & memo deliverables',
            icon: 'layers',
            to: '/client/memos',
          },
          {
            id: 'support-ticket',
            label: 'Support Ticket',
            subtitle: 'Grievances, helpdesk & resolution status',
            icon: 'headphones',
            to: '/client/support',
          },
          {
            id: 'complaints',
            label: 'Complaints',
            subtitle: 'Track & raise complaints & help tickets',
            icon: 'alert-circle',
            to: '/client/complaints',
          },
        ],
      },
      {
        category: 'Finance · Tally',
        icon: 'trending-up',
        items: [
          {
            id: 'tally-connections',
            label: 'Tally Connections',
            subtitle: 'Tally XML / ODBC real-time sync server',
            icon: 'server',
            to: '/client/tally',
          },
          {
            id: 'tally-ledgers',
            label: 'Tally Ledgers (Sync)',
            subtitle: 'All synced ledgers, GST history & JSON import',
            icon: 'folder',
            to: '/client/tally-ledgers',
          },
          {
            id: 'tally-vouchers',
            label: 'Tally Vouchers (All)',
            subtitle: 'Synced vouchers, inventory, E-Way, bills & XML',
            icon: 'list',
            to: '/client/tally-vouchers',
          },
          {
            id: 'fss',
            label: 'FSS Analysis',
            subtitle: 'Schedule III BS, P&L, notes, ratios & Form 3CB',
            icon: 'bar-chart-2',
            to: '/client/fss',
          },
          {
            id: 'gp-sheet',
            label: 'GP Sheet',
            subtitle: 'Gross profit, COGS & ledger drilldowns',
            icon: 'file-text',
            to: '/client/gp-sheet',
          },
          {
            id: 'cash-flow',
            label: 'Cash Flow',
            subtitle: 'Operating, investing, financing & bank balances',
            icon: 'activity',
            to: '/client/cash-flow',
          },
          {
            id: 'funds-flow',
            label: 'Funds Flow',
            subtitle: 'Sources, applications & working capital changes',
            icon: 'repeat',
            to: '/client/funds-flow',
          },
          {
            id: 'net-worth',
            label: 'Net Worth Analysis',
            subtitle: 'Enterprise asset & equity dual reconciliation',
            icon: 'shield',
            to: '/client/net-worth',
          },
          {
            id: 'debtors-recovery',
            label: 'Debtors Recovery',
            subtitle: 'Sundry debtors outstandings, follow-ups & analytics',
            icon: 'dollar-sign',
            to: '/client/debtors-recovery',
          },
          {
            id: 'creditors-analysis',
            label: 'Creditors Analysis',
            subtitle: 'Payables aging, cash outflow forecast & 360° profile',
            icon: 'credit-card',
            to: '/client/creditors-analysis',
          },
          {
            id: 'stock-analytics',
            label: 'Stock Analytics',
            subtitle: 'Inventory valuation, FSND, ABC, ROP & SKU 360°',
            icon: 'box',
            to: '/client/stock-analytics',
          },
          {
            id: 'tally-auto-entry',
            label: 'Bank Auto Entry',
            subtitle: 'Parse bank statements, rules & post to Tally',
            icon: 'upload-cloud',
            to: '/client/tally-auto-entry',
          },
          {
            id: 'tally-agent',
            label: 'Tally Agent Mode',
            subtitle: 'Conversational AI queries on live Tally Prime',
            icon: 'cpu',
            to: '/client/tally-agent',
          },
        ],
      },
    ].map((cat) => ({
      ...cat,
      items: cat.items.map((it) => {
        const pinnable =
          Boolean(it.to) && it.to !== '/client/settings' && IMPLEMENTED_CLIENT_ROUTES.has(it.to!);
        return {
          ...it,
          dockCandidate:
            pinnable && it.to
              ? buildDockTabFromSettingsItem(
                  { id: it.id, label: it.label, icon: it.icon, to: it.to },
                  'client'
                )
              : undefined,
          onPress: () => handleItemPress(it, cat.category),
        };
      }),
    }));

    const preferencesSection: ClientSettingCategory = {
      category: 'App Settings & Preferences',
      icon: 'sliders',
      items: [
        {
          id: 'appearance',
          label: 'Appearance',
          subtitle: 'Dark mode, light mode, or system default',
          icon: isDark ? 'moon' : 'sun',
          value: getThemeLabel(themePreference),
          onPress: () => {
            hapticFeedback.selection();
            setShowThemeModal(true);
          },
        },
        {
          id: 'api-server',
          label: 'Server Endpoint',
          subtitle: apiUrl,
          icon: 'server',
          value: cleanApiHost,
          badgeDot: true,
          onPress: () => {
            hapticFeedback.selection();
            setShowApiModal(true);
          },
        },
        {
          id: 'reset-dock',
          label: 'Reset Liquid Crystal Glass',
          subtitle: 'Restore default bottom navigation tabs',
          icon: 'rotate-ccw',
          onPress: dockDrag.handleResetDefaults,
        },
        ...(availablePortals && availablePortals.length > 1
          ? availablePortals
              .filter((p) => p !== 'client')
              .map((p) => ({
                id: `switch-${p}`,
                label: `Switch to ${p.charAt(0).toUpperCase() + p.slice(1)} Portal`,
                subtitle: `Open ${p} workspace`,
                icon: 'repeat',
                onPress: () => {
                  hapticFeedback.selection();
                  switchPortal(p);
                },
              }))
          : []),
        {
          id: 'about',
          label: `About ${APP_NAME}`,
          subtitle: `${COMPANY_FULL_NAME} Client Portal`,
          icon: 'info',
          value: 'v1.4.2',
          onPress: () => {
            hapticFeedback.selection();
            Alert.alert(
              APP_NAME,
              `${COMPANY_FULL_NAME} Mobile Platform.\n\nVersion 1.4.2\nClient Portal • All rights reserved.`
            );
          },
        },
      ],
    };

    const accountActionsSection: ClientSettingCategory = {
      category: 'Account Actions',
      icon: 'user-x',
      items: [
        {
          id: 'logout',
          label: loggingOut ? 'Signing out...' : `Sign out ${user?.username || 'client'}`.trim(),
          subtitle: 'End active session on this device',
          icon: 'log-out',
          destructive: true,
          onPress: handleLogout,
        },
        {
          id: 'logout-all',
          label: 'Sign out from all devices',
          subtitle: 'Revoke all active client sessions',
          icon: 'shield-off',
          destructive: true,
          onPress: handleLogoutAll,
        },
      ],
    };

    return [...clientModules, preferencesSection, accountActionsSection];
  }, [
    chatUnreadCount,
    isDark,
    themePreference,
    apiUrl,
    cleanApiHost,
    availablePortals,
    switchPortal,
    loggingOut,
    user?.username,
    handleItemPress,
    handleLogout,
    handleLogoutAll,
    dockDrag.handleResetDefaults,
  ]);

  const filteredSections = useMemo(() => {
    if (!search.trim()) return sections;
    const q = search.toLowerCase();
    return sections
      .map((sec) => ({
        ...sec,
        items: sec.items.filter(
          (item) =>
            item.label.toLowerCase().includes(q) ||
            item.subtitle?.toLowerCase().includes(q) ||
            sec.category.toLowerCase().includes(q)
        ),
      }))
      .filter((sec) => sec.items.length > 0);
  }, [sections, search]);

  const pageBg = isDark ? '#000000' : theme.background;
  const primaryTextColor = isDark ? '#FFFFFF' : theme.text;
  const sectionHeaderColor = isDark ? '#A8A8A8' : theme.textSecondary;
  const leftIconColor = isDark ? '#F5F5F5' : orangeIconColor;
  const chevronColor = isDark ? '#737373' : theme.textMuted;
  const pressHighlightColor = isDark ? '#1A1A1A' : '#f1f5f9';
  const sectionBarColor = isDark ? '#1C1E21' : '#f1f5f9';

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: pageBg }]}
      edges={['top']}
      {...dockDrag.containerTouchProps}
    >
      {/* Header */}
      <View style={[styles.header, { backgroundColor: pageBg }]}>
        <Text style={[styles.headerTitle, { color: primaryTextColor }]}>
          Settings and controls
        </Text>
      </View>

      {/* Search Bar */}
      <View style={[styles.searchWrapper, { backgroundColor: pageBg }]}>
        <View
          style={[
            styles.searchBar,
            {
              backgroundColor: isDark ? '#1C1E21' : '#f8fafc',
              borderColor: isDark
                ? search
                  ? '#737373'
                  : 'transparent'
                : search
                  ? orangeAccent
                  : '#e2e8f0',
              borderWidth: isDark ? 0 : 1,
            },
          ]}
        >
          <Feather
            name="search"
            size={16}
            color={isDark ? '#A8A8A8' : orangeIconColor}
            style={styles.searchIcon}
          />
          <TextInput
            style={[styles.searchInput, { color: primaryTextColor }]}
            placeholder="Search chat, calendar, payments, challans..."
            placeholderTextColor={isDark ? '#A8A8A8' : theme.textMuted}
            value={search}
            onChangeText={setSearch}
            autoCorrect={false}
            clearButtonMode="while-editing"
          />
          {search.length > 0 && (
            <TouchableOpacity
              onPress={() => setSearch('')}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather name="x" size={16} color={chevronColor} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <ScrollView
        style={[styles.scrollView, { backgroundColor: pageBg }]}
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
        {!search && (
          <DockHoldOnboardingBanner
            visible={dockDrag.bannerVisible}
            tipNumber={dockDrag.bannerTipNumber}
            portal="client"
            onDismiss={dockDrag.dismissBanner}
            onResetDock={dockDrag.handleResetDefaults}
          />
        )}
        {/* Your Account Row (Matching Admin Portal) */}
        {!search && (
          <View style={styles.accountsCenterSection}>
            <View style={styles.sectionHeadingRow}>
              <Text style={[styles.sectionTitle, { color: sectionHeaderColor }]}>
                Your Account
              </Text>
            </View>
            <TouchableHighlight
              underlayColor={pressHighlightColor}
              onPress={() => {
                hapticFeedback.selection();
                router.push('/profile' as any);
              }}
            >
              <View style={styles.accountRow}>
                <View style={styles.avatarWrapper}>
                  {avatarUrl ? (
                    <Image
                      key={avatarUrl}
                      source={{ uri: avatarUrl }}
                      style={[
                        styles.avatarImg,
                        { borderColor: isDark ? '#262626' : avatarBorderColor },
                      ]}
                      onError={() => {
                        if (!triedProd) setTriedProd(true);
                        else setAvatarError(true);
                      }}
                    />
                  ) : (
                    <View
                      style={[
                        styles.avatarFallback,
                        {
                          backgroundColor: isDark ? '#1C1E21' : avatarFallbackBg,
                          borderColor: isDark ? '#262626' : avatarBorderColor,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.avatarText,
                          { color: isDark ? '#F5F5F5' : orangeIconColor },
                        ]}
                      >
                        {fullName.charAt(0).toUpperCase()}
                      </Text>
                    </View>
                  )}
                </View>

                <View style={styles.accountInfoCol}>
                  <View style={styles.nameRow}>
                    <Text
                      style={[styles.accountFullName, { color: primaryTextColor }]}
                      numberOfLines={1}
                    >
                      {fullName}
                    </Text>
                    <Feather
                      name="check-circle"
                      size={14}
                      color={isDark ? '#F5F5F5' : orangeAccent}
                      style={{ marginLeft: 5 }}
                    />
                  </View>
                  <Text
                    style={[
                      styles.accountSubText,
                      { color: isDark ? '#A8A8A8' : theme.textSecondary },
                    ]}
                    numberOfLines={1}
                  >
                    {userEmail}
                  </Text>
                  <View style={styles.badgeRow}>
                    <View
                      style={[
                        styles.tagPill,
                        {
                          backgroundColor: isDark ? '#1C1E21' : pillBg,
                          borderColor: isDark ? 'transparent' : pillBorder,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.tagText,
                          { color: isDark ? '#A8A8A8' : pillText },
                        ]}
                      >
                        #{clientIdLabel} • {roleDisplay}
                      </Text>
                    </View>
                  </View>
                </View>

                <Feather name="chevron-right" size={20} color={chevronColor} />
              </View>
            </TouchableHighlight>

            <View style={[styles.sectionDividerLine, { backgroundColor: sectionBarColor }]} />
          </View>
        )}

        {/* Flat Settings Sections */}
        {filteredSections.map((section, sIdx) => (
          <View key={section.category} style={styles.sectionBlock}>
            <View style={styles.sectionHeadingRow}>
              <Text style={[styles.sectionTitle, { color: sectionHeaderColor }]}>
                {section.category}
              </Text>
              <Text style={[styles.countBadge, { color: sectionHeaderColor }]}>
                {section.items.length}
              </Text>
            </View>

            {section.items.map((item) => {
              const isPinned = item.dockCandidate
                ? dockDrag.isRoutePinned(item.dockCandidate)
                : false;

              return (
              <TouchableHighlight
                key={item.id}
                underlayColor={pressHighlightColor}
                delayLongPress={300}
                onPress={() => {
                  if (!dockDrag.isDragging) item.onPress?.();
                }}
                onLongPress={
                  item.dockCandidate
                    ? (evt) => dockDrag.beginHold(evt, item.dockCandidate!)
                    : undefined
                }
              >
                <View style={styles.itemRow}>
                  <View style={styles.iconCol}>
                    <Feather
                      name={item.icon as any}
                      size={22}
                      color={item.destructive ? '#ef4444' : leftIconColor}
                    />
                  </View>

                  <View style={styles.titleCol}>
                    <Text
                      style={[
                        styles.itemTitle,
                        { color: item.destructive ? '#ef4444' : primaryTextColor },
                      ]}
                      numberOfLines={1}
                    >
                      {item.label}
                    </Text>
                  </View>

                  <View style={styles.rightCol}>
                    {isPinned && item.dockCandidate ? (
                      <TouchableOpacity
                        onPress={() => dockDrag.handleUnpinCandidate(item.dockCandidate!)}
                        hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                        style={[
                          styles.badgePill,
                          {
                            backgroundColor: isDark ? '#1C1E21' : Brand.orangeBg,
                            borderColor: isDark ? primaryAlpha(0.35) : Brand.orangeBorder,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.badgePillText,
                            { color: isDark ? Brand.lightOrange : Brand.orange },
                          ]}
                        >
                          Pinned ×
                        </Text>
                      </TouchableOpacity>
                    ) : dockDrag.showHoldPillOnRows && item.dockCandidate ? (
                      <View
                        style={[
                          styles.badgePill,
                          {
                            backgroundColor: isDark ? '#18181b' : '#f8fafc',
                            borderColor: isDark ? '#27272a' : '#e2e8f0',
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.badgePillText,
                            { color: isDark ? '#a1a1aa' : '#64748b' },
                          ]}
                        >
                          Hold
                        </Text>
                      </View>
                    ) : null}

                    {item.badge ? (
                      <View
                        style={[
                          styles.badgePill,
                          {
                            backgroundColor: isDark ? '#1C1E21' : Brand.orangeBg,
                            borderColor: isDark ? 'transparent' : Brand.orangeBorder,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.badgePillText,
                            { color: isDark ? '#F5F5F5' : Brand.orange },
                          ]}
                        >
                          {item.badge}
                        </Text>
                      </View>
                    ) : null}

                    {item.value ? (
                      <Text
                        style={[
                          styles.itemValueText,
                          { color: isDark ? '#A8A8A8' : theme.textSecondary },
                        ]}
                        numberOfLines={1}
                      >
                        {item.value}
                      </Text>
                    ) : null}

                    {item.badgeDot ? <View style={styles.badgeDot} /> : null}

                    {!item.destructive && (
                      <Feather name="chevron-right" size={20} color={chevronColor} />
                    )}
                  </View>
                </View>
              </TouchableHighlight>
              );
            })}

            {sIdx < filteredSections.length - 1 && (
              <View style={[styles.sectionDividerLine, { backgroundColor: sectionBarColor }]} />
            )}
          </View>
        ))}

        {filteredSections.length === 0 && (
          <View style={styles.emptySearchState}>
            <Feather name="search" size={32} color={chevronColor} />
            <Text style={[styles.emptySearchText, { color: sectionHeaderColor }]}>
              No settings or modules match &quot;{search}&quot;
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
                <View>
                  <Text style={[styles.modalTitle, { color: theme.text }]}>
                    Appearance
                  </Text>
                  <Text style={[styles.modalSubtitle, { color: theme.textSecondary }]}>
                    Choose how {APP_NAME} looks on your device
                  </Text>
                </View>
                <TouchableOpacity onPress={() => setShowThemeModal(false)}>
                  <Feather name="x" size={20} color={theme.textMuted} />
                </TouchableOpacity>
              </View>

              <View style={styles.themeOptionsList}>
                {(['system', 'light', 'dark'] as ThemeMode[]).map((mode) => {
                  const isSelected = themePreference === mode;
                  const iconName =
                    mode === 'system' ? 'smartphone' : mode === 'light' ? 'sun' : 'moon';
                  const title =
                    mode === 'system'
                      ? 'System Default'
                      : mode === 'light'
                        ? 'Light Mode'
                        : 'Dark Mode';
                  return (
                    <TouchableOpacity
                      key={mode}
                      activeOpacity={0.7}
                      onPress={async () => {
                        hapticFeedback.selection();
                        await setThemePreference(mode);
                        setShowThemeModal(false);
                      }}
                      style={[styles.themeOptionRow, { borderBottomColor: theme.border }]}
                    >
                      <View style={styles.themeOptionLeft}>
                        <Feather
                          name={iconName}
                          size={20}
                          color={theme.text}
                          style={{ marginRight: 12 }}
                        />
                        <Text style={[styles.themeOptionTitle, { color: theme.text }]}>
                          {title}
                        </Text>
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

      {/* 2. WORKSPACE / API SETUP MODAL */}
      <WorkspaceSetupModal
        visible={showApiModal}
        onClose={() => setShowApiModal(false)}
        canDismiss={true}
      />

      {/* 3. QUICK CLIENT MODULE BOTTOM SHEET */}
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
                  <View
                    style={[
                      styles.moduleIconBox,
                      { backgroundColor: avatarFallbackBg, borderColor: avatarBorderColor },
                    ]}
                  >
                    <Feather
                      name={activeModule.item.icon as any}
                      size={20}
                      color={orangeIconColor}
                    />
                  </View>
                  <View>
                    <Text style={[styles.modalTitle, { color: theme.text }]}>
                      {activeModule.item.label}
                    </Text>
                    <View
                      style={[
                        styles.tagPill,
                        { backgroundColor: pillBg, borderColor: pillBorder, marginTop: 2 },
                      ]}
                    >
                      <Text style={[styles.tagText, { color: pillText }]}>
                        {activeModule.category.toUpperCase()}
                      </Text>
                    </View>
                  </View>
                </View>
                <TouchableOpacity onPress={() => setActiveModule(null)}>
                  <Feather name="x" size={20} color={theme.textMuted} />
                </TouchableOpacity>
              </View>

              <Text style={[styles.modalDesc, { color: theme.textSecondary }]}>
                {activeModule.item.subtitle}
              </Text>

              <View style={styles.moduleDetailsList}>
                <View style={[styles.moduleDetailRow, { borderBottomColor: theme.border }]}>
                  <Text style={[styles.moduleDetailLabel, { color: theme.textSecondary }]}>
                    Module Code
                  </Text>
                  <Text style={[styles.moduleDetailValue, { color: theme.text }]}>
                    {activeModule.item.id.toUpperCase()}
                  </Text>
                </View>
                <View style={[styles.moduleDetailRow, { borderBottomColor: theme.border }]}>
                  <Text style={[styles.moduleDetailLabel, { color: theme.textSecondary }]}>
                    Portal
                  </Text>
                  <Text style={[styles.moduleDetailValue, { color: Brand.orange }]}>
                    Client Portal
                  </Text>
                </View>
                <View style={[styles.moduleDetailRow, { borderBottomColor: theme.border }]}>
                  <Text style={[styles.moduleDetailLabel, { color: theme.textSecondary }]}>
                    Status
                  </Text>
                  <Text style={[styles.moduleDetailValue, { color: '#16a34a' }]}>
                    Coming Soon on Mobile
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                activeOpacity={0.88}
                style={[styles.moduleActionBtn, { backgroundColor: Brand.orange }]}
                onPress={() => setActiveModule(null)}
              >
                <Text style={styles.moduleActionBtnText}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}

      {dockDrag.toastMessage ? (
        <View
          pointerEvents="none"
          style={[
            styles.dockToast,
            {
              bottom: Math.max(92, insets.bottom + 76),
              backgroundColor: isDark ? '#18181b' : '#0f172a',
            },
          ]}
        >
          <Feather name="layers" size={14} color={Brand.orange} />
          <Text style={styles.dockToastText}>{dockDrag.toastMessage}</Text>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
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
  searchIcon: { marginRight: 10 },
  searchInput: {
    flex: 1,
    fontSize: 15,
    height: '100%',
    padding: 0,
  },
  scrollView: { flex: 1 },
  scrollContent: { paddingBottom: 130 },
  accountsCenterSection: { paddingTop: 4 },
  accountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  avatarWrapper: { marginRight: 14 },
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
  avatarText: { fontSize: 20, fontWeight: '700' },
  accountInfoCol: { flex: 1 },
  nameRow: { flexDirection: 'row', alignItems: 'center' },
  accountFullName: { fontSize: 17, fontWeight: '700' },
  accountSubText: { fontSize: 13.5, marginTop: 2 },
  badgeRow: { flexDirection: 'row', marginTop: 5 },
  tagPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  tagText: { fontSize: 11.5, fontWeight: '700', letterSpacing: 0.2 },
  sectionBlock: { paddingTop: 4 },
  sectionHeadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 6,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.1,
    flex: 1,
  },
  countBadge: { fontSize: 12, fontWeight: '600' },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    paddingHorizontal: 16,
  },
  iconCol: {
    width: 30,
    alignItems: 'flex-start',
    marginRight: 12,
  },
  titleCol: {
    flex: 1,
    justifyContent: 'center',
    marginRight: 8,
  },
  itemTitle: {
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  rightCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  badgePill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    borderWidth: 1,
  },
  badgePillText: { fontSize: 11, fontWeight: '700' },
  itemValueText: { fontSize: 13, fontWeight: '500', maxWidth: 110 },
  badgeDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: Brand.orange,
  },
  sectionDividerLine: {
    height: 6,
    marginTop: 6,
  },
  emptySearchState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
    gap: 10,
  },
  emptySearchText: { fontSize: 14, fontWeight: '600' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'flex-end',
  },
  modalDismissOverlay: { flex: 1 },
  modalSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 32,
  },
  modalGrabber: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#52525b',
    alignSelf: 'center',
    marginBottom: 14,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  modalTitle: { fontSize: 18, fontWeight: '800' },
  modalSubtitle: { fontSize: 13, marginTop: 2 },
  modalDesc: { fontSize: 14, lineHeight: 20, marginBottom: 14 },
  themeOptionsList: { marginTop: 4 },
  themeOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 15,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  themeOptionLeft: { flexDirection: 'row', alignItems: 'center' },
  themeOptionTitle: { fontSize: 15.5, fontWeight: '600' },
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
    backgroundColor: '#FFFFFF',
  },
  moduleIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moduleDetailsList: { marginBottom: 18 },
  moduleDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 11,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  moduleDetailLabel: { fontSize: 13, fontWeight: '600' },
  moduleDetailValue: { fontSize: 13, fontWeight: '700' },
  moduleActionBtn: {
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  moduleActionBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  dockToast: {
    position: 'absolute',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    zIndex: 999,
  },
  dockToastText: {
    color: '#ffffff',
    fontSize: 12.5,
    fontWeight: '700',
  },
});
