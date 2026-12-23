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
      <Tabs.Screen
        name="tally"
        options={{
          title: 'Tally Connections',
          tabBarIcon: ({ color, size }) => (
            <Feather name="server" size={size || 18} color={color as string} />
          ),
          ...HIDDEN_TAB_OPTIONS,
        }}
      />
      <Tabs.Screen
        name="tally-ledgers"
        options={{
          title: 'Tally Ledgers',
          tabBarIcon: ({ color, size }) => (
            <Feather name="folder" size={size || 18} color={color as string} />
          ),
          ...HIDDEN_TAB_OPTIONS,
        }}
      />
      <Tabs.Screen
        name="tally-vouchers"
        options={{
          title: 'Tally Vouchers',
          tabBarIcon: ({ color, size }) => (
            <Feather name="list" size={size || 18} color={color as string} />
          ),
          ...HIDDEN_TAB_OPTIONS,
        }}
      />
      <Tabs.Screen
        name="fss"
        options={{
          title: 'FSS Analysis',
          tabBarIcon: ({ color, size }) => (
            <Feather name="bar-chart-2" size={size || 18} color={color as string} />
          ),
          ...HIDDEN_TAB_OPTIONS,
        }}
      />
      <Tabs.Screen
        name="gp-sheet"
        options={{
          title: 'GP Sheet',
          tabBarIcon: ({ color, size }) => (
            <Feather name="file-text" size={size || 18} color={color as string} />
          ),
          ...HIDDEN_TAB_OPTIONS,
        }}
      />
      <Tabs.Screen
        name="cash-flow"
        options={{
          title: 'Cash Flow',
          tabBarIcon: ({ color, size }) => (
            <Feather name="activity" size={size || 18} color={color as string} />
          ),
          ...HIDDEN_TAB_OPTIONS,
        }}
      />
      <Tabs.Screen
        name="funds-flow"
        options={{
          title: 'Funds Flow',
          tabBarIcon: ({ color, size }) => (
            <Feather name="repeat" size={size || 18} color={color as string} />
          ),
          ...HIDDEN_TAB_OPTIONS,
        }}
      />
      <Tabs.Screen
        name="net-worth"
        options={{
          title: 'Net Worth Analysis',
          tabBarIcon: ({ color, size }) => (
            <Feather name="shield" size={size || 18} color={color as string} />
          ),
          ...HIDDEN_TAB_OPTIONS,
        }}
      />
      <Tabs.Screen
        name="debtors-recovery"
        options={{
          title: 'Debtors Recovery',
          tabBarIcon: ({ color, size }) => (
            <Feather name="dollar-sign" size={size || 18} color={color as string} />
          ),
          ...HIDDEN_TAB_OPTIONS,
        }}
      />
      <Tabs.Screen
        name="creditors-analysis"
        options={{
          title: 'Creditors Analysis',
          tabBarIcon: ({ color, size }) => (
            <Feather name="credit-card" size={size || 18} color={color as string} />
          ),
          ...HIDDEN_TAB_OPTIONS,
        }}
      />
      <Tabs.Screen
        name="stock-analytics"
        options={{
          title: 'Stock Analytics',
          tabBarIcon: ({ color, size }) => (
            <Feather name="box" size={size || 18} color={color as string} />
          ),
          ...HIDDEN_TAB_OPTIONS,
        }}
      />
      <Tabs.Screen
        name="tally-auto-entry"
        options={{
          title: 'Bank Auto Entry',
          tabBarIcon: ({ color, size }) => (
            <Feather name="upload-cloud" size={size || 18} color={color as string} />
          ),
          ...HIDDEN_TAB_OPTIONS,
        }}
      />
      <Tabs.Screen
        name="tally-agent"
        options={{
          title: 'Tally Agent Mode',
          tabBarIcon: ({ color, size }) => (
            <Feather name="cpu" size={size || 18} color={color as string} />
          ),
          ...HIDDEN_TAB_OPTIONS,
        }}
      />
    </Tabs>
  );
}
