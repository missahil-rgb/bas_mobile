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
import {
  DockHoldOnboardingBanner,
} from '../../components/navigation/DockDragAndHintUI';
import { useSettingsDockDrag } from '../../hooks/useSettingsDockDrag';
import { buildFileUrl, getProductionFileUrl } from '../../utils/fileHelper';
import {
  extractHostname,
  APP_NAME,
  COMPANY_FULL_NAME,
} from '../../config/api';
import { WorkspaceSetupModal } from '../../components/workspace/WorkspaceSetupModal';
import {
  ADMIN_MENU_STRUCTURE,
  AdminMenuItem,
  hasAdminMenuAccess,
  isImplementedAdminRoute,
} from '../../admin/data/adminSidebarData';

interface AdminSettingItem extends AdminMenuItem {
  value?: string;
  badgeDot?: boolean;
  destructive?: boolean;
  dockCandidate?: DockTabConfig;
  onPress?: () => void;
}

interface AdminSettingCategory {
  category: string;
  icon: string;
  items: AdminSettingItem[];
}

export default function AdminSettingsScreen() {
  const { user, portal, logout, apiUrl, hasCapability, refreshUser, refreshPermissions } = useAuth();
  const { totalUnreadCount: chatUnreadCount } = useChat();
  const { theme, isDark, themePreference, setThemePreference } = useTheme();
  const { onScroll: onTabBarScroll } = useTabBarScroll();
  const dockDrag = useSettingsDockDrag('admin');
  const router = useRouter();
  const insets = useSafeAreaInsets();

  // Search state
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  // Sync latest permissions on mount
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
      console.warn('Admin settings refresh error:', e);
    } finally {
      setRefreshing(false);
    }
  }, [refreshUser, refreshPermissions]);

  // Modals
  const [showThemeModal, setShowThemeModal] = useState(false);
  const [showApiModal, setShowApiModal] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  // Quick module sheet
  const [activeModule, setActiveModule] = useState<{
    item: AdminMenuItem;
    category: string;
  } | null>(null);

  const fullName = user?.firstName
    ? `${user.firstName} ${user.lastName || ''}`.trim()
    : user?.name || user?.username || 'Super Administrator';

  const [avatarError, setAvatarError] = useState(false);
  const [triedProd, setTriedProd] = useState(false);

  const avatarUrl = useMemo(() => {
    if (!user?.profilePicture || avatarError) return null;
    if (triedProd) return getProductionFileUrl(user.profilePicture);
    return buildFileUrl(user.profilePicture, apiUrl);
  }, [user?.profilePicture, apiUrl, avatarError, triedProd]);

  const userEmail = user?.email || `${user?.username || 'admin'}@bas.internal`;
  const employeeId = user?.employeeId || user?.id?.substring(0, 8).toUpperCase() || 'ADMIN-01';
  const roleDisplay = (portal || 'admin').toUpperCase();
  const cleanApiHost = extractHostname(apiUrl) || 'localhost';

  // Professional Orange Accent Tokens (Harmonized with Employee settings)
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
      if (window.confirm('Sign out of Administrator Console?')) {
        await performSignOut();
      }
    } else {
      Alert.alert(
        'Sign Out',
        'Sign out of Administrator Console?',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Sign Out',
            style: 'destructive',
            onPress: performSignOut,
          },
        ]
      );
    }
  };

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

  const handleItemPress = (item: AdminMenuItem, categoryName: string) => {
    if (item.to && item.to !== '/admin/settings' && isImplementedAdminRoute(item.to)) {
      router.push(item.to as any);
      return;
    }
    setActiveModule({ item, category: categoryName });
  };

  // Master Categories: Capability-filtered Admin Modules + App Preferences + Account
  const sections: AdminSettingCategory[] = useMemo(() => {
    const adminSections: AdminSettingCategory[] = ADMIN_MENU_STRUCTURE.map((cat) => ({
      category: cat.category,
      icon: cat.icon,
      items: cat.items
        .filter((it) => hasAdminMenuAccess(it, hasCapability))
        .map((it) => {
          const pinnable =
            Boolean(it.to) && it.to !== '/admin/settings' && isImplementedAdminRoute(it.to);
          return {
            ...it,
            badge:
              it.id === 'chat' && chatUnreadCount > 0
                ? `${chatUnreadCount > 99 ? '99+' : chatUnreadCount} New`
                : it.badge,
            badgeDot: it.id === 'chat' && chatUnreadCount > 0 ? true : undefined,
            dockCandidate: pinnable && it.to
              ? buildDockTabFromSettingsItem(
                  { id: it.id, label: it.label, icon: it.icon, to: it.to },
                  'admin'
                )
              : undefined,
            onPress: () => handleItemPress(it, cat.category),
          };
        }),
    })).filter((cat) => cat.items.length > 0);

    const systemPreferencesSection: AdminSettingCategory = {
      category: 'App Settings & Preferences',
      icon: 'sliders',
      items: [
        {
          id: 'appearance',
          label: 'Appearance',
          subtitle: 'Dark mode, light mode, or system default',
          icon: isDark ? 'moon' : 'sun',
          value: getThemeLabel(themePreference),
          onPress: () => setShowThemeModal(true),
        },
        {
          id: 'api-server',
          label: 'Server Endpoint',
          subtitle: apiUrl,
          icon: 'server',
          value: cleanApiHost,
          badgeDot: true,
          onPress: () => setShowApiModal(true),
        },
        {
          id: 'reset-dock',
          label: 'Reset Liquid Crystal Glass',
          subtitle: 'Restore default 5 bottom navigation tabs',
          icon: 'rotate-ccw',
          onPress: dockDrag.handleResetDefaults,
        },
        {
          id: 'about',
          label: `About ${APP_NAME}`,
          subtitle: `${COMPANY_FULL_NAME} Enterprise Console`,
          icon: 'info',
          value: 'v1.4.2',
          onPress: () =>
            Alert.alert(
              APP_NAME,
              `${COMPANY_FULL_NAME} Enterprise Mobile Platform.\n\nVersion 1.4.2\nAdmin Console • All rights reserved.`
            ),
        },
      ],
    };

    const accountActionsSection: AdminSettingCategory = {
      category: 'Account Actions',
      icon: 'user-x',
      items: [
        {
          id: 'logout',
          label: loggingOut ? 'Signing out...' : `Sign out ${user?.username || 'admin'}`.trim(),
          subtitle: 'End active administrator session on this device',
          icon: 'log-out',
          destructive: true,
          onPress: handleLogout,
        },
      ],
    };

    return [...adminSections, systemPreferencesSection, accountActionsSection];
  }, [
    themePreference,
    isDark,
    apiUrl,
    cleanApiHost,
    loggingOut,
    user?.username,
    user,
    hasCapability,
    router,
    chatUnreadCount,
    dockDrag.handleResetDefaults,
  ]);

  // Search filtering across categories, items, and subtitles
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
      {/* Header with Title (Clean Minimal Instagram / Staff Style) */}
      <View style={[styles.header, { backgroundColor: pageBg }]}>
        <Text style={[styles.headerTitle, { color: primaryTextColor }]}>Settings and controls</Text>
      </View>

      {/* Clean Minimal Search Input */}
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
            placeholder="Search 50+ admin modules, HR, CRM, IMS..."
            placeholderTextColor={isDark ? '#A8A8A8' : theme.textMuted}
            value={search}
            onChangeText={setSearch}
            autoCorrect={false}
            clearButtonMode="while-editing"
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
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
        {/* 3-Time Onboarding Hint Banner for Liquid Crystal Glass Hold & Drop */}
        {!search && (
          <DockHoldOnboardingBanner
            visible={dockDrag.bannerVisible}
            tipNumber={dockDrag.bannerTipNumber}
            portal="admin"
            onDismiss={dockDrag.dismissBanner}
            onResetDock={dockDrag.handleResetDefaults}
          />
        )}

        {/* Accounts Center Row (Pure Flat, no outer card box) */}
        {!search && (
          <View style={styles.accountsCenterSection}>
            <View style={styles.sectionHeadingRow}>
              <Text style={[styles.sectionTitle, { color: sectionHeaderColor }]}>Your Account</Text>
            </View>
            <TouchableHighlight
              underlayColor={pressHighlightColor}
              onPress={() => router.push('/profile' as any)}
            >
              <View style={styles.accountRow}>
                {/* Profile Avatar */}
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
                        if (!triedProd) {
                          setTriedProd(true);
                        } else {
                          setAvatarError(true);
                        }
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
                    <Text style={[styles.accountFullName, { color: primaryTextColor }]} numberOfLines={1}>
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
                        #{employeeId} • {roleDisplay}
                      </Text>
                    </View>
                  </View>
                </View>

                <Feather name="chevron-right" size={20} color={chevronColor} />
              </View>
            </TouchableHighlight>

            {/* Section Partition Bar */}
            <View style={[styles.sectionDividerLine, { backgroundColor: sectionBarColor }]} />
          </View>
        )}

        {/* Flat Settings Sections (Instagram Dark Mode Style) */}
        {filteredSections.map((section, sIdx) => (
          <View key={section.category} style={styles.sectionBlock}>
            {/* Muted Section Header */}
            <View style={styles.sectionHeadingRow}>
              <Text style={[styles.sectionTitle, { color: sectionHeaderColor }]}>
                {section.category}
              </Text>
              <Text style={[styles.countBadge, { color: sectionHeaderColor }]}>
                {section.items.length}
              </Text>
            </View>

            {/* List Rows - Completely Flat, No thin lines between rows */}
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
                  {/* Monochrome Icon */}
                  <View style={styles.iconCol}>
                    <Feather
                      name={item.icon as any}
                      size={22}
                      color={item.destructive ? '#ef4444' : leftIconColor}
                    />
                  </View>

                  {/* Title Column */}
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

                  {/* Right Side: Pinned / Hold Hint / Badge Pill, Value, Dot, Chevron */}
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
                      >
                        {item.value}
                      </Text>
                    ) : null}

                    {item.badgeDot ? (
                      <View style={[styles.blueDot, { backgroundColor: Brand.orange }]} />
                    ) : null}

                    <Feather name="chevron-right" size={20} color={chevronColor} />
                  </View>
                </View>
              </TouchableHighlight>
              );
            })}

            {/* Section Partition Bar */}
            {sIdx < filteredSections.length - 1 && (
              <View style={[styles.sectionDividerLine, { backgroundColor: sectionBarColor }]} />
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

      {/* 1. THEME SELECTION BOTTOM SHEET MODAL */}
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

      {/* 3. QUICK ADMIN MODULE BOTTOM SHEET */}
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
                    <Feather name={activeModule.item.icon as any} size={20} color={orangeIconColor} />
                  </View>
                  <View>
                    <Text style={[styles.modalTitle, { color: theme.text }]}>{activeModule.item.label}</Text>
                    <View style={[styles.tagPill, { backgroundColor: pillBg, borderColor: pillBorder, marginTop: 2 }]}>
                      <Text style={[styles.tagText, { color: pillText }]}>{activeModule.category.toUpperCase()}</Text>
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
                  <Text style={[styles.moduleDetailLabel, { color: theme.textSecondary }]}>Module Code</Text>
                  <Text style={[styles.moduleDetailValue, { color: theme.text }]}>{activeModule.item.id.toUpperCase()}</Text>
                </View>
                <View style={[styles.moduleDetailRow, { borderBottomColor: theme.border }]}>
                  <Text style={[styles.moduleDetailLabel, { color: theme.textSecondary }]}>Access Role</Text>
                  <Text style={[styles.moduleDetailValue, { color: Brand.orange }]}>Super Administrator</Text>
                </View>
                <View style={[styles.moduleDetailRow, { borderBottomColor: theme.border }]}>
                  <Text style={[styles.moduleDetailLabel, { color: theme.textSecondary }]}>Cloud Connectivity</Text>
                  <Text style={[styles.moduleDetailValue, { color: '#16a34a' }]}>Live & Synced</Text>
                </View>
              </View>

              <TouchableOpacity
                activeOpacity={0.88}
                style={[styles.moduleActionBtn, { backgroundColor: Brand.orange }]}
                onPress={() => {
                  const targetTo = activeModule.item.to;
                  setActiveModule(null);
                  if (
                    targetTo &&
                    targetTo !== '/admin/settings' &&
                    isImplementedAdminRoute(targetTo)
                  ) {
                    router.push(targetTo as any);
                  }
                }}
              >
                <Text style={styles.moduleActionBtnText}>
                  {activeModule.item.to &&
                    activeModule.item.to !== '/admin/settings' &&
                    isImplementedAdminRoute(activeModule.item.to)
                    ? 'Open Module'
                    : 'Close'}
                </Text>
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

  /* Search Bar */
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

  /* Accounts Center Row */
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
    paddingTop: 4,
  },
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
  countBadge: {
    fontSize: 12,
    fontWeight: '600',
  },

  /* Item Row - Pure Flat, No Outer Boxes */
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
  itemSubtitle: {
    fontSize: 12.5,
    marginTop: 2,
    lineHeight: 16,
  },
  rightCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  badgePill: {
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 8,
    borderWidth: 1,
  },
  badgePillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  itemValueText: {
    fontSize: 14,
    fontWeight: '500',
    marginRight: 4,
  },
  blueDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: Brand.orange,
    marginRight: 4,
  },

  /* Section Separation Bar */
  sectionDividerLine: {
    height: 6,
    marginTop: 6,
    marginBottom: 4,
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
