import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Platform,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Brand } from '../../constants/theme';
import { COMPANY_NAME } from '../../config/api';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import { ADMIN_MENU_STRUCTURE, AdminMenuItem } from '../../admin/data/adminSidebarData';

interface AdminSidebarModalProps {
  visible: boolean;
  onClose: () => void;
  onSelectModule?: (item: AdminMenuItem) => void;
}

export const AdminSidebarModal: React.FC<AdminSidebarModalProps> = ({
  visible,
  onClose,
  onSelectModule,
}) => {
  const { user, logout } = useAuth();
  const { theme, isDark } = useTheme();
  const router = useRouter();

  const [search, setSearch] = useState('');
  const [collapsedCategories, setCollapsedCategories] = useState<Record<string, boolean>>({});

  const toggleCategory = (catName: string) => {
    setCollapsedCategories((prev) => ({
      ...prev,
      [catName]: !prev[catName],
    }));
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
    onClose();
    if (item.to) {
      if (
        item.to === '/admin' ||
        item.to === '/admin/employees' ||
        item.to === '/admin/approvals' ||
        item.to === '/admin/crm' ||
        item.to === '/admin/settings' ||
        item.to === '/admin/roles' ||
        item.to === '/admin/payroll' ||
        item.to === '/admin/referrals' ||
        item.to === '/admin/leaves' ||
        item.to === '/admin/attendance' ||
        item.to === '/admin/penalties' ||
        item.to === '/admin/reimbursements' ||
        item.to === '/admin/assets' ||
        item.to === '/admin/grievances' ||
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
    if (onSelectModule) {
      onSelectModule(item);
    } else {
      Alert.alert(item.label, `${item.subtitle}\n\nSyncing with BAS Cloud Enterprise Server.`);
    }
  };

  const handleLogout = async () => {
    onClose();
    if (Platform.OS === 'web') {
      if (window.confirm('Sign out of Administrator Console?')) {
        await logout();
        router.replace('/');
      }
    } else {
      Alert.alert('Sign Out', 'Sign out of Administrator Console?', [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            await logout();
            router.replace('/');
          },
        },
      ]);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={false}
      onRequestClose={onClose}
    >
      <SafeAreaView
        style={[styles.safeArea, { backgroundColor: theme.headerBg }]}
        edges={['top', 'left', 'right']}
      >
        {/* Sidebar Header */}
        <View style={[styles.header, { backgroundColor: theme.headerBg, borderBottomColor: theme.headerBorder }]}>
          <View style={styles.brandingRow}>
            <View style={[styles.logoBox, { backgroundColor: Brand.orange }]}>
              <Feather name="shield" size={18} color="#ffffff" />
            </View>
            <View>
              <Text style={[styles.brandTitle, { color: theme.text }]}>{COMPANY_NAME} BAS</Text>
              <View style={styles.roleBadgeRow}>
                <View style={[styles.roleBadge, { backgroundColor: isDark ? 'rgba(249,115,22,0.2)' : '#fff7ed' }]}>
                  <Text style={[styles.roleBadgeText, { color: Brand.orange }]}>ADMIN CONSOLE</Text>
                </View>
              </View>
            </View>
          </View>

          <TouchableOpacity style={[styles.closeBtn, { backgroundColor: theme.cardAlt }]} onPress={onClose}>
            <Feather name="x" size={20} color={theme.text} />
          </TouchableOpacity>
        </View>

        {/* Live Search */}
        <View style={[styles.searchWrapper, { backgroundColor: theme.headerBg }]}>
          <View style={[styles.searchBar, { backgroundColor: theme.inputBg, borderColor: theme.border }]}>
            <Feather name="search" size={16} color={theme.textMuted} />
            <TextInput
              style={[styles.searchInput, { color: theme.text }]}
              placeholder="Search 50+ admin modules & tools..."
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

        {/* Navigation Categories */}
        <ScrollView
          style={[styles.container, { backgroundColor: theme.background }]}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          {filteredCategories.map((category) => {
            const isCollapsed = !search.trim() && collapsedCategories[category.category];

            return (
              <View key={category.category} style={styles.categoryBlock}>
                {/* Category Header */}
                <TouchableOpacity
                  style={styles.categoryHeader}
                  onPress={() => toggleCategory(category.category)}
                  activeOpacity={0.7}
                >
                  <View style={styles.catLeft}>
                    <Feather name={category.icon as any} size={14} color={Brand.orange} />
                    <Text style={[styles.categoryTitle, { color: theme.textMuted }]}>
                      {category.category.toUpperCase()}
                    </Text>
                  </View>
                  <View style={styles.catRight}>
                    <Text style={[styles.itemCountText, { color: theme.textMuted }]}>
                      {category.items.length}
                    </Text>
                    <Feather
                      name={isCollapsed ? 'chevron-down' : 'chevron-up'}
                      size={14}
                      color={theme.textMuted}
                    />
                  </View>
                </TouchableOpacity>

                {/* Items in Category */}
                {!isCollapsed && (
                  <View style={[styles.itemsGroup, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
                    {category.items.map((item, idx) => (
                      <TouchableOpacity
                        key={item.id}
                        style={[
                          styles.itemRow,
                          idx > 0 && { borderTopWidth: 1, borderTopColor: theme.border },
                        ]}
                        onPress={() => handleItemPress(item)}
                        activeOpacity={0.7}
                      >
                        <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(249,115,22,0.15)' : '#fff7ed' }]}>
                          <Feather name={item.icon as any} size={16} color={Brand.orange} />
                        </View>

                        <View style={styles.itemInfo}>
                          <View style={styles.itemTitleRow}>
                            <Text style={[styles.itemLabel, { color: theme.text }]}>
                              {item.label}
                            </Text>
                            {item.badge && (
                              <View style={[styles.itemBadge, { backgroundColor: isDark ? 'rgba(249,115,22,0.2)' : '#fff7ed' }]}>
                                <Text style={[styles.itemBadgeText, { color: Brand.orange }]}>
                                  {item.badge}
                                </Text>
                              </View>
                            )}
                          </View>
                          <Text style={[styles.itemSubtitle, { color: theme.textSecondary }]}>
                            {item.subtitle}
                          </Text>
                        </View>

                        <Feather name="chevron-right" size={16} color={theme.textMuted} />
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>
            );
          })}

          {/* Quick Profile & Sign Out Footer */}
          <View style={[styles.footerCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
            <View style={styles.footerLeft}>
              <View style={[styles.footerAvatar, { backgroundColor: Brand.orange }]}>
                <Text style={styles.footerAvatarText}>
                  {(user?.firstName?.[0] || user?.username?.[0] || 'A').toUpperCase()}
                </Text>
              </View>
              <View>
                <Text style={[styles.footerName, { color: theme.text }]}>
                  {user?.firstName ? `${user.firstName} ${user.lastName || ''}`.trim() : 'Administrator'}
                </Text>
                <Text style={[styles.footerEmail, { color: theme.textMuted }]}>
                  {user?.email || 'admin@bas.internal'}
                </Text>
              </View>
            </View>

            <TouchableOpacity style={styles.logoutIconBtn} onPress={handleLogout}>
              <Feather name="log-out" size={18} color="#ef4444" />
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  brandingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  logoBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: {
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: -0.3,
  },
  roleBadgeRow: {
    flexDirection: 'row',
    marginTop: 2,
  },
  roleBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
  },
  roleBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchWrapper: {
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 42,
    borderWidth: 1,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    height: '100%',
  },
  container: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
    gap: 18,
  },
  categoryBlock: {},
  categoryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 4,
    marginBottom: 8,
  },
  catLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  categoryTitle: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  catRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  itemCountText: {
    fontSize: 11,
    fontWeight: '700',
  },
  itemsGroup: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    gap: 12,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemInfo: {
    flex: 1,
  },
  itemTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  itemLabel: {
    fontSize: 13,
    fontWeight: '700',
  },
  itemBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
  },
  itemBadgeText: {
    fontSize: 9,
    fontWeight: '800',
  },
  itemSubtitle: {
    fontSize: 11,
    marginTop: 2,
  },
  footerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    marginTop: 8,
  },
  footerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  footerAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerAvatarText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '800',
  },
  footerName: {
    fontSize: 13,
    fontWeight: '800',
  },
  footerEmail: {
    fontSize: 11,
    marginTop: 1,
  },
  logoutIconBtn: {
    padding: 8,
  },
});
