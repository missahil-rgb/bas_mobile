// Breadcrumb: bas_mobile/src/app/admin/reimbursements.tsx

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
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../constants/theme';
import { SkeletonLoader } from '../../components/common';
import {
  ReimbursementClaim,
  reimbursementService,
} from '../../components/staff/reimbursement/reimbursementService';
import {
  AdminReimbursementHeaderCard,
  AdminReimbursementCard,
  AdminReimbursementFilterBar,
  AdminReimbursementDetailModal,
  AdminReimbursementStatusModal,
} from '../../components/admin/reimbursement';
import { SubmitClaimModal } from '../../components/staff/reimbursement/SubmitClaimModal';
import { downloadFileToDevice } from '../../utils/fileDownloadHelper';
import { hapticFeedback } from '../../utils/haptics';

export default function AdminReimbursementsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const {status: homeStatus} = useLocalSearchParams<{status?:string}>();
  const { apiUrl, token } = useAuth();
  const { theme, isDark } = useTheme();

  // Data states
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [claims, setClaims] = useState<ReimbursementClaim[]>([]);

  // Filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>(homeStatus && ['OPEN','PENDING','APPROVED'].includes(homeStatus) ? homeStatus : 'ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Modal states
  const [selectedClaim, setSelectedClaim] = useState<ReimbursementClaim | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Load all claims
  const loadClaims = useCallback(
    async (isRefresh = false) => {
      if (!apiUrl || !token) return;

      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const list = await reimbursementService.fetchAllClaims(apiUrl, token);
        setClaims(list);
      } catch (err: any) {
        console.warn('Failed to load reimbursement claims:', err?.message || err);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [apiUrl, token]
  );

  useEffect(() => {
    loadClaims(false);
  }, [loadClaims]);

  // Aggregate stats
  const stats = useMemo(() => {
    return reimbursementService.calculateAdminStats(claims);
  }, [claims]);

  // Status counts for filter chips
  const statusCounts = useMemo(() => {
    const counts = {
      ALL: claims.length,
      PENDING: 0,
      APPROVED: 0,
      REJECTED: 0,
    };

    for (const c of claims) {
      const s = (c.status || '').toUpperCase();

      if (s === 'APPROVED') {
        counts.APPROVED++;
      } else if (s === 'REJECTED') {
        counts.REJECTED++;
      } else {
        counts.PENDING++;
      }
    }

    return counts;
  }, [claims]);

  // Filtered claims list
  const filteredClaims = useMemo(() => {
    return claims.filter((item) => {
      const q = searchTerm.toLowerCase().trim();

      const employeeFullName = item.employee
        ? `${item.employee.firstName || ''} ${item.employee.lastName || ''}`.toLowerCase()
        : '';
      const category = (item.category || '').toLowerCase();
      const desc = (item.description || '').toLowerCase();
      const amountStr = String(item.amount || '');

      const matchesSearch =
        !q ||
        employeeFullName.includes(q) ||
        category.includes(q) ||
        desc.includes(q) ||
        amountStr.includes(q);

      const matchesStatus =
        statusFilter === 'ALL' ||
        (item.status || '').toUpperCase() === statusFilter;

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
  }, [claims, searchTerm, statusFilter, startDate, endDate]);

  const handleResetFilters = () => {
    setSearchTerm('');
    setStatusFilter('ALL');
    setStartDate('');
    setEndDate('');
  };

  const handleBack = useCallback(() => {
    hapticFeedback.selection();
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/admin/settings' as any);
    }
  }, [router]);

  // Android hardware back handler
  useFocusEffect(
    useCallback(() => {
    const onBackPress = () => {
      handleBack();
      return true;
    };
    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, [handleBack])
  );

  const handleDownloadReceipts = async (claim: ReimbursementClaim) => {
    if (!claim.receiptUrls || claim.receiptUrls.length === 0 || !apiUrl) return;
    try {
      const firstUrl = claim.receiptUrls[0];
      const filename = firstUrl.split('/').pop()?.split('?')[0] || `receipt_${claim.id}.pdf`;

      await downloadFileToDevice({
        urlOrPath: firstUrl,
        fileName: filename,
        apiUrl,
        token: token || undefined,
      });
    } catch (err: any) {
      Alert.alert('Download Error', err?.message || 'Could not download receipt.');
    }
  };

  const handleStatusUpdated = (updatedClaim: ReimbursementClaim) => {
    setClaims((prev) =>
      prev.map((c) => (c.id === updatedClaim.id ? updatedClaim : c))
    );
    if (selectedClaim && selectedClaim.id === updatedClaim.id) {
      setSelectedClaim(updatedClaim);
    }
  };

  const handleQuickApprove = async (claim: ReimbursementClaim) => {
    if (!apiUrl || !token) return;
    try {
      hapticFeedback.selection();
      const res = await reimbursementService.updateClaimStatus(apiUrl, token, claim.id, {
        status: 'APPROVED',
      });
      const updated = res.data || { ...claim, status: 'APPROVED' };
      handleStatusUpdated(updated);
    } catch (err: any) {
      Alert.alert('Approval Error', err?.message || 'Could not approve claim.');
    }
  };

  const handleQuickReject = (claim: ReimbursementClaim) => {
    hapticFeedback.selection();
    setSelectedClaim(claim);
    setShowStatusModal(true);
  };

  // Render Empty State matching Referral screen
  const renderEmpty = () => {
    if (loading) {
      return (
        <View style={{ paddingHorizontal: 16 }}>
          <SkeletonLoader type="list" count={4} />
        </View>
      );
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
                ? primaryAlpha(0.15)
                : Brand.orangeBg,
            },
          ]}
        >
          <Feather name="dollar-sign" size={26} color={Brand.orange} />
        </View>

        <Text
          style={[
            styles.emptyTitle,
            { color: isDark ? '#ffffff' : '#0f172a' },
          ]}
        >
          {searchTerm || statusFilter !== 'ALL' || startDate || endDate
            ? 'No Claims Found'
            : 'No Reimbursement Claims Yet'}
        </Text>

        <Text
          style={[
            styles.emptySubtitle,
            { color: isDark ? '#8c8c8c' : '#64748b' },
          ]}
        >
          {searchTerm || statusFilter !== 'ALL' || startDate || endDate
            ? 'No claims match your current search query or filter criteria.'
            : 'Staff travel, meal, and expense reimbursement claims will appear here.'}
        </Text>

        {searchTerm || statusFilter !== 'ALL' || startDate || endDate ? (
          <TouchableOpacity
            style={styles.emptyActionBtn}
            onPress={handleResetFilters}
            activeOpacity={0.8}
          >
            <Feather
              name="rotate-ccw"
              size={13}
              color="#ffffff"
              style={{ marginRight: 6 }}
            />
            <Text style={styles.emptyActionBtnText}>Clear Filters</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={styles.emptyActionBtn}
            onPress={() => setShowCreateModal(true)}
            activeOpacity={0.8}
          >
            <Feather
              name="plus"
              size={14}
              color="#ffffff"
              style={{ marginRight: 6 }}
            />
            <Text style={styles.emptyActionBtnText}>Create Expense Claim</Text>
          </TouchableOpacity>
        )}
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

      {/* Screen Header Bar (Matching Referral Screen) */}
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
          >
            Staff Reimbursements
          </Text>
        </View>

        {/* Clean right spacer to keep title centered */}
        <View style={styles.topRightSpacer} />
      </View>

      {/* Content Body (Matching Referral Screen) */}
      <View style={styles.body}>
        <FlatList
          data={filteredClaims}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <AdminReimbursementCard
              claim={item}
              onPress={() => {
                setSelectedClaim(item);
                setShowDetailModal(true);
              }}
              onApprove={() => handleQuickApprove(item)}
              onReject={() => handleQuickReject(item)}
              onUpdateStatus={() => {
                setSelectedClaim(item);
                setShowStatusModal(true);
              }}
              onDownloadReceipts={() => handleDownloadReceipts(item)}
            />
          )}
          ListHeaderComponent={
            <>
              {/* Executive Stats Card */}
              <AdminReimbursementHeaderCard
                stats={stats}
                totalCount={claims.length}
              />

              {/* Filter & Search Bar */}
              <AdminReimbursementFilterBar
                searchTerm={searchTerm}
                onSearchChange={setSearchTerm}
                selectedStatus={statusFilter}
                onSelectStatus={setStatusFilter}
                statusCounts={statusCounts}
                startDate={startDate}
                endDate={endDate}
                onDateRangeChange={({ startDate: s, endDate: e }) => {
                  setStartDate(s);
                  setEndDate(e);
                }}
              />
            </>
          }
          ListEmptyComponent={renderEmpty}
          ListFooterComponent={<View style={{ height: 90 }} />}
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

        {/* Floating Action Button (FAB) matching Referral Screen */}
        <View style={[styles.floatingActionContainer, { bottom: Math.max(insets.bottom + 14, 22) }]} pointerEvents="box-none">
          <TouchableOpacity
            style={styles.floatingActionBtn}
            activeOpacity={0.88}
            onPress={() => {
              hapticFeedback.selection();
              setShowCreateModal(true);
            }}
          >
            <Feather name="plus" size={17} color="#ffffff" />
            <Text style={styles.floatingActionBtnText}>New Claim</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Claim Dossier Detail Modal */}
      <AdminReimbursementDetailModal
        visible={showDetailModal}
        claim={selectedClaim}
        onClose={() => {
          setShowDetailModal(false);
          setSelectedClaim(null);
        }}
        apiUrl={apiUrl || ''}
        token={token}
        onOpenStatusModal={() => {
          setShowStatusModal(true);
        }}
      />

      {/* Pipeline Status Change Modal */}
      <AdminReimbursementStatusModal
        visible={showStatusModal}
        claim={selectedClaim}
        onClose={() => {
          setShowStatusModal(false);
        }}
        apiUrl={apiUrl || ''}
        token={token}
        onStatusUpdated={handleStatusUpdated}
      />

      {/* Create Claim Modal */}
      <SubmitClaimModal
        visible={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        apiUrl={apiUrl || ''}
        token={token || ''}
        onSuccess={() => loadClaims(true)}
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
  topRightSpacer: {
    width: 54,
    height: 32,
  },
  body: {
    flex: 1,
    position: 'relative',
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
