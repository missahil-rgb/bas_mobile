import React, { useState, useCallback } from 'react';
import { ScrollView, StyleSheet, SafeAreaView, Platform, RefreshControl } from 'react-native';
import {
  ClientHeader,
  ClientStatsGrid,
  ActiveServicesCard,
  ClientInvoicesCard,
  ClientSupportCard,
} from '../../components/client';
import { useTheme } from '../../hooks/useTheme';

export default function ClientDashboardScreen() {
  const { theme } = useTheme();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 800);
  }, []);

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.headerBg }]}>
      <ClientHeader />
      <ScrollView
        style={[styles.container, { backgroundColor: theme.background }]}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <ClientStatsGrid />
        <ActiveServicesCard />
        <ClientInvoicesCard />
        <ClientSupportCard />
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
