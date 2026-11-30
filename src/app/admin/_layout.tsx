import React from 'react';
import { Tabs, Redirect } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { LiquidGlassTabBar } from '../../components/navigation/LiquidGlassTabBar';

const HIDDEN_TAB_OPTIONS = {
  tabBarItemStyle: { display: 'none' as const },
  tabBarButton: () => null,
  tabBarStyle: { display: 'none' as const },
};

export default function AdminTabLayout() {
  const { isAuthenticated, isLoading, portal } = useAuth();
  const { theme, isDark } = useTheme();
  const insets = useSafeAreaInsets();

  if (!isLoading && !isAuthenticated) {
    return <Redirect href="/" />;
  }

  // Redirect if logged in as a different role
  if (!isLoading && portal && portal !== 'admin') {
    if (portal === 'client') return <Redirect href={'/client' as any} />;
    return <Redirect href={'/staff' as any} />;
  }

  // Detect whether on-screen navigation buttons or system gesture/home bar are present
  const hasBottomNav = insets.bottom > 0;
  const bottomPadding = hasBottomNav
    ? insets.bottom + (Platform.OS === 'android' ? 6 : 2)
    : Platform.OS === 'ios'
      ? 8
      : 10;
  const tabHeight = (Platform.OS === 'ios' ? 52 : 54) + bottomPadding;

  return (
    <Tabs
      backBehavior="history"
      tabBar={(props) => <LiquidGlassTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        animation: 'shift',
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Dashboard',
          tabBarIcon: ({ color }) => (
            <Feather name="grid" size={20} color={color as string} />
          ),
        }}
      />
      <Tabs.Screen
        name="employees"
        options={{
          title: 'Staff & HR',
          tabBarIcon: ({ color }) => (
            <Feather name="users" size={20} color={color as string} />
          ),
        }}
      />
      <Tabs.Screen
        name="approvals"
        options={{
          title: 'Approvals',
          tabBarIcon: ({ color }) => (
            <Feather name="check-circle" size={20} color={color as string} />
          ),
        }}
      />
      <Tabs.Screen
        name="crm"
        options={{
          title: 'CRM',
          tabBarIcon: ({ color }) => (
            <Feather name="trending-up" size={20} color={color as string} />
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Settings',
          tabBarIcon: ({ color }) => (
            <Feather name="sliders" size={20} color={color as string} />
          ),
        }}
      />
      <Tabs.Screen name="penalties" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="referrals" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="reimbursements" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="leaves" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="assets" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="attendance" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="grievances" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="users" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="departments" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="payroll" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="roles" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="attendance-controls" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="holidays" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="tally" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="notifications" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="help" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="complaints" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="payments" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="parcels" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="office-docs" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="appointments" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="visitors" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="clients" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="gst" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="memos" options={HIDDEN_TAB_OPTIONS} />
    </Tabs>
  );
}
