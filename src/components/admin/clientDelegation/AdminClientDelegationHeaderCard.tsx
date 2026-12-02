// Breadcrumb: bas_mobile/src/components/admin/clientDelegation/AdminClientDelegationHeaderCard.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { hapticFeedback } from '../../../utils/haptics';
import { ClientDelegationTab } from './adminClientDelegationHelpers';

interface AdminClientDelegationHeaderCardProps {
  activeTab: ClientDelegationTab;
  onTabChange: (tab: ClientDelegationTab) => void;
  pendingCount: number;
  completedCount: number;
  totalTemplates: number;
}

export const AdminClientDelegationHeaderCard: React.FC<
  AdminClientDelegationHeaderCardProps
> = ({
  activeTab,
  onTabChange,
  pendingCount,
  completedCount,
  totalTemplates,
}) => {
  const { isDark } = useTheme();

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: isDark ? '#141414' : '#ffffff',
          borderColor: isDark ? '#262626' : '#e2e8f0',
        },
      ]}
    >
      {/* Title + Tasks / Templates Switcher matching DelegationHeader */}
      <View style={styles.titleRow}>
        <View style={styles.titleLeft}>
          <Text
            style={[
              styles.mainTitle,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
          >
            Client Delegation
          </Text>
          <Text
            style={[
              styles.subTitle,
              { color: isDark ? '#a3a3a3' : '#64748b' },
            ]}
          >
            Task & Form Management
          </Text>
        </View>

        <View
          style={[
            styles.modeSwitch,
            {
              backgroundColor: isDark ? '#1e1e1e' : '#f1f5f9',
              borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
            },
          ]}
        >
          <TouchableOpacity
            style={[
              styles.modePill,
              activeTab === 'TASKS' && { backgroundColor: Brand.orange },
            ]}
            onPress={() => {
              if (activeTab !== 'TASKS') {
                hapticFeedback.selection();
                onTabChange('TASKS');
              }
            }}
            activeOpacity={0.8}
          >
            <Feather
              name="list"
              size={12}
              color={
                activeTab === 'TASKS'
                  ? '#ffffff'
                  : isDark
                    ? '#a3a3a3'
                    : '#64748b'
              }
            />
            <Text
              style={[
                styles.modePillText,
                {
                  color:
                    activeTab === 'TASKS'
                      ? '#ffffff'
                      : isDark
                        ? '#a3a3a3'
                        : '#64748b',
                },
              ]}
            >
              Tasks
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.modePill,
              activeTab === 'TEMPLATES' && { backgroundColor: Brand.orange },
            ]}
            onPress={() => {
              if (activeTab !== 'TEMPLATES') {
                hapticFeedback.selection();
                onTabChange('TEMPLATES');
              }
            }}
            activeOpacity={0.8}
          >
            <Feather
              name="layers"
              size={12}
              color={
                activeTab === 'TEMPLATES'
                  ? '#ffffff'
                  : isDark
                    ? '#a3a3a3'
                    : '#64748b'
              }
            />
            <Text
              style={[
                styles.modePillText,
                {
                  color:
                    activeTab === 'TEMPLATES'
                      ? '#ffffff'
                      : isDark
                        ? '#a3a3a3'
                        : '#64748b',
                },
              ]}
            >
              Templates
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Portal Stats Row: Pending | Completed | Templates */}
      <View
        style={[
          styles.statsRow,
          {
            borderTopColor: isDark
              ? 'rgba(255,255,255,0.08)'
              : 'rgba(0,0,0,0.06)',
          },
        ]}
      >
        <View style={styles.statCol}>
          <View style={[styles.dot, { backgroundColor: Brand.orange }]} />
          <Text
            style={[
              styles.statLabel,
              { color: isDark ? '#a3a3a3' : '#64748b' },
            ]}
          >
            Pending:{' '}
            <Text
              style={[
                styles.statValue,
                { color: isDark ? '#ffffff' : '#0f172a' },
              ]}
            >
              {pendingCount}
            </Text>
          </Text>
        </View>

        <View style={styles.statCol}>
          <View style={[styles.dot, { backgroundColor: '#10b981' }]} />
          <Text
            style={[
              styles.statLabel,
              { color: isDark ? '#a3a3a3' : '#64748b' },
            ]}
          >
            Completed:{' '}
            <Text style={[styles.statValue, { color: '#10b981' }]}>
              {completedCount}
            </Text>
          </Text>
        </View>

        <View style={styles.statCol}>
          <View style={[styles.dot, { backgroundColor: '#3b82f6' }]} />
          <Text
            style={[
              styles.statLabel,
              { color: isDark ? '#a3a3a3' : '#64748b' },
            ]}
          >
            Templates:{' '}
            <Text style={[styles.statValue, { color: '#3b82f6' }]}>
              {totalTemplates}
            </Text>
          </Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginTop: 14,
    marginBottom: 10,
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  titleLeft: {
    flex: 1,
    minWidth: 0,
  },
  mainTitle: {
    fontSize: 19,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  subTitle: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },
  modeSwitch: {
    flexDirection: 'row',
    padding: 3,
    borderRadius: 10,
    borderWidth: 1,
    gap: 3,
  },
  modePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 7,
  },
  modePillText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    gap: 8,
  },
  statCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  statValue: {
    fontWeight: '800',
  },
});
