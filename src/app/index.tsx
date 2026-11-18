import React from 'react';
import { View, StyleSheet, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Redirect } from 'expo-router';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../hooks/useTheme';
import { LoginForm } from '../common/auth/LoginForm';
import { Brand } from '../constants/theme';
import { WorkspaceSetupModal } from '../components/workspace/WorkspaceSetupModal';
import { SkeletonLoader } from '../components/common';

export default function AppIndex() {
  const { isAuthenticated, isLoading, portal, isWorkspaceConfigured } = useAuth();
  const { theme } = useTheme();

  if (isLoading) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]} edges={['top', 'left', 'right', 'bottom']}>
        <SkeletonLoader type="home" />
      </SafeAreaView>
    );
  }

  if (isAuthenticated) {
    // Dynamic Role-based navigation matching bas_frontend routes
    if (portal === 'admin') {
      return <Redirect href={'/admin' as any} />;
    } else if (portal === 'client') {
      return <Redirect href={'/client' as any} />;
    } else {
      return <Redirect href={'/staff' as any} />;
    }
  }

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]} edges={['top', 'left', 'right', 'bottom']}>
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <LoginForm />

        {/* First-time Launch: Prompt user to upload/scan Workspace QR */}
        {!isWorkspaceConfigured && (
          <WorkspaceSetupModal
            visible={true}
            canDismiss={false}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
    width: '100%',
    height: '100%',
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
