// Breadcrumb: bas_mobile/src/app/admin/penalties.tsx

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
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import { Brand } from '../../constants/theme';
import { SkeletonLoader } from '../../components/common';
import {
  AdminPenalty,
  PenaltyStats,
  PenaltyStatusFilter,
  PenaltySortKey,
  PenaltySortDirection,
  adminPenaltyService,
  AdminPenaltyHeaderCard,
  AdminPenaltyFilterBar,
  AdminPenaltyCard,
  AdminPenaltyDetailModal,
  AdminIssuePenaltyModal,
  AdminActionConfirmationModal,
} from '../../components/admin/penalty';

export default function AdminPenaltiesScreen() {
  const router = useRouter();
  const { apiUrl, token, hasCapability } = useAuth();
  const { theme, isDark } = useTheme();

  // Role Capabilities
  const canIssue = hasCapability ? hasCapability('issue_penalty') : true;
  const canEdit = hasCapability ? hasCapability('edit_penalty') : true;

  // Data states
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [penalties, setPenalties] = useState<AdminPenalty[]>([]);

  // Filter & Search states matching Referrals
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<PenaltyStatusFilter>('ALL');
  const [startDate, setStartDate] = useState<string | null>(null);
  const [endDate, setEndDate] = useState<string | null>(null);

  // Sort state
  const [sortKey, setSortKey] = useState<PenaltySortKey>('date');
  const [sortDirection, setSortDirection] = useState<PenaltySortDirection>('desc');

  // Modal states
  const [selectedPenalty, setSelectedPenalty] = useState<AdminPenalty | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showIssueModal, setShowIssueModal] = useState(false);

  // Action Confirmation Modal (Waive / Paid)
  const [confirmModal, setConfirmModal] = useState<{
    visible: boolean;
    type: 'PAID' | 'WAIVED' | null;
    penalty: AdminPenalty | null;
  }>({
    visible: false,
    type: null,
    penalty: null,
  });
  const [actionLoading, setActionLoading] = useState(false);

  // Load all penalties
  const loadPenalties = useCallback(
    async (isRefresh = false) => {
      if (!apiUrl || !token) return;

      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const list = await adminPenaltyService.getAll(apiUrl, token);
        setPenalties(list);
      } catch (err: any) {
        console.warn('Failed to load all penalties:', err?.message || err);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [apiUrl, token]
  );

  useEffect(() => {
    loadPenalties(false);
  }, [loadPenalties]);

  // Calculated KPI stats matching Referrals
  const stats: PenaltyStats = useMemo(() => {
    return adminPenaltyService.calculateStats(penalties);
  }, [penalties]);

  // Counts for each status chip
  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {
      all: penalties.length,
      issued: 0,
      paid: 0,
      waived: 0,
      deducted: 0,
    };

    for (const p of penalties) {
      const s = (p.status || '').toLowerCase();
      if (counts[s] !== undefined) {
        counts[s]++;
      }
    }
    return counts;
  }, [penalties]);

  // Filtered & Sorted List
  const filteredPenalties = useMemo(() => {
    let result = penalties.filter((item) => {
      const q = searchTerm.toLowerCase().trim();
      const emp = item.employee;
      const empName = emp
        ? `${emp.firstName || ''} ${emp.lastName || ''}`.toLowerCase()
        : '';
      const reason = (item.reason || '').toLowerCase();
      const uniqueId = (item.uniqueId || '').toLowerCase();
      const amountStr = String(item.amount || '');

      const matchesSearch =
        !q ||
        empName.includes(q) ||
        reason.includes(q) ||
        uniqueId.includes(q) ||
        amountStr.includes(q);

      const matchesStatus =
        statusFilter === 'ALL' ||
        (item.status || '').toUpperCase() === statusFilter;

      let matchesDate = true;
      if (startDate && endDate) {
        if (startDate === endDate) {
          const targetDay = startDate.split('T')[0];
          const itemDay = item.penaltyDate ? item.penaltyDate.split('T')[0] : '';
          matchesDate = itemDay === targetDay;
        } else {
          const start = new Date(startDate).getTime();
          const end = new Date(endDate).getTime();
          if (item.penaltyDate) {
            const d = new Date(item.penaltyDate).getTime();
            matchesDate = !isNaN(d) && d >= start && d <= end + 86400000;
          } else {
            matchesDate = false;
          }
        }
      } else if (startDate) {
        const start = new Date(startDate).getTime();
        if (item.penaltyDate) {
          const d = new Date(item.penaltyDate).getTime();
          matchesDate = !isNaN(d) && d >= start;
        } else {
          matchesDate = false;
        }
      } else if (endDate) {
        const end = new Date(endDate).getTime();
        if (item.penaltyDate) {
          const d = new Date(item.penaltyDate).getTime();
          matchesDate = !isNaN(d) && d <= end + 86400000;
        } else {
          matchesDate = false;
        }
      }

      return matchesSearch && matchesStatus && matchesDate;
    });

    // Sort result
    result.sort((a, b) => {
      let valA: any = '';
      let valB: any = '';

      switch (sortKey) {
        case 'date':
          valA = a.penaltyDate ? new Date(a.penaltyDate).getTime() : 0;
          valB = b.penaltyDate ? new Date(b.penaltyDate).getTime() : 0;
          break;
        case 'amount':
          valA = Number(a.amount) || 0;
          valB = Number(b.amount) || 0;
          break;
        case 'employee': {
          const nameA = `${a.employee?.firstName || ''} ${a.employee?.lastName || ''}`.trim().toLowerCase();
          const nameB = `${b.employee?.firstName || ''} ${b.employee?.lastName || ''}`.trim().toLowerCase();
          return sortDirection === 'asc' ? nameA.localeCompare(nameB) : nameB.localeCompare(nameA);
        }
        case 'status':
          valA = (a.status || '').toLowerCase();
          valB = (b.status || '').toLowerCase();
          break;
        case 'reason':
          valA = (a.reason || '').toLowerCase();
          valB = (b.reason || '').toLowerCase();
          break;
        default:
          valA = a.penaltyDate ? new Date(a.penaltyDate).getTime() : 0;
          valB = b.penaltyDate ? new Date(b.penaltyDate).getTime() : 0;
      }

      if (sortDirection === 'asc') {
        return valA > valB ? 1 : valA < valB ? -1 : 0;
      } else {
        return valA < valB ? 1 : valA > valB ? -1 : 0;
      }
    });

    return result;
  }, [penalties, searchTerm, statusFilter, startDate, endDate, sortKey, sortDirection]);

  const handleResetFilters = () => {
    setSearchTerm('');
    setStatusFilter('ALL');
    setStartDate(null);
    setEndDate(null);
    setSortKey('date');
    setSortDirection('desc');
  };

  const handleBack = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/admin/settings' as any);
    }
  }, [router]);

  // Android hardware back handler: return to settings page
  useEffect(() => {
    const onBackPress = () => {
      handleBack();
      return true;
    };
    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, [handleBack]);

  // Handle Mark as Paid / Waive trigger
  const handleOpenAction = (penalty: AdminPenalty, type: 'PAID' | 'WAIVED') => {
    setConfirmModal({
      visible: true,
      type,
      penalty,
    });
  };

  const handleConfirmAction = async () => {
    if (!apiUrl || !token || !confirmModal.penalty || !confirmModal.type) return;

    setActionLoading(true);
    try {
      const updated = await adminPenaltyService.updateStatus(
        apiUrl,
        token,
        confirmModal.penalty.id,
        confirmModal.type
      );

      setPenalties((prev) =>
        prev.map((p) => (p.id === confirmModal.penalty?.id ? { ...p, status: confirmModal.type! } : p))
      );

      if (selectedPenalty && selectedPenalty.id === confirmModal.penalty.id) {
        setSelectedPenalty({ ...selectedPenalty, status: confirmModal.type });
      }

      setConfirmModal({ visible: false, type: null, penalty: null });
      if (Platform.OS === 'web') {
        window.alert(`Penalty marked as ${confirmModal.type}`);
      } else {
        Alert.alert('Success', `Penalty marked as ${confirmModal.type}`);
      }
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to update penalty status');
    } finally {
      setActionLoading(false);
    }
  };

  // Render Empty State matching Admin Referral
  const renderEmpty = () => {
    if (loading) {
      return <SkeletonLoader type="list" count={4} />;
    }

    const hasFilters =
      Boolean(searchTerm) ||
      statusFilter !== 'ALL' ||
      Boolean(startDate) ||
      Boolean(endDate);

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
          <Feather name="alert-triangle" size={26} color={Brand.orange} />
        </View>

        <Text
          style={[
            styles.emptyTitle,
            { color: isDark ? '#ffffff' : '#0f172a' },
          ]}
        >
          {hasFilters ? 'No Penalties Found' : 'No Penalties Issued Yet'}
        </Text>

        <Text
          style={[
            styles.emptySubtitle,
            { color: isDark ? '#8c8c8c' : '#64748b' },
          ]}
        >
          {hasFilters
            ? 'No records match your current search and filter criteria.'
            : 'Track, issue, waive, and manage organization-wide employee penalties here.'}
        </Text>

        {hasFilters ? (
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
        ) : canIssue ? (
          <TouchableOpacity
            style={styles.emptyActionBtn}
            onPress={() => setShowIssueModal(true)}
            activeOpacity={0.8}
          >
            <Feather
              name="plus"
              size={14}
              color="#ffffff"
              style={{ marginRight: 6 }}
            />
            <Text style={styles.emptyActionBtnText}>Issue Penalty</Text>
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

      {/* Screen Header Bar matching Admin Referrals */}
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
            Disciplinary Penalties
          </Text>
        </View>

        <TouchableOpacity
          style={[
            styles.navRightBtn,
            { backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9' },
          ]}
          onPress={() => loadPenalties(true)}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Feather
            name="refresh-cw"
            size={16}
            color={isDark ? '#d4d4d4' : '#475569'}
          />
        </TouchableOpacity>
      </View>

      {/* Content Body with FlatList */}
      <View style={styles.body}>
        <FlatList
          data={filteredPenalties}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <AdminPenaltyCard
              penalty={item}
              onPress={(pen) => {
                setSelectedPenalty(pen);
                setShowDetailModal(true);
              }}
              onMarkPaid={(pen) => handleOpenAction(pen, 'PAID')}
              onWaive={(pen) => handleOpenAction(pen, 'WAIVED')}
              canEdit={canEdit}
            />
          )}
          ListHeaderComponent={
            <>
              {/* Executive Header Card matching Referral Header */}
              <AdminPenaltyHeaderCard
                stats={stats}
                totalCount={penalties.length}
              />

              {/* Filter & Search Bar matching Referral Filter Bar */}
              <AdminPenaltyFilterBar
                searchTerm={searchTerm}
                onSearchChange={setSearchTerm}
                selectedStatus={statusFilter}
                onSelectStatus={setStatusFilter}
                statusCounts={statusCounts}
                sortKey={sortKey}
                sortDirection={sortDirection}
                onSortChange={(k, d) => {
                  setSortKey(k);
                  setSortDirection(d);
                }}
                startDate={startDate}
                endDate={endDate}
                onDateRangeChange={(s, e) => {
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
              onRefresh={() => loadPenalties(true)}
              colors={[Brand.orange]}
              tintColor={Brand.orange}
            />
          }
        />

        {/* Floating Action Button (FAB) matching Admin Referral */}
        {canIssue && (
          <View style={styles.floatingActionContainer} pointerEvents="box-none">
            <TouchableOpacity
              style={styles.floatingActionBtn}
              activeOpacity={0.88}
              onPress={() => setShowIssueModal(true)}
            >
              <Feather name="plus" size={17} color="#ffffff" />
              <Text style={styles.floatingActionBtnText}>Issue Penalty</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Admin Penalty Dossier Modal matching Referral Detail Modal */}
      <AdminPenaltyDetailModal
        visible={showDetailModal}
        penalty={selectedPenalty}
        onClose={() => {
          setShowDetailModal(false);
          setSelectedPenalty(null);
        }}
        onMarkPaid={(pen) => handleOpenAction(pen, 'PAID')}
        onWaive={(pen) => handleOpenAction(pen, 'WAIVED')}
        canEdit={canEdit}
      />

      {/* Issue Penalty Modal matching Create Referral Modal */}
      <AdminIssuePenaltyModal
        visible={showIssueModal}
        onClose={() => setShowIssueModal(false)}
        apiUrl={apiUrl || ''}
        token={token || ''}
        onSuccess={() => loadPenalties(true)}
      />

      {/* Action Confirmation Modal (Waive / Paid) */}
      <AdminActionConfirmationModal
        visible={confirmModal.visible}
        type={confirmModal.type}
        data={
          confirmModal.penalty
            ? {
                name: confirmModal.penalty.employee
                  ? `${confirmModal.penalty.employee.firstName} ${confirmModal.penalty.employee.lastName}`.trim()
                  : 'Employee',
                amount: String(confirmModal.penalty.amount || 0),
              }
            : null
        }
        onClose={() => setConfirmModal({ visible: false, type: null, penalty: null })}
        onConfirm={handleConfirmAction}
        isLoading={actionLoading}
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
