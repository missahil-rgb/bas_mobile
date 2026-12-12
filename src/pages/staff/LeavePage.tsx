import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  Text,
  TouchableOpacity,
  Platform,
  Animated,
  PanResponder,
  Dimensions,
  BackHandler,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useRouter, useFocusEffect } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../constants/theme';
import { SkeletonLoader } from '../../components/common';
import {
  LeaveType,
  LeaveBalance,
  LeaveRequest,
  leaveService,
  isUserLeave,
  LeaveHeader,
  LeaveBalanceCards,
  LeaveApplyModal,
  LeavePendingList,
  LeaveRecordsList,
} from '../../components/staff/leave';

export default function LeavePage() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { token, apiUrl, user, refreshPermissions } = useAuth();
  const { theme, isDark } = useTheme();

  // Android hardware back handler: returns to Settings
  useFocusEffect(
    useCallback(() => {
    const onBackPress = () => {
      router.replace('/staff/settings' as any);
      return true;
    };
    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, [router])
  );

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [selectedPreset, setSelectedPreset] = useState<{
    leaveTypeId?: string;
    isHalfDay?: boolean;
    isToday?: boolean;
  } | null>(null);

  // Tab State: 'overview' (current info + pending requests at end) vs 'records' (approved, cancelled, rejected)
  const [activeTab, setActiveTab] = useState<'overview' | 'records'>('overview');
  const activeTabRef = useRef<'overview' | 'records'>('overview');
  activeTabRef.current = activeTab;

  const [screenWidth, setScreenWidth] = useState(Dimensions.get('window').width);
  const panTranslateX = useRef(new Animated.Value(0)).current;
  const [isSwiping, setIsSwiping] = useState(false);

  useEffect(() => {
    const sub = Dimensions.addEventListener('change', ({ window }: { window: { width: number; height: number } }) => {
      setScreenWidth(window.width);
    });
    return () => sub?.remove();
  }, []);

  const switchTab = useCallback(
    (targetTab: 'overview' | 'records') => {
      if (activeTabRef.current === targetTab) return;
      setIsSwiping(true);
      activeTabRef.current = targetTab;
      setActiveTab(targetTab);
      Animated.spring(panTranslateX, {
        toValue: targetTab === 'overview' ? 0 : -screenWidth,
        bounciness: 3,
        speed: 15,
        useNativeDriver: true,
      }).start(() => {
        setIsSwiping(false);
      });
    },
    [panTranslateX, screenWidth]
  );

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onStartShouldSetPanResponderCapture: () => false,
        onMoveShouldSetPanResponder: (_, gestureState) => {
          return (
            Math.abs(gestureState.dx) > 12 &&
            Math.abs(gestureState.dx) > Math.abs(gestureState.dy) * 1.5
          );
        },
        onMoveShouldSetPanResponderCapture: (_, gestureState) => {
          return (
            Math.abs(gestureState.dx) > 12 &&
            Math.abs(gestureState.dx) > Math.abs(gestureState.dy) * 1.5
          );
        },
        onPanResponderGrant: () => {
          setIsSwiping(true);
        },
        onPanResponderMove: (_, gestureState) => {
          const base = activeTabRef.current === 'overview' ? 0 : -screenWidth;
          let nextX = base + gestureState.dx;
          if (nextX > 0) {
            nextX = gestureState.dx * 0.25;
          } else if (nextX < -screenWidth) {
            nextX = -screenWidth + gestureState.dx * 0.25;
          }
          panTranslateX.setValue(nextX);
        },
        onPanResponderRelease: (_, gestureState) => {
          if (activeTabRef.current === 'overview') {
            if (gestureState.dx < -50 || gestureState.vx < -0.3) {
              switchTab('records');
            } else {
              Animated.spring(panTranslateX, {
                toValue: 0,
                bounciness: 4,
                speed: 14,
                useNativeDriver: true,
              }).start(() => {
                setIsSwiping(false);
              });
            }
          } else {
            if (gestureState.dx > 50 || gestureState.vx > 0.3) {
              switchTab('overview');
            } else {
              Animated.spring(panTranslateX, {
                toValue: -screenWidth,
                bounciness: 4,
                speed: 14,
                useNativeDriver: true,
              }).start(() => {
                setIsSwiping(false);
              });
            }
          }
        },
        onPanResponderTerminate: () => {
          const target = activeTabRef.current === 'overview' ? 0 : -screenWidth;
          Animated.spring(panTranslateX, {
            toValue: target,
            bounciness: 4,
            speed: 14,
            useNativeDriver: true,
          }).start(() => {
            setIsSwiping(false);
          });
        },
      }),
    [panTranslateX, screenWidth, switchTab]
  );

  const [leaveTypes, setLeaveTypes] = useState<LeaveType[]>([]);
  const [balances, setBalances] = useState<LeaveBalance[]>([]);
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [holidays, setHolidays] = useState<any[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const isFetchingRef = useRef(false);

  const fetchAllData = useCallback(async (forceRefresh = false) => {
    if (!token || isFetchingRef.current) return;
    isFetchingRef.current = true;
    setErrorMessage(null);
    try {
      const currentEmployeeId = user?.userId || user?.id || user?.employeeId;
      const [typesRes, balancesRes, requestsRes, holidaysRes] = await Promise.all([
        leaveService.getLeaveTypes(apiUrl, token, forceRefresh),
        leaveService.getLeaveBalances(apiUrl, token, undefined, forceRefresh),
        leaveService.getLeaveRequests(
          apiUrl,
          token,
          currentEmployeeId ? { employeeId: currentEmployeeId } : undefined,
          forceRefresh
        ),
        leaveService.getHolidays(apiUrl, token),
      ]);

      setLeaveTypes(typesRes);
      setBalances(balancesRes);
      setLeaves(requestsRes);
      setHolidays(holidaysRes || []);
    } catch (err: any) {
      console.warn('Error fetching leave details:', err);
      setErrorMessage(err.message || 'Failed to load leave records');
    } finally {
      isFetchingRef.current = false;
      setLoading(false);
      setRefreshing(false);
    }
  }, [apiUrl, token, user]);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  const onRefresh = () => {
    setRefreshing(true);
    leaveService.invalidateCache();
    if (refreshPermissions) {
      refreshPermissions().catch(() => {});
    }
    fetchAllData(true);
  };

  // Strictly filter leaves to the logged-in user
  const myLeaves = useMemo(() => {
    if (!user) return [];
    return leaves.filter((l) => isUserLeave(l, user));
  }, [leaves, user]);

  // Reconcile and calculate live available balance quotas
  const finalBalances: LeaveBalance[] = useMemo(() => {
    if (!leaveTypes.length) return balances;

    const currentUserId = user?.userId || user?.id || user?.employeeId;

    return leaveTypes.map((type) => {
      const existing = balances.find(
        (b) =>
          b.leaveTypeId === type.id &&
          (!user || isUserLeave(b, user) || !currentUserId || b.employeeId === currentUserId)
      );

      // Sum active approved leaves
      const realUsed = myLeaves
        .filter((l) => l.leaveTypeId === type.id && l.status === 'APPROVED')
        .reduce((sum, l) => sum + (l.totalDays || 0), 0);

      // Sum pending leaves
      const realPending = myLeaves
        .filter((l) => l.leaveTypeId === type.id && l.status === 'PENDING')
        .reduce((sum, l) => sum + (l.totalDays || 0), 0);

      const annualEntitlement = type.annualEntitlement || 0;
      const carriedForward = existing?.carriedForward || 0;
      const adjustments = existing?.adjustments || 0;

      const entitled = existing?.entitled || annualEntitlement + carriedForward + adjustments;
      const available = Math.max(0, entitled - realUsed - realPending);

      return {
        id: existing?.id || `virt-${type.id}`,
        employeeId: currentUserId || '',
        leaveTypeId: type.id,
        year: new Date().getFullYear(),
        entitled,
        used: realUsed,
        pending: realPending,
        available,
        leaveType: {
          id: type.id,
          name: type.name,
          code: type.code,
          isPaid: type.isPaid,
          annualEntitlement: type.annualEntitlement || undefined,
          requiresDocument: type.requiresDocument,
          allowHalfDay: type.allowHalfDay,
        },
      };
    });
  }, [leaveTypes, balances, myLeaves, user]);

  const totalAvailableCount = useMemo(() => {
    return finalBalances.reduce((sum, b) => sum + (b.available || 0), 0);
  }, [finalBalances]);

  const totalQuotaCount = useMemo(() => {
    return finalBalances.reduce((sum, b) => sum + (b.entitled || 0), 0);
  }, [finalBalances]);

  const totalUsedCount = useMemo(() => {
    return finalBalances.reduce((sum, b) => sum + (b.used || 0), 0);
  }, [finalBalances]);

  const pendingRequestsCount = useMemo(() => {
    return myLeaves.filter((l) => l.status === 'PENDING').length;
  }, [myLeaves]);

  const pastRecordsCount = useMemo(() => {
    return myLeaves.filter(
      (l) => l.status === 'APPROVED' || l.status === 'REJECTED' || l.status === 'CANCELLED'
    ).length;
  }, [myLeaves]);

  const handleOpenApplyModal = (preset?: {
    leaveTypeId?: string;
    isHalfDay?: boolean;
    isToday?: boolean;
  }) => {
    setSelectedPreset(preset || null);
    setShowApplyModal(true);
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.background }]}
      edges={['top']}
    >
      <View style={styles.mainWrapper}>
        {/* Top Sticky Header - Matches Appointment Page */}
        <View
          style={[
            styles.topNavBar,
            {
              backgroundColor: theme.background,
              borderBottomColor: isDark ? '#262626' : '#f1f5f9',
            },
          ]}
        >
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
            <Text style={[styles.backBtnText, { color: theme.textSecondary }]}>Back</Text>
          </TouchableOpacity>

          <Text style={[styles.pageNavTitle, { color: theme.text }]}>Time Off</Text>

          <TouchableOpacity
            style={[styles.refreshNavBtn, { backgroundColor: isDark ? '#222222' : '#f1f5f9' }]}
            activeOpacity={0.7}
            onPress={onRefresh}
          >
            <Feather
              name="refresh-cw"
              size={13}
              color={refreshing ? Brand.orange : theme.textSecondary}
            />
          </TouchableOpacity>
        </View>

        <ScrollView
          style={[styles.container, { backgroundColor: theme.background }]}
          contentContainerStyle={styles.scrollContent}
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
          {/* Header Block with Balance Hero & 2 Segmented Navigation Buttons */}
          <LeaveHeader
            availableCount={totalAvailableCount}
            pendingCount={pendingRequestsCount}
            usedCount={totalUsedCount}
            totalQuotaCount={totalQuotaCount}
            balances={finalBalances}
            activeTab={activeTab}
            onTabChange={switchTab}
            pastRecordsCount={pastRecordsCount}
            onRequestLeave={handleOpenApplyModal}
          />

          {/* Error Banner if any */}
          {errorMessage && (
            <View style={styles.errorBanner}>
              <Feather name="alert-circle" size={15} color="#ef4444" />
              <Text style={styles.errorBannerText}>{errorMessage}</Text>
              <TouchableOpacity onPress={() => fetchAllData(true)} style={styles.retryBtn}>
                <Text style={styles.retryBtnText}>Retry</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Loading Indicator or Selected View */}
          {loading && !refreshing ? (
            <SkeletonLoader type="list" count={4} />
          ) : (
            <View style={[styles.tabContentWrapper, { width: screenWidth }]}>
              <Animated.View
                style={[
                  styles.tabContentRow,
                  {
                    width: screenWidth * 2,
                    transform: [{ translateX: panTranslateX }],
                  },
                ]}
                {...panResponder.panHandlers}
              >
                {/* Page 0: Leave Overview */}
                <View
                  style={[
                    styles.tabPage,
                    { width: screenWidth },
                    activeTab !== 'overview' && !isSwiping && styles.inactiveTabPage,
                  ]}
                >
                  <LeaveBalanceCards
                    balances={finalBalances}
                    onSelectType={(typeId) => handleOpenApplyModal({ leaveTypeId: typeId })}
                  />

                  <LeavePendingList
                    leaves={myLeaves}
                    loading={loading}
                    onRefresh={fetchAllData}
                    onRequestLeave={() => handleOpenApplyModal()}
                    apiUrl={apiUrl}
                    token={token}
                  />
                </View>

                {/* Page 1: Leave Records */}
                <View
                  style={[
                    styles.tabPage,
                    { width: screenWidth },
                    activeTab !== 'records' && !isSwiping && styles.inactiveTabPage,
                  ]}
                >
                  <LeaveRecordsList
                    leaves={myLeaves}
                    loading={loading}
                    onRefresh={fetchAllData}
                    apiUrl={apiUrl}
                    token={token}
                  />
                </View>
              </Animated.View>
            </View>
          )}
        </ScrollView>

        {/* Floating Action Button (FAB) for One-Hand Reach */}
        <View style={[styles.floatingActionContainer, { bottom: Math.max(insets.bottom + 14, 22) }]} pointerEvents="box-none">
          <TouchableOpacity
            style={styles.floatingActionBtn}
            activeOpacity={0.88}
            onPress={() => handleOpenApplyModal()}
          >
            <Feather name="plus" size={17} color="#ffffff" />
            <Text style={styles.floatingActionBtnText}>Apply Leave</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Apply Leave Modal */}
      <LeaveApplyModal
        visible={showApplyModal}
        onClose={() => {
          setShowApplyModal(false);
          setSelectedPreset(null);
        }}
        apiUrl={apiUrl}
        token={token}
        employeeId={user?.employeeId || user?.userId || user?.id}
        leaveTypes={leaveTypes}
        balances={finalBalances}
        holidays={holidays}
        initialPreset={selectedPreset}
        onSuccess={fetchAllData}
      />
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
  topNavBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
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
  pageNavTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  refreshNavBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 20,
  },
  loadingWrap: {
    paddingVertical: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginTop: 10,
    padding: 12,
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.25)',
  },
  errorBannerText: {
    flex: 1,
    fontSize: 12,
    color: '#ef4444',
    fontWeight: '600',
  },
  retryBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: '#ef4444',
    borderRadius: 8,
  },
  retryBtnText: {
    fontSize: 11,
    color: '#ffffff',
    fontWeight: '700',
  },
  floatingActionContainer: {
    position: 'absolute',
    bottom: 24,
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatingActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Brand.orange,
    paddingVertical: 13,
    paddingHorizontal: 24,
    borderRadius: 28,
    ...Platform.select({
      ios: {
        shadowColor: Brand.orange,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.4,
        shadowRadius: 12,
      },
      android: {
        elevation: 6,
      },
      web: {
        boxShadow: `0 6px 20px ${primaryAlpha(0.4)}`,
      },
    }),
  },
  floatingActionBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
  tabContentWrapper: {
    overflow: 'hidden',
  },
  tabContentRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  tabPage: {
    minHeight: 200,
  },
  inactiveTabPage: {
    height: 0,
    overflow: 'hidden',
  },
});
