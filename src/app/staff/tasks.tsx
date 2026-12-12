import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Brand, primaryAlpha } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import { useAuth } from '../../context/AuthContext';
import { useTabBarScroll } from '../../context/TabBarScrollContext';
import {
  ChecklistTab,
  DelegationTab,
  FmsTaskTab,
  taskTabService,
} from '../../components/staff/tasks';

type MainTabType = 'checklist' | 'delegation' | 'fms';

export default function StaffTasksScreen() {
  const { theme, isDark } = useTheme();
  const { token, apiUrl } = useAuth();
  const { resetTabBar } = useTabBarScroll();
  const params = useLocalSearchParams<{ tab?: string; _t?: string }>();

  const getInitialTab = (): MainTabType => {
    if (params?.tab) {
      const lower = String(params.tab).toLowerCase();
      if (lower === 'fms') return 'fms';
      if (lower === 'delegation') return 'delegation';
      if (lower === 'checklist' || lower === 'tasks') return 'checklist';
    }
    return 'checklist';
  };

  const [activeTab, setActiveTab] = useState<MainTabType>(getInitialTab);
  const [search, setSearch] = useState('');

  // Handle route params / deep link tab switching from Settings or other screens
  useEffect(() => {
    if (params?.tab) {
      const lower = String(params.tab).toLowerCase();
      if (lower === 'fms') {
        setActiveTab('fms');
      } else if (lower === 'delegation') {
        setActiveTab('delegation');
      } else if (lower === 'checklist' || lower === 'tasks') {
        setActiveTab('checklist');
      }
    }
  }, [params?.tab, params?._t]);

  // Count states from subcomponents & backend summary
  const [checklistCounts, setChecklistCounts] = useState({
    total: 0,
    pending: 0,
    review: 0,
    inProgress: 0,
    completed: 0,
  });
  const [delegationCounts, setDelegationCounts] = useState({
    total: 0,
    pending: 0,
    inProgress: 0,
    completed: 0,
  });
  const [fmsCounts, setFmsCounts] = useState({
    total: 0,
    pending: 0,
    inProgress: 0,
    completed: 0,
  });

  // Automatically calculate pending counts from backend immediately when opening tasks tab
  const fetchAllPendingCounts = useCallback(async () => {
    if (!token || !apiUrl) return;
    try {
      const counts = await taskTabService.getPendingTaskCounts(apiUrl, token);
      setChecklistCounts((prev) => ({
        ...prev,
        total: counts.checklist,
        pending: counts.checklist,
      }));
      setDelegationCounts((prev) => ({
        ...prev,
        total: counts.delegation,
        pending: counts.delegation,
      }));
      setFmsCounts((prev) => ({
        ...prev,
        total: counts.fms,
        pending: counts.fms,
      }));
    } catch (e) {
      console.warn('Failed to load pending counts on task tab open:', e);
    }
  }, [apiUrl, token]);

  useEffect(() => {
    fetchAllPendingCounts();
  }, [fetchAllPendingCounts, params?._t]);

  const orangeAccent = Brand.orange; // #F97316
  const activeTabColor = isDark ? Brand.lightOrange : Brand.orange;

  const tabsConfig = useMemo(
    () => [
      {
        id: 'checklist' as MainTabType,
        label: 'Checklist',
        icon: 'check-square',
        count: checklistCounts.total,
        showBadge: checklistCounts.total > 0,
      },
      {
        id: 'delegation' as MainTabType,
        label: 'Delegation',
        icon: 'clipboard',
        count: delegationCounts.total,
        showBadge: delegationCounts.total > 0,
      },
      {
        id: 'fms' as MainTabType,
        label: 'FMS Task',
        icon: 'activity',
        count: fmsCounts.total,
        showBadge: fmsCounts.total > 0,
      },
    ],
    [checklistCounts, delegationCounts, fmsCounts]
  );

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.safeArea, { backgroundColor: isDark ? '#000000' : '#ffffff' }]}
    >
      {/* Top Header */}
      <View
        style={[
          styles.header,
          {
            backgroundColor: isDark ? '#000000' : '#ffffff',
            borderBottomColor: theme.border,
          },
        ]}
      >
        <View style={styles.headerTitleBox}>
          <Text style={[styles.pageTitle, { color: theme.text }]}>Tasks</Text>
          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
            Daily checklists, delegations & workflow operations
          </Text>
        </View>
      </View>

      {/* Clean Search Bar */}
      <View
        style={[
          styles.searchWrapper,
          {
            backgroundColor: isDark ? '#000000' : '#ffffff',
            borderBottomColor: theme.border,
          },
        ]}
      >
        <View
          style={[
            styles.searchBar,
            {
              backgroundColor: isDark ? '#141414' : '#f1f5f9',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
        >
          <Feather name="search" size={16} color={theme.textMuted} />
          <TextInput
            style={[styles.searchInput, { color: theme.text }]}
            placeholder={
              activeTab === 'checklist'
                ? 'Search checklists, groups, tasks...'
                : activeTab === 'delegation'
                  ? 'Search delegations, sheets, persons...'
                  : 'Search FMS tasks, workflows, clients...'
            }
            placeholderTextColor={theme.textMuted}
            value={search}
            onChangeText={setSearch}
            returnKeyType="search"
            autoCorrect={false}
          />
          {search.length > 0 && (
            <TouchableOpacity
              onPress={() => setSearch('')}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather name="x" size={16} color={theme.textMuted} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Settings-style Clean Segmented Tab Switcher */}
      <View
        style={[
          styles.tabBarWrapper,
          {
            backgroundColor: isDark ? '#000000' : '#ffffff',
            borderBottomColor: theme.border,
          },
        ]}
      >
        <View style={styles.tabsRow}>
          {tabsConfig.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                style={[
                  styles.tabButton,
                  isActive && [
                    styles.tabButtonActive,
                    { borderBottomColor: activeTabColor },
                  ],
                ]}
                onPress={() => {
                  resetTabBar();
                  setActiveTab(tab.id);
                }}
                activeOpacity={0.7}
              >
                <View style={styles.tabContent}>
                  <Feather
                    name={tab.icon as any}
                    size={14}
                    color={isActive ? activeTabColor : theme.textSecondary}
                  />
                  <Text
                    style={[
                      styles.tabText,
                      { color: isActive ? theme.text : theme.textSecondary },
                      isActive && styles.tabTextActive,
                    ]}
                  >
                    {tab.label}
                  </Text>
                  {tab.showBadge && (
                    <View
                      style={[
                        styles.badge,
                        {
                          backgroundColor: isActive
                            ? isDark
                              ? primaryAlpha(0.20)
                              : Brand.orangeBg
                            : isDark
                              ? '#262626'
                              : '#f1f5f9',
                          borderColor: isActive
                            ? isDark
                              ? primaryAlpha(0.40)
                              : '#fed7aa'
                            : 'transparent',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.badgeText,
                          {
                            color: isActive ? activeTabColor : theme.textMuted,
                          },
                        ]}
                      >
                        {tab.count}
                      </Text>
                    </View>
                  )}
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Main Tab View Content */}
      <View style={[styles.tabContentArea, { backgroundColor: theme.background }]}>
        {activeTab === 'checklist' && (
          <ChecklistTab
            search={search}
            apiUrl={apiUrl}
            token={token}
            onCountsChange={setChecklistCounts}
          />
        )}
        {activeTab === 'delegation' && (
          <DelegationTab
            search={search}
            apiUrl={apiUrl}
            token={token}
            onCountsChange={setDelegationCounts}
          />
        )}
        {activeTab === 'fms' && (
          <FmsTaskTab
            search={search}
            apiUrl={apiUrl}
            token={token}
            onCountsChange={setFmsCounts}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 8,
  },
  headerTitleBox: {
    gap: 2,
  },
  pageTitle: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 12,
    fontWeight: '500',
  },
  searchWrapper: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 40,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    height: '100%',
    padding: 0,
  },
  tabBarWrapper: {
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  tabsRow: {
    flexDirection: 'row',
    paddingHorizontal: 10,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabButtonActive: {},
  tabContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  tabText: {
    fontSize: 13,
    fontWeight: '600',
  },
  tabTextActive: {
    fontWeight: '700',
  },
  badge: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  tabContentArea: {
    flex: 1,
  },
});
