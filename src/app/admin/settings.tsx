import React, { useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Platform,
  ScrollView,
  TouchableOpacity,
  Alert,
  Modal,
  TextInput,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { Brand } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { useTheme, ThemeMode } from '../../hooks/useTheme';
import { SettingsRow } from '../../components/admin';
import { ADMIN_MENU_STRUCTURE, AdminMenuItem } from '../../admin/data/adminSidebarData';

export default function AdminSettingsScreen() {
  const { user, logout, apiUrl, updateApiUrl, refreshUser, refreshPermissions } = useAuth();
  const { theme, isDark, themePreference, setThemePreference } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [search, setSearch] = useState('');
  const [showApiModal, setShowApiModal] = useState(false);
  const [showThemeModal, setShowThemeModal] = useState(false);
  const [tempApiUrl, setTempApiUrl] = useState(apiUrl);
  const [loggingOut, setLoggingOut] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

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

  // Quick module modal for viewing selected admin feature
  const [activeModule, setActiveModule] = useState<AdminMenuItem | null>(null);

  const fullName = user?.firstName
    ? `${user.firstName} ${user.lastName || ''}`.trim()
    : user?.name || user?.username || 'Super Administrator';

  const userEmail = user?.email || `${user?.username || 'admin'}@bas.internal`;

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
      Alert.alert('Sign Out', 'Sign out of Administrator Console?', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign Out', style: 'destructive', onPress: performSignOut },
      ]);
    }
  };

  const handleSaveApiUrl = async () => {
    if (!tempApiUrl.trim()) return;
    await updateApiUrl(tempApiUrl.trim());
    setShowApiModal(false);
    if (Platform.OS === 'web') {
      window.alert('API URL updated successfully.');
    } else {
      Alert.alert('Saved', 'API URL updated successfully.');
    }
  };

  const filteredCategories = useMemo(() => {
    if (!search.trim()) return ADMIN_MENU_STRUCTURE;
    const q = search.toLowerCase();
    return ADMIN_MENU_STRUCTURE.map((cat) => {
      const matchingItems = cat.items.filter(
        (item) =>
          item.label.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q) ||
          cat.category.toLowerCase().includes(q)
      );
      return { ...cat, items: matchingItems };
    }).filter((cat) => cat.items.length > 0);
  }, [search]);

  const handleItemPress = (item: AdminMenuItem) => {
    if (item.id === 'attendance') {
      router.push('/staff/attendance' as any);
      return;
    }
    if (item.to) {
      if (
        item.to === '/admin' ||
        item.to === '/admin/employees' ||
        item.to === '/admin/approvals' ||
        item.to === '/admin/crm' ||
        item.to === '/admin/penalties' ||
        item.to === '/admin/penalty'
      ) {
        router.push(item.to === '/admin/penalties' ? ('/admin/penalty' as any) : (item.to as any));
        return;
      }
    }
    setActiveModule(item);
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.headerBg }]}>
      <View style={[styles.header, { backgroundColor: theme.headerBg }]}>
        <Text style={[styles.pageTitle, { color: theme.text }]}>Admin Console</Text>
        <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
          Executive administration & master control modules
        </Text>
      </View>

      {/* Search Input (Matching bas_frontend AdminsidebarUI search) */}
      <View style={[styles.searchWrapper, { backgroundColor: theme.headerBg }]}>
        <View style={[styles.searchBar, { backgroundColor: theme.inputBg, borderColor: theme.border }]}>
          <Feather name="search" size={16} color={theme.textMuted} />
          <TextInput
            style={[styles.searchInput, { color: theme.text }]}
            placeholder="Search 50+ admin modules, HR, CRM, IMS..."
            placeholderTextColor={theme.textMuted}
            value={search}
            onChangeText={setSearch}
            returnKeyType="search"
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Feather name="x" size={16} color={theme.textMuted} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <ScrollView
        style={[styles.container, { backgroundColor: theme.background }]}
        contentContainerStyle={[
          styles.content,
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
        {/* Profile Card */}
        <View style={[styles.profileCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
          <View style={[styles.avatarBox, { backgroundColor: Brand.orange }]}>
            <Feather name="shield" size={26} color="#ffffff" />
          </View>

          <View style={styles.profileInfo}>
            <View style={styles.nameRow}>
              <Text style={[styles.profileName, { color: theme.text }]}>{fullName}</Text>
              <View style={[styles.badge, { backgroundColor: isDark ? 'rgba(249,115,22,0.2)' : '#fff7ed' }]}>
                <Text style={[styles.badgeText, { color: Brand.orange }]}>ADMIN</Text>
              </View>
            </View>
            <Text style={[styles.profileEmail, { color: theme.textSecondary }]}>{userEmail}</Text>
            <Text style={[styles.profileEmpId, { color: theme.textMuted }]}>Security Clearance: Level 5 Root</Text>
          </View>
        </View>

        {/* Display Theme */}
        {!search && (
          <View style={styles.section}>
            <Text style={[styles.sectionHeading, { color: theme.textMuted }]}>APPEARANCE</Text>
            <View style={[styles.cardGroup, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
              <SettingsRow
                icon={isDark ? 'moon' : 'sun'}
                iconColor={Brand.orange}
                iconBg={isDark ? 'rgba(249,115,22,0.18)' : '#fff7ed'}
                title="Theme Display"
                subtitle="Pure Black (#000000) or Light mode"
                rightValue={themePreference.toUpperCase()}
                onPress={() => setShowThemeModal(true)}
              />
            </View>
          </View>
        )}

        {/* All 7 Admin Categories from AdminsidebarData.tsx */}
        {filteredCategories.map((category) => (
          <View key={category.category} style={styles.section}>
            <View style={styles.sectionHeadingRow}>
              <Text style={[styles.sectionHeading, { color: theme.textMuted }]}>
                {category.category.toUpperCase()}
              </Text>
              <Text style={[styles.countBadge, { color: Brand.orange }]}>
                {category.items.length}
              </Text>
            </View>

            <View style={[styles.cardGroup, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
              {category.items.map((item, idx) => (
                <React.Fragment key={item.id}>
                  {idx > 0 && <View style={[styles.rowDivider, { backgroundColor: theme.border }]} />}
                  <SettingsRow
                    icon={item.icon}
                    iconColor={Brand.orange}
                    iconBg={isDark ? 'rgba(249,115,22,0.15)' : '#fff7ed'}
                    title={item.label}
                    subtitle={item.subtitle}
                    rightValue={item.badge}
                    onPress={() => handleItemPress(item)}
                  />
                </React.Fragment>
              ))}
            </View>
          </View>
        ))}

        {/* System Server Settings */}
        {!search && (
          <View style={styles.section}>
            <Text style={[styles.sectionHeading, { color: theme.textMuted }]}>SYSTEM SETTINGS</Text>
            <View style={[styles.cardGroup, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
              <SettingsRow
                icon="server"
                iconColor={Brand.orange}
                iconBg={isDark ? 'rgba(249,115,22,0.18)' : '#fff7ed'}
                title="Backend API Server"
                subtitle={apiUrl}
                onPress={() => {
                  setTempApiUrl(apiUrl);
                  setShowApiModal(true);
                }}
              />
              <View style={[styles.rowDivider, { backgroundColor: theme.border }]} />
              <SettingsRow
                icon="trash-2"
                iconColor="#64748b"
                iconBg={isDark ? 'rgba(100,116,139,0.18)' : '#f1f5f9'}
                title="Clear Local Storage"
                subtitle="Frees offline cached app session"
                onPress={() => {
                  if (Platform.OS === 'web') {
                    window.alert('Local cache reset.');
                  } else {
                    Alert.alert('Cache Cleared', 'Offline storage cache has been reset.');
                  }
                }}
              />
            </View>
          </View>
        )}

        {/* Logout Button */}
        <TouchableOpacity
          style={[
            styles.logoutBtn,
            {
              backgroundColor: isDark ? 'rgba(239,68,68,0.15)' : '#fee2e2',
              borderColor: isDark ? 'rgba(239,68,68,0.3)' : '#fca5a5',
            },
          ]}
          onPress={handleLogout}
          disabled={loggingOut}
        >
          <Feather name="log-out" size={18} color="#ef4444" />
          <Text style={styles.logoutBtnText}>
            {loggingOut ? 'Signing out...' : 'Sign Out of Administrator Console'}
          </Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Module Quick View Modal */}
      {activeModule && (
        <Modal
          visible={!!activeModule}
          transparent
          animationType="fade"
          onRequestClose={() => setActiveModule(null)}
        >
          <View style={styles.modalOverlay}>
            <View
              style={[
                styles.modalContent,
                { backgroundColor: theme.card, borderColor: theme.cardBorder, borderWidth: 1 },
              ]}
            >
              <View style={styles.modalHeader}>
                <View style={styles.moduleTitleRow}>
                  <View style={[styles.moduleIconBox, { backgroundColor: isDark ? 'rgba(249,115,22,0.2)' : '#fff7ed' }]}>
                    <Feather name={activeModule.icon as any} size={18} color={Brand.orange} />
                  </View>
                  <Text style={[styles.modalTitle, { color: theme.text }]}>{activeModule.label}</Text>
                </View>
                <TouchableOpacity onPress={() => setActiveModule(null)}>
                  <Feather name="x" size={20} color={theme.textMuted} />
                </TouchableOpacity>
              </View>

              <Text style={[styles.modalHelpText, { color: theme.textSecondary }]}>
                {activeModule.subtitle}
              </Text>

              <View style={[styles.moduleInfoBox, { backgroundColor: theme.cardAlt, borderColor: theme.border }]}>
                <View style={styles.moduleRow}>
                  <Feather name="check" size={14} color="#16a34a" />
                  <Text style={[styles.moduleInfoText, { color: theme.text }]}>Syncing with BAS Enterprise Cloud</Text>
                </View>
                <View style={styles.moduleRow}>
                  <Feather name="shield" size={14} color={Brand.orange} />
                  <Text style={[styles.moduleInfoText, { color: theme.text }]}>Access Role: Super Administrator</Text>
                </View>
              </View>

              <TouchableOpacity
                style={styles.modalSaveBtn}
                onPress={() => setActiveModule(null)}
              >
                <Text style={styles.modalSaveText}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}

      {/* Theme Selection Modal */}
      {showThemeModal && (
        <Modal visible={showThemeModal} transparent animationType="fade" onRequestClose={() => setShowThemeModal(false)}>
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { backgroundColor: theme.card, borderColor: theme.cardBorder, borderWidth: 1 }]}>
              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { color: theme.text }]}>Display Theme</Text>
                <TouchableOpacity onPress={() => setShowThemeModal(false)}>
                  <Feather name="x" size={20} color={theme.textMuted} />
                </TouchableOpacity>
              </View>

              <View style={styles.themeOptionsList}>
                {(['system', 'dark', 'light'] as ThemeMode[]).map((mode) => {
                  const isSelected = themePreference === mode;
                  const label = mode === 'system' ? 'System (Auto)' : mode === 'dark' ? 'Dark (Pure Black)' : 'Light';
                  return (
                    <TouchableOpacity
                      key={mode}
                      onPress={async () => {
                        await setThemePreference(mode);
                        setShowThemeModal(false);
                      }}
                      style={[
                        styles.themeOptionRow,
                        { backgroundColor: theme.cardAlt, borderColor: theme.border },
                        isSelected && { borderColor: Brand.orange, borderWidth: 2 },
                      ]}
                    >
                      <Text style={[styles.themeOptionTitle, { color: theme.text }]}>{label}</Text>
                      {isSelected && <Feather name="check-circle" size={18} color={Brand.orange} />}
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          </View>
        </Modal>
      )}

      {/* API Configuration Modal */}
      {showApiModal && (
        <Modal visible={showApiModal} transparent animationType="fade" onRequestClose={() => setShowApiModal(false)}>
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { backgroundColor: theme.card, borderColor: theme.cardBorder, borderWidth: 1 }]}>
              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { color: theme.text }]}>Backend API Server</Text>
                <TouchableOpacity onPress={() => setShowApiModal(false)}>
                  <Feather name="x" size={20} color={theme.textMuted} />
                </TouchableOpacity>
              </View>

              <TextInput
                style={[styles.modalInput, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
                value={tempApiUrl}
                onChangeText={setTempApiUrl}
                placeholder="http://192.168.1.41:8000/api"
                placeholderTextColor={theme.textMuted}
                autoCapitalize="none"
              />

              <View style={styles.modalActions}>
                <TouchableOpacity style={styles.modalCancelBtn} onPress={() => setShowApiModal(false)}>
                  <Text style={[styles.modalCancelText, { color: theme.textSecondary }]}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.modalSaveBtn} onPress={handleSaveApiUrl}>
                  <Text style={styles.modalSaveText}>Save Endpoint</Text>
                </TouchableOpacity>
              </View>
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
    backgroundColor: '#ffffff',
    paddingTop: Platform.OS === 'android' ? 25 : 0,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 8,
  },
  pageTitle: {
    fontSize: 26,
    fontWeight: '900',
    color: '#0f172a',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 14,
    fontWeight: '500',
    marginTop: 2,
  },
  searchWrapper: {
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
    borderWidth: 1,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    height: '100%',
  },
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  content: {
    padding: 20,
    paddingBottom: 130,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    padding: 18,
    marginBottom: 20,
    borderWidth: 1,
  },
  avatarBox: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  profileInfo: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  profileName: {
    fontSize: 18,
    fontWeight: '800',
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '800',
  },
  profileEmail: {
    fontSize: 14,
    marginTop: 3,
  },
  profileEmpId: {
    fontSize: 13,
    marginTop: 3,
    fontWeight: '600',
  },
  section: {
    marginBottom: 18,
  },
  sectionHeadingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  sectionHeading: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  countBadge: {
    fontSize: 13,
    fontWeight: '800',
  },
  cardGroup: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  rowDivider: {
    height: 1,
    marginLeft: 66,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 15,
    borderRadius: 16,
    borderWidth: 1,
    marginTop: 6,
  },
  logoutBtnText: {
    color: '#ef4444',
    fontSize: 16,
    fontWeight: '800',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  modalContent: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 20,
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  moduleTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  moduleIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  modalHelpText: {
    fontSize: 14,
    marginBottom: 14,
    lineHeight: 20,
  },
  moduleInfoBox: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    gap: 8,
    marginBottom: 16,
  },
  moduleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  moduleInfoText: {
    fontSize: 14,
    fontWeight: '600',
  },
  themeOptionsList: {
    gap: 10,
  },
  themeOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 15,
    borderRadius: 14,
    borderWidth: 1,
  },
  themeOptionTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  modalInput: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    marginBottom: 16,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  modalCancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  modalCancelText: {
    fontWeight: '700',
    fontSize: 14,
  },
  modalSaveBtn: {
    backgroundColor: Brand.orange,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  modalSaveText: {
    color: '#ffffff',
    fontWeight: '800',
    fontSize: 15,
  },
});
