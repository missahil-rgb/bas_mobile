import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Brand } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';

export const StaffQuickHub: React.FC = () => {
  const router = useRouter();
  const { theme, isDark } = useTheme();

  const services = [
    {
      id: 'fms',
      label: 'FMS Flow',
      icon: 'layers' as const,
      color: '#f97316',
      bgLight: '#fff7ed',
      bgDark: 'rgba(249,115,22,0.15)',
      route: '/staff/fms',
    },
    {
      id: 'tasks',
      label: 'All Tasks',
      icon: 'check-square' as const,
      color: '#3b82f6',
      bgLight: '#eff6ff',
      bgDark: 'rgba(59,130,246,0.15)',
      route: '/staff/tasks',
    },
    {
      id: 'calendar',
      label: 'Calendar',
      icon: 'calendar' as const,
      color: '#8b5cf6',
      bgLight: '#faf5ff',
      bgDark: 'rgba(139,92,246,0.15)',
      route: '/staff/calendar',
    },
    {
      id: 'attendance',
      label: 'Attendance',
      icon: 'clock' as const,
      color: '#10b981',
      bgLight: '#ecfdf5',
      bgDark: 'rgba(16,185,129,0.15)',
      route: '/staff/attendance',
    },
    {
      id: 'leave',
      label: 'Leaves',
      icon: 'sun' as const,
      color: '#f59e0b',
      bgLight: '#fffbeb',
      bgDark: 'rgba(245,158,11,0.15)',
      route: '/staff/leave',
    },
    {
      id: 'reimburse',
      label: 'Claims',
      icon: 'dollar-sign' as const,
      color: '#06b6d4',
      bgLight: '#ecfeff',
      bgDark: 'rgba(6,182,212,0.15)',
      route: '/staff/reimbursement',
    },
    {
      id: 'chat',
      label: 'Team Chat',
      icon: 'message-circle' as const,
      color: '#ec4899',
      bgLight: '#fdf2f8',
      bgDark: 'rgba(236,72,153,0.15)',
      route: '/staff/chat',
    },
    {
      id: 'profile',
      label: 'Profile & ID',
      icon: 'user' as const,
      color: '#64748b',
      bgLight: '#f8fafc',
      bgDark: 'rgba(100,116,139,0.15)',
      route: '/staff/profile',
    },
  ];

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: isDark ? '#141414' : '#ffffff',
          borderColor: isDark ? '#262626' : '#e2e8f0',
        },
      ]}
    >
      <Text style={[styles.title, { color: theme.textSecondary }]}>
        QUICK SERVICES HUB
      </Text>

      <View style={styles.grid}>
        {services.map((item) => (
          <TouchableOpacity
            key={item.id}
            style={styles.itemBtn}
            onPress={() => router.push(item.route as any)}
            activeOpacity={0.7}
          >
            <View
              style={[
                styles.iconWrap,
                {
                  backgroundColor: isDark ? item.bgDark : item.bgLight,
                  borderColor: isDark ? 'rgba(255,255,255,0.06)' : 'transparent',
                },
              ]}
            >
              <Feather name={item.icon} size={20} color={item.color} />
            </View>
            <Text
              style={[styles.itemLabel, { color: theme.text }]}
              numberOfLines={1}
            >
              {item.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    marginBottom: 20,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 8,
      },
      android: {
        elevation: 1,
      },
    }),
  },
  title: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginBottom: 14,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 14,
  },
  itemBtn: {
    width: '23%',
    alignItems: 'center',
  },
  iconWrap: {
    width: 48,
    height: 48,
    borderRadius: 15,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  itemLabel: {
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'center',
  },
});

