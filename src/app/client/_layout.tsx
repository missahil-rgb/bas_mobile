import React from 'react';
import { Tabs, Redirect } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useChat } from '../../context/ChatContext';
import { Brand } from '../../constants/theme';
import { LiquidGlassTabBar } from '../../components/navigation/LiquidGlassTabBar';

const HIDDEN_TAB_OPTIONS = {
  tabBarItemStyle: { display: 'none' as const },
  tabBarButton: () => null,
  tabBarStyle: { display: 'none' as const },
};

export default function ClientTabLayout() {
  const { isAuthenticated, isLoading, portal } = useAuth();
  const { totalUnreadCount } = useChat();

  if (!isLoading && !isAuthenticated) {
    return <Redirect href="/" />;
  }

  if (!isLoading && portal && portal !== 'client') {
    if (portal === 'admin') return <Redirect href={'/admin' as any} />;
    return <Redirect href={'/staff' as any} />;
  }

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
          title: 'Home',
          tabBarIcon: ({ color }) => (
            <Feather name="home" size={20} color={color as string} />
          ),
        }}
      />
      <Tabs.Screen
        name="chat"
        options={{
          title: 'Chat',
          tabBarBadge:
            totalUnreadCount > 0
              ? totalUnreadCount > 99
                ? '99+'
                : totalUnreadCount
              : undefined,
          tabBarBadgeStyle: {
            backgroundColor: Brand.orange,
            color: '#ffffff',
            fontSize: 10,
            fontWeight: '800',
          },
          tabBarIcon: ({ color, size }) => (
            <Feather name="message-square" size={size || 18} color={color as string} />
          ),
        }}
      />
      <Tabs.Screen
        name="delegations"
        options={{
          title: 'Delegations',
          tabBarIcon: ({ color }) => (
            <Feather name="check-square" size={20} color={color as string} />
          ),
        }}
      />
      <Tabs.Screen
        name="challans"
        options={{
          title: 'Tax Challans',
          tabBarIcon: ({ color }) => (
            <Feather name="file-text" size={20} color={color as string} />
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Settings',
          tabBarIcon: ({ color, size }) => (
            <Feather name="sliders" size={size || 18} color={color as string} />
          ),
        }}
      />
      <Tabs.Screen
        name="memos"
        options={{
          title: 'Work Memos',
          tabBarIcon: ({ color, size }) => (
            <Feather name="file-text" size={size || 18} color={color as string} />
          ),
          ...HIDDEN_TAB_OPTIONS,
        }}
      />
      <Tabs.Screen
        name="calendar"
        options={{
          title: 'Calendar',
          tabBarIcon: ({ color, size }) => (
            <Feather name="calendar" size={size || 18} color={color as string} />
          ),
          ...HIDDEN_TAB_OPTIONS,
        }}
      />
      <Tabs.Screen
        name="appointments"
        options={{
          title: 'Appointments',
          tabBarIcon: ({ color, size }) => (
            <Feather name="clock" size={size || 18} color={color as string} />
          ),
          ...HIDDEN_TAB_OPTIONS,
        }}
      />
      <Tabs.Screen
        name="payments"
        options={{
          title: 'My Payments',
          tabBarIcon: ({ color, size }) => (
            <Feather name="credit-card" size={size || 18} color={color as string} />
          ),
          ...HIDDEN_TAB_OPTIONS,
        }}
      />
      <Tabs.Screen
        name="workflows"
        options={{
          title: 'My Workflows',
          tabBarIcon: ({ color, size }) => (
            <Feather name="git-branch" size={size || 18} color={color as string} />
          ),
          ...HIDDEN_TAB_OPTIONS,
        }}
      />
      <Tabs.Screen
        name="support"
        options={{
          title: 'Support Tickets',
          tabBarIcon: ({ color, size }) => (
            <Feather name="headphones" size={size || 18} color={color as string} />
          ),
          ...HIDDEN_TAB_OPTIONS,
        }}
      />
      <Tabs.Screen
        name="complaints"
        options={{
          title: 'Complaints',
          tabBarIcon: ({ color, size }) => (
            <Feather name="alert-circle" size={size || 18} color={color as string} />
          ),
          ...HIDDEN_TAB_OPTIONS,
        }}
      />
    </Tabs>
  );
}
