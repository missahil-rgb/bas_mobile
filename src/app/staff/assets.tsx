// Breadcrumb: bas_mobile/src/app/staff/assets.tsx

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
  Platform,
  BackHandler,
  PanResponder,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import { Brand } from '../../constants/theme';
import {
  Asset,
  AssetRequestItem,
  AssetStats,
  assetService,
} from '../../components/staff/asset/assetService';
import { AssetHeaderCard } from '../../components/staff/asset/AssetHeaderCard';
import { AssetFilterBar } from '../../components/staff/asset/AssetFilterBar';
import { AssetCard } from '../../components/staff/asset/AssetCard';
import { AssetDetailModal } from '../../components/staff/asset/AssetDetailModal';
import { RequestAssetModal } from '../../components/staff/asset/RequestAssetModal';
import { ReportIssueModal } from '../../components/staff/asset/ReportIssueModal';

export default function AssetsScreen() {
  const router = useRouter();
  const { apiUrl, token, user, hasCapability } = useAuth();
  const { theme, isDark } = useTheme();

  // Tab State: 'ASSETS' vs 'REQUESTS'
  const [activeTab, setActiveTab] = useState<'ASSETS' | 'REQUESTS'>('ASSETS');
  const activeTabRef = useRef<'ASSETS' | 'REQUESTS'>('ASSETS');
  activeTabRef.current = activeTab;

  // Swipe gesture: horizontal swiping switches between My Assets & Requests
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
          if (activeTabRef.current === 'ASSETS') {
            if (gestureState.dx < -35 || gestureState.vx < -0.3) {
              setActiveTab('REQUESTS');
            }
          } else if (activeTabRef.current === 'REQUESTS') {
            if (gestureState.dx > 35 || gestureState.vx > 0.3) {
              setActiveTab('ASSETS');
            }
          }
        },
      }),
    []
  );

  // Data States
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [requests, setRequests] = useState<AssetRequestItem[]>([]);
  const [permissionDenied, setPermissionDenied] = useState(false);

  // Search State
  const [searchTerm, setSearchTerm] = useState('');

  // Modal States
  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [showIssueModal, setShowIssueModal] = useState(false);
  const [issueMode, setIssueMode] = useState<'MAINTENANCE' | 'RETURN'>('MAINTENANCE');

  // Capabilities
  const hasCap = useCallback(
    (cap?: string) => {
      if (!cap) return true;
      if (!user?.capabilities || user.capabilities.length === 0) return true;
      return hasCapability ? hasCapability(cap) : true;
    },
    [user, hasCapability]
  );

  const canRequestAsset = hasCap('request_asset');

  // Back Navigation Handler
  const handleBack = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/staff/settings' as any);
    }
  }, [router]);

  // Hardware Back Button Handler (Android)
  useEffect(() => {
    const backAction = () => {
      handleBack();
      return true;
    };
    const backHandler = BackHandler.addEventListener(
      'hardwareBackPress',
      backAction
    );
    return () => backHandler.remove();
  }, [handleBack]);

  // Fetch assets & requests
  const loadData = useCallback(
    async (isRefresh = false) => {
      if (!apiUrl || !token) return;

      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setPermissionDenied(false);

      try {
        const empId = user?.employeeId;
        const [assetList, requestList] = await Promise.all([
          assetService.fetchMyAssets(apiUrl, token, empId),
          assetService.fetchMyRequests(apiUrl, token),
        ]);

        setAssets(assetList);
        setRequests(requestList);

        if (selectedAsset) {
          const updated = assetList.find((a) => a.id === selectedAsset.id);
          if (updated) setSelectedAsset(updated);
        }
      } catch (err: any) {
        if (err.message === 'PERMISSION_DENIED') {
          setPermissionDenied(true);
        } else {
          console.warn('Failed to load asset data:', err.message);
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [apiUrl, token, user?.employeeId, selectedAsset]
  );

  useEffect(() => {
    loadData(false);
  }, []);

  // Aggregate Stats
  const stats: AssetStats = useMemo(() => {
    const underRepair = assets.filter(
      (a) => a.status === 'UNDER_REPAIR' || a.status === 'UNDER_MAINTENANCE'
    ).length;
    return {
      totalAssigned: assets.length,
      underRepairCount: underRepair,
      requestsCount: requests.length,
    };
  }, [assets, requests]);

  // Filtered Assets
  const filteredAssets = useMemo(() => {
    if (!searchTerm.trim()) return assets;
    const q = searchTerm.toLowerCase().trim();
    return assets.filter((item) => {
      const name = (item.name || '').toLowerCase();
      const code = (item.assetCode || '').toLowerCase();
      const brand = (item.brand || '').toLowerCase();
      const model = (item.model || '').toLowerCase();
      const sn = (item.serialNumber || '').toLowerCase();
      return (
        name.includes(q) ||
        code.includes(q) ||
        brand.includes(q) ||
        model.includes(q) ||
        sn.includes(q)
      );
    });
  }, [assets, searchTerm]);

  // Request item renderer
  const renderRequestItem = (item: AssetRequestItem) => {
    const status = (item.status || 'PENDING').toUpperCase();
    const isApproved = status === 'APPROVED';
    const isRejected = status === 'REJECTED';

    const getStatusStyle = () => {
      if (isApproved) {
        return {
          bg: isDark ? 'rgba(16, 185, 129, 0.15)' : '#ecfdf5',
          border: isDark ? 'rgba(16, 185, 129, 0.3)' : '#a7f3d0',
          text: '#10b981',
          label: 'Approved',
        };
      }
      if (isRejected) {
        return {
          bg: isDark ? 'rgba(239, 68, 68, 0.15)' : '#fef2f2',
          border: isDark ? 'rgba(239, 68, 68, 0.3)' : '#fecaca',
          text: '#ef4444',
          label: 'Rejected',
        };
      }
      return {
        bg: isDark ? 'rgba(249, 115, 22, 0.15)' : '#fff7ed',
        border: isDark ? 'rgba(249, 115, 22, 0.3)' : '#ffedd5',
        text: Brand.orange,
        label: 'Pending Review',
      };
    };

    const sStyle = getStatusStyle();

    return (
      <View
        key={item.id}
        style={[
          styles.requestCard,
          {
            backgroundColor: isDark ? '#141414' : '#ffffff',
            borderColor: isDark ? '#262626' : '#e2e8f0',
          },
        ]}
      >
        <View style={styles.reqHeader}>
          <View style={styles.reqHeaderLeft}>
            <Feather name="box" size={13} color={Brand.orange} />
            <Text
              style={[
                styles.reqCategory,
                { color: isDark ? '#ffffff' : '#0f172a' },
              ]}
            >
              {item.category.replace(/_/g, ' ')} Request
            </Text>
          </View>

          <View
            style={[
              styles.reqStatusPill,
              { backgroundColor: sStyle.bg, borderColor: sStyle.border },
            ]}
          >
            <Text style={[styles.reqStatusText, { color: sStyle.text }]}>
              {sStyle.label}
            </Text>
          </View>
        </View>

        <Text
          style={[
            styles.reqReason,
            { color: isDark ? '#d4d4d4' : '#334155' },
          ]}
        >
          {item.reason}
        </Text>

        {item.adminComment ? (
          <View
            style={[
              styles.adminCommentBox,
              {
                backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                borderColor: isDark ? '#262626' : '#e2e8f0',
              },
            ]}
          >
            <Text
              style={[
                styles.adminCommentText,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
            >
              Admin Note: {item.adminComment}
            </Text>
          </View>
        ) : null}

        <View
          style={[
            styles.reqFooter,
            { borderTopColor: isDark ? '#262626' : '#f1f5f9' },
          ]}
        >
          <Text
            style={[
              styles.reqDate,
              { color: isDark ? '#737373' : '#94a3b8' },
            ]}
          >
            Requested on {assetService.formatDate(item.createdAt)}
          </Text>
          <View style={styles.reqPriorityTag}>
            <Text style={styles.reqPriorityText}>{item.priority} Priority</Text>
          </View>
        </View>
      </View>
    );
  };

  // Empty State Render
  const renderEmptyComponent = () => {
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
            Loading inventory assets...
          </Text>
        </View>
      );
    }

    if (activeTab === 'ASSETS') {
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
            <Feather name="box" size={26} color="#10b981" />
          </View>

          <Text
            style={[
              styles.emptyTitle,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
          >
            {searchTerm ? 'No Matching Equipment' : 'No Assets Assigned Yet'}
          </Text>

          <Text
            style={[
              styles.emptySubtitle,
              { color: isDark ? '#8c8c8c' : '#64748b' },
            ]}
          >
            {searchTerm
              ? 'Try searching with another asset tag, model or serial number.'
              : 'Laptops, workstations, and company hardware assigned to you by IT administration will appear here.'}
          </Text>
        </View>
      );
    }

    // Requests tab empty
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
          <Feather name="clock" size={26} color={Brand.orange} />
        </View>

        <Text
          style={[
            styles.emptyTitle,
            { color: isDark ? '#ffffff' : '#0f172a' },
          ]}
        >
          No Equipment Requests
        </Text>

        <Text
          style={[
            styles.emptySubtitle,
            { color: isDark ? '#8c8c8c' : '#64748b' },
          ]}
        >
          You have not submitted any hardware or equipment requests yet.
        </Text>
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
            My Assets
          </Text>
          <Text
            style={[
              styles.navSub,
              { color: isDark ? '#737373' : '#94a3b8' },
            ]}
          >
            {assets.length} {assets.length === 1 ? 'item' : 'items'} in custody
          </Text>
        </View>

        <TouchableOpacity
          style={[
            styles.navRightBtn,
            { backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9' },
          ]}
          onPress={() => loadData(true)}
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
              You do not currently have permissions to view company asset registries
              or hardware inventory. Please contact IT administration to enable access.
            </Text>
          </View>
        </View>
      ) : (
        <View style={styles.body} {...panResponder.panHandlers}>
          <FlatList
            data={(activeTab === 'ASSETS' ? filteredAssets : requests) as any[]}
            keyExtractor={(item: any) => item.id}
            renderItem={({ item }: { item: any }) =>
              activeTab === 'ASSETS' ? (
                <AssetCard
                  asset={item as Asset}
                  onPress={() => {
                    setSelectedAsset(item as Asset);
                    setShowDetailModal(true);
                  }}
                  onReportIssue={() => {
                    setSelectedAsset(item as Asset);
                    setIssueMode('MAINTENANCE');
                    setShowIssueModal(true);
                  }}
                  onRequestReturn={() => {
                    setSelectedAsset(item as Asset);
                    setIssueMode('RETURN');
                    setShowIssueModal(true);
                  }}
                />
              ) : (
                renderRequestItem(item as AssetRequestItem)
              )
            }
            ListHeaderComponent={
              <>
                <AssetHeaderCard stats={stats} />
                <AssetFilterBar
                  activeTab={activeTab}
                  onTabChange={setActiveTab}
                  assetCount={assets.length}
                  requestCount={requests.length}
                  searchTerm={searchTerm}
                  onSearchChange={setSearchTerm}
                />
              </>
            }
            ListEmptyComponent={renderEmptyComponent}
            ListFooterComponent={<View style={{ height: 80 }} />}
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

          {/* Floating Action Button: + Request Asset (Centered) */}
          {canRequestAsset && (
            <View style={styles.fabWrap} pointerEvents="box-none">
              <TouchableOpacity
                style={[styles.fabBtn, { backgroundColor: Brand.orange }]}
                onPress={() => setShowRequestModal(true)}
                activeOpacity={0.85}
              >
                <Feather name="plus" size={18} color="#ffffff" />
                <Text style={styles.fabBtnText}>Request Asset</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      )}

      {/* Asset Detail Modal */}
      <AssetDetailModal
        visible={showDetailModal}
        onClose={() => setShowDetailModal(false)}
        asset={selectedAsset}
        onReportIssue={() => {
          setIssueMode('MAINTENANCE');
          setShowIssueModal(true);
        }}
        onRequestReturn={() => {
          setIssueMode('RETURN');
          setShowIssueModal(true);
        }}
      />

      {/* Request Asset Modal */}
      <RequestAssetModal
        visible={showRequestModal}
        onClose={() => setShowRequestModal(false)}
        apiUrl={apiUrl || ''}
        token={token || ''}
        onSuccess={() => loadData(false)}
      />

      {/* Report Issue / Return Modal */}
      <ReportIssueModal
        visible={showIssueModal}
        onClose={() => setShowIssueModal(false)}
        asset={selectedAsset}
        mode={issueMode}
        apiUrl={apiUrl || ''}
        token={token || ''}
        onSuccess={() => loadData(false)}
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
    marginBottom: 0,
    paddingHorizontal: 12,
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
  // Request Card
  requestCard: {
    marginHorizontal: 16,
    marginBottom: 10,
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 8,
  },
  reqHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  reqHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  reqCategory: {
    fontSize: 13,
    fontWeight: '700',
  },
  reqStatusPill: {
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 6,
    borderWidth: 1,
  },
  reqStatusText: {
    fontSize: 10,
    fontWeight: '700',
  },
  reqReason: {
    fontSize: 12.5,
    lineHeight: 18,
    fontWeight: '500',
  },
  adminCommentBox: {
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  adminCommentText: {
    fontSize: 11,
    fontStyle: 'italic',
  },
  reqFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: 1,
  },
  reqDate: {
    fontSize: 11,
    fontWeight: '500',
  },
  reqPriorityTag: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    backgroundColor: 'rgba(249, 115, 22, 0.12)',
  },
  reqPriorityText: {
    fontSize: 10,
    fontWeight: '700',
    color: Brand.orange,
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
