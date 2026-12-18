import React, { useState, useCallback } from 'react';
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
import { Brand, primaryAlpha } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { useTabBarScroll } from '../../context/TabBarScrollContext';
import { useTheme, ThemeMode } from '../../hooks/useTheme';
import { SettingsRow } from '../../components/client';

export default function ClientSettingsScreen() {
  const { user, logout, apiUrl, updateApiUrl, refreshUser, refreshPermissions } = useAuth();
  const { theme, isDark, themePreference, setThemePreference } = useTheme();
  const { onScroll: onTabBarScroll } = useTabBarScroll();
  const router = useRouter();
  const insets = useSafeAreaInsets();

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
      console.warn('Client settings refresh error:', e);
    } finally {
      setRefreshing(false);
    }
  }, [refreshUser, refreshPermissions]);

  const clientName =
    user?.client?.companyName ||
    (user?.firstName ? `${user.firstName} ${user.lastName || ''}`.trim() : user?.username || 'Valued Client');

  const clientEmail = user?.email || `${user?.username || 'client'}@enterprise.com`;
  const gstin = user?.client?.gstin || '07AABCU9603R1ZM';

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
      if (window.confirm('Sign out of Client Portal?')) {
        await performSignOut();
      }
    } else {
      Alert.alert('Sign Out', 'Sign out of Client Portal?', [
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

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.headerBg }]}>
      <View style={[styles.header, { backgroundColor: theme.headerBg }]}>
        <Text style={[styles.pageTitle, { color: theme.text }]}>Account & Settings</Text>
        <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
          Corporate entity profile & preferences
        </Text>
      </View>

      <ScrollView
        style={[styles.container, { backgroundColor: theme.background }]}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(130, insets.bottom + 95) },
        ]}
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
        {/* Profile Card */}
        <View style={[styles.profileCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
          <View style={[styles.avatarBox, { backgroundColor: isDark ? primaryAlpha(0.2) : Brand.orangeBg }]}>
            <Feather name="briefcase" size={26} color={Brand.orange} />
          </View>

          <View style={styles.profileInfo}>
            <View style={styles.nameRow}>
              <Text style={[styles.profileName, { color: theme.text }]}>{clientName}</Text>
              <View style={[styles.badge, { backgroundColor: isDark ? primaryAlpha(0.2) : Brand.orangeBg }]}>
                <Text style={[styles.badgeText, { color: Brand.orange }]}>CLIENT</Text>
              </View>
            </View>
            <Text style={[styles.profileEmail, { color: theme.textSecondary }]}>{clientEmail}</Text>
            <Text style={[styles.profileEmpId, { color: theme.textMuted }]}>GSTIN: {gstin}</Text>
          </View>
        </View>

        {/* Corporate Services */}
        <View style={styles.section}>
          <Text style={[styles.sectionHeading, { color: theme.textMuted }]}>CORPORATE SERVICES</Text>
          <View style={[styles.cardGroup, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
            <SettingsRow
              icon="layers"
              iconColor={Brand.orange}
              iconBg={isDark ? primaryAlpha(0.18) : Brand.orangeBg}
              title="Active Retainers & FMS"
              subtitle="View service scope and timeline milestones"
              onPress={() => router.push('/client/services' as any)}
            />
            <View style={[styles.rowDivider, { backgroundColor: theme.border }]} />
            <SettingsRow
              icon="credit-card"
              iconColor="#10b981"
              iconBg={isDark ? 'rgba(16,185,129,0.18)' : '#ecfdf5'}
              title="Tax Challans & Receipts"
              subtitle="Verified GST & Advance Tax proofs"
              onPress={() => router.push('/client/billing' as any)}
            />
            <View style={[styles.rowDivider, { backgroundColor: theme.border }]} />
            <SettingsRow
              icon="headphones"
              iconColor="#0ea5e9"
              iconBg={isDark ? 'rgba(14,165,233,0.18)' : '#f0f9ff'}
              title="Relationship Manager Desk"
              subtitle="Direct priority phone & messaging line"
              onPress={() => router.push('/client/support' as any)}
            />
          </View>
        </View>

        {/* App & System Config */}
        <View style={styles.section}>
          <Text style={[styles.sectionHeading, { color: theme.textMuted }]}>PREFERENCES</Text>
          <View style={[styles.cardGroup, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
            <SettingsRow
              icon={isDark ? 'moon' : 'sun'}
              iconColor={isDark ? '#eab308' : '#f59e0b'}
              iconBg={isDark ? 'rgba(234,179,8,0.18)' : '#fef3c7'}
              title="Theme Display"
              subtitle="Pure Black (#000000) or Light mode"
              rightValue={themePreference.toUpperCase()}
              onPress={() => setShowThemeModal(true)}
            />
            <View style={[styles.rowDivider, { backgroundColor: theme.border }]} />
            <SettingsRow
              icon="server"
              iconColor={Brand.orange}
              iconBg={isDark ? primaryAlpha(0.18) : Brand.orangeBg}
              title="Backend API Server"
              subtitle={apiUrl}
              onPress={() => {
                setTempApiUrl(apiUrl);
                setShowApiModal(true);
              }}
            />
          </View>
        </View>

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
            {loggingOut ? 'Signing out...' : 'Sign Out of Client Portal'}
          </Text>
        </TouchableOpacity>
      </ScrollView>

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
                        isSelected && { borderColor: theme.primary, borderWidth: 2 },
                      ]}
                    >
                      <Text style={[styles.themeOptionTitle, { color: theme.text }]}>{label}</Text>
                      {isSelected && <Feather name="check-circle" size={18} color={theme.primary} />}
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
    color: '#6366f1',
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
  sectionHeading: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 8,
    marginLeft: 4,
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
    marginBottom: 14,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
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
