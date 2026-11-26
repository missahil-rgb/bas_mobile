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
  Platform,
  RefreshControl,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Brand } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { useTheme, ThemeMode } from '../../hooks/useTheme';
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
  AdminMenuCategory,
} from '../../admin/data/adminSidebarData';

interface AdminSettingItem extends AdminMenuItem {
  value?: string;
  badgeDot?: boolean;
  destructive?: boolean;
  onPress?: () => void;
}

interface AdminSettingCategory {
  category: string;
  icon: string;
  items: AdminSettingItem[];
}

export default function AdminSettingsScreen() {
  const { user, portal, logout, apiUrl, refreshUser, refreshPermissions } = useAuth();
  const { theme, isDark, themePreference, setThemePreference } = useTheme();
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
  const orangeIconColor = isDark ? '#fb923c' : '#ea580c';
  const avatarBorderColor = isDark ? 'rgba(249, 115, 22, 0.45)' : '#fed7aa';
  const avatarFallbackBg = isDark ? 'rgba(249, 115, 22, 0.12)' : '#fff7ed';
  const pillBg = isDark ? 'rgba(249, 115, 22, 0.10)' : '#fff7ed';
  const pillBorder = isDark ? 'rgba(249, 115, 22, 0.22)' : '#ffedd5';
  const pillText = isDark ? '#fb923c' : '#c2410c';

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
    if (item.id === 'attendance' || item.to === '/admin/attendance') {
      router.push('/admin/attendance' as any);
      return;
    }
    if (item.id === 'referrals' || item.to === '/admin/referrals') {
      router.push('/admin/referrals' as any);
      return;
    }
    if (item.id === 'reimbursements' || item.to === '/admin/reimbursements') {
      router.push('/admin/reimbursements' as any);
      return;
    }
    if (item.id === 'leaves' || item.to === '/admin/leaves') {
      router.push('/admin/leaves' as any);
      return;
    }
    if (item.id === 'assets' || item.to === '/admin/assets') {
      router.push('/admin/assets' as any);
      return;
    }
    if (item.id === 'grievance' || item.id === 'grievances' || item.to === '/admin/grievances') {
      router.push('/admin/grievances' as any);
      return;
    }
    if (item.id === 'payroll' || item.to === '/admin/payroll') {
      router.push('/admin/payroll' as any);
      return;
    }
    if (item.id === 'roles' || item.to === '/admin/roles') {
      router.push('/admin/roles' as any);
      return;
    }
    if (item.id === 'ip-mgmt' || item.to === '/admin/attendance-controls') {
      router.push('/admin/attendance-controls' as any);
      return;
    }
    if (item.id === 'holidays' || item.to === '/admin/holidays') {
      router.push('/admin/holidays' as any);
      return;
    }
    if (item.id === 'tally-sync' || item.to === '/admin/tally') {
      router.push('/admin/tally' as any);
      return;
    }
    if (item.id === 'notifications' || item.to === '/admin/notifications') {
      router.push('/admin/notifications' as any);
      return;
    }
    if (item.id === 'help' || item.to === '/admin/help') {
      router.push('/admin/help' as any);
      return;
    }
    if (item.id === 'complaints' || item.to === '/admin/complaints') {
      router.push('/admin/complaints' as any);
      return;
    }
    if (item.id === 'payments' || item.to === '/admin/payments') {
      router.push('/admin/payments' as any);
      return;
    }
    if (item.to) {
      if (
        item.to === '/admin' ||
        item.to === '/admin/employees' ||
        item.to === '/admin/approvals' ||
        item.to === '/admin/crm' ||
        item.to === '/admin/penalties' ||
        item.to === '/admin/penalty' ||
        item.to === '/admin/referrals' ||
        item.to === '/admin/payroll' ||
        item.to === '/admin/roles' ||
        item.to === '/admin/attendance-controls' ||
        item.to === '/admin/holidays' ||
        item.to === '/admin/tally' ||
        item.to === '/admin/notifications' ||
        item.to === '/admin/help' ||
        item.to === '/admin/complaints' ||
        item.to === '/admin/payments'
      ) {
        router.push(item.to as any);
        return;
      }
    }
    setActiveModule({ item, category: categoryName });
  };

  // Master Categories: 7 Admin Modules + App Preferences + Account
  const sections: AdminSettingCategory[] = useMemo(() => {
    const adminSections: AdminSettingCategory[] = ADMIN_MENU_STRUCTURE.map((cat) => ({
      category: cat.category,
      icon: cat.icon,
      items: cat.items.map((it) => ({
        ...it,
        onPress: () => handleItemPress(it, cat.category),
      })),
    }));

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
    router,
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

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]} edges={['top']}>
      {/* Header with Title (Clean Minimal Instagram / Staff Style) */}
      <View style={[styles.header, { backgroundColor: theme.background }]}>
        <Text style={[styles.headerTitle, { color: theme.text }]}>Settings and controls</Text>
      </View>

      {/* Clean Minimal Search Input with Warm Orange Accent */}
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
            placeholder="Search 50+ admin modules, HR, CRM, IMS..."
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
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={Brand.orange}
            colors={[Brand.orange]}
          />
        }
      >
        {/* Accounts Center Row (Pure Flat, no outer card box) */}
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
          <View key={section.category} style={styles.sectionBlock}>
            {/* Clean Section Header with Warm Vertical Orange Accent Bar */}
            <View style={styles.sectionHeadingRow}>
              <View style={styles.headingAccentBar} />
              <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>{section.category}</Text>
              <Text style={[styles.countBadge, { color: orangeIconColor }]}>
                {section.items.length}
              </Text>
            </View>

            {/* List Rows - Completely Flat, NO outer card box */}
            {section.items.map((item) => (
              <TouchableOpacity
                key={item.id}
                activeOpacity={0.65}
                onPress={item.onPress}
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

                {/* Title Column */}
                <View style={styles.titleCol}>
                  <Text
                    style={[
                      styles.itemTitle,
                      { color: item.destructive ? '#ef4444' : theme.text },
                    ]}
                    numberOfLines={1}
                  >
                    {item.label}
                  </Text>
                </View>

                {/* Right Side: Badge Pill, Value, Dot, Chevron */}
                <View style={styles.rightCol}>
                  {item.badge ? (
                    <View
                      style={[
                        styles.badgePill,
                        {
                          backgroundColor: isDark ? 'rgba(249,115,22,0.12)' : '#fff7ed',
                          borderColor: isDark ? 'rgba(249,115,22,0.25)' : '#ffedd5',
                        },
                      ]}
                    >
                      <Text style={[styles.badgePillText, { color: Brand.orange }]}>
                        {item.badge}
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
                </View>
              </TouchableOpacity>
            ))}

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
                  if (targetTo) {
                    if (
                      targetTo === '/admin' ||
                      targetTo === '/admin/employees' ||
                      targetTo === '/admin/approvals' ||
                      targetTo === '/admin/crm' ||
                      targetTo === '/admin/penalties' ||
                      targetTo === '/admin/referrals' ||
                      targetTo === '/admin/payroll' ||
                      targetTo === '/admin/roles' ||
                      targetTo === '/admin/attendance-controls' ||
                      targetTo === '/admin/holidays' ||
                      targetTo === '/admin/tally' ||
                      targetTo === '/admin/notifications' ||
                      targetTo === '/admin/help' ||
                      targetTo === '/admin/complaints' ||
                      targetTo === '/admin/payments'
                    ) {
                      router.push(targetTo as any);
                      return;
                    }
                  }
                }}
              >
                <Text style={styles.moduleActionBtnText}>
                  {activeModule.item.to && (
                    activeModule.item.to === '/admin' ||
                    activeModule.item.to === '/admin/employees' ||
                    activeModule.item.to === '/admin/approvals' ||
                    activeModule.item.to === '/admin/crm' ||
                    activeModule.item.to === '/admin/penalties' ||
                    activeModule.item.to === '/admin/referrals' ||
                    activeModule.item.to === '/admin/payroll' ||
                    activeModule.item.to === '/admin/roles' ||
                    activeModule.item.to === '/admin/attendance-controls' ||
                    activeModule.item.to === '/admin/holidays' ||
                    activeModule.item.to === '/admin/tally' ||
                    activeModule.item.to === '/admin/notifications' ||
                    activeModule.item.to === '/admin/help' ||
                    activeModule.item.to === '/admin/complaints' ||
                    activeModule.item.to === '/admin/payments'
                  ) ? 'Open Module' : 'Close'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}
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
    flex: 1,
  },
  countBadge: {
    fontSize: 12,
    fontWeight: '700',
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
});
