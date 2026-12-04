// Breadcrumb: bas_mobile/src/app/admin/tally.tsx

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Platform,
  BackHandler,
  Alert,
  ScrollView,
  TextInput,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import { Brand } from '../../constants/theme';
import { SkeletonLoader } from '../../components/common';
import { hapticFeedback } from '../../utils/haptics';
import { copyTextToClipboard } from '../../utils/clipboardHelper';
import {
  TallyClient,
  TallyConnection,
  adminTallyService,
  AdminTallyHeaderCard,
  AdminTallyCard,
  AdminTallyFormModal,
} from '../../components/admin/tally';

type StatusFilter = 'all' | 'active' | 'inactive';

export default function AdminTallyScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { apiUrl, token, user } = useAuth();
  const { theme, isDark } = useTheme();

  const [connections, setConnections] = useState<TallyConnection[]>([]);
  const [clients, setClients] = useState<TallyClient[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Modal state
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingConnection, setEditingConnection] =
    useState<TallyConnection | null>(null);

  const loadData = useCallback(
    async (isRefresh = false) => {
      if (!apiUrl || !token) return;
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);
      try {
        const [connList, clientList] = await Promise.all([
          adminTallyService.getConnections(apiUrl, token, user?.clientId),
          adminTallyService.getClients(apiUrl, token),
        ]);
        setConnections(connList);
        setClients(clientList);
      } catch (err: any) {
        setError(err?.message || 'Failed to load Tally connections.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [apiUrl, token, user?.clientId]
  );

  useEffect(() => {
    loadData(false);
  }, [loadData]);

  const handleBack = useCallback(() => {
    hapticFeedback.selection();
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/admin/settings' as any);
    }
  }, [router]);

  useFocusEffect(
    useCallback(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      handleBack();
      return true;
    });
    return () => sub.remove();
  }, [handleBack])
  );

  const clientsById = useMemo(() => {
    const map = new Map<string, TallyClient>();
    clients.forEach((cl) => {
      if (cl.id) map.set(String(cl.id), cl);
      if (cl._id) map.set(String(cl._id), cl);
    });
    if (user?.clientId && user?.client) {
      const uc = user.client;
      map.set(String(user.clientId), {
        id: String(uc._id || uc.id || user.clientId),
        _id: uc._id,
        name: uc.name,
        clientName: uc.clientName,
        companyName: uc.companyName,
        firstName: uc.firstName,
        lastName: uc.lastName,
        email: uc.email || uc.emailId,
        emailId: uc.emailId,
        displayId: uc.displayId,
      });
    }
    return map;
  }, [clients, user]);

  const enrichedConnections = useMemo(
    () =>
      connections.map((c) => ({
        ...c,
        client: c.client || clientsById.get(String(c.clientId)),
      })),
    [connections, clientsById]
  );

  const stats = useMemo(
    () => adminTallyService.calculateStats(enrichedConnections),
    [enrichedConnections]
  );

  const filteredConnections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enrichedConnections.filter((c) => {
      if (statusFilter === 'active' && !c.isActive) return false;
      if (statusFilter === 'inactive' && c.isActive) return false;
      if (!q) return true;

      const clientName = adminTallyService
        .getClientDisplayName(c.client)
        .toLowerCase();
      const companyMatch = c.companyNames.some((comp) =>
        comp.toLowerCase().includes(q)
      );
      const tokenMatch = (c.agentToken || '').toLowerCase().includes(q);
      return clientName.includes(q) || companyMatch || tokenMatch;
    });
  }, [enrichedConnections, searchQuery, statusFilter]);

  const handleCopyToken = async (conn: TallyConnection) => {
    if (!conn.agentToken) return;
    await copyTextToClipboard(conn.agentToken);
    setCopiedId(conn.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleToggleActive = async (conn: TallyConnection) => {
    if (!apiUrl || !token) return;
    const nextActive = !conn.isActive;
    setConnections((prev) =>
      prev.map((c) => (c.id === conn.id ? { ...c, isActive: nextActive } : c))
    );
    try {
      await adminTallyService.updateConnection(apiUrl, token, conn.id, {
        companyNames: conn.companyNames,
        isActive: nextActive,
      });
      hapticFeedback.success();
    } catch (err: any) {
      hapticFeedback.error();
      setConnections((prev) =>
        prev.map((c) =>
          c.id === conn.id ? { ...c, isActive: conn.isActive } : c
        )
      );
      Alert.alert('Update Failed', err?.message || 'Could not update status.');
    }
  };

  const handleDelete = (conn: TallyConnection) => {
    const clientName = adminTallyService.getClientDisplayName(conn.client);
    Alert.alert(
      'Delete Tally Connection?',
      `Revoke agent token for "${clientName}"? Your Desktop Tally Agent will immediately stop syncing, though already synced ledgers remain intact.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Connection',
          style: 'destructive',
          onPress: async () => {
            if (!apiUrl || !token) return;
            try {
              await adminTallyService.deleteConnection(apiUrl, token, conn.id);
              hapticFeedback.success();
              setConnections((prev) => prev.filter((x) => x.id !== conn.id));
            } catch (err: any) {
              hapticFeedback.error();
              Alert.alert(
                'Delete Failed',
                err?.message || 'Failed to delete Tally connection.'
              );
            }
          },
        },
      ]
    );
  };

  const statusChips: { key: StatusFilter; label: string; count: number }[] = [
    { key: 'all', label: 'All', count: stats.totalConnections },
    { key: 'active', label: 'Active', count: stats.activeConnections },
    { key: 'inactive', label: 'Inactive', count: stats.inactiveConnections },
  ];

  const renderEmpty = () => {
    if (loading) {
      return (
        <View style={{ paddingHorizontal: 16 }}>
          <SkeletonLoader type="list" count={4} />
        </View>
      );
    }

    if (error) {
      return (
        <View
          style={[
            styles.emptyBox,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
        >
          <View
            style={[
              styles.emptyIconCircle,
              { backgroundColor: 'rgba(239, 68, 68, 0.12)' },
            ]}
          >
            <Feather name="alert-triangle" size={26} color="#ef4444" />
          </View>
          <Text
            style={[
              styles.emptyTitle,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
          >
            Failed to Load Connections
          </Text>
          <Text
            style={[
              styles.emptySubtitle,
              { color: isDark ? '#8c8c8c' : '#64748b' },
            ]}
          >
            {error}
          </Text>
          <TouchableOpacity
            style={styles.emptyActionBtn}
            onPress={() => {
              hapticFeedback.selection();
              loadData(true);
            }}
            activeOpacity={0.8}
          >
            <Feather
              name="refresh-cw"
              size={13}
              color="#ffffff"
              style={{ marginRight: 6 }}
            />
            <Text style={styles.emptyActionBtnText}>Retry</Text>
          </TouchableOpacity>
        </View>
      );
    }

    const isFiltered = Boolean(searchQuery.trim()) || statusFilter !== 'all';

    return (
      <View
        style={[
          styles.emptyBox,
          {
            backgroundColor: isDark ? '#141414' : '#ffffff',
            borderColor: isDark ? '#262626' : '#e2e8f0',
          },
        ]}
      >
        <View
          style={[
            styles.emptyIconCircle,
            {
              backgroundColor: isDark
                ? 'rgba(249, 115, 22, 0.12)'
                : '#fff7ed',
            },
          ]}
        >
          <Feather name="server" size={26} color={Brand.orange} />
        </View>
        <Text
          style={[
            styles.emptyTitle,
            { color: isDark ? '#ffffff' : '#0f172a' },
          ]}
        >
          {isFiltered ? 'No Connections Found' : 'No Tally Connections Yet'}
        </Text>
        <Text
          style={[
            styles.emptySubtitle,
            { color: isDark ? '#8c8c8c' : '#64748b' },
          ]}
        >
          {isFiltered
            ? 'No bridges match your current search and status criteria.'
            : 'Link client companies and issue agent bridge tokens for Tally XML synchronization.'}
        </Text>
        <TouchableOpacity
          style={styles.emptyActionBtn}
          activeOpacity={0.8}
          onPress={() => {
            hapticFeedback.selection();
            if (isFiltered) {
              setSearchQuery('');
              setStatusFilter('all');
            } else {
              setEditingConnection(null);
              setShowFormModal(true);
            }
          }}
        >
          <Feather
            name={isFiltered ? 'rotate-ccw' : 'plus'}
            size={14}
            color="#ffffff"
            style={{ marginRight: 6 }}
          />
          <Text style={styles.emptyActionBtnText}>
            {isFiltered ? 'Clear Filters' : 'New Connection'}
          </Text>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor: isDark ? '#0a0a0a' : '#f8fafc' },
      ]}
      edges={['top', 'left', 'right']}
    >
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      {/* Top Navbar matching AdminReferralsScreen */}
      <View
        style={[
          styles.topNavbar,
          {
            backgroundColor: isDark ? '#0a0a0a' : '#ffffff',
            borderBottomColor: isDark ? '#262626' : '#e2e8f0',
          },
        ]}
      >
        <TouchableOpacity
          onPress={handleBack}
          style={styles.backBtn}
          activeOpacity={0.7}
        >
          <Feather name="chevron-left" size={20} color={theme.text} />
          <Text style={[styles.backBtnText, { color: theme.textSecondary }]}>
            Back
          </Text>
        </TouchableOpacity>

        <View style={styles.navTitleContainer}>
          <Text
            style={[
              styles.navTitle,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
            numberOfLines={1}
          >
            Tally Connections
          </Text>
        </View>

        <TouchableOpacity
          style={[
            styles.navRightBtn,
            { backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9' },
          ]}
          onPress={() => {
            hapticFeedback.selection();
            loadData(true);
          }}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Feather
            name="refresh-cw"
            size={16}
            color={isDark ? '#d4d4d4' : '#475569'}
          />
        </TouchableOpacity>
      </View>

      {/* Main Content */}
      <View style={styles.body}>
        <FlatList
          data={loading || error ? [] : filteredConnections}
          keyExtractor={(item, idx) => item.id || `tally-${idx}`}
          renderItem={({ item }) => (
            <AdminTallyCard
              connection={item}
              isCopied={copiedId === item.id}
              onCopyToken={() => handleCopyToken(item)}
              onEdit={() => {
                setEditingConnection(item);
                setShowFormModal(true);
              }}
              onDelete={() => handleDelete(item)}
              onToggleActive={() => handleToggleActive(item)}
            />
          )}
          ListHeaderComponent={
            <>
              <AdminTallyHeaderCard stats={stats} />

              {/* Filter & Search Bar matching ReferralFilterBar */}
              <View style={styles.filterContainer}>
                <View style={styles.searchRow}>
                  <View
                    style={[
                      styles.searchBar,
                      {
                        backgroundColor: isDark ? '#141414' : '#ffffff',
                        borderColor: isDark ? '#262626' : '#e2e8f0',
                      },
                    ]}
                  >
                    <Feather
                      name="search"
                      size={14}
                      color={isDark ? '#737373' : '#94a3b8'}
                      style={styles.searchIcon}
                    />
                    <TextInput
                      style={[
                        styles.searchInput,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                      placeholder="Search by client, company, or token..."
                      placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
                      value={searchQuery}
                      onChangeText={setSearchQuery}
                      autoCapitalize="none"
                      clearButtonMode="while-editing"
                    />
                    {Boolean(searchQuery) && (
                      <TouchableOpacity
                        onPress={() => setSearchQuery('')}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                      >
                        <Feather
                          name="x-circle"
                          size={14}
                          color={isDark ? '#737373' : '#94a3b8'}
                        />
                      </TouchableOpacity>
                    )}
                  </View>
                </View>

                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.chipsScroll}
                >
                  {statusChips.map((chip) => {
                    const isSelected = statusFilter === chip.key;
                    return (
                      <TouchableOpacity
                        key={chip.key}
                        style={[
                          styles.chip,
                          {
                            backgroundColor: isSelected
                              ? Brand.orange
                              : isDark
                              ? '#1a1a1a'
                              : '#ffffff',
                            borderColor: isSelected
                              ? Brand.orange
                              : isDark
                              ? '#262626'
                              : '#e2e8f0',
                          },
                        ]}
                        onPress={() => {
                          hapticFeedback.selection();
                          setStatusFilter(chip.key);
                        }}
                        activeOpacity={0.75}
                      >
                        <Text
                          style={[
                            styles.chipLabel,
                            {
                              color: isSelected
                                ? '#ffffff'
                                : isDark
                                ? '#a3a3a3'
                                : '#64748b',
                              fontWeight: isSelected ? '700' : '600',
                            },
                          ]}
                        >
                          {chip.label}
                        </Text>
                        {chip.count > 0 && (
                          <View
                            style={[
                              styles.countBadge,
                              {
                                backgroundColor: isSelected
                                  ? 'rgba(255, 255, 255, 0.25)'
                                  : isDark
                                  ? '#262626'
                                  : '#f1f5f9',
                              },
                            ]}
                          >
                            <Text
                              style={[
                                styles.countText,
                                {
                                  color: isSelected
                                    ? '#ffffff'
                                    : isDark
                                    ? '#737373'
                                    : '#94a3b8',
                                },
                              ]}
                            >
                              {chip.count}
                            </Text>
                          </View>
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>
            </>
          }
          ListEmptyComponent={renderEmpty}
          ListFooterComponent={<View style={{ height: 90 }} />}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadData(true)}
              colors={[Brand.orange]}
              tintColor={Brand.orange}
            />
          }
        />

        {/* Floating Action Button matching AdminReferralsScreen */}
        <View style={[styles.floatingActionContainer, { bottom: Math.max(insets.bottom + 14, 22) }]} pointerEvents="box-none">
          <TouchableOpacity
            style={styles.floatingActionBtn}
            activeOpacity={0.88}
            onPress={() => {
              hapticFeedback.selection();
              setEditingConnection(null);
              setShowFormModal(true);
            }}
          >
            <Feather name="plus" size={17} color="#ffffff" />
            <Text style={styles.floatingActionBtnText}>New Connection</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Form / Token Success Modal */}
      <AdminTallyFormModal
        visible={showFormModal}
        editingConnection={editingConnection}
        clients={clients}
        defaultClientId={user?.clientId}
        apiUrl={apiUrl}
        token={token}
        onClose={() => setShowFormModal(false)}
        onSuccess={() => loadData(true)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  topNavbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'android' ? 8 : 4,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingRight: 8,
  },
  backBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  navTitleContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    marginHorizontal: 8,
  },
  navTitle: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  navRightBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
    position: 'relative',
  },
  filterContainer: {
    marginHorizontal: 16,
    marginBottom: 10,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 42,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    paddingVertical: 0,
  },
  chipsScroll: {
    flexDirection: 'row',
    gap: 8,
    paddingBottom: 4,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
    borderWidth: 1,
  },
  chipLabel: {
    fontSize: 12,
  },
  countBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 8,
  },
  countText: {
    fontSize: 10,
    fontWeight: '700',
  },
  emptyBox: {
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 18,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
  },
  emptyIconCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 12,
    lineHeight: 17,
    textAlign: 'center',
    marginBottom: 16,
    maxWidth: 260,
  },
  emptyActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Brand.orange,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 12,
  },
  emptyActionBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
  },
  floatingActionContainer: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 24 : 18,
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatingActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Brand.orange,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 24,
    shadowColor: Brand.orange,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 6,
    gap: 8,
  },
  floatingActionBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
});
