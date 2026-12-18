
import '../utils/nativePolyfills';
import '@/global.css';

import React, { useEffect, useState, useCallback, Component } from 'react';
import { Platform, View, Text, TouchableOpacity } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { AuthProvider } from '../context/AuthContext';
import { ThemeProvider, useTheme } from '../context/ThemeContext';
import { NotificationProvider } from '../context/NotificationContext';
import { ChatProvider } from '../context/ChatContext';
import { TabBarScrollProvider } from '../context/TabBarScrollContext';
import { DockCustomizationProvider } from '../context/DockCustomizationContext';
import { DockFloatingDragOverlay } from '../components/navigation/DockDragAndHintUI';
import { EdgeSwipeBackWrapper } from '../components/navigation/EdgeSwipeBackWrapper';
import { InAppUpdateModal } from '../components/common/InAppUpdateModal';
import { AnimatedSplashScreen } from '../components/common/AnimatedSplashScreen';
import { setupNotificationChannels } from '../components/staff/chat/chatNotificationHelper';
import { Brand } from '@/constants/theme';

// Instruct expo-splash-screen to keep the native splash visible until React is mounted
SplashScreen.preventAutoHideAsync().catch(() => { });

/**
 * Expo Router Route-Level Error Boundary
 */
export function ErrorBoundary({ error, retry }: { error: Error; retry: () => void }) {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#0f172a', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <Feather name="alert-circle" size={48} color={Brand.orange} style={{ marginBottom: 16 }} />
      <Text style={{ color: '#ffffff', fontSize: 18, fontWeight: '700', marginBottom: 8, textAlign: 'center' }}>
        Unable to load screen
      </Text>
      <Text style={{ color: '#94a3b8', fontSize: 13, textAlign: 'center', marginBottom: 24, lineHeight: 18 }}>
        {error?.message || 'An unexpected error occurred while loading this view.'}
      </Text>
      <TouchableOpacity
        onPress={retry}
        style={{ backgroundColor: Brand.orange, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 10 }}
      >
        <Text style={{ color: '#ffffff', fontWeight: '700', fontSize: 14 }}>Try Again</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

/**
 * Top-Level Application Error Boundary
 * Prevents process termination / native crashes from unhandled runtime exceptions.
 */
class AppErrorBoundary extends Component<{ children: React.ReactNode }, { hasError: boolean; error: Error | null }> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: any) {
    console.warn('[AppErrorBoundary] Application render exception caught:', error?.message || error, info);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <SafeAreaView style={{ flex: 1, backgroundColor: '#0f172a', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
          <Feather name="alert-triangle" size={48} color={Brand.orange} style={{ marginBottom: 16 }} />
          <Text style={{ color: '#ffffff', fontSize: 20, fontWeight: 'bold', marginBottom: 8, textAlign: 'center' }}>
            Application Notice
          </Text>
          <Text style={{ color: '#94a3b8', fontSize: 13, textAlign: 'center', marginBottom: 24, lineHeight: 20 }}>
            {this.state.error?.message || 'A temporary issue occurred while loading. Tap below to reload.'}
          </Text>
          <TouchableOpacity
            onPress={this.handleReset}
            style={{ backgroundColor: Brand.orange, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 10 }}
          >
            <Text style={{ color: '#ffffff', fontWeight: '700', fontSize: 14 }}>Reload Application</Text>
          </TouchableOpacity>
        </SafeAreaView>
      );
    }
    return this.props.children;
  }
}

function AppContent() {
  const { isDark, theme } = useTheme();

  return (
    <EdgeSwipeBackWrapper>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: theme.background },
          gestureEnabled: Platform.OS === 'ios',
          animation: 'default',
          animationMatchesGesture: true,
        }}
      >
        <Stack.Screen
          name="index"
          options={{
            gestureEnabled: false,
          }}
        />
        <Stack.Screen
          name="admin"
          options={{
            gestureEnabled: Platform.OS === 'ios',
          }}
        />
        <Stack.Screen
          name="staff"
          options={{
            gestureEnabled: Platform.OS === 'ios',
          }}
        />
        <Stack.Screen
          name="client"
          options={{
            gestureEnabled: Platform.OS === 'ios',
          }}
        />
        <Stack.Screen
          name="profile"
          options={{
            gestureEnabled: Platform.OS === 'ios',
          }}
        />
      </Stack>
    </EdgeSwipeBackWrapper>
  );
}

export default function RootLayout() {
  const [isSplashComplete, setIsSplashComplete] = useState(false);

  useEffect(() => {
    // Hide native splash screen once AnimatedSplashScreen is mounted and ready to paint
    SplashScreen.hideAsync().catch(() => { });
    if (Platform.OS !== 'web') {
      setupNotificationChannels().catch(() => { });
    }
  }, []);

  const handleSplashFinish = useCallback(() => {
    setIsSplashComplete(true);
  }, []);

  return (
    <AppErrorBoundary>
      <SafeAreaProvider>
        <ThemeProvider>
          <AuthProvider>
            <NotificationProvider>
              <ChatProvider>
                <TabBarScrollProvider>
                  <DockCustomizationProvider>
                    <AppContent />
                    <DockFloatingDragOverlay />
                    <InAppUpdateModal />
                    {!isSplashComplete && (
                      <AnimatedSplashScreen onFinish={handleSplashFinish} />
                    )}
                  </DockCustomizationProvider>
                </TabBarScrollProvider>
              </ChatProvider>
            </NotificationProvider>
          </AuthProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </AppErrorBoundary>
  );
}

