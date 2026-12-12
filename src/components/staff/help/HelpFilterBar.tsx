// Breadcrumb: bas_mobile/src/components/staff/help/HelpFilterBar.tsx

import React, { useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Platform,
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';

export type HelpSubTab = 'pending' | 'accepted' | 'completed';

export interface HelpFilterBarProps {
  searchTerm: string;
  onSearchChange: (text: string) => void;
  viewMode: 'todo' | 'asked';
  onViewModeChange: (mode: 'todo' | 'asked') => void;
  activeSubTab: HelpSubTab;
  onSelectSubTab: (tab: HelpSubTab) => void;
  incomingPendingCount: number;
  incomingAcceptedCount: number;
  incomingCompletedCount: number;
  myPendingCount: number;
  myAcceptedCount: number;
  myCompletedCount: number;
}

export const HelpFilterBar: React.FC<HelpFilterBarProps> = ({
  searchTerm,
  onSearchChange,
  viewMode,
  onViewModeChange,
  activeSubTab,
  onSelectSubTab,
  incomingPendingCount,
  incomingAcceptedCount,
  incomingCompletedCount,
  myPendingCount,
  myAcceptedCount,
  myCompletedCount,
}) => {
  const { theme, isDark } = useTheme();

  // Animated sliding indicator underline for "My Tickets" vs "Assigned"
  const tabAnim = useRef(new Animated.Value(viewMode === 'todo' ? 1 : 0)).current;

  useEffect(() => {
    Animated.spring(tabAnim, {
      toValue: viewMode === 'todo' ? 1 : 0,
      bounciness: 3,
      speed: 16,
      useNativeDriver: false,
    }).start();
  }, [viewMode, tabAnim]);

  const indicatorLeft = tabAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '50%'],
  });

  return (
    <View style={styles.container}>
      {/* 1. Search Box */}
      <View
        style={[
          styles.searchBox,
          {
            backgroundColor: isDark ? '#141414' : '#ffffff',
            borderColor: isDark ? '#262626' : '#e2e8f0',
          },
        ]}
      >
        <Feather
          name="search"
          size={16}
          color={isDark ? '#737373' : '#94a3b8'}
          style={styles.searchIcon}
        />
        <TextInput
          style={[
            styles.searchInput,
            { color: isDark ? '#f5f5f5' : '#0f172a' },
          ]}
          placeholder="Search ticket #, title, colleague..."
          placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
          value={searchTerm}
          onChangeText={onSearchChange}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
        />
        {searchTerm.length > 0 && (
          <TouchableOpacity
            onPress={() => onSearchChange('')}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            style={styles.clearBtn}
          >
            <Feather
              name="x"
              size={14}
              color={isDark ? '#a3a3a3' : '#64748b'}
            />
          </TouchableOpacity>
        )}
      </View>

      {/* 2. My Tickets vs Assigned Toggle in Text Form with Sliding Underline Bar */}
      <View
        style={[
          styles.perspectiveContainer,
          {
            borderBottomColor: isDark
              ? 'rgba(255, 255, 255, 0.08)'
              : 'rgba(0, 0, 0, 0.06)',
          },
        ]}
      >
        {/* My Tickets Button */}
        <TouchableOpacity
          style={styles.perspectiveBtn}
          onPress={() => onViewModeChange('asked')}
          activeOpacity={0.7}
        >
          <Text
            style={[
              styles.perspectiveText,
              {
                color:
                  viewMode === 'asked'
                    ? Brand.orange
                    : isDark
                    ? '#a3a3a3'
                    : '#64748b',
                fontWeight: viewMode === 'asked' ? '800' : '600',
              },
            ]}
          >
            My Tickets
          </Text>
        </TouchableOpacity>

        {/* Assigned Button */}
        <TouchableOpacity
          style={styles.perspectiveBtn}
          onPress={() => onViewModeChange('todo')}
          activeOpacity={0.7}
        >
          <Text
            style={[
              styles.perspectiveText,
              {
                color:
                  viewMode === 'todo'
                    ? Brand.orange
                    : isDark
                    ? '#a3a3a3'
                    : '#64748b',
                fontWeight: viewMode === 'todo' ? '800' : '600',
              },
            ]}
          >
            Assigned to Me
          </Text>
        </TouchableOpacity>

        {/* Animated Sliding Underline Bar */}
        <Animated.View
          style={[
            styles.animatedIndicator,
            {
              left: indicatorLeft,
              backgroundColor: Brand.orange,
            },
          ]}
        />
      </View>

      {/* 3. Streamlined Sub-Tabs: Incoming, Accepted & Completed */}
      <View style={styles.subTabsContainer}>
        {viewMode === 'todo' ? (
          // Assigned Perspective: "Incoming" (pending), "Accepted" (active), "Completed"
          <>
            <TouchableOpacity
              onPress={() => onSelectSubTab('pending')}
              style={[
                styles.subTabBtn,
                {
                  backgroundColor:
                    activeSubTab === 'pending'
                      ? isDark
                        ? '#222222'
                        : '#ffffff'
                      : 'transparent',
                  borderColor:
                    activeSubTab === 'pending'
                      ? isDark
                        ? '#333333'
                        : '#e2e8f0'
                      : 'transparent',
                },
                activeSubTab === 'pending' && styles.subTabShadow,
              ]}
              activeOpacity={0.7}
            >
              <View
                style={[
                  styles.tabDot,
                  {
                    backgroundColor:
                      activeSubTab === 'pending' ? Brand.orange : '#94a3b8',
                  },
                ]}
              />
              <Text
                style={[
                  styles.subTabText,
                  {
                    color:
                      activeSubTab === 'pending'
                        ? isDark
                          ? '#ffffff'
                          : '#0f172a'
                        : isDark
                        ? '#a3a3a3'
                        : '#64748b',
                    fontWeight: activeSubTab === 'pending' ? '700' : '500',
                  },
                ]}
              >
                Incoming
              </Text>
              <View
                style={[
                  styles.tabCountBadge,
                  {
                    backgroundColor:
                      activeSubTab === 'pending'
                        ? primaryAlpha(0.15)
                        : isDark
                        ? 'rgba(255, 255, 255, 0.05)'
                        : 'rgba(0, 0, 0, 0.04)',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.tabCountText,
                    {
                      color:
                        activeSubTab === 'pending'
                          ? Brand.orange
                          : isDark
                          ? '#737373'
                          : '#94a3b8',
                    },
                  ]}
                >
                  {incomingPendingCount}
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => onSelectSubTab('accepted')}
              style={[
                styles.subTabBtn,
                {
                  backgroundColor:
                    activeSubTab === 'accepted'
                      ? isDark
                        ? '#222222'
                        : '#ffffff'
                      : 'transparent',
                  borderColor:
                    activeSubTab === 'accepted'
                      ? isDark
                        ? '#333333'
                        : '#e2e8f0'
                      : 'transparent',
                },
                activeSubTab === 'accepted' && styles.subTabShadow,
              ]}
              activeOpacity={0.7}
            >
              <View
                style={[
                  styles.tabDot,
                  {
                    backgroundColor:
                      activeSubTab === 'accepted' ? '#3b82f6' : '#94a3b8',
                  },
                ]}
              />
              <Text
                style={[
                  styles.subTabText,
                  {
                    color:
                      activeSubTab === 'accepted'
                        ? isDark
                          ? '#ffffff'
                          : '#0f172a'
                        : isDark
                        ? '#a3a3a3'
                        : '#64748b',
                    fontWeight: activeSubTab === 'accepted' ? '700' : '500',
                  },
                ]}
              >
                Accepted
              </Text>
              <View
                style={[
                  styles.tabCountBadge,
                  {
                    backgroundColor:
                      activeSubTab === 'accepted'
                        ? 'rgba(59, 130, 246, 0.15)'
                        : isDark
                        ? 'rgba(255, 255, 255, 0.05)'
                        : 'rgba(0, 0, 0, 0.04)',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.tabCountText,
                    {
                      color:
                        activeSubTab === 'accepted'
                          ? '#3b82f6'
                          : isDark
                          ? '#737373'
                          : '#94a3b8',
                    },
                  ]}
                >
                  {incomingAcceptedCount}
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => onSelectSubTab('completed')}
              style={[
                styles.subTabBtn,
                {
                  backgroundColor:
                    activeSubTab === 'completed'
                      ? isDark
                        ? '#222222'
                        : '#ffffff'
                      : 'transparent',
                  borderColor:
                    activeSubTab === 'completed'
                      ? isDark
                        ? '#333333'
                        : '#e2e8f0'
                      : 'transparent',
                },
                activeSubTab === 'completed' && styles.subTabShadow,
              ]}
              activeOpacity={0.7}
            >
              <View
                style={[
                  styles.tabDot,
                  {
                    backgroundColor:
                      activeSubTab === 'completed' ? '#10b981' : '#94a3b8',
                  },
                ]}
              />
              <Text
                style={[
                  styles.subTabText,
                  {
                    color:
                      activeSubTab === 'completed'
                        ? isDark
                          ? '#ffffff'
                          : '#0f172a'
                        : isDark
                        ? '#a3a3a3'
                        : '#64748b',
                    fontWeight: activeSubTab === 'completed' ? '700' : '500',
                  },
                ]}
              >
                Completed
              </Text>
              <View
                style={[
                  styles.tabCountBadge,
                  {
                    backgroundColor:
                      activeSubTab === 'completed'
                        ? 'rgba(16, 185, 129, 0.15)'
                        : isDark
                        ? 'rgba(255, 255, 255, 0.05)'
                        : 'rgba(0, 0, 0, 0.04)',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.tabCountText,
                    {
                      color:
                        activeSubTab === 'completed'
                          ? '#10b981'
                          : isDark
                          ? '#737373'
                          : '#94a3b8',
                    },
                  ]}
                >
                  {incomingCompletedCount}
                </Text>
              </View>
            </TouchableOpacity>
          </>
        ) : (
          // My Tickets Perspective: "Pending", "In Progress", "Completed"
          <>
            <TouchableOpacity
              onPress={() => onSelectSubTab('pending')}
              style={[
                styles.subTabBtn,
                {
                  backgroundColor:
                    activeSubTab === 'pending'
                      ? isDark
                        ? '#222222'
                        : '#ffffff'
                      : 'transparent',
                  borderColor:
                    activeSubTab === 'pending'
                      ? isDark
                        ? '#333333'
                        : '#e2e8f0'
                      : 'transparent',
                },
                activeSubTab === 'pending' && styles.subTabShadow,
              ]}
              activeOpacity={0.7}
            >
              <View
                style={[
                  styles.tabDot,
                  {
                    backgroundColor:
                      activeSubTab === 'pending' ? Brand.orange : '#94a3b8',
                  },
                ]}
              />
              <Text
                style={[
                  styles.subTabText,
                  {
                    color:
                      activeSubTab === 'pending'
                        ? isDark
                          ? '#ffffff'
                          : '#0f172a'
                        : isDark
                        ? '#a3a3a3'
                        : '#64748b',
                    fontWeight: activeSubTab === 'pending' ? '700' : '500',
                  },
                ]}
              >
                Pending
              </Text>
              <View
                style={[
                  styles.tabCountBadge,
                  {
                    backgroundColor:
                      activeSubTab === 'pending'
                        ? primaryAlpha(0.15)
                        : isDark
                        ? 'rgba(255, 255, 255, 0.05)'
                        : 'rgba(0, 0, 0, 0.04)',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.tabCountText,
                    {
                      color:
                        activeSubTab === 'pending'
                          ? Brand.orange
                          : isDark
                          ? '#737373'
                          : '#94a3b8',
                    },
                  ]}
                >
                  {myPendingCount}
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => onSelectSubTab('accepted')}
              style={[
                styles.subTabBtn,
                {
                  backgroundColor:
                    activeSubTab === 'accepted'
                      ? isDark
                        ? '#222222'
                        : '#ffffff'
                      : 'transparent',
                  borderColor:
                    activeSubTab === 'accepted'
                      ? isDark
                        ? '#333333'
                        : '#e2e8f0'
                      : 'transparent',
                },
                activeSubTab === 'accepted' && styles.subTabShadow,
              ]}
              activeOpacity={0.7}
            >
              <View
                style={[
                  styles.tabDot,
                  {
                    backgroundColor:
                      activeSubTab === 'accepted' ? '#3b82f6' : '#94a3b8',
                  },
                ]}
              />
              <Text
                style={[
                  styles.subTabText,
                  {
                    color:
                      activeSubTab === 'accepted'
                        ? isDark
                          ? '#ffffff'
                          : '#0f172a'
                        : isDark
                        ? '#a3a3a3'
                        : '#64748b',
                    fontWeight: activeSubTab === 'accepted' ? '700' : '500',
                  },
                ]}
              >
                In Progress
              </Text>
              <View
                style={[
                  styles.tabCountBadge,
                  {
                    backgroundColor:
                      activeSubTab === 'accepted'
                        ? 'rgba(59, 130, 246, 0.15)'
                        : isDark
                        ? 'rgba(255, 255, 255, 0.05)'
                        : 'rgba(0, 0, 0, 0.04)',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.tabCountText,
                    {
                      color:
                        activeSubTab === 'accepted'
                          ? '#3b82f6'
                          : isDark
                          ? '#737373'
                          : '#94a3b8',
                    },
                  ]}
                >
                  {myAcceptedCount}
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => onSelectSubTab('completed')}
              style={[
                styles.subTabBtn,
                {
                  backgroundColor:
                    activeSubTab === 'completed'
                      ? isDark
                        ? '#222222'
                        : '#ffffff'
                      : 'transparent',
                  borderColor:
                    activeSubTab === 'completed'
                      ? isDark
                        ? '#333333'
                        : '#e2e8f0'
                      : 'transparent',
                },
                activeSubTab === 'completed' && styles.subTabShadow,
              ]}
              activeOpacity={0.7}
            >
              <View
                style={[
                  styles.tabDot,
                  {
                    backgroundColor:
                      activeSubTab === 'completed' ? '#10b981' : '#94a3b8',
                  },
                ]}
              />
              <Text
                style={[
                  styles.subTabText,
                  {
                    color:
                      activeSubTab === 'completed'
                        ? isDark
                          ? '#ffffff'
                          : '#0f172a'
                        : isDark
                        ? '#a3a3a3'
                        : '#64748b',
                    fontWeight: activeSubTab === 'completed' ? '700' : '500',
                  },
                ]}
              >
                Completed
              </Text>
              <View
                style={[
                  styles.tabCountBadge,
                  {
                    backgroundColor:
                      activeSubTab === 'completed'
                        ? 'rgba(16, 185, 129, 0.15)'
                        : isDark
                        ? 'rgba(255, 255, 255, 0.05)'
                        : 'rgba(0, 0, 0, 0.04)',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.tabCountText,
                    {
                      color:
                        activeSubTab === 'completed'
                          ? '#10b981'
                          : isDark
                          ? '#737373'
                          : '#94a3b8',
                    },
                  ]}
                >
                  {myCompletedCount}
                </Text>
              </View>
            </TouchableOpacity>
          </>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingBottom: 4,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 42,
    marginBottom: 12,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.03,
        shadowRadius: 3,
      },
      android: {
        elevation: 1,
      },
    }),
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    paddingVertical: 0,
  },
  clearBtn: {
    padding: 4,
  },
  perspectiveContainer: {
    flexDirection: 'row',
    position: 'relative',
    borderBottomWidth: 1,
    marginBottom: 10,
  },
  perspectiveBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
  },
  perspectiveText: {
    fontSize: 14,
    letterSpacing: 0.2,
  },
  animatedIndicator: {
    position: 'absolute',
    bottom: -1,
    width: '50%',
    height: 2.5,
    borderRadius: 2,
  },
  subTabsContainer: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 6,
  },
  subTabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 7,
    borderRadius: 18,
    borderWidth: 1,
    gap: 4,
  },
  subTabShadow: {
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
      },
      android: {
        elevation: 1,
      },
    }),
  },
  tabDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  subTabText: {
    fontSize: 11,
  },
  tabCountBadge: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 10,
  },
  tabCountText: {
    fontSize: 10,
    fontWeight: '700',
  },
});
