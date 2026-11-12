// Breadcrumb: bas_mobile/src/components/staff/asset/AssetFilterBar.tsx

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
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

  return (
    <View style={styles.container}>
      {/* 1. Segmented Switcher */}
      <View
        style={[
          styles.tabSwitchContainer,
          {
            backgroundColor: isDark ? '#141414' : '#ffffff',
            borderColor: isDark ? '#262626' : '#e2e8f0',
          },
        ]}
      >
        <TouchableOpacity
          style={styles.tabSwitchBtn}
          onPress={() => onTabChange('ASSETS')}
          activeOpacity={0.75}
        >
          <View style={styles.tabBtnContent}>
            <Feather
              name="box"
              size={14}
              color={
                activeTab === 'ASSETS'
                  ? Brand.orange
                  : isDark
                  ? '#737373'
                  : '#94a3b8'
              }
            />
            <Text
              style={[
                styles.tabSwitchText,
                {
                  color:
                    activeTab === 'ASSETS'
                      ? Brand.orange
                      : isDark
                      ? '#737373'
                      : '#64748b',
                  fontWeight: activeTab === 'ASSETS' ? '800' : '600',
                },
              ]}
            >
              My Assets ({assetCount})
            </Text>
          </View>
          {activeTab === 'ASSETS' && <View style={styles.activeBar} />}
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.tabSwitchBtn}
          onPress={() => onTabChange('REQUESTS')}
          activeOpacity={0.75}
        >
          <View style={styles.tabBtnContent}>
            <Feather
              name="clock"
              size={14}
              color={
                activeTab === 'REQUESTS'
                  ? Brand.orange
                  : isDark
                  ? '#737373'
                  : '#94a3b8'
              }
            />
            <Text
              style={[
                styles.tabSwitchText,
                {
                  color:
                    activeTab === 'REQUESTS'
                      ? Brand.orange
                      : isDark
                      ? '#737373'
                      : '#64748b',
                  fontWeight: activeTab === 'REQUESTS' ? '800' : '600',
                },
              ]}
            >
              Requests ({requestCount})
            </Text>
          </View>
          {activeTab === 'REQUESTS' && <View style={styles.activeBar} />}
        </TouchableOpacity>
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
  tabSwitchContainer: {
    flexDirection: 'row',
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
  },
  tabSwitchBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    position: 'relative',
  },
  tabBtnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  tabSwitchText: {
    fontSize: 13,
  },
  activeBar: {
    position: 'absolute',
    bottom: 0,
    left: 20,
    right: 20,
    height: 3,
    backgroundColor: Brand.orange,
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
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

