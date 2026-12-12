import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';

export const StaffQuickHub: React.FC = () => {
  const router = useRouter();
  const { theme, isDark } = useTheme();

  const services = [
    {
      id: 'fms',
      label: 'FMS Flow',
      icon: 'layers' as const,
      route: '/staff/fms',
    },
    {
      id: 'reimburse',
      label: 'Claims',
      icon: 'dollar-sign' as const,
      route: '/staff/reimbursement',
    },
    {
      id: 'payroll',
      label: 'Payroll',
      icon: 'credit-card' as const,
      route: '/staff/payroll',
    },
    {
      id: 'leads',
      label: 'Leads',
      icon: 'target' as const,
      route: '/staff/leads',
    },
    {
      id: 'activities',
      label: 'Activities',
      icon: 'activity' as const,
      route: '/staff/activities',
    },
    {
      id: 'assets',
      label: 'Assets',
      icon: 'package' as const,
      route: '/staff/assets',
    },
    {
      id: 'help',
      label: 'Help Desk',
      icon: 'life-buoy' as const,
      route: '/staff/help',
    },
    {
      id: 'penalty',
      label: 'Penalties',
      icon: 'alert-triangle' as const,
      route: '/staff/penalty',
    },
  ];

  const iconColor = isDark ? '#ffffff' : '#000000';
  const labelColor = isDark ? '#ffffff' : '#000000';

  return (
    <View
      style={[
        styles.borderCard,
        {
          backgroundColor: isDark ? '#1a1614' : Brand.orangeBg,
          borderColor: isDark ? primaryAlpha(0.28) : '#fed7aa',
        },
      ]}
    >
      <View style={styles.headerRow}>
        <View
          style={[
            styles.titleIconWrap,
            { backgroundColor: isDark ? primaryAlpha(0.16) : Brand.orangeBorder },
          ]}
        >
          <Feather name="grid" size={12} color={Brand.orange} />
        </View>
        <Text style={[styles.title, { color: isDark ? '#e2e8f0' : '#431407' }]}>
          QUICK SERVICES HUB
        </Text>
      </View>

      <View style={styles.grid}>
        {services.map((item) => (
          <TouchableOpacity
            key={item.id}
            style={styles.itemBtn}
            onPress={() => router.push(item.route as any)}
            activeOpacity={0.7}
          >
            <View style={styles.iconWrap}>
              <Feather name={item.icon} size={24} color={iconColor} />
            </View>
            <Text
              style={[styles.itemLabel, { color: labelColor }]}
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
  borderCard: {
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 14,
    paddingHorizontal: 14,
    marginBottom: 20,
    ...Platform.select({
      ios: {
        shadowColor: Brand.darkOrange,
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.08,
        shadowRadius: 8,
      },
      android: {
        elevation: 2,
      },
      web: {
        boxShadow: '0 3px 12px rgba(234, 88, 12, 0.07)',
      },
    }),
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginBottom: 14,
  },
  titleIconWrap: {
    width: 22,
    height: 22,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 1.1,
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
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  itemLabel: {
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'center',
  },
});

