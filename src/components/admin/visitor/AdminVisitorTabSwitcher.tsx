// Breadcrumb: bas_mobile/src/components/admin/visitor/AdminVisitorTabSwitcher.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { hapticFeedback } from '../../../utils/haptics';
import { VisitorViewTab } from './adminVisitorService';

export interface AdminVisitorTabSwitcherProps {
  activeTab: VisitorViewTab;
  onTabChange: (tab: VisitorViewTab) => void;
  activeCount?: number;
  totalCount?: number;
}

export const AdminVisitorTabSwitcher: React.FC<AdminVisitorTabSwitcherProps> = ({
  activeTab,
  onTabChange,
  activeCount = 0,
  totalCount = 0,
}) => {
  const { isDark } = useTheme();

  return (
    <View style={styles.container}>
      {/* Text-Only Tabs Row (No card box wrapper) */}
      <View style={styles.tabsRow}>
        {/* Active (On-Site) Tab */}
        <TouchableOpacity
          style={styles.textTab}
          onPress={() => {
            hapticFeedback.selection();
            onTabChange('active');
          }}
          activeOpacity={0.7}
        >
          <View style={styles.tabContent}>
            <Feather
              name="user-check"
              size={14}
              color={
                activeTab === 'active'
                  ? Brand.orange
                  : isDark
                  ? '#8c8c8c'
                  : '#64748b'
              }
              style={{ marginRight: 6 }}
            />
            <Text
              style={[
                styles.tabText,
                activeTab === 'active'
                  ? [styles.tabTextActive, { color: isDark ? '#ffffff' : '#0f172a' }]
                  : { color: isDark ? '#8c8c8c' : '#64748b' },
              ]}
            >
              Active (On-Site)
            </Text>
            {activeCount > 0 ? (
              <View
                style={[
                  styles.badge,
                  {
                    backgroundColor:
                      activeTab === 'active'
                        ? isDark
                          ? primaryAlpha(0.2)
                          : Brand.orangeBg
                        : isDark
                        ? '#222222'
                        : '#f1f5f9',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.badgeText,
                    {
                      color:
                        activeTab === 'active'
                          ? Brand.orange
                          : isDark
                          ? '#8c8c8c'
                          : '#64748b',
                    },
                  ]}
                >
                  {activeCount}
                </Text>
              </View>
            ) : null}
          </View>

          {/* Underline indicator for active tab */}
          {activeTab === 'active' ? (
            <View
              style={[styles.activeUnderline, { backgroundColor: Brand.orange }]}
            />
          ) : (
            <View style={styles.inactiveUnderline} />
          )}
        </TouchableOpacity>

        {/* All History Tab */}
        <TouchableOpacity
          style={styles.textTab}
          onPress={() => {
            hapticFeedback.selection();
            onTabChange('history');
          }}
          activeOpacity={0.7}
        >
          <View style={styles.tabContent}>
            <Feather
              name="clock"
              size={14}
              color={
                activeTab === 'history'
                  ? Brand.orange
                  : isDark
                  ? '#8c8c8c'
                  : '#64748b'
              }
              style={{ marginRight: 6 }}
            />
            <Text
              style={[
                styles.tabText,
                activeTab === 'history'
                  ? [styles.tabTextActive, { color: isDark ? '#ffffff' : '#0f172a' }]
                  : { color: isDark ? '#8c8c8c' : '#64748b' },
              ]}
            >
              All History
            </Text>
            {totalCount > 0 ? (
              <View
                style={[
                  styles.badge,
                  {
                    backgroundColor:
                      activeTab === 'history'
                        ? isDark
                          ? primaryAlpha(0.2)
                          : Brand.orangeBg
                        : isDark
                        ? '#222222'
                        : '#f1f5f9',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.badgeText,
                    {
                      color:
                        activeTab === 'history'
                          ? Brand.orange
                          : isDark
                          ? '#8c8c8c'
                          : '#64748b',
                    },
                  ]}
                >
                  {totalCount}
                </Text>
              </View>
            ) : null}
          </View>

          {/* Underline indicator for active tab */}
          {activeTab === 'history' ? (
            <View
              style={[styles.activeUnderline, { backgroundColor: Brand.orange }]}
            />
          ) : (
            <View style={styles.inactiveUnderline} />
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 2,
  },
  tabsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
  },
  textTab: {
    paddingVertical: 6,
    alignItems: 'center',
  },
  tabContent: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: -0.1,
  },
  tabTextActive: {
    fontWeight: '800',
  },
  badge: {
    marginLeft: 6,
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 8,
  },
  badgeText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  activeUnderline: {
    height: 2.5,
    width: '100%',
    borderRadius: 1.5,
  },
  inactiveUnderline: {
    height: 2.5,
    width: '100%',
    backgroundColor: 'transparent',
  },
});
