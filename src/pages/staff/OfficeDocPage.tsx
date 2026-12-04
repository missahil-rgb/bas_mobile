// Breadcrumb: bas_mobile/src/pages/staff/OfficeDocPage.tsx

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  BackHandler,
  Alert,
  Platform,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useRouter, useFocusEffect } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import { Brand } from '../../constants/theme';
import {
  OfficeDoc,
  OfficeDocStats,
  DocFlow,
  officeDocService,
  OfficeDocHeader,
  OfficeDocFilterBar,
  OfficeDocList,
  OfficeDocDetailsModal,
  OfficeDocFormModal,
} from '../../components/staff/officedoc';

export default function OfficeDocPage() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { token, apiUrl, user, hasCapability } = useAuth();
  const { theme, isDark } = useTheme();

  // Hardware back button handler
  useFocusEffect(
    useCallback(() => {
    const onBackPress = () => {
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace('/staff/settings' as any);
      }
      return true;
    };
    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, [router])
  );

  // Capabilities
  const hasCap = useCallback(
    (cap: string) => {
      if (!user?.capabilities || user.capabilities.length === 0) return true;
      return hasCapability ? hasCapability(cap) : true;
    },
    [user, hasCapability]
  );

  const canList = hasCap('list_office_docs');
  const canCreate = hasCap('create_office_doc');
  const canEdit = hasCap('edit_office_doc');
  const canDelete = hasCap('delete_office_doc');

  // Data States
  const [docs, setDocs] = useState<OfficeDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFlow, setActiveFlow] = useState<'ALL' | DocFlow>('ALL');
  const [isConfidentialOnly, setIsConfidentialOnly] = useState(false);

  // Modal States
  const [selectedDoc, setSelectedDoc] = useState<OfficeDoc | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingDoc, setEditingDoc] = useState<OfficeDoc | null>(null);

  // Fetch Documents
  const fetchDocsData = useCallback(
    async (isSilent = false) => {
      if (!apiUrl || !token || !canList) {
        setLoading(false);
        return;
      }

      if (!isSilent) setLoading(true);
      try {
        const res = await officeDocService.getAll(apiUrl, token, {
          flow: activeFlow !== 'ALL' ? activeFlow : undefined,
          confidential: isConfidentialOnly ? true : undefined,
          search: searchQuery || undefined,
          limit: 100,
        });
        setDocs(res.data || []);
      } catch (err: any) {
        console.warn('Failed to load office documents:', err);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [apiUrl, token, canList, activeFlow, isConfidentialOnly, searchQuery]
  );

  useEffect(() => {
    fetchDocsData();
  }, [fetchDocsData]);

  // Pull to refresh
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchDocsData(true);
    setRefreshing(false);
  }, [fetchDocsData]);

  // Filter Reset
  const handleResetFilters = () => {
    setSearchQuery('');
    setActiveFlow('ALL');
    setIsConfidentialOnly(false);
  };

  const isFiltered = Boolean(
    searchQuery.trim() || activeFlow !== 'ALL' || isConfidentialOnly
  );

  // Calculated Stats
  const stats: OfficeDocStats = useMemo(() => {
    let inward = 0;
    let outward = 0;
    let confidential = 0;

    docs.forEach((d) => {
      if (d.flow === 'INWARD') inward += 1;
      if (d.flow === 'OUTWARD') outward += 1;
      if (d.isConfidential) confidential += 1;
    });

    return {
      total: docs.length,
      inward,
      outward,
      confidential,
    };
  }, [docs]);

  // Filter Counts
  const counts = useMemo(
    () => ({
      all: docs.length,
      inward: stats.inward,
      outward: stats.outward,
      confidential: stats.confidential,
    }),
    [docs.length, stats]
  );

  // Create or Update Submission
  const handleFormSubmit = async (payload: {
    flow: DocFlow;
    title: string;
    otherParty: string;
    staffId?: string | null;
    location?: string | null;
    isConfidential?: boolean;
  }) => {
    if (!apiUrl || !token) return;

    if (editingDoc) {
      await officeDocService.update(apiUrl, token, editingDoc.id, payload);
    } else {
      await officeDocService.create(apiUrl, token, payload);
    }

    setIsFormOpen(false);
    setEditingDoc(null);
    fetchDocsData(true);
  };

  // Delete Action
  const handleDeleteDoc = (doc: OfficeDoc) => {
    Alert.alert(
      'Delete Document',
      `Are you sure you want to delete "${doc.title}"? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            if (!apiUrl || !token) return;
            try {
              await officeDocService.delete(apiUrl, token, doc.id);
              if (selectedDoc?.id === doc.id) {
                setSelectedDoc(null);
              }
              fetchDocsData(true);
            } catch (err: any) {
              Alert.alert('Error', err.message || 'Failed to delete document.');
            }
          },
        },
      ]
    );
  };

  // 1. Access Denied State (matches ChallanPage layout)
  if (!canList) {
    return (
      <SafeAreaView
        style={[
          styles.safeArea,
          { backgroundColor: isDark ? '#0d0d0d' : '#f8fafc' },
        ]}
        edges={['top']}
      >
        <View style={styles.navBar}>
          <View style={styles.navSideWrap}>
            <TouchableOpacity
              style={styles.backBtn}
              activeOpacity={0.7}
              onPress={() => {
                if (router.canGoBack()) {
                  router.back();
                } else {
                  router.replace('/staff/settings' as any);
                }
              }}
            >
              <Feather name="chevron-left" size={20} color={theme.text} />
              <Text style={[styles.backBtnText, { color: theme.textSecondary }]}>
                Back
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.navTitleContainer}>
            <Text style={[styles.navTitle, { color: theme.text }]}>
              Office Documents
            </Text>
          </View>

          <View style={styles.navSideWrap} />
        </View>

        <View style={styles.accessDeniedBox}>
          <View style={styles.lockIconCircle}>
            <Feather name="lock" size={32} color="#ef4444" />
          </View>
          <Text style={[styles.accessDeniedTitle, { color: theme.text }]}>
            Access Restricted
          </Text>
          <Text style={[styles.accessDeniedDesc, { color: theme.textMuted }]}>
            You do not have permission to view physical office documents.
            Please contact your administrator for access.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor: isDark ? '#0d0d0d' : '#f8fafc' },
      ]}
      edges={['top']}
    >
      <View style={styles.mainWrapper}>
        {/* Sticky Fixed Top Header Bar */}
        <View
          style={[
            styles.navBar,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderBottomColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
        >
          {/* Symmetrical Left Side (Back Button) */}
          <View style={styles.navSideWrap}>
            <TouchableOpacity
              style={styles.backBtn}
              onPress={() => {
                if (router.canGoBack()) {
                  router.back();
                } else {
                  router.replace('/staff/settings' as any);
                }
              }}
              activeOpacity={0.7}
            >
              <Feather name="chevron-left" size={20} color={theme.text} />
              <Text style={[styles.backBtnText, { color: theme.textSecondary }]}>
                Back
              </Text>
            </TouchableOpacity>
          </View>

          {/* Centered Heading */}
          <View style={styles.navTitleContainer}>
            <Text style={[styles.navTitle, { color: theme.text }]}>
              Office Documents
            </Text>
          </View>

          {/* Symmetrical Right Side (Refresh Button) */}
          <View style={[styles.navSideWrap, { alignItems: 'flex-end' }]}>
            <TouchableOpacity
              style={[
                styles.navRightBtn,
                { backgroundColor: isDark ? '#222222' : '#f1f5f9' },
              ]}
              onPress={onRefresh}
              activeOpacity={0.7}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Feather
                name="refresh-cw"
                size={15}
                color={refreshing ? Brand.orange : theme.textSecondary}
              />
            </TouchableOpacity>
          </View>
        </View>

        {/* Scrollable Registry View */}
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[Brand.orange]}
              tintColor={Brand.orange}
            />
          }
        >
          {/* 1. Hero Card with Stats */}
          <OfficeDocHeader stats={stats} isLoading={loading} />

          {/* 2. Search & Filter Bar */}
          <OfficeDocFilterBar
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            activeFlow={activeFlow}
            onFlowChange={setActiveFlow}
            isConfidentialOnly={isConfidentialOnly}
            onToggleConfidential={() => setIsConfidentialOnly((prev) => !prev)}
            counts={counts}
          />

          {/* 3. Document Cards List */}
          <OfficeDocList
            docs={docs}
            isLoading={loading}
            onPressDoc={(doc) => setSelectedDoc(doc)}
            onEditDoc={(doc) => {
              setEditingDoc(doc);
              setIsFormOpen(true);
            }}
            onDeleteDoc={handleDeleteDoc}
            canEdit={canEdit}
            canDelete={canDelete}
            isFiltered={isFiltered}
            onResetFilters={handleResetFilters}
          />
        </ScrollView>

        {/* Floating Action Button (Register Document) */}
        {canCreate && (
          <View style={[styles.fabWrap, { bottom: Math.max(insets.bottom + 14, 22) }]} pointerEvents="box-none">
            <TouchableOpacity
              style={styles.fabBtn}
              onPress={() => {
                setEditingDoc(null);
                setIsFormOpen(true);
              }}
              activeOpacity={0.85}
            >
              <Feather name="plus" size={18} color="#ffffff" />
              <Text style={styles.fabBtnText}>Register Document</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Details Bottom Sheet Modal */}
        <OfficeDocDetailsModal
          visible={!!selectedDoc}
          doc={selectedDoc}
          onClose={() => setSelectedDoc(null)}
          onEdit={(doc) => {
            setSelectedDoc(null);
            setEditingDoc(doc);
            setIsFormOpen(true);
          }}
          onDelete={handleDeleteDoc}
          canEdit={canEdit}
          canDelete={canDelete}
        />

        {/* Form Bottom Sheet Modal (Create / Edit) */}
        <OfficeDocFormModal
          visible={isFormOpen}
          onClose={() => {
            setIsFormOpen(false);
            setEditingDoc(null);
          }}
          onSubmit={handleFormSubmit}
          initialData={editingDoc}
          apiUrl={apiUrl || ''}
          token={token}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  mainWrapper: {
    flex: 1,
    position: 'relative',
  },
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'android' ? 8 : 4,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  navSideWrap: {
    width: 60,
    justifyContent: 'center',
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
    textAlign: 'center',
  },
  navSubtitle: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 1,
    textAlign: 'center',
  },
  navRightBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingBottom: 90,
  },
  fabWrap: {
    position: 'absolute',
    bottom: 24,
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fabBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: Brand.orange,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 24,
    ...Platform.select({
      ios: {
        shadowColor: Brand.orange,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.35,
        shadowRadius: 8,
      },
      android: {
        elevation: 6,
      },
    }),
  },
  fabBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  accessDeniedBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  lockIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  accessDeniedTitle: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 8,
    textAlign: 'center',
  },
  accessDeniedDesc: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 20,
  },
});

