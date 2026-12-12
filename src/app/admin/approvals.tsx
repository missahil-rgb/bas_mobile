import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, Text, View, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useFocusEffect, useRouter, useLocalSearchParams } from 'expo-router';
import { useTheme } from '../../hooks/useTheme';
import { useAuth } from '../../context/AuthContext';
import { AdminHome, fetchAdminHome, openHomeItem } from '../../services/adminHome';
import { HomeInbox } from '../../components/admin/dashboard/HomeInbox';

export default function AdminApprovalsScreen() {
  const router = useRouter();
  const { filter: requested } = useLocalSearchParams<{ filter?: string }>();
  const [filter, setFilter] = useState<import('../../services/adminHomeCounts').InboxFilter>(
    requested === 'Issues' || requested === 'Review' || requested === 'Verify' ? requested : 'All',
  );
  const { theme } = useTheme();
  const { apiUrl, token, hasCapability } = useAuth();
  const [attempt, retry] = useState(0);
  const [data, setData] = useState<AdminHome>();
  const [error, setError] = useState('');
  useFocusEffect(
    useCallback(() => {
      setData(undefined);
      setError('');
      if (!apiUrl || !token) {
        setError(!apiUrl ? 'Connect to a BAS server to load Home.' : 'Sign in to load your dashboard.');
        return;
      }
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), attempt ? 30000 : 25000);
      let active = true;
      fetchAdminHome(apiUrl, token, controller.signal, hasCapability)
        .then((result) => {
          if (active) setData(result);
        })
        .catch((e) => {
          if (active) setError(e.message || 'Unable to load inbox.');
        })
        .finally(() => clearTimeout(timer));
      return () => {
        active = false;
        clearTimeout(timer);
        controller.abort();
      };
    }, [apiUrl, token, attempt, hasCapability]),
  );
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 112, gap: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <Pressable
            accessibilityLabel="Back"
            hitSlop={12}
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/admin'))}
          >
            <Feather name="arrow-left" size={22} color={theme.text} />
          </Pressable>
          <Text style={{ fontSize: 21, fontWeight: '700', color: theme.text, flex: 1 }}>Action inbox</Text>
          <Pressable accessibilityLabel="Refresh" hitSlop={12} onPress={() => retry((n) => n + 1)}>
            <Feather name="refresh-cw" size={19} color={theme.text} />
          </Pressable>
        </View>
        {error ? (
          <Text style={{ color: theme.text }}>{error}</Text>
        ) : data ? (
          <>
            <HomeInbox
              filter={filter}
              onFilter={setFilter}
              expanded
              data={data}
              navigate={(route) => openHomeItem(router, route)}
            />
          </>
        ) : (
          <ActivityIndicator color={theme.primary} />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
