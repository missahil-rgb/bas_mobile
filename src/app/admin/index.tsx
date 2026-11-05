import React, { useState, useCallback } from 'react';
import { ScrollView, StyleSheet, SafeAreaView, Platform, RefreshControl } from 'react-native';
import {
  AdminHeader,
  AdminStatsGrid,
  PendingApprovalsCard,
  EmployeeManagementCard,
  CrmPipelineCard,
} from '../../components/admin';
import { useTheme } from '../../hooks/useTheme';

export default function AdminDashboardScreen() {
  const { theme } = useTheme();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 800);
  }, []);

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.headerBg }]}>
      <AdminHeader />
      <ScrollView
        style={[styles.container, { backgroundColor: theme.background }]}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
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
    paddingBottom: 40,
  },
});
