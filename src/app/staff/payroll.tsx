// Breadcrumb: bas_mobile/src/app/staff/payroll.tsx

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  TextInput,
  Platform,
  BackHandler,
  PanResponder,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import { Brand } from '../../constants/theme';
import {
  PayslipSummary,
  SalaryMaster,
  PayrollStats,
  payrollService,
} from '../../components/staff/payroll/payrollService';
import { PayrollHeaderCard } from '../../components/staff/payroll/PayrollHeaderCard';
import { SalaryStructureCard } from '../../components/staff/payroll/SalaryStructureCard';
import { PayslipCard } from '../../components/staff/payroll/PayslipCard';
import { PayslipDetailModal } from '../../components/staff/payroll/PayslipDetailModal';

type ActiveTab = 'slips' | 'structure';

export default function PayrollScreen() {
  const router = useRouter();
  const { apiUrl, token, user } = useAuth();
  const { theme, isDark } = useTheme();

  const employeeId = user?.employeeId || user?.employee?.id || user?.id || '';

  // Tab State
  const [activeTab, setActiveTab] = useState<ActiveTab>('slips');
  const activeTabRef = useRef<ActiveTab>('slips');
  activeTabRef.current = activeTab;

  // Animated sliding indicator underline for "Payslip History" vs "Salary Structure"
  const tabAnim = useRef(new Animated.Value(activeTab === 'slips' ? 0 : 1)).current;

  useEffect(() => {
    Animated.spring(tabAnim, {
      toValue: activeTab === 'slips' ? 0 : 1,
      bounciness: 3,
      speed: 16,
      useNativeDriver: false,
    }).start();
  }, [activeTab, tabAnim]);

  const indicatorLeft = tabAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '50%'],
  });

  // Swipe gesture: horizontal swiping switches between Payslips & Salary Structure
  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onStartShouldSetPanResponderCapture: () => false,
        onMoveShouldSetPanResponder: (_, gestureState) => {
          return (
            Math.abs(gestureState.dx) > 18 &&
            Math.abs(gestureState.dx) > Math.abs(gestureState.dy) * 1.5
          );
        },
        onMoveShouldSetPanResponderCapture: (_, gestureState) => {
          return (
            Math.abs(gestureState.dx) > 18 &&
            Math.abs(gestureState.dx) > Math.abs(gestureState.dy) * 1.5
          );
        },
        onPanResponderRelease: (_, gestureState) => {
          if (activeTabRef.current === 'slips') {
            if (gestureState.dx < -35 || gestureState.vx < -0.3) {
              setActiveTab('structure');
            }
          } else if (activeTabRef.current === 'structure') {
            if (gestureState.dx > 35 || gestureState.vx > 0.3) {
              setActiveTab('slips');
            }
          }
        },
      }),
    []
  );

  // Data States
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [payslips, setPayslips] = useState<PayslipSummary[]>([]);
  const [salaryMaster, setSalaryMaster] = useState<SalaryMaster | null>(null);
  const [permissionDenied, setPermissionDenied] = useState(false);

  // Search Filter State for Payslips
  const [searchYearOrMonth, setSearchYearOrMonth] = useState('');

  // Selected payslip modal state
  const [selectedPayrollId, setSelectedPayrollId] = useState<string | null>(null);

  // Fetch all payroll records
  const loadPayrollData = useCallback(
    async (isRefresh = false) => {
      if (!apiUrl || !token || !employeeId) return;

      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setPermissionDenied(false);

      try {
        const [masterRes, slipsRes] = await Promise.all([
          payrollService.fetchSalaryMaster(apiUrl, token, employeeId),
          payrollService.fetchPayslips(apiUrl, token, employeeId),
        ]);

        setSalaryMaster(masterRes);
        setPayslips(slipsRes);
      } catch (err: any) {
        console.warn('Payroll fetch error:', err.message);
        if (err.message && err.message.includes('403')) {
          setPermissionDenied(true);
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [apiUrl, token, employeeId]
  );

  useEffect(() => {
    loadPayrollData(false);
  }, []);

  // Calculated stats
  const stats: PayrollStats = useMemo(() => {
    return payrollService.calculateStats(payslips);
  }, [payslips]);

  // Filtered payslips
  const filteredPayslips = useMemo(() => {
    const q = searchYearOrMonth.trim().toLowerCase();
    if (!q) return payslips;

    return payslips.filter((slip) => {
      const monthLong = payrollService.getMonthName(slip.month).toLowerCase();
      const monthShort = payrollService.getMonthName(slip.month, true).toLowerCase();
      const year = String(slip.year);
      const net = String(slip.netPay);

      return (
        monthLong.includes(q) ||
        monthShort.includes(q) ||
        year.includes(q) ||
        net.includes(q)
      );
    });
  }, [payslips, searchYearOrMonth]);

  const handleBack = useCallback(() => {
    router.replace('/staff/settings' as any);
  }, [router]);

  // Android hardware back handler
  useEffect(() => {
    const onBackPress = () => {
      handleBack();
      return true;
    };
    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, [handleBack]);

  // Download payslip directly
  const handleDownloadSlip = (slip: PayslipSummary) => {
    if (!apiUrl || !token) return;
    payrollService.downloadPayslipPdf(
      apiUrl,
      token,
      slip.id,
      slip.month,
      slip.year
    );
  };

  // Render Empty State for Payslips
  const renderEmptyPayslips = () => {
    if (loading) {
      return (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Brand.orange} />
          <Text
            style={[
              styles.loadingText,
              { color: isDark ? '#a3a3a3' : '#64748b' },
            ]}
          >
            Fetching verified payslips...
          </Text>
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
          {searchYearOrMonth ? 'No Matching Payslips' : 'No Payslips Found'}
        </Text>

        <Text
          style={[
            styles.emptySubtitle,
            { color: isDark ? '#8c8c8c' : '#64748b' },
          ]}
        >
          {searchYearOrMonth
            ? `No records found for "${searchYearOrMonth}". Try searching by another month or year.`
            : 'Digital payslips will appear here once monthly payroll runs are processed and locked by finance.'}
        </Text>

        {searchYearOrMonth ? (
          <TouchableOpacity
            style={styles.emptyActionBtn}
            onPress={() => setSearchYearOrMonth('')}
            activeOpacity={0.8}
          >
            <Feather
              name="rotate-ccw"
              size={13}
              color="#ffffff"
              style={{ marginRight: 6 }}
            />
            <Text style={styles.emptyActionBtnText}>Clear Search</Text>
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
          <Text style={[styles.backBtnText, { color: theme.textSecondary }]}>Back</Text>
        </TouchableOpacity>

        <View style={styles.navTitleContainer}>
          <Text
            style={[
              styles.navTitle,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
          >
            My Payroll
          </Text>
          <Text
            style={[
              styles.navSub,
              { color: isDark ? '#737373' : '#94a3b8' },
            ]}
          >
            {payslips.length} {payslips.length === 1 ? 'payslip' : 'payslips'} recorded
          </Text>
        </View>

        <TouchableOpacity
          style={[
            styles.navRightBtn,
            { backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9' },
          ]}
          onPress={() => loadPayrollData(true)}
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
              styles.restrictedBox,
              {
                backgroundColor: isDark ? '#141414' : '#ffffff',
                borderColor: isDark ? '#262626' : '#e2e8f0',
              },
            ]}
          >
            <Feather
              name="lock"
              size={32}
              color="#ef4444"
              style={{ marginBottom: 12 }}
            />
            <Text
              style={[
                styles.restrictedTitle,
                { color: isDark ? '#ffffff' : '#0f172a' },
              ]}
            >
              Payroll Access Restricted
            </Text>
            <Text
              style={[
                styles.restrictedText,
                { color: isDark ? '#8c8c8c' : '#64748b' },
              ]}
            >
              You do not currently have permissions to view salary records or
              digital payslips. Please contact HR administration to enable
              payroll access.
            </Text>
          </View>
        </View>
      ) : (
        <View style={styles.body} {...panResponder.panHandlers}>
          <FlatList
            data={activeTab === 'slips' ? filteredPayslips : []}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <PayslipCard
                payslip={item}
                onPress={() => setSelectedPayrollId(item.id)}
                onDownload={() => handleDownloadSlip(item)}
              />
            )}
            ListHeaderComponent={
              <>
                {/* Header Card with Stats in Text Form */}
                <PayrollHeaderCard
                  stats={stats}
                  employeeName={user?.name || user?.username}
                />

                {/* 2. Simple Text Tabs with Sliding Underline Bar (Reference from Help Desk) */}
                <View
                  style={[
                    styles.textTabsContainer,
                    {
                      borderBottomColor: isDark
                        ? 'rgba(255, 255, 255, 0.08)'
                        : 'rgba(0, 0, 0, 0.06)',
                    },
                  ]}
                >
                  <TouchableOpacity
                    style={styles.textTabBtn}
                    onPress={() => setActiveTab('slips')}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.textTabLabel,
                        {
                          color:
                            activeTab === 'slips'
                              ? Brand.orange
                              : isDark
                                ? '#a3a3a3'
                                : '#64748b',
                          fontWeight: activeTab === 'slips' ? '800' : '600',
                        },
                      ]}
                    >
                      Payslip History ({payslips.length})
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.textTabBtn}
                    onPress={() => setActiveTab('structure')}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.textTabLabel,
                        {
                          color:
                            activeTab === 'structure'
                              ? Brand.orange
                              : isDark
                                ? '#a3a3a3'
                                : '#64748b',
                          fontWeight:
                            activeTab === 'structure' ? '800' : '600',
                        },
                      ]}
                    >
                      Salary Structure
                    </Text>
                  </TouchableOpacity>

                  {/* Animated Sliding Underline Bar */}
                  <Animated.View
                    style={[
                      styles.animatedIndicator,
                      {
                        left: indicatorLeft,
                        backgroundColor: Brand.orange,
                      },
                    ]}
                  />
                </View>

                {/* If Structure tab is chosen, show SalaryStructureCard */}
                {activeTab === 'structure' ? (
                  <SalaryStructureCard
                    salaryMaster={salaryMaster}
                    loading={loading}
                  />
                ) : (
                  /* Search Bar for Payslip filtering */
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
                        size={16}
                        color={isDark ? '#737373' : '#94a3b8'}
                        style={{ marginRight: 8 }}
                      />
                      <TextInput
                        style={[
                          styles.searchInput,
                          { color: isDark ? '#ffffff' : '#0f172a' },
                        ]}
                        placeholder="Filter by month or year (e.g. Oct, 2026)..."
                        placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                        value={searchYearOrMonth}
                        onChangeText={setSearchYearOrMonth}
                        autoCapitalize="none"
                        clearButtonMode="while-editing"
                      />
                      {searchYearOrMonth.length > 0 && (
                        <TouchableOpacity
                          onPress={() => setSearchYearOrMonth('')}
                          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        >
                          <Feather
                            name="x-circle"
                            size={16}
                            color={isDark ? '#737373' : '#94a3b8'}
                          />
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                )}
              </>
            }
            ListEmptyComponent={
              activeTab === 'slips' ? renderEmptyPayslips : undefined
            }
            ListFooterComponent={<View style={{ height: 40 }} />}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => loadPayrollData(true)}
                colors={[Brand.orange]}
                tintColor={Brand.orange}
              />
            }
          />
        </View>
      )}

      {/* Full Payslip Detail Modal */}
      <PayslipDetailModal
        visible={Boolean(selectedPayrollId)}
        onClose={() => setSelectedPayrollId(null)}
        payrollId={selectedPayrollId}
        apiUrl={apiUrl || ''}
        token={token || ''}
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
  navSub: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 1,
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
  },
  textTabsContainer: {
    flexDirection: 'row',
    position: 'relative',
    borderBottomWidth: 1,
    marginHorizontal: 16,
    marginBottom: 12,
  },
  textTabBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
  },
  textTabLabel: {
    fontSize: 14,
    letterSpacing: 0.2,
  },
  animatedIndicator: {
    position: 'absolute',
    bottom: -1,
    width: '50%',
    height: 2.5,
    borderRadius: 2,
  },
  searchRow: {
    paddingHorizontal: 16,
    marginBottom: 10,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    paddingVertical: 0,
  },
  loadingContainer: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 10,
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
    maxWidth: 270,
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
  restrictedContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  restrictedBox: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
    maxWidth: 320,
  },
  restrictedTitle: {
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 8,
    textAlign: 'center',
  },
  restrictedText: {
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
  },
});
