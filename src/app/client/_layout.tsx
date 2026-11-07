import React from 'react';
import { Tabs, Redirect } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';

export default function ClientTabLayout() {
  const { isAuthenticated, isLoading, portal } = useAuth();
  const { theme, isDark } = useTheme();
  const insets = useSafeAreaInsets();

  if (!isLoading && !isAuthenticated) {
    return <Redirect href="/" />;
  }

  // Redirect if logged in as a different role
  if (!isLoading && portal && portal !== 'client') {
    if (portal === 'admin') return <Redirect href={'/admin' as any} />;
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
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.primary,
        tabBarInactiveTintColor: theme.textMuted,
        tabBarStyle: {
          backgroundColor: theme.tabBarBg,
          borderTopColor: theme.tabBarBorder,
          borderTopWidth: 1,
          height: tabHeight,
          paddingBottom: bottomPadding,
          paddingTop: 8,
          ...Platform.select({
            ios: {
              shadowColor: '#000',
              shadowOffset: { width: 0, height: -2 },
              shadowOpacity: isDark ? 0.35 : 0.05,
              shadowRadius: 8,
            },
            android: {
              elevation: 8,
            },
            web: {
              boxShadow: isDark
                ? '0 -2px 10px rgba(0,0,0,0.4)'
                : '0 -2px 10px rgba(0,0,0,0.04)',
            },
          }),
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '700',
          letterSpacing: 0.2,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Dashboard',
          tabBarIcon: ({ color }) => (
            <Feather name="home" size={20} color={color as string} />
          ),
        }}
      />
      <Tabs.Screen
        name="services"
        options={{
          title: 'Services',
          tabBarIcon: ({ color }) => (
            <Feather name="layers" size={20} color={color as string} />
          ),
        }}
      />
      <Tabs.Screen
        name="billing"
        options={{
          title: 'Billing',
          tabBarIcon: ({ color }) => (
            <Feather name="credit-card" size={20} color={color as string} />
          ),
        }}
      />
      <Tabs.Screen
        name="support"
        options={{
          title: 'Support',
          tabBarIcon: ({ color }) => (
            <Feather name="headphones" size={20} color={color as string} />
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Settings',
          tabBarIcon: ({ color }) => (
            <Feather name="user" size={20} color={color as string} />
          ),
        }}
      />
    </Tabs>
  );
}
