import {assetCheck,assetChecks,matchesAssetCheck} from '../../services/assetHealth';
// Breadcrumb: bas_mobile/src/app/admin/assets.tsx

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  FlatList,
  TouchableOpacity,
  RefreshControl,

  BackHandler,
  Alert,
  TextInput,
  ScrollView,
  Dimensions,
  Animated,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../constants/theme';
import { SkeletonLoader } from '../../components/common';
import {
  Asset,
  AssetRequestItem,
  Employee,
  CreateAssetDTO,
  adminAssetService,
  AdminAssetHeaderCard,
  AdminAssetFilterBar,
  AdminAssetFiltersModal,
  AdminAssetCard,
  AdminAssetDetailModal,
  AdminAssetModal,
  AdminAssetActionModal,
  AdminAssetRequestCard,
} from '../../components/admin/asset';
import { hapticFeedback } from '../../utils/haptics';

export default function AdminAssetScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const {status: homeStatus, health} = useLocalSearchParams<{status?:string;health?:string}>();
  const check = assetCheck(health);
  const clearCheck = () => router.setParams({health: ''});
  const { apiUrl, token } = useAuth();
  const { theme, isDark } = useTheme();

  // Screen Width for swiping animations
  const [screenWidth, setScreenWidth] = useState(Dimensions.get('window').width);
  useEffect(() => {
    const sub = Dimensions.addEventListener('change', ({ window }: { window: { width: number; height: number } }) => {
      setScreenWidth(window.width);
    });
    return () => sub?.remove();
  }, []);

  // Top Tab Switcher: 'inventory' vs 'requests'
  const [activeMainTab, setActiveMainTab] = useState<'inventory' | 'requests'>(homeStatus === 'PENDING' ? 'requests' : 'inventory');

  // Horizontal ScrollView ref and native animated scrollX (Zero hanging)
  const scrollRef = useRef<any>(null);
  const [scrollX] = useState(() => new Animated.Value(homeStatus === 'PENDING' ? screenWidth : 0));
  const [outerScrollEnabled, setOuterScrollEnabled] = useState(true);

  // Data states
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [requests, setRequests] = useState<AssetRequestItem[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);

  // Asset filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [showFiltersModal, setShowFiltersModal] = useState(false);

  // Request filter states
  const [requestSearch, setRequestSearch] = useState('');
  const [requestStatusFilter, setRequestStatusFilter] = useState<string>(homeStatus === 'PENDING' ? 'PENDING' : 'ALL');

  // Modals state
  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showAssetModal, setShowAssetModal] = useState(false);
  const [editingAsset, setEditingAsset] = useState<Asset | null>(null);

  // Action modal (Assign / Return)
  const [actionModalMode, setActionModalMode] = useState<'ASSIGN' | 'RETURN'>('ASSIGN');
  const [showActionModal, setShowActionModal] = useState(false);
  const [actionAsset, setActionAsset] = useState<Asset | null>(null);

  // Back button handler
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

  // Tab press handler
  const handleTabPress = useCallback(
    (targetTab: 'inventory' | 'requests') => {
      if (activeMainTab === targetTab) return;
      hapticFeedback.selection();
      setActiveMainTab(targetTab);
      scrollRef.current?.scrollTo({
        x: targetTab === 'inventory' ? 0 : screenWidth,
        animated: true,
      });
    },
    [activeMainTab, screenWidth]
  );

  // Native momentum scroll end handler
  const handleScrollEnd = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const offsetX = e.nativeEvent.contentOffset.x;
      const pageIndex = Math.round(offsetX / screenWidth);
      const newTab = pageIndex === 0 ? 'inventory' : 'requests';
      if (activeMainTab !== newTab) {
        hapticFeedback.selection();
        setActiveMainTab(newTab);
      }
    },
    [activeMainTab, screenWidth]
  );

  // Animated sliding indicator bar
  const indicatorTranslateX = scrollX.interpolate({
    inputRange: [0, screenWidth],
    outputRange: [0, screenWidth / 2],
    extrapolate: 'clamp',
  });

  const [inventoryAsOf, setInventoryAsOf] = useState(() => Date.now());

  // Load all asset inventory and staff requests
  const loadData = useCallback(
    async (isRefresh = false) => {
      if (!apiUrl || !token) return;

      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const [assetList, requestList, empList] = await Promise.all([
          adminAssetService.getAllAssets(apiUrl, token),
          adminAssetService.getAllRequests(apiUrl, token),
          adminAssetService.getEmployees(apiUrl, token),
        ]);

        setInventoryAsOf(Date.now());
        setAssets(assetList || []);
        setRequests(requestList || []);
        setEmployees(empList || []);
      } catch (err: any) {
        console.warn('Failed to load asset records:', err?.message || err);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [apiUrl, token]
  );

  useFocusEffect(useCallback(() => { void loadData(false); }, [loadData]));

  // Calculated stats for asset inventory
  const assetStats = useMemo(() => {
    return adminAssetService.calculateAdminAssetStats(assets);
  }, [assets]);

  // Filtered Assets
  const filteredAssets = useMemo(() => {
    const toYMD = (raw?: string) => {
      if (!raw) return '';
      const dt = new Date(raw);
      if (isNaN(dt.getTime())) return '';
      return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
    };


    return assets.filter((item) => {
      if (check && !matchesAssetCheck(item, check, inventoryAsOf)) return false;
      // Status filter
      if (statusFilter !== 'ALL') {
        const st = (item.status || '').toUpperCase();
        if (st !== statusFilter) return false;
      }

      // Category filter
      if (categoryFilter !== 'ALL') {
        const cat = (item.category || '').toUpperCase();
        if (cat !== categoryFilter) return false;
      }

      // Date range filter (purchaseDate / createdAt)
      if (startDate || endDate) {
        const itemDate = toYMD(item.purchaseDate || item.createdAt);
        if (!itemDate) return false;
        if (startDate && itemDate < startDate) return false;
        if (endDate && itemDate > endDate) return false;
      }

      // Search term
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase().trim();
        const nameMatch = (item.name || '').toLowerCase().includes(q);
        const codeMatch = (item.assetCode || '').toLowerCase().includes(q);
        const serialMatch = (item.serialNumber || '').toLowerCase().includes(q);
        const brandMatch = (item.brand || '').toLowerCase().includes(q);
        const holderMatch = item.currentHolder
          ? `${item.currentHolder.firstName || ''} ${item.currentHolder.lastName || ''}`
              .toLowerCase()
              .includes(q)
          : false;

        if (!nameMatch && !codeMatch && !serialMatch && !brandMatch && !holderMatch) {
          return false;
        }
      }

      return true;
    });
  }, [assets, check, inventoryAsOf, statusFilter, categoryFilter, startDate, endDate, searchTerm]);

  const activeFilterCount =
    (check ? 1 : 0) +
    (statusFilter !== 'ALL' ? 1 : 0) +
    (categoryFilter !== 'ALL' ? 1 : 0) +
    (startDate || endDate ? 1 : 0);

  // Filtered Requests
  const filteredRequests = useMemo(() => {
    return requests.filter((req) => {
      if (requestStatusFilter !== 'ALL') {
        const st = (req.status || '').toUpperCase();
        if (st !== requestStatusFilter) return false;
      }

      if (requestSearch.trim()) {
        const q = requestSearch.toLowerCase().trim();
        const catMatch = (req.category || '').toLowerCase().includes(q);
        const reasonMatch = (req.reason || '').toLowerCase().includes(q);
        const nameMatch = req.user
          ? `${req.user.firstName || ''} ${req.user.lastName || ''}`
              .toLowerCase()
              .includes(q)
          : false;

        if (!catMatch && !reasonMatch && !nameMatch) return false;
      }

      return true;
    });
  }, [requests, requestStatusFilter, requestSearch]);

  // Filter counts for badges
  const filterCounts = useMemo(() => {
    return {
      all: assets.length,
      available: assets.filter((a) => (a.status || '').toUpperCase() === 'AVAILABLE').length,
      assigned: assets.filter((a) => (a.status || '').toUpperCase() === 'ASSIGNED').length,
      repair: assets.filter(
        (a) =>
          (a.status || '').toUpperCase() === 'UNDER_REPAIR' ||
          (a.status || '').toUpperCase() === 'UNDER_MAINTENANCE'
      ).length,
      scrapped: assets.filter((a) => (a.status || '').toUpperCase() === 'SCRAPPED').length,
    };
  }, [assets]);

  // Quick action: Assign
  const handleOpenAssign = (asset: Asset) => {
    setActionAsset(asset);
    setActionModalMode('ASSIGN');
    setShowActionModal(true);
  };

  // Quick action: Return
  const handleOpenReturn = (asset: Asset) => {
    setActionAsset(asset);
    setActionModalMode('RETURN');
    setShowActionModal(true);
  };

  // Confirm Assign
  const handleAssignConfirm = async (assetId: string, employeeId: string, remarks?: string) => {
    if (!apiUrl || !token) return;
    const res = await adminAssetService.assignAsset(apiUrl, token, assetId, employeeId, remarks);
    const updated = res.data || res;
    // Update local state
    setAssets((prev) =>
      prev.map((a) => (a.id === assetId ? { ...a, ...updated, status: 'ASSIGNED' } : a))
    );
    if (selectedAsset?.id === assetId) {
      setSelectedAsset((prev) => (prev ? { ...prev, ...updated, status: 'ASSIGNED' } : null));
    }
  };

  // Confirm Return
  const handleReturnConfirm = async (assetId: string, returnCondition: string, remarks?: string) => {
    if (!apiUrl || !token) return;
    const res = await adminAssetService.returnAsset(apiUrl, token, assetId, returnCondition, remarks);
    const updated = res.data || res;
    // Update local state
    setAssets((prev) =>
      prev.map((a) =>
        a.id === assetId
          ? { ...a, ...updated, status: 'AVAILABLE', currentHolder: undefined, currentHolderId: undefined }
          : a
      )
    );
    if (selectedAsset?.id === assetId) {
      setSelectedAsset((prev) =>
        prev
          ? {
              ...prev,
              ...updated,
              status: 'AVAILABLE',
              currentHolder: undefined,
              currentHolderId: undefined,
            }
          : null
      );
    }
  };

  // Open Edit Modal
  const handleOpenEdit = (asset: Asset) => {
    setShowDetailModal(false);
    setEditingAsset(asset);
    setShowAssetModal(true);
  };

  // Delete Asset
  const handleDeleteAsset = (asset: Asset) => {
    Alert.alert(
      'Delete Asset',
      `Are you sure you want to delete "${asset.name}" (${asset.assetCode})? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            if (!apiUrl || !token) return;
            try {
              await adminAssetService.deleteAsset(apiUrl, token, asset.id);
              setAssets((prev) => prev.filter((a) => a.id !== asset.id));
              setShowDetailModal(false);
              hapticFeedback.success();
              Alert.alert('Asset Deleted', 'Asset has been removed from inventory.');
            } catch (err: any) {
              Alert.alert('Error', err?.message || 'Could not delete asset.');
            }
          },
        },
      ]
    );
  };

  // Save Asset (Create or Edit single asset)
  const handleSaveAsset = async (payload: CreateAssetDTO) => {
    if (!apiUrl || !token) return;
    if (editingAsset) {
      // Update
      const res = await adminAssetService.updateAsset(apiUrl, token, editingAsset.id, payload);
      const updated = (res as any)?.data || res;
      setAssets((prev) => prev.map((a) => (a.id === editingAsset.id ? { ...a, ...updated } : a)));
      setEditingAsset(null);
    } else {
      // Create
      const res = await adminAssetService.createAsset(apiUrl, token, payload);
      const created = (res as any)?.data || res;
      setAssets((prev) => [created, ...prev]);
    }
  };

  // Handle Request Status update
  const handleUpdateRequestStatus = async (
    req: AssetRequestItem,
    newStatus: 'APPROVED' | 'REJECTED'
  ) => {
    if (!apiUrl || !token) return;
    try {
      hapticFeedback.selection();
      const res = await adminAssetService.updateRequestStatus(apiUrl, token, req.id, newStatus);
      const updated = res.data || { ...req, status: newStatus };
      setRequests((prev) => prev.map((r) => (r.id === req.id ? updated : r)));
      hapticFeedback.success();
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Could not update request status.');
    }
  };

  // Clear filters
  const handleResetFilters = () => {
    if(check)clearCheck();
    hapticFeedback.selection();
    setSearchTerm('');
    setStatusFilter('ALL');
    setCategoryFilter('ALL');
    setStartDate('');
    setEndDate('');
  };

  // Clear request filters
  const handleResetRequestFilters = () => {
    hapticFeedback.selection();
    setRequestSearch('');
    setRequestStatusFilter('ALL');
  };

  // Empty state for Inventory
  const renderInventoryEmpty = () => {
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
          <Feather name="box" size={26} color={Brand.orange} />
        </View>

        <Text
          style={[
            styles.emptyTitle,
            { color: isDark ? '#ffffff' : '#0f172a' },
          ]}
        >
          {searchTerm || statusFilter !== 'ALL' || categoryFilter !== 'ALL' || startDate || endDate
            ? 'No Assets Match Criteria'
            : 'Asset Register is Empty'}
        </Text>

        <Text
          style={[
            styles.emptySubtitle,
            { color: isDark ? '#8c8c8c' : '#64748b' },
          ]}
        >
          {searchTerm || statusFilter !== 'ALL' || categoryFilter !== 'ALL' || startDate || endDate
            ? 'Try searching with different keywords or clearing your active filters.'
            : 'Start by adding your first enterprise equipment or device.'}
        </Text>

        {searchTerm || statusFilter !== 'ALL' || categoryFilter !== 'ALL' || startDate || endDate ? (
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
            onPress={() => {
              setEditingAsset(null);
              setShowAssetModal(true);
            }}
            activeOpacity={0.8}
          >
            <Feather
              name="plus"
              size={14}
              color="#ffffff"
              style={{ marginRight: 6 }}
            />
            <Text style={styles.emptyActionBtnText}>Add First Asset</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  // Empty state for Requests
  const renderRequestsEmpty = () => {
    if (loading) {
      return (
        <View style={{ paddingHorizontal: 16 }}>
          <SkeletonLoader type="list" count={3} />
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
                ? 'rgba(59, 130, 246, 0.15)'
                : '#eff6ff',
            },
          ]}
        >
          <Feather name="inbox" size={26} color="#3b82f6" />
        </View>

        <Text
          style={[
            styles.emptyTitle,
            { color: isDark ? '#ffffff' : '#0f172a' },
          ]}
        >
          {requestSearch || requestStatusFilter !== 'ALL'
            ? 'No Asset Requests Found'
            : 'No Pending Asset Requests'}
        </Text>

        <Text
          style={[
            styles.emptySubtitle,
            { color: isDark ? '#8c8c8c' : '#64748b' },
          ]}
        >
          {requestSearch || requestStatusFilter !== 'ALL'
            ? 'No staff asset requests match your current filters.'
            : 'Staff hardware and equipment allocation requests will appear here.'}
        </Text>

        {requestSearch || requestStatusFilter !== 'ALL' ? (
          <TouchableOpacity
            style={styles.emptyActionBtn}
            onPress={handleResetRequestFilters}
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
            Asset Register
          </Text>
        </View>

        {/* Clean right spacer to keep title centered */}
        <View style={styles.topRightSpacer} />
      </View>

      {/* Text Tabs Bar with Animated Sliding Indicator Bar */}
      <View
        style={[
          styles.textTabBarContainer,
          {
            backgroundColor: isDark ? '#0a0a0a' : '#ffffff',
            borderBottomColor: isDark ? '#262626' : '#e2e8f0',
          },
        ]}
      >
        {/* Tab 1: Inventory */}
        <TouchableOpacity
          style={styles.textTabBtn}
          activeOpacity={0.75}
          onPress={() => handleTabPress('inventory')}
        >
          <View style={styles.textTabContent}>
            <Feather
              name="box"
              size={13}
              color={activeMainTab === 'inventory' ? Brand.orange : isDark ? '#737373' : '#94a3b8'}
              style={{ marginRight: 6 }}
            />
            <Text
              style={[
                styles.textTabLabel,
                {
                  color:
                    activeMainTab === 'inventory'
                      ? isDark
                        ? '#ffffff'
                        : '#0f172a'
                      : isDark
                      ? '#737373'
                      : '#94a3b8',
                  fontWeight: activeMainTab === 'inventory' ? '800' : '600',
                },
              ]}
            >
              Asset Register
            </Text>
            <View
              style={[
                styles.tabCountPill,
                {
                  backgroundColor:
                    activeMainTab === 'inventory'
                      ? isDark
                        ? primaryAlpha(0.18)
                        : Brand.orangeBg
                      : isDark
                      ? '#222222'
                      : '#f1f5f9',
                },
              ]}
            >
              <Text
                style={[
                  styles.tabCountPillText,
                  {
                    color:
                      activeMainTab === 'inventory'
                        ? Brand.orange
                        : isDark
                        ? '#a3a3a3'
                        : '#64748b',
                  },
                ]}
              >
                {assets.length}
              </Text>
            </View>
          </View>
        </TouchableOpacity>

        {/* Tab 2: Staff Requests */}
        <TouchableOpacity
          style={styles.textTabBtn}
          activeOpacity={0.75}
          onPress={() => handleTabPress('requests')}
        >
          <View style={styles.textTabContent}>
            <Feather
              name="inbox"
              size={13}
              color={activeMainTab === 'requests' ? Brand.orange : isDark ? '#737373' : '#94a3b8'}
              style={{ marginRight: 6 }}
            />
            <Text
              style={[
                styles.textTabLabel,
                {
                  color:
                    activeMainTab === 'requests'
                      ? isDark
                        ? '#ffffff'
                        : '#0f172a'
                      : isDark
                      ? '#737373'
                      : '#94a3b8',
                  fontWeight: activeMainTab === 'requests' ? '800' : '600',
                },
              ]}
            >
              Staff Requests
            </Text>
            <View
              style={[
                styles.tabCountPill,
                {
                  backgroundColor:
                    activeMainTab === 'requests'
                      ? isDark
                        ? primaryAlpha(0.18)
                        : Brand.orangeBg
                      : isDark
                      ? '#222222'
                      : '#f1f5f9',
                },
              ]}
            >
              <Text
                style={[
                  styles.tabCountPillText,
                  {
                    color:
                      activeMainTab === 'requests'
                        ? Brand.orange
                        : isDark
                        ? '#a3a3a3'
                        : '#64748b',
                  },
                ]}
              >
                {requests.length}
              </Text>
            </View>
          </View>
        </TouchableOpacity>

        {/* Animated Bar Below the Text */}
        <Animated.View
          style={[
            styles.animatedIndicatorBar,
            {
              width: screenWidth / 2,
              backgroundColor: Brand.orange,
              transform: [{ translateX: indicatorTranslateX }],
            },
          ]}
        />
      </View>

      {/* Content Body with Left & Right Swiping via Horizontal ScrollView (Zero Hanging) */}
      <View style={styles.body}>
        <ScrollView
          ref={scrollRef}
          contentOffset={{ x: homeStatus === 'PENDING' ? screenWidth : 0, y: 0 }}
          horizontal
          pagingEnabled
          scrollEnabled={outerScrollEnabled}
          nestedScrollEnabled={true}
          showsHorizontalScrollIndicator={false}
          bounces={false}
          scrollEventThrottle={16}
          onScroll={Animated.event(
            [{ nativeEvent: { contentOffset: { x: scrollX } } }],
            { useNativeDriver: false }
          )}
          onMomentumScrollEnd={handleScrollEnd}
          onScrollEndDrag={handleScrollEnd}
          style={styles.horizontalScrollView}
          contentContainerStyle={{ width: screenWidth * 2 }}
        >
          {/* ================= PAGE 1: ASSET INVENTORY ================= */}
          <View style={{ width: screenWidth, flex: 1 }}>
            <FlatList
              data={filteredAssets}
              keyExtractor={(item) => item.id}
              showsVerticalScrollIndicator={false}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={() => loadData(true)}
                  tintColor={Brand.orange}
                  colors={[Brand.orange]}
                />
              }
              ListHeaderComponent={
                <View>
                  <AdminAssetHeaderCard
                    stats={assetStats}
                    totalCount={assets.length}
                  />

                  {check && (
                    <TouchableOpacity accessibilityRole="button" accessibilityLabel="Clear asset health filter" onPress={clearCheck}
                      style={{backgroundColor:theme.card,padding:14,marginHorizontal:16,borderRadius:12,flexDirection:'row',alignItems:'center',gap:10}}>
                      <Text style={{color:theme.text,flex:1,fontWeight:'600'}}>{assetChecks[check]} ({filteredAssets.length})</Text>
                      <Text style={{color:theme.primary}}>Clear</Text>
                    </TouchableOpacity>
                  )}
                  <AdminAssetFilterBar
                    searchTerm={searchTerm}
                    onSearchChange={setSearchTerm}
                    statusFilter={statusFilter}
                    onStatusChange={setStatusFilter}
                    categoryFilter={categoryFilter}
                    onCategoryChange={setCategoryFilter}
                    counts={filterCounts}
                    activeFilterCount={activeFilterCount}
                    onOpenFilters={() => setShowFiltersModal(true)}
                    onResetFilters={handleResetFilters}
                    isFiltered={
                      Boolean(searchTerm.trim()) || activeFilterCount > 0
                    }
                    onInteractionStart={() => setOuterScrollEnabled(false)}
                    onInteractionEnd={() => setOuterScrollEnabled(true)}
                  />
                </View>
              }
              renderItem={({ item }) => (
                <AdminAssetCard
                  asset={item}
                  onPress={() => {
                    hapticFeedback.selection();
                    setSelectedAsset(item);
                    setShowDetailModal(true);
                  }}
                  onAssign={() => handleOpenAssign(item)}
                  onReturn={() => handleOpenReturn(item)}
                  onEdit={() => handleOpenEdit(item)}
                  onDelete={() => handleDeleteAsset(item)}
                />
              )}
              ListEmptyComponent={renderInventoryEmpty}
              contentContainerStyle={styles.listContent}
            />

            {/* Floating Action Button (FAB): + New Asset (Centered) */}
            <View
              style={[
                styles.floatingActionContainer,
                { bottom: Math.max(insets.bottom + 14, 22) },
              ]}
              pointerEvents="box-none"
            >
              <TouchableOpacity
                style={styles.fab}
                onPress={() => {
                  hapticFeedback.selection();
                  setEditingAsset(null);
                  setShowAssetModal(true);
                }}
                activeOpacity={0.85}
              >
                <Feather name="plus" size={18} color="#ffffff" style={{ marginRight: 6 }} />
                <Text style={styles.fabText}>New Asset</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* ================= PAGE 2: STAFF REQUESTS ================= */}
          <View style={{ width: screenWidth, flex: 1 }}>
            <FlatList
              data={filteredRequests}
              keyExtractor={(item) => item.id}
              showsVerticalScrollIndicator={false}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={() => loadData(true)}
                  tintColor={Brand.orange}
                  colors={[Brand.orange]}
                />
              }
              ListHeaderComponent={
                <View style={styles.requestsHeader}>
                  {/* Requests Search Box */}
                  <View
                    style={[
                      styles.requestSearchBox,
                      {
                        backgroundColor: isDark ? '#141414' : '#ffffff',
                        borderColor: isDark ? '#262626' : '#e2e8f0',
                      },
                    ]}
                  >
                    <Feather
                      name="search"
                      size={15}
                      color={isDark ? '#737373' : '#94a3b8'}
                      style={{ marginRight: 8 }}
                    />
                    <TextInput
                      value={requestSearch}
                      onChangeText={setRequestSearch}
                      placeholder="Search requests by staff or category..."
                      placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
                      style={[
                        styles.requestSearchInput,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                    />
                    {requestSearch.length > 0 ? (
                      <TouchableOpacity
                        onPress={() => setRequestSearch('')}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                      >
                        <Feather name="x-circle" size={15} color="#94a3b8" />
                      </TouchableOpacity>
                    ) : null}
                  </View>

                  {/* Status Pills */}
                  <View
                    onStartShouldSetResponder={() => true}
                    onMoveShouldSetResponder={() => true}
                    onResponderTerminationRequest={() => false}
                    onTouchStart={() => setOuterScrollEnabled(false)}
                    onTouchEnd={() => setOuterScrollEnabled(true)}
                    onTouchCancel={() => setOuterScrollEnabled(true)}
                  >
                    <ScrollView
                      horizontal
                      nestedScrollEnabled={true}
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={styles.reqStatusScroll}
                      onScrollBeginDrag={() => setOuterScrollEnabled(false)}
                      onScrollEndDrag={() => setOuterScrollEnabled(true)}
                      onMomentumScrollEnd={() => setOuterScrollEnabled(true)}
                    >
                    {['ALL', 'PENDING', 'APPROVED', 'REJECTED'].map((st) => {
                      const isActive = requestStatusFilter === st;
                      return (
                        <TouchableOpacity
                          key={st}
                          style={[
                            styles.reqStatusChip,
                            {
                              backgroundColor: isActive
                                ? Brand.orange
                                : isDark
                                ? '#141414'
                                : '#ffffff',
                              borderColor: isActive
                                ? Brand.orange
                                : isDark
                                ? '#262626'
                                : '#e2e8f0',
                            },
                          ]}
                          onPress={() => {
                            hapticFeedback.selection();
                            setRequestStatusFilter(st);
                          }}
                        >
                          <Text
                            style={[
                              styles.reqStatusChipText,
                              {
                                color: isActive
                                  ? '#ffffff'
                                  : isDark
                                  ? '#a3a3a3'
                                  : '#64748b',
                                fontWeight: isActive ? '700' : '500',
                              },
                            ]}
                          >
                            {st === 'ALL' ? 'All Requests' : st}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                    </ScrollView>
                  </View>
                </View>
              }
              renderItem={({ item }) => (
                <AdminAssetRequestCard
                  request={item}
                  onApprove={() => handleUpdateRequestStatus(item, 'APPROVED')}
                  onReject={() => handleUpdateRequestStatus(item, 'REJECTED')}
                />
              )}
              ListEmptyComponent={renderRequestsEmpty}
              contentContainerStyle={styles.listContent}
            />
          </View>
        </ScrollView>
      </View>

      {/* Asset Dossier Detail Modal */}
      <AdminAssetDetailModal
        visible={showDetailModal}
        asset={selectedAsset}
        onClose={() => {
          setShowDetailModal(false);
          setSelectedAsset(null);
        }}
        onAssign={(asset) => {
          setShowDetailModal(false);
          handleOpenAssign(asset);
        }}
        onReturn={(asset) => {
          setShowDetailModal(false);
          handleOpenReturn(asset);
        }}
        onEdit={(asset) => {
          handleOpenEdit(asset);
        }}
        onDelete={(asset) => {
          handleDeleteAsset(asset);
        }}
      />

      {/* Single Asset Add / Edit Modal (NO BULK UPLOAD) */}
      <AdminAssetModal
        visible={showAssetModal}
        asset={editingAsset}
        onClose={() => {
          setShowAssetModal(false);
          setEditingAsset(null);
        }}
        onSave={handleSaveAsset}
      />

      {/* Action Modal (Assign / Return) */}
      <AdminAssetActionModal
        visible={showActionModal}
        mode={actionModalMode}
        asset={actionAsset}
        employees={employees}
        onClose={() => {
          setShowActionModal(false);
          setActionAsset(null);
        }}
        onAssignConfirm={handleAssignConfirm}
        onReturnConfirm={handleReturnConfirm}
      />

      {/* Advanced Filters Modal (Status + Category + Date Range) */}
      <AdminAssetFiltersModal
        visible={showFiltersModal}
        onClose={() => setShowFiltersModal(false)}
        statusFilter={statusFilter}
        onStatusChange={setStatusFilter}
        categoryFilter={categoryFilter}
        onCategoryChange={setCategoryFilter}
        startDate={startDate}
        setStartDate={setStartDate}
        endDate={endDate}
        setEndDate={setEndDate}
        onResetAll={handleResetFilters}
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
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    paddingRight: 8,
  },
  backBtnText: {
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 2,
  },
  navTitleContainer: {
    alignItems: 'center',
  },
  navTitle: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  navRightBtn: {
    width: 34,
    height: 34,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topRightSpacer: {
    width: 54,
    height: 32,
  },
  textTabBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    position: 'relative',
  },
  textTabBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 11,
  },
  textTabContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  textTabLabel: {
    fontSize: 13,
    letterSpacing: -0.2,
  },
  tabCountPill: {
    marginLeft: 6,
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 10,
  },
  tabCountPillText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  animatedIndicatorBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    height: 2.5,
    borderRadius: 1.5,
  },
  body: {
    flex: 1,
  },
  horizontalScrollView: {
    flex: 1,
  },
  listContent: {
    paddingBottom: 90,
  },
  floatingActionContainer: {
    position: 'absolute',
    bottom: 24,
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fab: {
    backgroundColor: Brand.orange,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 25,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 5,
    elevation: 6,
  },
  fabText: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '700',
  },
  requestsHeader: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 6,
  },
  requestSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    marginBottom: 8,
  },
  requestSearchInput: {
    flex: 1,
    fontSize: 13,
    paddingVertical: 0,
  },
  reqStatusScroll: {
    gap: 6,
    paddingBottom: 4,
  },
  reqStatusChip: {
    paddingHorizontal: 12,
    paddingVertical: 5.5,
    borderRadius: 18,
    borderWidth: 1,
  },
  reqStatusChipText: {
    fontSize: 11.5,
  },
  emptyBox: {
    marginHorizontal: 16,
    marginTop: 24,
    borderRadius: 14,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
  },
  emptyIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyTitle: {
    fontSize: 15.5,
    fontWeight: '800',
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 12.5,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 16,
    maxWidth: 280,
  },
  emptyActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Brand.orange,
    paddingHorizontal: 14,
    paddingVertical: 8.5,
    borderRadius: 8,
  },
  emptyActionBtnText: {
    color: '#ffffff',
    fontSize: 12.5,
    fontWeight: '700',
  },
});
