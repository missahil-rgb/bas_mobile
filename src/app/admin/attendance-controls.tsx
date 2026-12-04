// Breadcrumb: bas_mobile/src/app/admin/attendance-controls.tsx

import React, {
  useState,
  useEffect,
  useMemo,
  useCallback,
  useRef,
} from 'react';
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
  ScrollView,
  TextInput,
  Dimensions,
  Animated,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import { Brand } from '../../constants/theme';
import { SkeletonLoader } from '../../components/common';
import { hapticFeedback } from '../../utils/haptics';
import { copyTextToClipboard } from '../../utils/clipboardHelper';
import {
  IpEntry,
  OfficeLocation,
  DetectedSessionNetwork,
  adminAttendanceControlService,
  AdminAttendanceControlHeaderCard,
  AdminIpCard,
  AdminLocationCard,
  AdminIpFormModal,
  AdminIpDetailModal,
  AdminDeleteIpModal,
  AdminLocationModal,
} from '../../components/admin/attendance-controls';

type ActiveTab = 'ip' | 'locations';
type IpSortKey = 'createdAt' | 'label' | 'ip';

export default function AdminAttendanceControlsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { apiUrl, token } = useAuth();
  const { theme, isDark } = useTheme();

  const [screenWidth, setScreenWidth] = useState(
    Dimensions.get('window').width
  );
  useEffect(() => {
    const sub = Dimensions.addEventListener(
      'change',
      ({ window }: { window: { width: number; height: number } }) => {
        setScreenWidth(window.width);
      }
    );
    return () => sub?.remove();
  }, []);

  const [activeTab, setActiveTab] = useState<ActiveTab>('ip');
  const scrollRef = useRef<any>(null);
  const scrollX = useRef(new Animated.Value(0)).current;
  const [outerScrollEnabled, setOuterScrollEnabled] = useState(true);

  const [ips, setIps] = useState<IpEntry[]>([]);
  const [locations, setLocations] = useState<OfficeLocation[]>([]);
  const [detectedNetwork, setDetectedNetwork] =
    useState<DetectedSessionNetwork | null>(null);

  const [loadingIps, setLoadingIps] = useState(true);
  const [loadingLocations, setLoadingLocations] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [ipsError, setIpsError] = useState<string | null>(null);
  const [locationsError, setLocationsError] = useState<string | null>(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [locSearchTerm, setLocSearchTerm] = useState('');
  const [sortKey, setSortKey] = useState<IpSortKey>('createdAt');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [copiedIp, setCopiedIp] = useState<string | null>(null);

  // Modals
  const [showIpForm, setShowIpForm] = useState(false);
  const [ipFormMode, setIpFormMode] = useState<'create' | 'edit'>('create');
  const [selectedIp, setSelectedIp] = useState<Partial<IpEntry> | null>(null);
  const [showViewIp, setShowViewIp] = useState(false);
  const [ipToDelete, setIpToDelete] = useState<IpEntry | null>(null);
  const [showDeleteIp, setShowDeleteIp] = useState(false);
  const [showLocationModal, setShowLocationModal] = useState(false);

  const loadIps = useCallback(
    async (isRefresh = false) => {
      if (!apiUrl || !token) return;
      if (isRefresh) setRefreshing(true);
      else setLoadingIps(true);
      setIpsError(null);
      try {
        const list = await adminAttendanceControlService.getAllIps(
          apiUrl,
          token
        );
        setIps(list);
      } catch (err: any) {
        setIpsError(err?.message || 'Failed to load allowed IPs.');
      } finally {
        setLoadingIps(false);
        setRefreshing(false);
      }
    },
    [apiUrl, token]
  );

  const loadLocations = useCallback(
    async (isRefresh = false) => {
      if (!apiUrl || !token) return;
      if (isRefresh) setRefreshing(true);
      else setLoadingLocations(true);
      setLocationsError(null);
      try {
        const list = await adminAttendanceControlService.getLocations(
          apiUrl,
          token
        );
        setLocations(list);
      } catch (err: any) {
        setLocationsError(err?.message || 'Failed to load office locations.');
      } finally {
        setLoadingLocations(false);
        setRefreshing(false);
      }
    },
    [apiUrl, token]
  );

  const loadAll = useCallback(
    async (isRefresh = false) => {
      await Promise.all([loadIps(isRefresh), loadLocations(isRefresh)]);
    },
    [loadIps, loadLocations]
  );

  useEffect(() => {
    adminAttendanceControlService
      .detectCurrentPublicIp()
      .then((res) => setDetectedNetwork(res));
    loadAll(false);
  }, [loadAll]);

  const handleTabPress = useCallback(
    (target: ActiveTab) => {
      if (activeTab === target) return;
      hapticFeedback.selection();
      setActiveTab(target);
      scrollRef.current?.scrollTo({
        x: target === 'ip' ? 0 : screenWidth,
        animated: true,
      });
    },
    [activeTab, screenWidth]
  );

  const handleScrollEnd = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const offsetX = e.nativeEvent.contentOffset.x;
      const pageIndex = Math.round(offsetX / screenWidth);
      const next: ActiveTab = pageIndex === 0 ? 'ip' : 'locations';
      if (activeTab !== next) {
        hapticFeedback.selection();
        setActiveTab(next);
      }
    },
    [activeTab, screenWidth]
  );

  const indicatorTranslateX = scrollX.interpolate({
    inputRange: [0, screenWidth],
    outputRange: [0, screenWidth / 2],
    extrapolate: 'clamp',
  });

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
    const onBackPress = () => {
      handleBack();
      return true;
    };
    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, [handleBack])
  );

  const stats = useMemo(
    () =>
      adminAttendanceControlService.calculateStats(
        ips,
        locations,
        detectedNetwork?.ip || ''
      ),
    [ips, locations, detectedNetwork]
  );

  const sortedIps = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const filtered = ips.filter(
      (i) =>
        !q ||
        i.label.toLowerCase().includes(q) ||
        i.ip.toLowerCase().includes(q)
    );
    return [...filtered].sort((a, b) => {
      const valA = String(a[sortKey] || '').toLowerCase();
      const valB = String(b[sortKey] || '').toLowerCase();
      if (valA < valB) return sortDir === 'asc' ? -1 : 1;
      if (valA > valB) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });
  }, [ips, searchTerm, sortKey, sortDir]);

  const sortedLocations = useMemo(() => {
    const q = locSearchTerm.trim().toLowerCase();
    const filtered = locations.filter(
      (l) =>
        !q ||
        l.name.toLowerCase().includes(q) ||
        (l.address || '').toLowerCase().includes(q)
    );
    return [...filtered].sort((a, b) => {
      const tA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const tB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return tB - tA;
    });
  }, [locations, locSearchTerm]);

  const handleToggleSort = (key: IpSortKey) => {
    hapticFeedback.selection();
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'label' ? 'asc' : 'desc');
    }
  };

  const handleCopyIp = async (ipStr: string) => {
    await copyTextToClipboard(ipStr);
    setCopiedIp(ipStr);
    setTimeout(() => setCopiedIp(null), 2000);
  };

  const handleIpFormSubmit = async (label: string, ip: string) => {
    if (!apiUrl || !token) return;
    if (ipFormMode === 'edit' && selectedIp?.id) {
      await adminAttendanceControlService.updateIp(
        apiUrl,
        token,
        selectedIp.id,
        label,
        ip
      );
    } else {
      await adminAttendanceControlService.addIp(apiUrl, token, label, ip);
    }
    await loadIps(true);
  };

  const handleConfirmDeleteIp = async () => {
    if (!apiUrl || !token || !ipToDelete) return;
    try {
      await adminAttendanceControlService.deleteIp(
        apiUrl,
        token,
        ipToDelete.id
      );
      setIps((prev) => prev.filter((i) => i.id !== ipToDelete.id));
    } catch (err: any) {
      Alert.alert('Delete Failed', err?.message || 'Could not remove IP.');
      throw err;
    }
  };

  const handleDeleteLocation = (loc: OfficeLocation) => {
    Alert.alert(
      'Remove Office Location?',
      `Are you sure you want to remove "${loc.name}" from geofence validation?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            if (!apiUrl || !token) return;
            try {
              await adminAttendanceControlService.deleteLocation(
                apiUrl,
                token,
                loc.id
              );
              setLocations((prev) => prev.filter((l) => l.id !== loc.id));
              hapticFeedback.success();
            } catch (err: any) {
              hapticFeedback.error();
              Alert.alert(
                'Delete Failed',
                err?.message || 'Failed to delete location.'
              );
            }
          },
        },
      ]
    );
  };

  const renderStatusCard = (opts: {
    icon: keyof typeof Feather.glyphMap;
    color: string;
    bg: string;
    title: string;
    subtitle: string;
    btnLabel?: string;
    btnIcon?: keyof typeof Feather.glyphMap;
    onPress?: () => void;
  }) => (
    <View
      style={[
        styles.emptyBox,
        {
          backgroundColor: isDark ? '#141414' : '#ffffff',
          borderColor: isDark ? '#262626' : '#e2e8f0',
        },
      ]}
    >
      <View style={[styles.emptyIconCircle, { backgroundColor: opts.bg }]}>
        <Feather name={opts.icon} size={24} color={opts.color} />
      </View>
      <Text
        style={[styles.emptyTitle, { color: isDark ? '#ffffff' : '#0f172a' }]}
      >
        {opts.title}
      </Text>
      <Text
        style={[
          styles.emptySubtitle,
          { color: isDark ? '#8c8c8c' : '#64748b' },
        ]}
      >
        {opts.subtitle}
      </Text>
      {opts.btnLabel && opts.onPress ? (
        <TouchableOpacity
          style={styles.emptyActionBtn}
          onPress={opts.onPress}
          activeOpacity={0.8}
        >
          {opts.btnIcon ? (
            <Feather
              name={opts.btnIcon}
              size={13}
              color="#ffffff"
              style={{ marginRight: 6 }}
            />
          ) : null}
          <Text style={styles.emptyActionBtnText}>{opts.btnLabel}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );

  const renderIpsEmpty = () => {
    if (loadingIps) {
      return (
        <View style={{ paddingHorizontal: 16 }}>
          <SkeletonLoader type="list" count={4} />
        </View>
      );
    }
    if (ipsError) {
      return renderStatusCard({
        icon: ipsError.includes('[403]') ? 'lock' : 'alert-triangle',
        color: '#ef4444',
        bg: 'rgba(239, 68, 68, 0.12)',
        title: ipsError.includes('[403]')
          ? 'Permission Required'
          : 'Failed to Load IPs',
        subtitle: ipsError,
        btnLabel: ipsError.includes('[403]') ? undefined : 'Retry',
        btnIcon: 'refresh-cw',
        onPress: () => loadIps(true),
      });
    }
    return renderStatusCard({
      icon: 'wifi',
      color: Brand.orange,
      bg: isDark ? 'rgba(249, 115, 22, 0.12)' : '#fff7ed',
      title: searchTerm ? 'No Matching IPs' : 'No Allowed IPs Configured',
      subtitle: searchTerm
        ? `No IP entries matched "${searchTerm}".`
        : 'Add your office Wi-Fi public IPv4 addresses to enforce network attendance rules.',
      btnLabel: searchTerm ? 'Clear Search' : 'Add Allowed IP',
      btnIcon: searchTerm ? 'rotate-ccw' : 'plus',
      onPress: () => {
        if (searchTerm) {
          setSearchTerm('');
        } else {
          setSelectedIp(null);
          setIpFormMode('create');
          setShowIpForm(true);
        }
      },
    });
  };

  const renderLocationsEmpty = () => {
    if (loadingLocations) {
      return (
        <View style={{ paddingHorizontal: 16 }}>
          <SkeletonLoader type="list" count={4} />
        </View>
      );
    }
    if (locationsError) {
      return renderStatusCard({
        icon: 'alert-triangle',
        color: '#ef4444',
        bg: 'rgba(239, 68, 68, 0.12)',
        title: 'Failed to Load Locations',
        subtitle: locationsError,
        btnLabel: 'Retry',
        btnIcon: 'refresh-cw',
        onPress: () => loadLocations(true),
      });
    }
    return renderStatusCard({
      icon: 'map-pin',
      color: Brand.orange,
      bg: isDark ? 'rgba(249, 115, 22, 0.12)' : '#fff7ed',
      title: locSearchTerm ? 'No Matching Zones' : 'No Office Locations Found',
      subtitle: locSearchTerm
        ? `No geofence zones matched "${locSearchTerm}".`
        : 'Create reusable GPS geofencing zones with configurable meter radii.',
      btnLabel: locSearchTerm ? 'Clear Search' : 'Add Office Location',
      btnIcon: locSearchTerm ? 'rotate-ccw' : 'plus',
      onPress: () => {
        if (locSearchTerm) {
          setLocSearchTerm('');
        } else {
          setShowLocationModal(true);
        }
      },
    });
  };

  const ipSortChips: { key: IpSortKey; label: string }[] = [
    { key: 'createdAt', label: 'Recent' },
    { key: 'label', label: 'Label A-Z' },
    { key: 'ip', label: 'IPv4' },
  ];

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor: isDark ? '#0a0a0a' : '#f8fafc' },
      ]}
      edges={['top', 'left', 'right']}
    >
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      {/* Top Navbar */}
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
          <Feather name="chevron-left" size={20} color={theme.text} />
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
            numberOfLines={1}
          >
            Attendance Controls
          </Text>
        </View>

        <TouchableOpacity
          style={[
            styles.navRightBtn,
            { backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9' },
          ]}
          onPress={() => {
            hapticFeedback.selection();
            loadAll(true);
          }}
        >
          <Feather
            name="refresh-cw"
            size={15}
            color={isDark ? '#d4d4d4' : '#475569'}
          />
        </TouchableOpacity>
      </View>

      {/* Dual Tabs: Allowed IPs | Geofence Locations */}
      <View
        style={[
          styles.textTabBarContainer,
          {
            backgroundColor: isDark ? '#0a0a0a' : '#ffffff',
            borderBottomColor: isDark ? '#262626' : '#e2e8f0',
          },
        ]}
      >
        <TouchableOpacity
          style={styles.textTabBtn}
          activeOpacity={0.75}
          onPress={() => handleTabPress('ip')}
        >
          <View style={styles.textTabContent}>
            <Feather
              name="wifi"
              size={13}
              color={
                activeTab === 'ip'
                  ? Brand.orange
                  : isDark
                  ? '#737373'
                  : '#94a3b8'
              }
              style={{ marginRight: 6 }}
            />
            <Text
              style={[
                styles.textTabLabel,
                {
                  color:
                    activeTab === 'ip'
                      ? isDark
                        ? '#ffffff'
                        : '#0f172a'
                      : isDark
                      ? '#737373'
                      : '#94a3b8',
                  fontWeight: activeTab === 'ip' ? '800' : '600',
                },
              ]}
            >
              Allowed IPs
            </Text>
            <View
              style={[
                styles.tabCountPill,
                {
                  backgroundColor:
                    activeTab === 'ip'
                      ? isDark
                        ? 'rgba(249, 115, 22, 0.18)'
                        : '#fff7ed'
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
                      activeTab === 'ip'
                        ? Brand.orange
                        : isDark
                        ? '#a3a3a3'
                        : '#64748b',
                  },
                ]}
              >
                {ips.length}
              </Text>
            </View>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.textTabBtn}
          activeOpacity={0.75}
          onPress={() => handleTabPress('locations')}
        >
          <View style={styles.textTabContent}>
            <Feather
              name="map-pin"
              size={13}
              color={
                activeTab === 'locations'
                  ? Brand.orange
                  : isDark
                  ? '#737373'
                  : '#94a3b8'
              }
              style={{ marginRight: 6 }}
            />
            <Text
              style={[
                styles.textTabLabel,
                {
                  color:
                    activeTab === 'locations'
                      ? isDark
                        ? '#ffffff'
                        : '#0f172a'
                      : isDark
                      ? '#737373'
                      : '#94a3b8',
                  fontWeight: activeTab === 'locations' ? '800' : '600',
                },
              ]}
            >
              Geofence
            </Text>
            <View
              style={[
                styles.tabCountPill,
                {
                  backgroundColor:
                    activeTab === 'locations'
                      ? isDark
                        ? 'rgba(249, 115, 22, 0.18)'
                        : '#fff7ed'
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
                      activeTab === 'locations'
                        ? Brand.orange
                        : isDark
                        ? '#a3a3a3'
                        : '#64748b',
                  },
                ]}
              >
                {locations.length}
              </Text>
            </View>
          </View>
        </TouchableOpacity>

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

      {/* Main Content */}
      <View style={styles.body}>
        <ScrollView
          ref={scrollRef}
          horizontal
          pagingEnabled
          scrollEnabled={outerScrollEnabled}
          nestedScrollEnabled
          bounces={false}
          showsHorizontalScrollIndicator={false}
          scrollEventThrottle={16}
          onScroll={Animated.event(
            [{ nativeEvent: { contentOffset: { x: scrollX } } }],
            { useNativeDriver: false }
          )}
          onMomentumScrollEnd={handleScrollEnd}
          onScrollEndDrag={handleScrollEnd}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ width: screenWidth * 2, flexGrow: 1 }}
        >
          {/* PAGE 1: ALLOWED IPS */}
          <View style={{ width: screenWidth, flex: 1 }}>
            <FlatList
              data={sortedIps}
              keyExtractor={(item) => item.id}
              nestedScrollEnabled
              renderItem={({ item }) => (
                <AdminIpCard
                  entry={item}
                  isCopied={copiedIp === item.ip}
                  onPress={() => {
                    setSelectedIp(item);
                    setShowViewIp(true);
                  }}
                  onCopy={() => handleCopyIp(item.ip)}
                  onEdit={() => {
                    setSelectedIp(item);
                    setIpFormMode('edit');
                    setShowIpForm(true);
                  }}
                  onDelete={() => {
                    setIpToDelete(item);
                    setShowDeleteIp(true);
                  }}
                />
              )}
              ListHeaderComponent={
                <>
                  <AdminAttendanceControlHeaderCard
                    mode="ip"
                    stats={stats}
                    detectedNetwork={detectedNetwork}
                    onQuickWhitelistCurrent={() => {
                      if (!detectedNetwork?.ip) return;
                      setSelectedIp({
                        label: detectedNetwork.city || 'Current Location',
                        ip: detectedNetwork.ip,
                      });
                      setIpFormMode('create');
                      setShowIpForm(true);
                    }}
                  />

                  <View style={styles.filterBlock}>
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
                        size={14}
                        color={isDark ? '#737373' : '#94a3b8'}
                        style={{ marginRight: 8 }}
                      />
                      <TextInput
                        style={[
                          styles.searchInput,
                          { color: isDark ? '#ffffff' : '#0f172a' },
                        ]}
                        placeholder="Search IP or location label..."
                        placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                        value={searchTerm}
                        onChangeText={setSearchTerm}
                        autoCapitalize="none"
                      />
                      {searchTerm ? (
                        <TouchableOpacity onPress={() => setSearchTerm('')}>
                          <Feather
                            name="x-circle"
                            size={14}
                            color={isDark ? '#737373' : '#94a3b8'}
                          />
                        </TouchableOpacity>
                      ) : null}
                    </View>

                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={styles.chipsScrollContent}
                      onTouchStart={() => setOuterScrollEnabled(false)}
                      onTouchEnd={() => setOuterScrollEnabled(true)}
                      onScrollBeginDrag={() => setOuterScrollEnabled(false)}
                      onScrollEndDrag={() => setOuterScrollEnabled(true)}
                    >
                      {ipSortChips.map((chip) => {
                        const selected = sortKey === chip.key;
                        return (
                          <TouchableOpacity
                            key={chip.key}
                            onPress={() => handleToggleSort(chip.key)}
                            style={[
                              styles.chip,
                              {
                                backgroundColor: selected
                                  ? Brand.orange
                                  : isDark
                                  ? '#141414'
                                  : '#ffffff',
                                borderColor: selected
                                  ? Brand.orange
                                  : isDark
                                  ? '#262626'
                                  : '#e2e8f0',
                              },
                            ]}
                          >
                            <Text
                              style={[
                                styles.chipText,
                                {
                                  color: selected
                                    ? '#ffffff'
                                    : isDark
                                    ? '#d4d4d4'
                                    : '#334155',
                                },
                              ]}
                            >
                              Sort: {chip.label}
                            </Text>
                            {selected ? (
                              <Feather
                                name={
                                  sortDir === 'asc' ? 'arrow-up' : 'arrow-down'
                                }
                                size={11}
                                color="#ffffff"
                              />
                            ) : null}
                          </TouchableOpacity>
                        );
                      })}
                    </ScrollView>
                  </View>
                </>
              }
              ListEmptyComponent={renderIpsEmpty}
              ListFooterComponent={<View style={{ height: 96 }} />}
              showsVerticalScrollIndicator={false}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={() => loadAll(true)}
                  colors={[Brand.orange]}
                  tintColor={Brand.orange}
                />
              }
            />
          </View>

          {/* PAGE 2: OFFICE GEOFENCE LOCATIONS */}
          <View style={{ width: screenWidth, flex: 1 }}>
            <FlatList
              data={sortedLocations}
              keyExtractor={(item) => item.id}
              nestedScrollEnabled
              renderItem={({ item }) => (
                <AdminLocationCard
                  location={item}
                  onDelete={() => handleDeleteLocation(item)}
                />
              )}
              ListHeaderComponent={
                <>
                  <AdminAttendanceControlHeaderCard
                    mode="locations"
                    stats={stats}
                    detectedNetwork={detectedNetwork}
                  />
                  <View style={styles.filterBlock}>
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
                        size={14}
                        color={isDark ? '#737373' : '#94a3b8'}
                        style={{ marginRight: 8 }}
                      />
                      <TextInput
                        style={[
                          styles.searchInput,
                          { color: isDark ? '#ffffff' : '#0f172a' },
                        ]}
                        placeholder="Search office zone name..."
                        placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                        value={locSearchTerm}
                        onChangeText={setLocSearchTerm}
                        autoCapitalize="none"
                      />
                      {locSearchTerm ? (
                        <TouchableOpacity onPress={() => setLocSearchTerm('')}>
                          <Feather
                            name="x-circle"
                            size={14}
                            color={isDark ? '#737373' : '#94a3b8'}
                          />
                        </TouchableOpacity>
                      ) : null}
                    </View>
                  </View>
                </>
              }
              ListEmptyComponent={renderLocationsEmpty}
              ListFooterComponent={<View style={{ height: 96 }} />}
              showsVerticalScrollIndicator={false}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={() => loadAll(true)}
                  colors={[Brand.orange]}
                  tintColor={Brand.orange}
                />
              }
            />
          </View>
        </ScrollView>

        {/* Bottom-Center Floating Action Button */}
        <View style={[styles.floatingActionContainer, { bottom: Math.max(insets.bottom + 14, 22) }]} pointerEvents="box-none">
          <TouchableOpacity
            style={styles.floatingActionBtn}
            activeOpacity={0.88}
            onPress={() => {
              hapticFeedback.selection();
              if (activeTab === 'ip') {
                setSelectedIp(null);
                setIpFormMode('create');
                setShowIpForm(true);
              } else {
                setShowLocationModal(true);
              }
            }}
          >
            <Feather name="plus" size={16} color="#ffffff" />
            <Text style={styles.floatingActionBtnText}>
              {activeTab === 'ip' ? 'Add New IP' : 'Add Office Zone'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Modals */}
      <AdminIpFormModal
        visible={showIpForm}
        mode={ipFormMode}
        initialData={selectedIp}
        existingIps={ips}
        currentSystemIp={detectedNetwork?.ip || ''}
        onClose={() => setShowIpForm(false)}
        onSubmit={handleIpFormSubmit}
      />

      <AdminIpDetailModal
        visible={showViewIp}
        ipEntry={(selectedIp as IpEntry) || null}
        onClose={() => setShowViewIp(false)}
        onEdit={() => {
          setIpFormMode('edit');
          setShowIpForm(true);
        }}
        onCopy={handleCopyIp}
      />

      <AdminDeleteIpModal
        visible={showDeleteIp}
        ipLabel={ipToDelete?.label || ''}
        onClose={() => setShowDeleteIp(false)}
        onConfirm={handleConfirmDeleteIp}
      />

      <AdminLocationModal
        visible={showLocationModal}
        apiUrl={apiUrl || ''}
        token={token}
        onClose={() => setShowLocationModal(false)}
        onSuccess={() => loadLocations(true)}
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
    marginHorizontal: 6,
  },
  navTitle: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  navRightBtn: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textTabBarContainer: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    position: 'relative',
  },
  textTabBtn: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textTabContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  textTabLabel: {
    fontSize: 13.5,
    letterSpacing: -0.1,
  },
  tabCountPill: {
    marginLeft: 6,
    paddingHorizontal: 7,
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
    borderRadius: 2,
  },
  body: {
    flex: 1,
    position: 'relative',
  },
  filterBlock: {
    marginTop: 4,
    marginBottom: 8,
    gap: 10,
  },
  searchBar: {
    marginHorizontal: 16,
    height: 42,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    paddingVertical: 0,
  },
  chipsScrollContent: {
    paddingHorizontal: 16,
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '700',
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

