// Breadcrumb: bas_mobile/src/app/admin/penalty.tsx

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  TouchableOpacity,
  Platform,
  BackHandler,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import { Brand } from '../../constants/theme';
import {
  Penalty,
  penaltyService,
  PenaltyHeader,
  PenaltyFilterBar,
  PenaltyCard,
  PenaltyDetailModal,
  IssuePenaltyModal,
  PenaltyStatusFilter,
  IssuePenaltyPayload,
} from '../../components/staff/penalty';

export default function AdminPenaltyScreen() {
  const router = useRouter();
  const { token, apiUrl, user, hasCapability } = useAuth();
  const { theme, isDark } = useTheme();

  const [penalties, setPenalties] = useState<Penalty[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Exact Capabilities
  const canIssue = hasCapability('issue_penalty');
  const canEdit = hasCapability('edit_penalty');
  const canListAll = hasCapability('list_penalties');
  const canViewOwn = hasCapability('view_own_penalties');

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<PenaltyStatusFilter>('ALL');

  // Selected Penalty for Details Modal
  const [selectedPenalty, setSelectedPenalty] = useState<Penalty | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);

  // Issue Penalty Modal
  const [showIssueModal, setShowIssueModal] = useState(false);

  // Fetch all employee penalties
  const loadPenalties = useCallback(
    async (isPullRefresh = false) => {
      if (!token || !apiUrl) return;
      if (!isPullRefresh) setLoading(true);

      try {
        const data = await penaltyService.getAllPenalties(apiUrl, token);
        setPenalties(data);
      } catch (err: any) {
        console.warn('Failed to load admin penalties:', err);
      } finally {
        setLoading(false);
        if (isPullRefresh) setRefreshing(false);
      }
    },
    [token, apiUrl]
  );

  useEffect(() => {
    loadPenalties();
  }, [loadPenalties]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadPenalties(true);
  }, [loadPenalties]);

  // Filtered penalties
  const filteredPenalties = useMemo(() => {
    return penalties.filter((p) => {
      if (selectedStatus !== 'ALL') {
        const itemStatus = (p.status || '').toUpperCase();
        if (itemStatus !== selectedStatus) return false;
      }

      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase().trim();
        const matchesReason = (p.reason || '').toLowerCase().includes(q);
        const matchesId = (p.uniqueId || '').toLowerCase().includes(q);
        const matchesEmp = p.employee
          ? `${p.employee.firstName} ${p.employee.lastName || ''}`
              .toLowerCase()
              .includes(q)
          : false;
        if (!matchesReason && !matchesId && !matchesEmp) return false;
      }

      return true;
    });
  }, [penalties, selectedStatus, searchTerm]);

  const stats = useMemo(() => {
    return penaltyService.calculateStats(penalties);
  }, [penalties]);

  const statusCounts = useMemo(() => {
    return {
      all: penalties.length,
      issued: stats.pendingCount,
      paid: stats.paidCount,
      deducted: stats.deductedCount,
      waived: stats.waivedCount,
    };
  }, [penalties.length, stats]);

  const isFiltered = selectedStatus !== 'ALL' || searchTerm.trim().length > 0;

  const handleResetFilters = () => {
    setSelectedStatus('ALL');
    setSearchTerm('');
  };

  const handleCardPress = (penalty: Penalty) => {
    setSelectedPenalty(penalty);
    setShowDetailModal(true);
  };

  const handleUpdateStatus = async (id: string, newStatus: string) => {
    if (!token || !apiUrl) return;
    await penaltyService.updatePenaltyStatus(apiUrl, token, id, newStatus);
    loadPenalties(true);
  };

  const handleIssuePenalty = async (payload: IssuePenaltyPayload) => {
    if (!token || !apiUrl) return;
    await penaltyService.issuePenalty(apiUrl, token, payload);
    loadPenalties(true);
  };

  // Android hardware back handler: returns to Admin Settings
  useEffect(() => {
    const onBackPress = () => {
      router.replace('/admin/settings' as any);
      return true;
    };
    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, [router]);

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.background }]}
      edges={['top', 'left', 'right']}
    >
      {/* 1. Top Fixed Navigation Header with Issue Penalty Button */}
      <View
        style={[
          styles.headerBar,
          {
            backgroundColor: theme.background,
            borderBottomColor: isDark ? '#262626' : '#f1f5f9',
          },
        ]}
      >
        {/* Back Button */}
        <TouchableOpacity
          onPress={() => {
            if (router.canGoBack()) {
              router.back();
            } else {
              router.replace('/admin/settings' as any);
            }
          }}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          style={styles.backBtn}
          activeOpacity={0.7}
        >
          <Feather name="chevron-left" size={20} color={theme.text} />
          <Text style={[styles.backBtnText, { color: theme.textSecondary }]}>Back</Text>
        </TouchableOpacity>

        {/* Screen Title */}
        <View style={styles.headerTitleWrap}>
          <Text
            style={[styles.headerTitleText, { color: theme.text }]}
            numberOfLines={1}
          >
            Staff Penalties
          </Text>
        </View>

        {/* Right Symmetrical Placeholder */}
        <View style={styles.headerPlaceholder} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContainer}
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
        {/* Header Hero Card with Stats */}
        <PenaltyHeader
          stats={stats}
          viewMode="all"
          canListAll={true}
          canViewOwn={false}
        />

        {/* Filter Bar with Search & Status Chips */}
        <PenaltyFilterBar
          searchTerm={searchTerm}
          onSearchChange={setSearchTerm}
          selectedStatus={selectedStatus}
          onStatusChange={setSelectedStatus}
          onReset={handleResetFilters}
          isFiltered={isFiltered}
          statusCounts={statusCounts}
        />

        {/* Content */}
        {loading && !refreshing ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#ef4444" />
            <Text
              style={[
                styles.loadingText,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
            >
              Loading disciplinary records...
            </Text>
          </View>
        ) : filteredPenalties.length === 0 ? (
          <View
            style={[
              styles.emptyState,
              {
                backgroundColor: isDark ? '#141414' : '#f8fafc',
                borderColor: isDark ? '#262626' : '#e2e8f0',
              },
            ]}
          >
            <View
              style={[
                styles.emptyIconBadge,
                {
                  backgroundColor: isDark ? '#052e16' : '#dcfce7',
                  borderColor: isDark ? '#166534' : '#bbf7d0',
                },
              ]}
            >
              <Feather name="check-circle" size={36} color="#16a34a" />
            </View>

            <Text
              style={[
                styles.emptyTitle,
                { color: isDark ? '#ffffff' : '#0f172a' },
              ]}
            >
              {isFiltered ? 'No Matching Records' : 'No Penalties Issued'}
            </Text>

            <Text
              style={[
                styles.emptySubtitle,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
            >
              {isFiltered
                ? 'Try adjusting your search criteria or filter options.'
                : 'No employee disciplinary penalties have been recorded yet.'}
            </Text>

            {isFiltered && (
              <Text
                style={[styles.resetLink, { color: Brand.orange }]}
                onPress={handleResetFilters}
              >
                Clear all filters
              </Text>
            )}
          </View>
        ) : (
          <View style={styles.listContainer}>
            {filteredPenalties.map((item) => (
              <PenaltyCard
                key={item.id}
                item={item}
                onPress={handleCardPress}
                isAdminMode={true}
              />
            ))}
          </View>
        )}
      </ScrollView>

      {/* Floating Action Button (FAB) for Issue Penalty: Centered matching AppointmentPage */}
      {canIssue && (
        <View style={styles.fabWrap} pointerEvents="box-none">
          <TouchableOpacity
            style={styles.fabButton}
            onPress={() => setShowIssueModal(true)}
            activeOpacity={0.88}
          >
            <Feather name="plus" size={17} color="#ffffff" />
            <Text style={styles.fabText}>Issue Penalty</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Detail Modal */}
      <PenaltyDetailModal
        visible={showDetailModal}
        penalty={selectedPenalty}
        onClose={() => {
          setShowDetailModal(false);
          setSelectedPenalty(null);
        }}
        isAdminMode={true}
        canEdit={canEdit}
        onUpdateStatus={handleUpdateStatus}
      />

      {/* Issue Penalty Modal */}
      {canIssue && (
        <IssuePenaltyModal
          visible={showIssueModal}
          onClose={() => setShowIssueModal(false)}
          onSubmit={handleIssuePenalty}
          apiUrl={apiUrl}
          token={token || ''}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  headerBar: {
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
  headerTitleWrap: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  headerTitleText: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  headerPlaceholder: {
    width: 50,
  },
  scrollContainer: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 90,
  },
  fabWrap: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 24 : 20,
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 99,
  },
  fabButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: '#dc2626',
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 24,
    ...Platform.select({
      ios: {
        shadowColor: '#dc2626',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.35,
        shadowRadius: 8,
      },
      android: {
        elevation: 6,
      },
      web: {
        boxShadow: '0 4px 14px rgba(220, 38, 38, 0.35)',
      },
    }),
  },
  fabText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  loadingContainer: {
    paddingVertical: 60,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 13,
    fontWeight: '600',
  },
  emptyState: {
    borderRadius: 24,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    paddingVertical: 48,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  emptyIconBadge: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 6,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
    fontWeight: '500',
    maxWidth: 260,
  },
  resetLink: {
    marginTop: 14,
    fontSize: 13,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  listContainer: {
    marginTop: 2,
  },
});
