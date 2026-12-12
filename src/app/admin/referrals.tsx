// Breadcrumb: bas_mobile/src/app/admin/referrals.tsx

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
import { useRouter, useFocusEffect } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../constants/theme';
import { SkeletonLoader } from '../../components/common';
import {
  ReferralCandidate,
  ReferralStats,
  referralService,
} from '../../components/staff/referral/referralService';
import { ReferralFilterBar } from '../../components/staff/referral/ReferralFilterBar';
import { AdminReferralHeaderCard } from '../../components/admin/referral/AdminReferralHeaderCard';
import { AdminReferralCard } from '../../components/admin/referral/AdminReferralCard';
import { AdminReferralStatusModal } from '../../components/admin/referral/AdminReferralStatusModal';
import { AdminReferralDetailModal } from '../../components/admin/referral/AdminReferralDetailModal';
import { CreateReferralModal } from '../../components/staff/referral/CreateReferralModal';
import { downloadFileToDevice } from '../../utils/fileDownloadHelper';

export default function AdminReferralsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { apiUrl, token } = useAuth();
  const { theme, isDark } = useTheme();

  // Data states
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [referrals, setReferrals] = useState<ReferralCandidate[]>([]);

  // Filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Modal states
  const [selectedReferral, setSelectedReferral] = useState<ReferralCandidate | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Load all referrals
  const loadReferrals = useCallback(
    async (isRefresh = false) => {
      if (!apiUrl || !token) return;

      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const list = await referralService.fetchAllReferrals(apiUrl, token);
        setReferrals(list);
      } catch (err: any) {
        console.warn('Failed to load all referrals:', err?.message || err);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [apiUrl, token]
  );

  useEffect(() => {
    loadReferrals(false);
  }, [loadReferrals]);

  // Calculated KPI stats
  const stats: ReferralStats = useMemo(() => {
    return referralService.calculateStats(referrals);
  }, [referrals]);

  // Counts for each status chip
  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {
      ALL: referrals.length,
      REFERRED: 0,
      SHORTLISTED: 0,
      INTERVIEWED: 0,
      OFFERED: 0,
      JOINED: 0,
      REJECTED: 0,
    };

    for (const r of referrals) {
      const s = (r.currentStatus || '').toUpperCase();
      if (counts[s] !== undefined) {
        counts[s]++;
      }
    }
    return counts;
  }, [referrals]);

  // Filtered List
  const filteredReferrals = useMemo(() => {
    return referrals.filter((item) => {
      const q = searchTerm.toLowerCase().trim();
      const referrerFullName = item.referredBy
        ? `${item.referredBy.firstName || ''} ${item.referredBy.lastName || ''}`.toLowerCase()
        : '';

      const matchesSearch =
        !q ||
        item.fullName.toLowerCase().includes(q) ||
        (item.email && item.email.toLowerCase().includes(q)) ||
        (item.phone && item.phone.includes(q)) ||
        (item.location && item.location.toLowerCase().includes(q)) ||
        referrerFullName.includes(q);

      const matchesStatus =
        statusFilter === 'ALL' ||
        (item.currentStatus || '').toUpperCase() === statusFilter;

      let matchesDate = true;
      if (startDate || endDate) {
        const dt = item.createdAt ? new Date(item.createdAt) : null;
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
  }, [referrals, searchTerm, statusFilter, startDate, endDate]);

  const handleResetFilters = () => {
    setSearchTerm('');
    setStatusFilter('ALL');
    setStartDate('');
    setEndDate('');
  };

  const handleBack = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/admin/settings' as any);
    }
  }, [router]);

  // Android hardware back handler: return to settings page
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

  const handleDownloadResume = async (item: ReferralCandidate) => {
    if (!item.resumeUrl || !apiUrl || !token) return;
    try {
      const filename =
        item.resumeUrl.split('/').pop() ||
        `${item.fullName.replace(/\s+/g, '_')}_Resume.pdf`;

      await downloadFileToDevice({
        urlOrPath: item.resumeUrl,
        fileName: filename,
        apiUrl,
        token,
        mimeType: 'application/pdf',
      });
    } catch (err: any) {
      Alert.alert('Download Error', err.message || 'Could not download resume.');
    }
  };

  const handleStatusUpdated = (updated: ReferralCandidate) => {
    setReferrals((prev) =>
      prev.map((r) => (r.id === updated.id ? updated : r))
    );
    if (selectedReferral && selectedReferral.id === updated.id) {
      setSelectedReferral(updated);
    }
  };

  const handleDeleted = (id: string) => {
    setReferrals((prev) => prev.filter((r) => r.id !== id));
  };

  // Render Empty State matching staff
  const renderEmpty = () => {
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
                ? primaryAlpha(0.12)
                : Brand.orangeBg,
            },
          ]}
        >
          <Feather name="users" size={26} color={Brand.orange} />
        </View>

        <Text
          style={[
            styles.emptyTitle,
            { color: isDark ? '#ffffff' : '#0f172a' },
          ]}
        >
          {searchTerm || statusFilter !== 'ALL' || startDate || endDate
            ? 'No Referrals Found'
            : 'No Referrals Yet'}
        </Text>

        <Text
          style={[
            styles.emptySubtitle,
            { color: isDark ? '#8c8c8c' : '#64748b' },
          ]}
        >
          {searchTerm || statusFilter !== 'ALL' || startDate || endDate
            ? 'No candidates match your current search and filter criteria.'
            : 'Manage organization-wide candidate referrals and pipeline statuses here.'}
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
            <Text style={styles.emptyActionBtnText}>Refer Candidate</Text>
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

      {/* Screen Header Bar */}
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
            Candidate Referrals
          </Text>
        </View>

        {/* Clean right spacer to keep title centered */}
        <View style={styles.topRightSpacer} />
      </View>

      {/* Content Body */}
      <View style={styles.body}>
        <FlatList
          data={filteredReferrals}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <AdminReferralCard
              referral={item}
              onPress={() => {
                setSelectedReferral(item);
                setShowDetailModal(true);
              }}
              onUpdateStatus={() => {
                setSelectedReferral(item);
                setShowStatusModal(true);
              }}
              onDownloadResume={() => handleDownloadResume(item)}
            />
          )}
          ListHeaderComponent={
            <>
              {/* Executive Stats Card */}
              <AdminReferralHeaderCard
                stats={stats}
                totalCount={referrals.length}
              />

              {/* Filter & Search Bar matching staff */}
              <ReferralFilterBar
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
                onReset={handleResetFilters}
              />
            </>
          }
          ListEmptyComponent={renderEmpty}
          ListFooterComponent={<View style={{ height: 90 }} />}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadReferrals(true)}
              colors={[Brand.orange]}
              tintColor={Brand.orange}
            />
          }
        />

        {/* Floating Action Button (FAB) matching Leave/Help module */}
        <View style={[styles.floatingActionContainer, { bottom: Math.max(insets.bottom + 14, 22) }]} pointerEvents="box-none">
          <TouchableOpacity
            style={styles.floatingActionBtn}
            activeOpacity={0.88}
            onPress={() => setShowCreateModal(true)}
          >
            <Feather name="plus" size={17} color="#ffffff" />
            <Text style={styles.floatingActionBtnText}>New Referral</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Admin Referral Dossier Modal */}
      <AdminReferralDetailModal
        visible={showDetailModal}
        referral={selectedReferral}
        onClose={() => {
          setShowDetailModal(false);
          setSelectedReferral(null);
        }}
        apiUrl={apiUrl || ''}
        token={token || ''}
        onOpenStatusModal={() => {
          setShowStatusModal(true);
        }}
        onDeleted={handleDeleted}
      />

      {/* Pipeline Status Change Modal */}
      <AdminReferralStatusModal
        visible={showStatusModal}
        referral={selectedReferral}
        onClose={() => {
          setShowStatusModal(false);
        }}
        apiUrl={apiUrl || ''}
        token={token || ''}
        onStatusUpdated={handleStatusUpdated}
      />

      {/* Create Referral Modal */}
      <CreateReferralModal
        visible={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        apiUrl={apiUrl || ''}
        token={token || ''}
        onCreated={() => loadReferrals(true)}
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
