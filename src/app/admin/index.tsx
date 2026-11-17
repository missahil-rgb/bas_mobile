import React, { useState, useCallback } from 'react';
import { ScrollView, StyleSheet, Platform, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  AdminHeader,
  AdminStatsGrid,
  PendingApprovalsCard,
  EmployeeManagementCard,
  CrmPipelineCard,
} from '../../components/admin';
import { useTheme } from '../../hooks/useTheme';
import { useAuth } from '../../context/AuthContext';
import { Brand } from '../../constants/theme';

export default function AdminDashboardScreen() {
  const { theme } = useTheme();
  const { refreshUser, refreshPermissions } = useAuth();
  const [refreshKey, setRefreshKey] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      if (refreshUser) await refreshUser();
      if (refreshPermissions) await refreshPermissions();
      setRefreshKey((prev) => prev + 1);
    } catch (e) {
      console.warn('Admin dashboard refresh error:', e);
    } finally {
      setRefreshing(false);
    }
  }, [refreshUser, refreshPermissions]);

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.headerBg }]}>
      <AdminHeader />
      <ScrollView
        key={refreshKey}
        style={[styles.container, { backgroundColor: theme.background }]}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={Brand.orange}
            colors={[Brand.orange]}
          />
        }
      >
        <AdminStatsGrid />
        <PendingApprovalsCard />
        <EmployeeManagementCard />
        <CrmPipelineCard />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#ffffff',
    paddingTop: Platform.OS === 'android' ? 25 : 0,
  },
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  content: {
    paddingBottom: 96,
  },
});
