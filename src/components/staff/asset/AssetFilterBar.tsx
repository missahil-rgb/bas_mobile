// Breadcrumb: bas_mobile/src/components/staff/asset/AssetFilterBar.tsx

import React, { useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';

export interface AssetFilterBarProps {
  activeTab: 'ASSETS' | 'REQUESTS';
  onTabChange: (tab: 'ASSETS' | 'REQUESTS') => void;
  assetCount: number;
  requestCount: number;
  searchTerm: string;
  onSearchChange: (text: string) => void;
}

export const AssetFilterBar: React.FC<AssetFilterBarProps> = ({
  activeTab,
  onTabChange,
  assetCount,
  requestCount,
  searchTerm,
  onSearchChange,
}) => {
  const { isDark } = useTheme();

  // Animated sliding indicator underline for "My Assets" vs "Requests"
  const tabAnim = useRef(new Animated.Value(activeTab === 'ASSETS' ? 0 : 1)).current;

  useEffect(() => {
    Animated.spring(tabAnim, {
      toValue: activeTab === 'ASSETS' ? 0 : 1,
      bounciness: 3,
      speed: 16,
      useNativeDriver: false,
    }).start();
  }, [activeTab, tabAnim]);

  const indicatorLeft = tabAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '50%'],
  });

  return (
    <View style={styles.container}>
      {/* 1. Simple Text Tabs with Sliding Underline Bar (Reference from Help Desk) */}
      <View
        style={[
          styles.textTabsContainer,
          {
            borderBottomColor: isDark
              ? 'rgba(255, 255, 255, 0.08)'
              : 'rgba(0, 0, 0, 0.06)',
          },
        ]}
      >
        <TouchableOpacity
          style={styles.textTabBtn}
          onPress={() => onTabChange('ASSETS')}
          activeOpacity={0.7}
        >
          <Text
            style={[
              styles.textTabLabel,
              {
                color:
                  activeTab === 'ASSETS'
                    ? Brand.orange
                    : isDark
                    ? '#a3a3a3'
                    : '#64748b',
                fontWeight: activeTab === 'ASSETS' ? '800' : '600',
              },
            ]}
          >
            My Assets ({assetCount})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.textTabBtn}
          onPress={() => onTabChange('REQUESTS')}
          activeOpacity={0.7}
        >
          <Text
            style={[
              styles.textTabLabel,
              {
                color:
                  activeTab === 'REQUESTS'
                    ? Brand.orange
                    : isDark
                    ? '#a3a3a3'
                    : '#64748b',
                fontWeight: activeTab === 'REQUESTS' ? '800' : '600',
              },
            ]}
          >
            Requests ({requestCount})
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

      {/* 2. Search Box (Only on ASSETS tab) */}
      {activeTab === 'ASSETS' && (
        <View
          style={[
            styles.searchContainer,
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
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
            placeholder="Search by asset name, code, brand, serial..."
            placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
            value={searchTerm}
            onChangeText={onSearchChange}
            returnKeyType="search"
            autoCapitalize="none"
          />
          {searchTerm.length > 0 && (
            <TouchableOpacity
              onPress={() => onSearchChange('')}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Feather
                name="x-circle"
                size={16}
                color={isDark ? '#737373' : '#94a3b8'}
              />
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    marginBottom: 8,
    gap: 10,
  },
  textTabsContainer: {
    flexDirection: 'row',
    position: 'relative',
    borderBottomWidth: 1,
    marginBottom: 4,
  },
  textTabBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
  },
  textTabLabel: {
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
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
    paddingVertical: 0,
  },
});

