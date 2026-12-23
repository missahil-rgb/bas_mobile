import React from 'react';
import { Tabs, Redirect } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useChat } from '../../context/ChatContext';
import { Brand } from '../../constants/theme';
import { LiquidGlassTabBar } from '../../components/navigation/LiquidGlassTabBar';

const HIDDEN_TAB_OPTIONS = {
  tabBarItemStyle: { display: 'none' as const },
  tabBarButton: () => null,
  tabBarStyle: { display: 'none' as const },
};

export default function AdminTabLayout() {
  const { isAuthenticated, isLoading, portal } = useAuth();
  const { theme, isDark } = useTheme();
  const { totalUnreadCount } = useChat();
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
          title: 'Home',
          tabBarIcon: ({ color, size }) => (
            <Feather name="grid" size={size || 18} color={color as string} />
          ),
        }}
      />
      <Tabs.Screen
        name="employees"
        options={{
          title: 'Staff',
          tabBarIcon: ({ color, size }) => (
            <Feather name="users" size={size || 18} color={color as string} />
          ),
        }}
      />
      <Tabs.Screen name="leaves" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen
        name="crm"
        options={{
          title: 'CRM',
          tabBarIcon: ({ color, size }) => (
            <Feather name="trending-up" size={size || 18} color={color as string} />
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
        name="settings"
        options={{
          title: 'Settings',
          tabBarIcon: ({ color, size }) => (
            <Feather name="sliders" size={size || 18} color={color as string} />
          ),
        }}
      />
      <Tabs.Screen name="penalties" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="referrals" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="reimbursements" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="approvals" options={HIDDEN_TAB_OPTIONS} />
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
      <Tabs.Screen name="video" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="whatsapp" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="debtors-recovery" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="creditors-analysis" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="stock-analytics" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="gp-sheet" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="cash-flow" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="funds-flow" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="net-worth" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="fss" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="tally-auto-entry" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="tally-agent" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="tally-ledgers" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="tally-vouchers" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="tally-memo-verification" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="clients" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="gst" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="gst-compliance" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="gst-hub" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="gst-public-search" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="gst-api-usage" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="gst-gstr1-summary" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="gst-returns-track" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="gst-outward-summary" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="gst-comparison" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="gst-gstr2a" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="gst-gstr2b" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="gst-gstr2a-vs-2b" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="gst-gstr3b" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="gst-gstr3b-auto" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="gst-ledger" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="gst-notices" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="gst-gstr9" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="gst-gstr9-table8a" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="training" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="memos" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="checklists" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="delegation" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="client-delegation" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="workflows" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="calendar" options={HIDDEN_TAB_OPTIONS} />
    </Tabs>
  );
}
