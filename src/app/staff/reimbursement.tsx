// Breadcrumb: bas_mobile/src/app/staff/reimbursement.tsx

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Platform,
  BackHandler,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import { Brand } from '../../constants/theme';
import { SkeletonLoader } from '../../components/common';
import {
  ReimbursementClaim,
  ReimbursementStats,
  reimbursementService,
} from '../../components/staff/reimbursement/reimbursementService';
import { ReimbursementHeaderCard } from '../../components/staff/reimbursement/ReimbursementHeaderCard';
import { ReimbursementFilterBar } from '../../components/staff/reimbursement/ReimbursementFilterBar';
import { ReimbursementCard } from '../../components/staff/reimbursement/ReimbursementCard';
import { ReimbursementDetailModal } from '../../components/staff/reimbursement/ReimbursementDetailModal';
import { SubmitClaimModal } from '../../components/staff/reimbursement/SubmitClaimModal';

export default function ReimbursementScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { apiUrl, token, user, hasCapability } = useAuth();
  const { theme, isDark } = useTheme();

  // Data States
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [claims, setClaims] = useState<ReimbursementClaim[]>([]);
  const [permissionDenied, setPermissionDenied] = useState(false);

  // Filter States
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Modal States
  const [selectedClaim, setSelectedClaim] = useState<ReimbursementClaim | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showSubmitModal, setShowSubmitModal] = useState(false);

  // Capabilities
  const hasCap = useCallback(
    (cap?: string) => {
      if (!cap) return true;
      if (!user?.capabilities || user.capabilities.length === 0) return true;
      return hasCapability ? hasCapability(cap) : true;
    },
    [user, hasCapability]
  );

  const canCreateClaim = hasCap('create_reimbursement');

  // Back Navigation Handler
  const handleBack = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/staff/settings' as any);
    }
  }, [router]);

  // Hardware Back Button Handler (Android)
  useFocusEffect(
    useCallback(() => {
    const backAction = () => {
      handleBack();
      return true;
    };
    const backHandler = BackHandler.addEventListener(
      'hardwareBackPress',
      backAction
    );
    return () => backHandler.remove();
  }, [handleBack])
  );

  // Fetch claims
  const loadClaims = useCallback(
    async (isRefresh = false) => {
      if (!apiUrl || !token) return;

      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setPermissionDenied(false);

      try {
        const claimList = await reimbursementService.fetchMyClaims(apiUrl, token);
        setClaims(claimList);

        if (selectedClaim) {
          const updated = claimList.find((c) => c.id === selectedClaim.id);
          if (updated) setSelectedClaim(updated);
        }
      } catch (err: any) {
        if (err.message === 'PERMISSION_DENIED') {
          setPermissionDenied(true);
        } else {
          console.warn('Failed to load reimbursement claims:', err.message);
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [apiUrl, token, selectedClaim]
  );

  useEffect(() => {
    loadClaims(false);
  }, []);

  // Aggregate Stats
  const stats: ReimbursementStats = useMemo(() => {
    return reimbursementService.calculateStats(claims);
  }, [claims]);

  // Status Counts for Filter Bar
  const statusCounts = useMemo(() => {
    let pending = 0;
    let approved = 0;
    let rejected = 0;

    for (const c of claims) {
      const s = (c.status || '').toUpperCase();
      if (s === 'APPROVED') approved++;
      else if (s === 'REJECTED') rejected++;
      else pending++;
    }

    return {
      ALL: claims.length,
      PENDING: pending,
      APPROVED: approved,
      REJECTED: rejected,
    };
  }, [claims]);

  // Filtered Claims
  const filteredClaims = useMemo(() => {
    return claims.filter((item) => {
      const q = searchTerm.toLowerCase().trim();
      const desc = (item.description || '').toLowerCase();
      const cat = (item.category || '').toLowerCase();
      const amtStr = String(item.amount || '');

      const matchesSearch =
        !q || desc.includes(q) || cat.includes(q) || amtStr.includes(q);

      let matchesStatus = true;
      const s = (item.status || '').toUpperCase();

      if (selectedStatus === 'PENDING') {
        matchesStatus = s !== 'APPROVED' && s !== 'REJECTED';
      } else if (selectedStatus === 'APPROVED') {
        matchesStatus = s === 'APPROVED';
      } else if (selectedStatus === 'REJECTED') {
        matchesStatus = s === 'REJECTED';
      }

      let matchesDate = true;
      if (startDate || endDate) {
        const rawDate = item.submissionDate || item.createdAt;
        const dt = rawDate ? new Date(rawDate) : null;
        if (!dt || isNaN(dt.getTime())) {
          matchesDate = false;
        } else {
          const itemDate = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
          if (startDate && itemDate < startDate) matchesDate = false;
          if (endDate && itemDate > endDate) matchesDate = false;
        }
      }

      return matchesSearch && matchesStatus && matchesDate;
    });
  }, [claims, searchTerm, selectedStatus, startDate, endDate]);

  // Empty State Render
  const renderEmptyComponent = () => {
    if (loading) {
      return <SkeletonLoader type="list" count={4} />;
    }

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
                ? 'rgba(16, 185, 129, 0.12)'
                : '#ecfdf5',
            },
          ]}
        >
          <Feather name="file-text" size={26} color="#10b981" />
        </View>

        <Text
          style={[
            styles.emptyTitle,
            { color: isDark ? '#ffffff' : '#0f172a' },
          ]}
        >
          {searchTerm || selectedStatus !== 'ALL' || startDate || endDate
            ? 'No Matching Claims'
            : 'No Reimbursements Found'}
        </Text>

        <Text
          style={[
            styles.emptySubtitle,
            { color: isDark ? '#8c8c8c' : '#64748b' },
          ]}
        >
          {searchTerm || selectedStatus !== 'ALL' || startDate || endDate
            ? 'Try adjusting your search keywords or resetting the active filters.'
            : 'Operational expenses, travel costs, and meal claims submitted for review will appear here.'}
        </Text>

        {searchTerm || selectedStatus !== 'ALL' || startDate || endDate ? (
          <TouchableOpacity
            style={styles.emptyResetBtn}
            onPress={() => {
              setSearchTerm('');
              setSelectedStatus('ALL');
              setStartDate('');
              setEndDate('');
            }}
            activeOpacity={0.8}
          >
            <Feather
              name="rotate-ccw"
              size={13}
              color="#ffffff"
              style={{ marginRight: 6 }}
            />
            <Text style={styles.emptyResetBtnText}>Reset Filters</Text>
          </TouchableOpacity>
        ) : canCreateClaim ? (
          <TouchableOpacity
            style={styles.emptyCreateBtn}
            onPress={() => setShowSubmitModal(true)}
            activeOpacity={0.8}
          >
            <Feather
              name="plus"
              size={14}
              color="#ffffff"
              style={{ marginRight: 6 }}
            />
            <Text style={styles.emptyCreateBtnText}>Submit New Claim</Text>
          </TouchableOpacity>
        ) : null}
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

      {/* Screen Top Navbar */}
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
          <Feather
            name="chevron-left"
            size={20}
            color={theme.text}
          />
          <Text style={[styles.backBtnText, { color: theme.textSecondary }]}>Back</Text>
        </TouchableOpacity>

        <View style={styles.navTitleContainer}>
          <Text
            style={[
              styles.navTitle,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
          >
            Reimbursement
          </Text>
        </View>

        <TouchableOpacity
          style={[
            styles.navRightBtn,
            { backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9' },
          ]}
          onPress={() => loadClaims(true)}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Feather
            name="refresh-cw"
            size={16}
            color={isDark ? '#d4d4d4' : '#475569'}
          />
        </TouchableOpacity>
      </View>

      {/* Access Restricted State */}
      {permissionDenied ? (
        <View style={styles.restrictedContainer}>
          <View
            style={[
              styles.restrictedCard,
              {
                backgroundColor: isDark ? '#141414' : '#ffffff',
                borderColor: isDark ? '#262626' : '#e2e8f0',
              },
            ]}
          >
            <View
              style={[
                styles.restrictedIconBox,
                {
                  backgroundColor: isDark
                    ? 'rgba(239, 68, 68, 0.15)'
                    : '#fee2e2',
                },
              ]}
            >
              <Feather name="lock" size={32} color="#ef4444" />
            </View>
            <Text
              style={[
                styles.restrictedTitle,
                { color: isDark ? '#ffffff' : '#0f172a' },
              ]}
            >
              Access Restricted
            </Text>
            <Text
              style={[
                styles.restrictedText,
                { color: isDark ? '#8c8c8c' : '#64748b' },
              ]}
            >
              You do not currently have permissions to view reimbursement claims
              or expense statements. Please contact HR administration to enable access.
            </Text>
          </View>
        </View>
      ) : (
        <View style={styles.body}>
          <FlatList
            data={filteredClaims}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <ReimbursementCard
                claim={item}
                onPress={() => {
                  setSelectedClaim(item);
                  setShowDetailModal(true);
                }}
              />
            )}
            ListHeaderComponent={
              <>
                <ReimbursementHeaderCard stats={stats} />
                <ReimbursementFilterBar
                  searchTerm={searchTerm}
                  onSearchChange={setSearchTerm}
                  selectedStatus={selectedStatus}
                  onSelectStatus={setSelectedStatus}
                  statusCounts={statusCounts}
                  startDate={startDate}
                  endDate={endDate}
                  onDateRangeChange={({ startDate: s, endDate: e }) => {
                    setStartDate(s);
                    setEndDate(e);
                  }}
                  onReset={() => {
                    setSearchTerm('');
                    setSelectedStatus('ALL');
                    setStartDate('');
                    setEndDate('');
                  }}
                />
              </>
            }
            ListEmptyComponent={renderEmptyComponent}
            ListFooterComponent={<View style={{ height: 80 }} />}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => loadClaims(true)}
                colors={[Brand.orange]}
                tintColor={Brand.orange}
              />
            }
          />

          {/* Floating Action Button: + Submit Claim (Centered) */}
          {canCreateClaim && (
            <View style={[styles.fabWrap, { bottom: Math.max(insets.bottom + 14, 22) }]} pointerEvents="box-none">
              <TouchableOpacity
                style={[styles.fabBtn, { backgroundColor: Brand.orange }]}
                onPress={() => setShowSubmitModal(true)}
                activeOpacity={0.85}
              >
                <Feather name="plus" size={18} color="#ffffff" />
                <Text style={styles.fabBtnText}>Submit Claim</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      )}

      {/* Claim Detail Modal */}
      <ReimbursementDetailModal
        visible={showDetailModal}
        onClose={() => setShowDetailModal(false)}
        claim={selectedClaim}
        apiUrl={apiUrl || ''}
      />

      {/* Submit Claim Modal */}
      <SubmitClaimModal
        visible={showSubmitModal}
        onClose={() => setShowSubmitModal(false)}
        apiUrl={apiUrl || ''}
        token={token || ''}
        onSuccess={() => loadClaims(false)}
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
    paddingVertical: 12,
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
  },
  navTitle: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  navSub: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 1,
  },
  navRightBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    gap: 10,
  },
  loadingText: {
    fontSize: 13,
    fontWeight: '500',
  },
  emptyBox: {
    marginHorizontal: 16,
    marginTop: 16,
    padding: 24,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    textAlign: 'center',
  },
  emptyIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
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
    lineHeight: 18,
    textAlign: 'center',
    marginBottom: 16,
    paddingHorizontal: 12,
  },
  emptyResetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Brand.orange,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
  },
  emptyResetBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#ffffff',
  },
  emptyCreateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Brand.orange,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
  emptyCreateBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#ffffff',
  },
  restrictedContainer: {
    flex: 1,
    padding: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  restrictedCard: {
    padding: 24,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    width: '100%',
    maxWidth: 360,
  },
  restrictedIconBox: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  restrictedTitle: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 8,
  },
  restrictedText: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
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
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 26,
    gap: 8,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
      },
      android: {
        elevation: 6,
      },
      web: {
        boxShadow: '0 4px 14px rgba(0,0,0,0.25)',
      },
    }),
  },
  fabBtnText: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
});

