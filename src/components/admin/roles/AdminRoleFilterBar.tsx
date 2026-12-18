// Breadcrumb: bas_mobile/src/components/admin/roles/AdminRoleFilterBar.tsx

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { hapticFeedback } from '../../../utils/haptics';

export type UserSortKey = 'createdAt' | 'sessions' | 'identity';

export interface AdminRoleFilterBarProps {
  mode: 'roles' | 'users';
  searchTerm: string;
  onSearchChange: (value: string) => void;
  // Roles tab controls
  portalGroups?: string[];
  activePortalFilter?: string;
  onSelectPortalFilter?: (portal: string) => void;
  portalCounts?: Record<string, number>;
  includeInactiveRoles?: boolean;
  onToggleIncludeInactiveRoles?: () => void;
  // Users tab controls
  userSortKey?: UserSortKey;
  userSortDir?: 'asc' | 'desc';
  onToggleUserSort?: (key: UserSortKey) => void;
  includeInactiveUsers?: boolean;
  onToggleIncludeInactiveUsers?: () => void;
  onInteractionStart?: () => void;
  onInteractionEnd?: () => void;
}

export const AdminRoleFilterBar: React.FC<AdminRoleFilterBarProps> = ({
  mode,
  searchTerm,
  onSearchChange,
  portalGroups = [],
  activePortalFilter = 'All',
  onSelectPortalFilter,
  portalCounts = {},
  includeInactiveRoles = false,
  onToggleIncludeInactiveRoles,
  userSortKey = 'createdAt',
  userSortDir = 'desc',
  onToggleUserSort,
  includeInactiveUsers = false,
  onToggleIncludeInactiveUsers,
  onInteractionStart,
  onInteractionEnd,
}) => {
  const { isDark } = useTheme();

  const portalTabs = ['All', ...portalGroups];

  const getPortalIcon = (tab: string): keyof typeof Feather.glyphMap => {
    const t = tab.toLowerCase();
    if (t === 'all') return 'layers';
    if (t.includes('admin')) return 'command';
    if (t.includes('staff')) return 'users';
    if (t.includes('consumer') || t.includes('client')) return 'layout';
    return 'shield';
  };

  const sortOptions: {
    key: UserSortKey;
    label: string;
    icon: keyof typeof Feather.glyphMap;
  }[] = [
    { key: 'createdAt', label: 'Joined', icon: 'calendar' },
    { key: 'sessions', label: 'Sessions Risk', icon: 'monitor' },
    { key: 'identity', label: 'Identity A-Z', icon: 'user' },
  ];

  return (
    <View style={styles.container}>
      {/* Search Row */}
      <View style={styles.searchRow}>
        <View
          style={[
            styles.searchBar,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
        >
          <Feather
            name="search"
            size={14}
            color={isDark ? '#737373' : '#94a3b8'}
            style={styles.searchIcon}
          />
          <TextInput
            style={[
              styles.searchInput,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
            placeholder={
              mode === 'roles'
                ? 'Search roles by name or description...'
                : 'Find user by name, @username, role...'
            }
            placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
            value={searchTerm}
            onChangeText={onSearchChange}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
          />
          {searchTerm.length > 0 && (
            <TouchableOpacity
              onPress={() => {
                hapticFeedback.selection();
                onSearchChange('');
              }}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather
                name="x-circle"
                size={15}
                color={isDark ? '#737373' : '#94a3b8'}
              />
            </TouchableOpacity>
          )}
        </View>

        {/* Inactive Toggle Pill */}
        {mode === 'roles' && onToggleIncludeInactiveRoles ? (
          <TouchableOpacity
            style={[
              styles.togglePillBtn,
              {
                backgroundColor: includeInactiveRoles
                  ? isDark
                    ? primaryAlpha(0.16)
                    : Brand.orangeBg
                  : isDark
                  ? '#141414'
                  : '#ffffff',
                borderColor: includeInactiveRoles
                  ? Brand.orange
                  : isDark
                  ? '#262626'
                  : '#e2e8f0',
              },
            ]}
            onPress={() => {
              hapticFeedback.selection();
              onToggleIncludeInactiveRoles();
            }}
            activeOpacity={0.75}
          >
            <Feather
              name={includeInactiveRoles ? 'eye' : 'eye-off'}
              size={14}
              color={
                includeInactiveRoles
                  ? Brand.orange
                  : isDark
                  ? '#8c8c8c'
                  : '#64748b'
              }
            />
          </TouchableOpacity>
        ) : null}

        {mode === 'users' && onToggleIncludeInactiveUsers ? (
          <TouchableOpacity
            style={[
              styles.togglePillBtn,
              {
                backgroundColor: includeInactiveUsers
                  ? isDark
                    ? primaryAlpha(0.16)
                    : Brand.orangeBg
                  : isDark
                  ? '#141414'
                  : '#ffffff',
                borderColor: includeInactiveUsers
                  ? Brand.orange
                  : isDark
                  ? '#262626'
                  : '#e2e8f0',
              },
            ]}
            onPress={() => {
              hapticFeedback.selection();
              onToggleIncludeInactiveUsers();
            }}
            activeOpacity={0.75}
          >
            <Feather
              name={includeInactiveUsers ? 'eye' : 'eye-off'}
              size={14}
              color={
                includeInactiveUsers
                  ? Brand.orange
                  : isDark
                  ? '#8c8c8c'
                  : '#64748b'
              }
            />
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Filter / Sort Chips Strip */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipsScrollContent}
        onTouchStart={onInteractionStart}
        onTouchEnd={onInteractionEnd}
        onScrollBeginDrag={onInteractionStart}
        onScrollEndDrag={onInteractionEnd}
        onMomentumScrollEnd={onInteractionEnd}
      >
        {mode === 'roles'
          ? portalTabs.map((tab) => {
              const isSelected = activePortalFilter === tab;
              const count = portalCounts[tab] ?? 0;

              return (
                <TouchableOpacity
                  key={tab}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: isSelected
                        ? Brand.orange
                        : isDark
                        ? '#141414'
                        : '#ffffff',
                      borderColor: isSelected
                        ? Brand.orange
                        : isDark
                        ? '#262626'
                        : '#e2e8f0',
                    },
                  ]}
                  onPress={() => {
                    hapticFeedback.selection();
                    onSelectPortalFilter?.(tab);
                  }}
                  activeOpacity={0.78}
                >
                  <Feather
                    name={getPortalIcon(tab)}
                    size={12}
                    color={
                      isSelected
                        ? '#ffffff'
                        : isDark
                        ? '#a3a3a3'
                        : '#64748b'
                    }
                  />
                  <Text
                    style={[
                      styles.chipLabel,
                      {
                        color: isSelected
                          ? '#ffffff'
                          : isDark
                          ? '#d4d4d4'
                          : '#334155',
                      },
                    ]}
                  >
                    {tab}
                  </Text>
                  <View
                    style={[
                      styles.chipCountPill,
                      {
                        backgroundColor: isSelected
                          ? 'rgba(255, 255, 255, 0.24)'
                          : isDark
                          ? '#262626'
                          : '#f1f5f9',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipCountText,
                        {
                          color: isSelected
                            ? '#ffffff'
                            : isDark
                            ? '#a3a3a3'
                            : '#64748b',
                        },
                      ]}
                    >
                      {count}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })
          : sortOptions.map((opt) => {
              const isSelected = userSortKey === opt.key;
              return (
                <TouchableOpacity
                  key={opt.key}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: isSelected
                        ? Brand.orange
                        : isDark
                        ? '#141414'
                        : '#ffffff',
                      borderColor: isSelected
                        ? Brand.orange
                        : isDark
                        ? '#262626'
                        : '#e2e8f0',
                    },
                  ]}
                  onPress={() => {
                    hapticFeedback.selection();
                    onToggleUserSort?.(opt.key);
                  }}
                  activeOpacity={0.78}
                >
                  <Feather
                    name={opt.icon}
                    size={12}
                    color={
                      isSelected
                        ? '#ffffff'
                        : isDark
                        ? '#a3a3a3'
                        : '#64748b'
                    }
                  />
                  <Text
                    style={[
                      styles.chipLabel,
                      {
                        color: isSelected
                          ? '#ffffff'
                          : isDark
                          ? '#d4d4d4'
                          : '#334155',
                      },
                    ]}
                  >
                    {opt.label}
                  </Text>
                  {isSelected ? (
                    <Feather
                      name={userSortDir === 'asc' ? 'arrow-up' : 'arrow-down'}
                      size={11}
                      color="#ffffff"
                    />
                  ) : null}
                </TouchableOpacity>
              );
            })}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginTop: 4,
    marginBottom: 8,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    gap: 8,
    marginBottom: 10,
  },
  searchBar: {
    flex: 1,
    height: 42,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    paddingVertical: 0,
  },
  togglePillBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipsScrollContent: {
    paddingHorizontal: 16,
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
    borderWidth: 1,
  },
  chipLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  chipCountPill: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 8,
  },
  chipCountText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
});

