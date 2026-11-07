import React from 'react';
import { Tabs, Redirect } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Platform } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';

export default function AdminTabLayout() {
  const { isAuthenticated, isLoading, portal } = useAuth();
  const { theme, isDark } = useTheme();

  if (!isLoading && !isAuthenticated) {
    return <Redirect href="/" />;
  }

  // Redirect if logged in as a different role
  if (!isLoading && portal && portal !== 'admin') {
    if (portal === 'client') return <Redirect href={'/client' as any} />;
    return <Redirect href={'/staff' as any} />;
  }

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
          height: Platform.OS === 'ios' ? 88 : 64,
          paddingBottom: Platform.OS === 'ios' ? 28 : 10,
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
    </Tabs>
  );
}
