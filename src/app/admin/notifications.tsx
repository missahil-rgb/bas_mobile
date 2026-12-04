// Breadcrumb: bas_mobile/src/app/admin/notifications.tsx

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
import {
  NotificationEvent,
  NotificationRule,
  NotificationTemplate,
  RoleOption,
  EmployeeOption,
  ClientOption,
  adminNotificationControlService,
  AdminNotificationHeaderCard,
  AdminNotificationEventCard,
  AdminNotificationTemplateCard,
  AdminRuleConfigModal,
  AdminTemplateEditorModal,
  AdminManualBroadcastModal,
  AdminWhatsAppDeliveryLogsModal,
} from '../../components/admin/notifications';

type ActiveTab = 'controls' | 'templates';
type ChannelFilter = 'ALL' | 'IN_APP' | 'EMAIL' | 'WHATSAPP';

const HorizontalChipStrip: React.FC<{
  children: React.ReactNode;
  onInteractionStart: () => void;
  onInteractionEnd: () => void;
  contentContainerStyle?: any;
}> = ({
  children,
  onInteractionStart,
  onInteractionEnd,
  contentContainerStyle,
}) => (
  <View
    onStartShouldSetResponder={() => true}
    onMoveShouldSetResponder={() => true}
    onResponderTerminationRequest={() => false}
    onTouchStart={onInteractionStart}
    onTouchEnd={onInteractionEnd}
    onTouchCancel={onInteractionEnd}
  >
    <ScrollView
      horizontal
      nestedScrollEnabled={true}
      directionalLockEnabled={true}
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      onScrollBeginDrag={onInteractionStart}
      onScrollEndDrag={onInteractionEnd}
      onMomentumScrollEnd={onInteractionEnd}
      contentContainerStyle={contentContainerStyle}
    >
      {children}
    </ScrollView>
  </View>
);

export default function AdminNotificationsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { apiUrl, token, hasCapability } = useAuth();
  const { theme, isDark } = useTheme();

  const canCreateTemplate = hasCapability('create_notification_template');
  const canEditTemplate = hasCapability('edit_notification_template');
  const canDeleteTemplate = hasCapability('delete_notification_template');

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

  const [activeTab, setActiveTab] = useState<ActiveTab>('controls');
  const scrollRef = useRef<any>(null);
  const scrollX = useRef(new Animated.Value(0)).current;
  const [outerScrollEnabled, setOuterScrollEnabled] = useState(true);

  const [events, setEvents] = useState<NotificationEvent[]>([]);
  const [templates, setTemplates] = useState<NotificationTemplate[]>([]);
  const [roles, setRoles] = useState<RoleOption[]>([]);
  const [employees, setEmployees] = useState<EmployeeOption[]>([]);
  const [clients, setClients] = useState<ClientOption[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [syncingMeta, setSyncingMeta] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [channelFilter, setChannelFilter] = useState<ChannelFilter>('ALL');

  // Modals
  const [editingRule, setEditingRule] = useState<{
    rule: NotificationRule | null;
    eventCategory?: string;
  }>({ rule: null });
  const [showRuleModal, setShowRuleModal] = useState(false);

  const [editingTemplate, setEditingTemplate] =
    useState<NotificationTemplate | null>(null);
  const [showTemplateModal, setShowTemplateModal] = useState(false);

  const [showBroadcastModal, setShowBroadcastModal] = useState(false);
  const [showDeliveryLogsModal, setShowDeliveryLogsModal] = useState(false);

  const loadData = useCallback(
    async (isRefresh = false) => {
      if (!apiUrl || !token) return;
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);

      try {
        const [evList, tplList, roleList, empList, clientList] =
          await Promise.all([
            adminNotificationControlService.getEvents(apiUrl, token),
            adminNotificationControlService.getTemplates(apiUrl, token),
            adminNotificationControlService.getRoles(apiUrl, token),
            adminNotificationControlService.getEmployees(apiUrl, token),
            adminNotificationControlService.getClients(apiUrl, token),
          ]);
        setEvents(evList);
        setTemplates(tplList);
        setRoles(roleList);
        setEmployees(empList);
        setClients(clientList);
      } catch (err: any) {
        setError(
          err?.message || 'Failed to load notification configuration.'
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [apiUrl, token]
  );

  useEffect(() => {
    loadData(false);
  }, [loadData]);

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
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      handleBack();
      return true;
    });
    return () => sub.remove();
  }, [handleBack])
  );

  const handleTabPress = useCallback(
    (target: ActiveTab) => {
      if (activeTab === target) return;
      hapticFeedback.selection();
      setActiveTab(target);
      scrollRef.current?.scrollTo({
        x: target === 'controls' ? 0 : screenWidth,
        animated: true,
      });
    },
    [activeTab, screenWidth]
  );

  const handleScrollEnd = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const offsetX = e.nativeEvent.contentOffset.x;
      const pageIndex = Math.round(offsetX / screenWidth);
      const next: ActiveTab = pageIndex === 0 ? 'controls' : 'templates';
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

  const stats = useMemo(
    () => adminNotificationControlService.calculateStats(events, templates),
    [events, templates]
  );

  const categories = useMemo(() => {
    const set = new Set<string>();
    events.forEach((ev) => set.add(ev.category || 'General System'));
    return ['ALL', ...Array.from(set)];
  }, [events]);

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return events.filter((ev) => {
      const cat = ev.category || 'General System';
      if (selectedCategory !== 'ALL' && cat !== selectedCategory) return false;
      if (!q) return true;
      return (
        (ev.name || '').toLowerCase().includes(q) ||
        (ev.code || '').toLowerCase().includes(q) ||
        (ev.description || '').toLowerCase().includes(q) ||
        cat.toLowerCase().includes(q)
      );
    });
  }, [events, selectedCategory, searchQuery]);

  const filteredTemplates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return templates.filter((t) => {
      const ch =
        t.channel ||
        (Array.isArray(t.channels) && t.channels.length > 0
          ? t.channels[0]
          : 'IN_APP');
      if (channelFilter !== 'ALL' && ch !== channelFilter) return false;
      if (!q) return true;
      return (
        (t.name || '').toLowerCase().includes(q) ||
        (t.code || '').toLowerCase().includes(q) ||
        (t.subject || '').toLowerCase().includes(q) ||
        (t.body || '').toLowerCase().includes(q)
      );
    });
  }, [templates, channelFilter, searchQuery]);

  const handleToggleRule = async (ruleId: string, currentActive: boolean) => {
    if (!apiUrl || !token) return;
    const nextActive = !currentActive;
    // Optimistic update
    setEvents((prev) =>
      prev.map((ev) => ({
        ...ev,
        rules: ev.rules.map((r) =>
          r.id === ruleId ? { ...r, isActive: nextActive } : r
        ),
      }))
    );
    try {
      await adminNotificationControlService.toggleRule(
        apiUrl,
        token,
        ruleId,
        nextActive
      );
      hapticFeedback.success();
    } catch (err: any) {
      hapticFeedback.error();
      setEvents((prev) =>
        prev.map((ev) => ({
          ...ev,
          rules: ev.rules.map((r) =>
            r.id === ruleId ? { ...r, isActive: currentActive } : r
          ),
        }))
      );
      Alert.alert(
        'Update Failed',
        err?.message || 'Could not update rule status.'
      );
    }
  };

  const handleDeleteTemplate = (tpl: NotificationTemplate) => {
    Alert.alert(
      'Delete Template?',
      `Permanently remove "${tpl.name}"? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            if (!apiUrl || !token) return;
            try {
              await adminNotificationControlService.deleteTemplate(
                apiUrl,
                token,
                tpl.id
              );
              hapticFeedback.success();
              setTemplates((prev) => prev.filter((x) => x.id !== tpl.id));
            } catch (err: any) {
              hapticFeedback.error();
              Alert.alert(
                'Delete Failed',
                err?.message || 'Could not delete template.'
              );
            }
          },
        },
      ]
    );
  };

  const handleSyncMeta = async () => {
    if (!apiUrl || !token || syncingMeta) return;
    setSyncingMeta(true);
    try {
      const res = await adminNotificationControlService.syncMetaTemplates(
        apiUrl,
        token
      );
      hapticFeedback.success();
      Alert.alert(
        'Meta Sync Complete',
        res?.message || 'Meta WhatsApp templates synced successfully.'
      );
      await loadData(true);
      setChannelFilter('WHATSAPP');
      setActiveTab('templates');
      scrollRef.current?.scrollTo({ x: screenWidth, animated: true });
    } catch (err: any) {
      hapticFeedback.error();
      Alert.alert(
        'Sync Failed',
        err?.message || 'Failed to sync WhatsApp Meta templates.'
      );
    } finally {
      setSyncingMeta(false);
    }
  };

  const channelChips: { key: ChannelFilter; label: string }[] = [
    { key: 'ALL', label: 'All Templates' },
    { key: 'IN_APP', label: 'In-App' },
    { key: 'EMAIL', label: 'Email' },
    { key: 'WHATSAPP', label: 'WhatsApp' },
  ];

  const renderStatusCard = ({
    icon,
    color,
    bg,
    title,
    subtitle,
    btnLabel,
    btnIcon,
    onPress,
  }: {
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
      <View style={[styles.emptyIconCircle, { backgroundColor: bg }]}>
        <Feather name={icon} size={24} color={color} />
      </View>
      <Text
        style={[
          styles.emptyTitle,
          { color: isDark ? '#ffffff' : '#0f172a' },
        ]}
      >
        {title}
      </Text>
      <Text
        style={[
          styles.emptySubtitle,
          { color: isDark ? '#8c8c8c' : '#64748b' },
        ]}
      >
        {subtitle}
      </Text>
      {btnLabel && onPress ? (
        <TouchableOpacity
          style={styles.emptyActionBtn}
          onPress={() => {
            hapticFeedback.selection();
            onPress();
          }}
        >
          {btnIcon ? (
            <Feather
              name={btnIcon}
              size={14}
              color="#ffffff"
              style={{ marginRight: 6 }}
            />
          ) : null}
          <Text style={styles.emptyActionBtnText}>{btnLabel}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );

  const renderControlsEmpty = () => {
    if (loading) {
      return (
        <View style={{ paddingHorizontal: 16 }}>
          <SkeletonLoader type="list" count={4} />
        </View>
      );
    }
    if (error) {
      return renderStatusCard({
        icon: 'alert-triangle',
        color: '#ef4444',
        bg: 'rgba(239, 68, 68, 0.12)',
        title: 'Failed to Load Events',
        subtitle: error,
        btnLabel: 'Retry',
        btnIcon: 'refresh-cw',
        onPress: () => loadData(true),
      });
    }
    const isFiltered = Boolean(searchQuery.trim()) || selectedCategory !== 'ALL';
    return renderStatusCard({
      icon: 'bell',
      color: Brand.orange,
      bg: isDark ? 'rgba(249, 115, 22, 0.12)' : '#fff7ed',
      title: isFiltered ? 'No Events Matched' : 'No Notification Events',
      subtitle: isFiltered
        ? 'Adjust your search or category filter to view other notification triggers.'
        : 'System notification triggers will appear here once configured.',
      btnLabel: isFiltered ? 'Clear Filters' : undefined,
      btnIcon: 'rotate-ccw',
      onPress: isFiltered
        ? () => {
            setSearchQuery('');
            setSelectedCategory('ALL');
          }
        : undefined,
    });
  };

  const renderTemplatesEmpty = () => {
    if (loading) {
      return (
        <View style={{ paddingHorizontal: 16 }}>
          <SkeletonLoader type="list" count={4} />
        </View>
      );
    }
    if (error) {
      return renderStatusCard({
        icon: 'alert-triangle',
        color: '#ef4444',
        bg: 'rgba(239, 68, 68, 0.12)',
        title: 'Failed to Load Templates',
        subtitle: error,
        btnLabel: 'Retry',
        btnIcon: 'refresh-cw',
        onPress: () => loadData(true),
      });
    }
    const isFiltered = Boolean(searchQuery.trim()) || channelFilter !== 'ALL';
    return renderStatusCard({
      icon: 'file-text',
      color: Brand.orange,
      bg: isDark ? 'rgba(249, 115, 22, 0.12)' : '#fff7ed',
      title: isFiltered ? 'No Templates Matched' : 'No Templates Yet',
      subtitle: isFiltered
        ? 'Try clearing your channel filter or search query.'
        : 'Create reusable In-App, Email, and Meta WhatsApp notification templates.',
      btnLabel: isFiltered
        ? 'Clear Filters'
        : canCreateTemplate
        ? 'New Template'
        : undefined,
      btnIcon: isFiltered ? 'rotate-ccw' : 'plus',
      onPress: isFiltered
        ? () => {
            setSearchQuery('');
            setChannelFilter('ALL');
          }
        : canCreateTemplate
        ? () => {
            setEditingTemplate(null);
            setShowTemplateModal(true);
          }
        : undefined,
    });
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

      {/* Top Navbar matching AdminReferralsScreen */}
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
            Notification Control
          </Text>
        </View>

        <TouchableOpacity
          style={[
            styles.navRightBtn,
            { backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9' },
          ]}
          onPress={() => {
            hapticFeedback.selection();
            loadData(true);
          }}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Feather
            name="refresh-cw"
            size={16}
            color={isDark ? '#d4d4d4' : '#475569'}
          />
        </TouchableOpacity>
      </View>

      {/* Dual Tabs: Controls | Templates */}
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
          onPress={() => handleTabPress('controls')}
        >
          <View style={styles.textTabContent}>
            <Feather
              name="sliders"
              size={13}
              color={
                activeTab === 'controls'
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
                    activeTab === 'controls'
                      ? isDark
                        ? '#ffffff'
                        : '#0f172a'
                      : isDark
                      ? '#737373'
                      : '#94a3b8',
                  fontWeight: activeTab === 'controls' ? '800' : '600',
                },
              ]}
            >
              Controls
            </Text>
            <View
              style={[
                styles.tabCountPill,
                {
                  backgroundColor:
                    activeTab === 'controls'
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
                      activeTab === 'controls'
                        ? Brand.orange
                        : isDark
                        ? '#a3a3a3'
                        : '#64748b',
                  },
                ]}
              >
                {events.length}
              </Text>
            </View>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.textTabBtn}
          activeOpacity={0.75}
          onPress={() => handleTabPress('templates')}
        >
          <View style={styles.textTabContent}>
            <Feather
              name="file-text"
              size={13}
              color={
                activeTab === 'templates'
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
                    activeTab === 'templates'
                      ? isDark
                        ? '#ffffff'
                        : '#0f172a'
                      : isDark
                      ? '#737373'
                      : '#94a3b8',
                  fontWeight: activeTab === 'templates' ? '800' : '600',
                },
              ]}
            >
              Templates
            </Text>
            <View
              style={[
                styles.tabCountPill,
                {
                  backgroundColor:
                    activeTab === 'templates'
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
                      activeTab === 'templates'
                        ? Brand.orange
                        : isDark
                        ? '#a3a3a3'
                        : '#64748b',
                  },
                ]}
              >
                {templates.length}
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
          nestedScrollEnabled={true}
          scrollEnabled={outerScrollEnabled}
          showsHorizontalScrollIndicator={false}
          bounces={false}
          onScroll={Animated.event(
            [{ nativeEvent: { contentOffset: { x: scrollX } } }],
            { useNativeDriver: false }
          )}
          onScrollEndDrag={handleScrollEnd}
          onMomentumScrollEnd={handleScrollEnd}
          scrollEventThrottle={16}
          keyboardShouldPersistTaps="handled"
          style={{ flex: 1 }}
          contentContainerStyle={{ width: screenWidth * 2 }}
        >
          {/* PAGE 1: CONTROLS (EVENTS & RULES) */}
          <View style={{ width: screenWidth, flex: 1 }}>
            <FlatList
              nestedScrollEnabled={true}
              data={loading || error ? [] : filteredEvents}
              keyExtractor={(item, idx) => item.id || `ev-${idx}`}
              renderItem={({ item }) => (
                <AdminNotificationEventCard
                  event={item}
                  roles={roles}
                  onToggleRule={handleToggleRule}
                  onConfigureRule={(rule, cat) => {
                    setEditingRule({ rule, eventCategory: cat });
                    setShowRuleModal(true);
                  }}
                />
              )}
              ListHeaderComponent={
                <>
                  <AdminNotificationHeaderCard
                    stats={stats}
                    syncingMeta={syncingMeta}
                    onSyncMeta={handleSyncMeta}
                    onOpenBroadcast={() => setShowBroadcastModal(true)}
                    onOpenDeliveryLogs={() => setShowDeliveryLogsModal(true)}
                  />

                  <View style={styles.filterContainer}>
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
                        placeholder="Search trigger event, module, or rule..."
                        placeholderTextColor={
                          isDark ? '#666666' : '#94a3b8'
                        }
                        value={searchQuery}
                        onChangeText={setSearchQuery}
                        autoCapitalize="none"
                      />
                      {Boolean(searchQuery) && (
                        <TouchableOpacity onPress={() => setSearchQuery('')}>
                          <Feather
                            name="x-circle"
                            size={14}
                            color={isDark ? '#737373' : '#94a3b8'}
                          />
                        </TouchableOpacity>
                      )}
                    </View>

                    <HorizontalChipStrip
                      onInteractionStart={() => setOuterScrollEnabled(false)}
                      onInteractionEnd={() => setOuterScrollEnabled(true)}
                      contentContainerStyle={styles.chipsScroll}
                    >
                      {categories.map((cat) => {
                        const selected = selectedCategory === cat;
                        return (
                          <TouchableOpacity
                            key={cat}
                            style={[
                              styles.chip,
                              {
                                backgroundColor: selected
                                  ? Brand.orange
                                  : isDark
                                  ? '#1a1a1a'
                                  : '#ffffff',
                                borderColor: selected
                                  ? Brand.orange
                                  : isDark
                                  ? '#262626'
                                  : '#e2e8f0',
                              },
                            ]}
                            onPress={() => {
                              hapticFeedback.selection();
                              setSelectedCategory(cat);
                            }}
                          >
                            <Text
                              style={[
                                styles.chipLabel,
                                {
                                  color: selected
                                    ? '#ffffff'
                                    : isDark
                                    ? '#a3a3a3'
                                    : '#64748b',
                                  fontWeight: selected ? '700' : '600',
                                },
                              ]}
                            >
                              {cat === 'ALL' ? 'All Modules' : cat}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </HorizontalChipStrip>
                  </View>
                </>
              }
              ListEmptyComponent={renderControlsEmpty}
              ListFooterComponent={<View style={{ height: 96 }} />}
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
          </View>

          {/* PAGE 2: TEMPLATES */}
          <View style={{ width: screenWidth, flex: 1 }}>
            <FlatList
              nestedScrollEnabled={true}
              data={loading || error ? [] : filteredTemplates}
              keyExtractor={(item, idx) => item.id || `tpl-${idx}`}
              renderItem={({ item }) => (
                <AdminNotificationTemplateCard
                  template={item}
                  roles={roles}
                  canEdit={canEditTemplate}
                  canDelete={canDeleteTemplate}
                  onEdit={() => {
                    setEditingTemplate(item);
                    setShowTemplateModal(true);
                  }}
                  onDelete={() => handleDeleteTemplate(item)}
                />
              )}
              ListHeaderComponent={
                <>
                  <AdminNotificationHeaderCard
                    stats={stats}
                    syncingMeta={syncingMeta}
                    onSyncMeta={handleSyncMeta}
                    onOpenBroadcast={() => setShowBroadcastModal(true)}
                    onOpenDeliveryLogs={() => setShowDeliveryLogsModal(true)}
                  />

                  <View style={styles.filterContainer}>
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
                        placeholder="Search template name, code, or subject..."
                        placeholderTextColor={
                          isDark ? '#666666' : '#94a3b8'
                        }
                        value={searchQuery}
                        onChangeText={setSearchQuery}
                        autoCapitalize="none"
                      />
                      {Boolean(searchQuery) && (
                        <TouchableOpacity onPress={() => setSearchQuery('')}>
                          <Feather
                            name="x-circle"
                            size={14}
                            color={isDark ? '#737373' : '#94a3b8'}
                          />
                        </TouchableOpacity>
                      )}
                    </View>

                    <HorizontalChipStrip
                      onInteractionStart={() => setOuterScrollEnabled(false)}
                      onInteractionEnd={() => setOuterScrollEnabled(true)}
                      contentContainerStyle={styles.chipsScroll}
                    >
                      {channelChips.map((chip) => {
                        const selected = channelFilter === chip.key;
                        return (
                          <TouchableOpacity
                            key={chip.key}
                            style={[
                              styles.chip,
                              {
                                backgroundColor: selected
                                  ? Brand.orange
                                  : isDark
                                  ? '#1a1a1a'
                                  : '#ffffff',
                                borderColor: selected
                                  ? Brand.orange
                                  : isDark
                                  ? '#262626'
                                  : '#e2e8f0',
                              },
                            ]}
                            onPress={() => {
                              hapticFeedback.selection();
                              setChannelFilter(chip.key);
                            }}
                          >
                            <Text
                              style={[
                                styles.chipLabel,
                                {
                                  color: selected
                                    ? '#ffffff'
                                    : isDark
                                    ? '#a3a3a3'
                                    : '#64748b',
                                  fontWeight: selected ? '700' : '600',
                                },
                              ]}
                            >
                              {chip.label}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </HorizontalChipStrip>
                  </View>
                </>
              }
              ListEmptyComponent={renderTemplatesEmpty}
              ListFooterComponent={<View style={{ height: 96 }} />}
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
          </View>
        </ScrollView>

        {/* Bottom-Center Floating Action Button */}
        {(activeTab === 'controls' || canCreateTemplate) && (
          <View style={[styles.floatingActionContainer, { bottom: Math.max(insets.bottom + 14, 22) }]} pointerEvents="box-none">
            <TouchableOpacity
              style={styles.floatingActionBtn}
              activeOpacity={0.88}
              onPress={() => {
                hapticFeedback.selection();
                if (activeTab === 'templates') {
                  setEditingTemplate(null);
                  setShowTemplateModal(true);
                } else {
                  setShowBroadcastModal(true);
                }
              }}
            >
              <Feather
                name={activeTab === 'templates' ? 'plus' : 'send'}
                size={15}
                color="#ffffff"
              />
              <Text style={styles.floatingActionBtnText}>
                {activeTab === 'templates' ? 'New Template' : 'New Broadcast'}
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Modals */}
      <AdminRuleConfigModal
        visible={showRuleModal}
        rule={editingRule.rule}
        eventCategory={editingRule.eventCategory}
        roles={roles}
        templates={templates}
        employees={employees}
        clients={clients}
        apiUrl={apiUrl}
        token={token}
        onClose={() => setShowRuleModal(false)}
        onSuccess={() => loadData(true)}
      />

      <AdminTemplateEditorModal
        visible={showTemplateModal}
        template={editingTemplate}
        roles={roles}
        apiUrl={apiUrl}
        token={token}
        onClose={() => setShowTemplateModal(false)}
        onSuccess={() => loadData(true)}
      />

      <AdminManualBroadcastModal
        visible={showBroadcastModal}
        employees={employees}
        clients={clients}
        templates={templates}
        apiUrl={apiUrl}
        token={token}
        onClose={() => setShowBroadcastModal(false)}
      />

      <AdminWhatsAppDeliveryLogsModal
        visible={showDeliveryLogsModal}
        apiUrl={apiUrl}
        token={token}
        onClose={() => setShowDeliveryLogsModal(false)}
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
  filterContainer: {
    marginHorizontal: 16,
    marginBottom: 10,
    gap: 10,
  },
  searchBar: {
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
    paddingVertical: 0,
  },
  chipsScroll: {
    flexDirection: 'row',
    gap: 8,
    paddingBottom: 4,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
    borderWidth: 1,
  },
  chipLabel: {
    fontSize: 12,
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

