import '../utils/nativePolyfills';
import '@/global.css';

import React, { useEffect, useState, useCallback } from 'react';
import { StatusBar } from 'expo-status-bar';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from '../context/AuthContext';
import { ThemeProvider, useTheme } from '../context/ThemeContext';
import { NotificationProvider } from '../context/NotificationContext';
import { ChatProvider } from '../context/ChatContext';
import { AnimatedSplashScreen } from '../components/common/AnimatedSplashScreen';

// Instruct expo-splash-screen to keep the native splash visible until React is mounted
SplashScreen.preventAutoHideAsync().catch(() => { });

function AppContent() {
  const { isDark, theme } = useTheme();

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: theme.background },
          animation: 'none',
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="admin" />
        <Stack.Screen name="staff" />
        <Stack.Screen name="client" />
        <Stack.Screen name="profile" />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const [isSplashComplete, setIsSplashComplete] = useState(false);

  useEffect(() => {
    // Hide native splash screen once AnimatedSplashScreen is mounted and ready to paint
    SplashScreen.hideAsync().catch(() => { });
  }, []);

  const handleSplashFinish = useCallback(() => {
    setIsSplashComplete(true);
  }, []);

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AuthProvider>
          <NotificationProvider>
            <ChatProvider>
              <AppContent />
              {!isSplashComplete && (
                <AnimatedSplashScreen onFinish={handleSplashFinish} />
              )}
            </ChatProvider>
          </NotificationProvider>
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

