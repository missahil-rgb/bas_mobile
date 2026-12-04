// Breadcrumb: bas_mobile/src/app/admin/workflows.tsx

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Alert,
  BackHandler,
  ScrollView,
  Dimensions,
  Animated,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import { Brand } from '../../constants/theme';
import { SkeletonLoader } from '../../components/common';
import { DateRangeCalendar } from '../../components/common/DateRangeCalendar';
import { hapticFeedback } from '../../utils/haptics';
import {
  AdminFmsInstanceRow,
  AdminFmsLimits,
  AdminFmsReferenceBundle,
  AdminFmsTemplate,
  FmsSortOrder,
  FmsViewMode,
  adminFmsService,
  formatFmsDateTime,
  getFmsCreatorName,
  parseFmsHeaderSchema,
  AdminFmsHeaderCard,
  AdminFmsFilterBar,
  AdminFmsWorkflowCard,
  AdminFmsDetailModal,
  AdminFmsStartModal,
} from '../../components/admin/fms';

const PAGE_SIZE = 20;

const EMPTY_REFERENCES: AdminFmsReferenceBundle = {
  employees: [],
  clients: [],
  departments: [],
  employeeMap: {},
  clientMap: {},
  departmentMap: {},
  fmsMap: {},
  creatorMap: {},
};

export default function AdminFmsWorkflowsScreen() {
  const router = useRouter();
  const { apiUrl, token, user, hasCapability } = useAuth();
  const { theme, isDark } = useTheme();

  // Screen width for animated wipe indicator & horizontal paging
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

  const canCap = useCallback(
    (cap: string) => {
      if (!user?.capabilities || user.capabilities.length === 0) return true;
      return hasCapability ? hasCapability(cap) : false;
    },
    [user, hasCapability]
  );

  const canEditTemplate = canCap('edit_fms_template');
  const canDeleteTemplate = canCap('delete_fms_template');
  const canStartFlow = canCap('start_fms_flow');
  const canCancelInstance = canCap('cancel_fms_flow');

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [templates, setTemplates] = useState<AdminFmsTemplate[]>([]);
  const [limits, setLimits] = useState<AdminFmsLimits>({
    maxLimit: null,
    activeCount: 0,
  });
  const [references, setReferences] =
    useState<AdminFmsReferenceBundle>(EMPTY_REFERENCES);

  // Horizontal Swipe Tab State & Animated Indicator
  const [viewMode, setViewMode] = useState<FmsViewMode>('ACTIVE');
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [scrollX] = useState(() => new Animated.Value(0));
  const [outerScrollEnabled, setOuterScrollEnabled] = useState(true);

  // Filters & Per-Tab Pagination
  const [searchTerm, setSearchTerm] = useState('');
  const [sortOrder, setSortOrder] = useState<FmsSortOrder>('desc');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [activeVisibleCount, setActiveVisibleCount] = useState(PAGE_SIZE);
  const [draftVisibleCount, setDraftVisibleCount] = useState(PAGE_SIZE);

  // Modals
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [detailTemplate, setDetailTemplate] =
    useState<AdminFmsTemplate | null>(null);
  const [detailRefreshNonce, setDetailRefreshNonce] = useState(0);
  const [startState, setStartState] = useState<{
    visible: boolean;
    template: AdminFmsTemplate | null;
    editingInstance: AdminFmsInstanceRow | null;
  }>({ visible: false, template: null, editingInstance: null });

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

  // Tab press & swipe handlers (exact match with AdminAssetScreen / AttendanceControls)
  const handleTabPress = useCallback(
    (targetMode: FmsViewMode) => {
      if (viewMode === targetMode) return;
      hapticFeedback.selection();
      setViewMode(targetMode);
      scrollRef.current?.scrollTo({
        x: targetMode === 'ACTIVE' ? 0 : screenWidth,
        animated: true,
      });
    },
    [viewMode, screenWidth]
  );

  const handleScrollEnd = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const offsetX = e.nativeEvent.contentOffset.x;
      const pageIndex = Math.round(offsetX / screenWidth);
      const nextMode: FmsViewMode = pageIndex === 0 ? 'ACTIVE' : 'DRAFT';
      if (viewMode !== nextMode) {
        hapticFeedback.selection();
        setViewMode(nextMode);
      }
    },
    [viewMode, screenWidth]
  );

  const indicatorTranslateX = scrollX.interpolate({
    inputRange: [0, screenWidth],
    outputRange: [0, screenWidth / 2],
    extrapolate: 'clamp',
  });

  const loadData = useCallback(
    async (opts?: { refresh?: boolean; silent?: boolean }) => {
      if (!apiUrl || !token) return;
      if (opts?.refresh) {
        setRefreshing(true);
      } else if (!opts?.silent) {
        setLoading(true);
      }
      setErrorMsg(null);

      try {
        const [tplList, limitsData] = await Promise.all([
          adminFmsService.getAllTemplates(apiUrl, token),
          adminFmsService.getLimits(apiUrl, token),
        ]);
        setTemplates(tplList);
        setLimits(limitsData);

        const refs = await adminFmsService.loadReferenceData(
          apiUrl,
          token,
          tplList
        );
        setReferences(refs);
      } catch (err: any) {
        console.warn('[AdminFmsWorkflows] Load error:', err);
        setErrorMsg(err?.message || 'Could not load workflow templates.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [apiUrl, token]
  );

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) loadData();
    });
    return () => {
      cancelled = true;
    };
  }, [loadData]);

  const summaryStats = useMemo(() => {
    let activeCount = 0;
    let draftCount = 0;
    let runningCasesCount = 0;
    let totalStepsCount = 0;

    templates.forEach((t) => {
      if (t.isActive) activeCount++;
      else draftCount++;
      runningCasesCount += t.taskCount ?? 0;
      totalStepsCount +=
        t.stepCount ?? (Array.isArray(t.steps) ? t.steps.length : 0);
    });

    return {
      activeCount,
      draftCount,
      runningCasesCount,
      totalStepsCount,
    };
  }, [templates]);

  // Shared Search + Date Range + Sort filter applied across Active and Draft tabs
  const baseFilteredTemplates = useMemo(() => {
    let result = [...templates];

    const q = searchTerm.trim().toLowerCase();
    if (q) {
      result = result.filter((t) => {
        const nameMatch = (t.name || '').toLowerCase().includes(q);
        const descMatch = (t.description || '').toLowerCase().includes(q);
        const groupMatch = (t.groupId || '').toLowerCase().includes(q);
        const creatorMatch = getFmsCreatorName(t, references.creatorMap)
          .toLowerCase()
          .includes(q);
        const dateMatch = t.createdAt
          ? formatFmsDateTime(t.createdAt).toLowerCase().includes(q)
          : false;

        const schema = parseFmsHeaderSchema(t.headerSchema);
        const schemaMatch = schema.some(
          (f) =>
            (f.label || '').toLowerCase().includes(q) ||
            (f.key || '').toLowerCase().includes(q) ||
            (f.type || '').toLowerCase().includes(q)
        );

        const stepLen =
          t.stepCount ?? (Array.isArray(t.steps) ? t.steps.length : 0);
        const stepMatch = `${stepLen} steps`.toLowerCase().includes(q);

        return (
          nameMatch ||
          descMatch ||
          groupMatch ||
          creatorMatch ||
          dateMatch ||
          schemaMatch ||
          stepMatch
        );
      });
    }

    if (fromDate.trim()) {
      const start = new Date(`${fromDate.trim()}T00:00:00`);
      if (!isNaN(start.getTime())) {
        result = result.filter(
          (t) => new Date(t.createdAt).getTime() >= start.getTime()
        );
      }
    }

    if (toDate.trim()) {
      const end = new Date(`${toDate.trim()}T23:59:59.999`);
      if (!isNaN(end.getTime())) {
        result = result.filter(
          (t) => new Date(t.createdAt).getTime() <= end.getTime()
        );
      }
    }

    result.sort((a, b) => {
      const timeA = new Date(a.createdAt || 0).getTime();
      const timeB = new Date(b.createdAt || 0).getTime();
      return sortOrder === 'asc' ? timeA - timeB : timeB - timeA;
    });

    return result;
  }, [
    templates,
    searchTerm,
    fromDate,
    toDate,
    sortOrder,
    references.creatorMap,
  ]);

  const activeTemplates = useMemo(
    () => baseFilteredTemplates.filter((t) => Boolean(t.isActive)),
    [baseFilteredTemplates]
  );
  const draftTemplates = useMemo(
    () => baseFilteredTemplates.filter((t) => !t.isActive),
    [baseFilteredTemplates]
  );

  const displayedActive = useMemo(
    () => activeTemplates.slice(0, activeVisibleCount),
    [activeTemplates, activeVisibleCount]
  );
  const displayedDraft = useMemo(
    () => draftTemplates.slice(0, draftVisibleCount),
    [draftTemplates, draftVisibleCount]
  );

  const resetPagination = useCallback(() => {
    setActiveVisibleCount(PAGE_SIZE);
    setDraftVisibleCount(PAGE_SIZE);
  }, []);

  const handleSearchChange = useCallback(
    (val: string) => {
      setSearchTerm(val);
      resetPagination();
    },
    [resetPagination]
  );

  const handleToggleSort = useCallback(() => {
    setSortOrder((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    resetPagination();
  }, [resetPagination]);

  const handleClearFilters = useCallback(() => {
    setSearchTerm('');
    setFromDate('');
    setToDate('');
    setSortOrder('desc');
    resetPagination();
  }, [resetPagination]);

  const confirmToggleStatus = (template: AdminFmsTemplate) => {
    if (!apiUrl || !token) return;
    const nextActive = !template.isActive;
    Alert.alert(
      nextActive ? 'Activate Workflow?' : 'Move to Draft?',
      nextActive
        ? `Activate "${template.name}" (v${template.version || 1}) so users can start new instances?`
        : `Pause "${template.name}" (v${template.version || 1}) and move it to Draft? Users will no longer start new instances of this version.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: nextActive ? 'Activate' : 'Move to Draft',
          onPress: async () => {
            try {
              await adminFmsService.toggleTemplateStatus(
                apiUrl,
                token,
                template.id,
                nextActive
              );
              hapticFeedback.success();
              await loadData({ silent: true });
            } catch (err: any) {
              Alert.alert(
                'Update Failed',
                err?.message || 'Unable to update workflow status.'
              );
            }
          },
        },
      ]
    );
  };

  const confirmPurgeTestData = (template: AdminFmsTemplate) => {
    if (!apiUrl || !token) return;
    Alert.alert(
      'Clear Draft Test Data',
      `Permanently delete all test entries for draft workflow "${template.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear Tests',
          style: 'destructive',
          onPress: async () => {
            try {
              const res = await adminFmsService.purgeTestData(
                apiUrl,
                token,
                template.id
              );
              hapticFeedback.success();
              Alert.alert(
                'Test Data Cleared',
                res.message ||
                  `Deleted ${res.deletedCount} test entry/entries.`
              );
              await loadData({ silent: true });
            } catch (err: any) {
              Alert.alert(
                'Purge Failed',
                err?.message || 'Unable to clear test data.'
              );
            }
          },
        },
      ]
    );
  };

  const confirmDeleteTemplate = (template: AdminFmsTemplate) => {
    if (!apiUrl || !token) return;
    Alert.alert(
      'Delete Workflow?',
      `Delete "${template.name}" (v${template.version || 1})? Existing instances remain intact.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await adminFmsService.deleteTemplate(
                apiUrl,
                token,
                template.id
              );
              hapticFeedback.success();
              setTemplates((prev) => prev.filter((t) => t.id !== template.id));
            } catch (err: any) {
              Alert.alert(
                'Delete Failed',
                err?.message || 'Unable to delete workflow template.'
              );
            }
          },
        },
      ]
    );
  };

  const isFiltered = Boolean(
    searchTerm.trim() || fromDate.trim() || toDate.trim()
  );

  const renderEmptyState = (mode: FmsViewMode) => {
    if (loading) {
      return <SkeletonLoader type="list" count={4} />;
    }

    if (errorMsg) {
      return (
        <View
          style={[
            styles.emptyBox,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#2e1a1a' : '#fecaca',
            },
          ]}
        >
          <Feather name="alert-triangle" size={28} color="#ef4444" />
          <Text
            style={[
              styles.emptyTitle,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
          >
            Failed to Load Workflows
          </Text>
          <Text
            style={[
              styles.emptySub,
              { color: isDark ? '#94a3b8' : '#64748b' },
            ]}
          >
            {errorMsg}
          </Text>
          <TouchableOpacity
            style={styles.retryBtn}
            onPress={() => loadData({ refresh: true })}
          >
            <Feather name="refresh-cw" size={13} color={Brand.orange} />
            <Text style={styles.retryText}>Try Again</Text>
          </TouchableOpacity>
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
        <Feather
          name="layout"
          size={30}
          color={isDark ? '#525252' : '#94a3b8'}
        />
        <Text
          style={[
            styles.emptyTitle,
            { color: isDark ? '#ffffff' : '#0f172a' },
          ]}
        >
          No {mode === 'ACTIVE' ? 'Active' : 'Draft'} Workflows
        </Text>
        <Text
          style={[
            styles.emptySub,
            { color: isDark ? '#94a3b8' : '#64748b' },
          ]}
        >
          {isFiltered
            ? 'Try adjusting your search or date filters.'
            : mode === 'ACTIVE'
              ? 'No active workflow templates are published right now.'
              : 'No draft or paused workflow templates found.'}
        </Text>
        {isFiltered ? (
          <TouchableOpacity
            style={styles.retryBtn}
            onPress={() => {
              hapticFeedback.selection();
              handleClearFilters();
            }}
          >
            <Feather name="rotate-ccw" size={13} color={Brand.orange} />
            <Text style={styles.retryText}>Clear Filters</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    );
  };

  const renderFooter = (
    shownLen: number,
    totalLen: number,
    onLoadMore: () => void
  ) => {
    if (shownLen < totalLen && !loading) {
      return (
        <View style={styles.footerMoreWrap}>
          <TouchableOpacity
            style={[
              styles.loadMoreBtn,
              {
                backgroundColor: isDark ? '#141414' : '#ffffff',
                borderColor: isDark ? '#262626' : '#e2e8f0',
              },
            ]}
            onPress={onLoadMore}
          >
            <Text
              style={[
                styles.loadMoreText,
                { color: isDark ? '#e5e5e5' : '#0f172a' },
              ]}
            >
              Load More ({shownLen} of {totalLen})
            </Text>
            <Feather name="chevron-down" size={14} color={Brand.orange} />
          </TouchableOpacity>
          <View style={{ height: 90 }} />
        </View>
      );
    }
    return <View style={{ height: 90 }} />;
  };

  const renderWorkflowList = (
    mode: FmsViewMode,
    dataRows: AdminFmsTemplate[],
    totalFilteredLen: number,
    onLoadMore: () => void
  ) => (
    <View style={{ width: screenWidth, flex: 1 }}>
      <FlatList
        data={loading ? [] : dataRows}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        onEndReached={onLoadMore}
        onEndReachedThreshold={0.35}
        ListHeaderComponent={
          <AdminFmsFilterBar
            searchTerm={searchTerm}
            onSearchChange={handleSearchChange}
            sortOrder={sortOrder}
            onToggleSort={handleToggleSort}
            fromDate={fromDate}
            toDate={toDate}
            onOpenDateCalendar={() => setCalendarOpen(true)}
            onClearAllFilters={handleClearFilters}
            onInteractionStart={() => setOuterScrollEnabled(false)}
            onInteractionEnd={() => setOuterScrollEnabled(true)}
          />
        }
        renderItem={({ item }) => (
          <AdminFmsWorkflowCard
            template={item}
            creatorMap={references.creatorMap}
            onPress={() => setDetailTemplate(item)}
            onStart={
              item.isActive && canStartFlow
                ? () =>
                    setStartState({
                      visible: true,
                      template: item,
                      editingInstance: null,
                    })
                : undefined
            }
            onToggleStatus={
              canEditTemplate ? () => confirmToggleStatus(item) : undefined
            }
            onPurgeTests={
              !item.isActive && canEditTemplate
                ? () => confirmPurgeTestData(item)
                : undefined
            }
            onDelete={
              canDeleteTemplate ? () => confirmDeleteTemplate(item) : undefined
            }
          />
        )}
        ListEmptyComponent={() => renderEmptyState(mode)}
        ListFooterComponent={() =>
          renderFooter(dataRows.length, totalFilteredLen, onLoadMore)
        }
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadData({ refresh: true })}
            tintColor={Brand.orange}
            colors={[Brand.orange]}
          />
        }
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor: isDark ? '#0a0a0a' : '#f8fafc' },
      ]}
      edges={['top', 'left', 'right']}
    >
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      {/* Screen Header Bar (Back + Title; clean right side without refresh button) */}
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
          >
            FMS Workflows
          </Text>
        </View>

        <View style={styles.navRightSpacer} />
      </View>

      {/* Summary Header Card above Active/Draft Text Tabs */}
      <AdminFmsHeaderCard
        activeCount={summaryStats.activeCount}
        draftCount={summaryStats.draftCount}
        runningCasesCount={summaryStats.runningCasesCount}
        totalStepsCount={summaryStats.totalStepsCount}
        limits={limits}
      />

      {/* Text Tabs Bar with Left-Right Animated Wipe Underline below Header */}
      <View
        style={[
          styles.textTabBarContainer,
          {
            backgroundColor: isDark ? '#0a0a0a' : '#ffffff',
            borderTopWidth: 1,
            borderTopColor: isDark ? '#262626' : '#e2e8f0',
            borderBottomColor: isDark ? '#262626' : '#e2e8f0',
          },
        ]}
      >
        {/* Tab 1: Active */}
        <TouchableOpacity
          style={styles.textTabBtn}
          activeOpacity={0.75}
          onPress={() => handleTabPress('ACTIVE')}
        >
          <View style={styles.textTabContent}>
            <Feather
              name="play-circle"
              size={13}
              color={
                viewMode === 'ACTIVE'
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
                    viewMode === 'ACTIVE'
                      ? isDark
                        ? '#ffffff'
                        : '#0f172a'
                      : isDark
                        ? '#737373'
                        : '#94a3b8',
                  fontWeight: viewMode === 'ACTIVE' ? '800' : '600',
                },
              ]}
            >
              Active
            </Text>
            <View
              style={[
                styles.tabCountPill,
                {
                  backgroundColor:
                    viewMode === 'ACTIVE'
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
                      viewMode === 'ACTIVE'
                        ? Brand.orange
                        : isDark
                          ? '#a3a3a3'
                          : '#64748b',
                  },
                ]}
              >
                {summaryStats.activeCount}
              </Text>
            </View>
          </View>
        </TouchableOpacity>

        {/* Tab 2: Draft */}
        <TouchableOpacity
          style={styles.textTabBtn}
          activeOpacity={0.75}
          onPress={() => handleTabPress('DRAFT')}
        >
          <View style={styles.textTabContent}>
            <Feather
              name="file-text"
              size={13}
              color={
                viewMode === 'DRAFT'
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
                    viewMode === 'DRAFT'
                      ? isDark
                        ? '#ffffff'
                        : '#0f172a'
                      : isDark
                        ? '#737373'
                        : '#94a3b8',
                  fontWeight: viewMode === 'DRAFT' ? '800' : '600',
                },
              ]}
            >
              Draft
            </Text>
            <View
              style={[
                styles.tabCountPill,
                {
                  backgroundColor:
                    viewMode === 'DRAFT'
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
                      viewMode === 'DRAFT'
                        ? Brand.orange
                        : isDark
                          ? '#a3a3a3'
                          : '#64748b',
                  },
                ]}
              >
                {summaryStats.draftCount}
              </Text>
            </View>
          </View>
        </TouchableOpacity>

        {/* Animated Sliding Wipe Indicator Bar */}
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

      {/* Horizontal Paging Body matching AdminAssetScreen / AttendanceControls */}
      <View style={styles.body}>
        <ScrollView
          ref={scrollRef}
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
          {renderWorkflowList(
            'ACTIVE',
            displayedActive,
            activeTemplates.length,
            () => {
              if (activeVisibleCount < activeTemplates.length) {
                setActiveVisibleCount((prev) => prev + PAGE_SIZE);
              }
            }
          )}
          {renderWorkflowList(
            'DRAFT',
            displayedDraft,
            draftTemplates.length,
            () => {
              if (draftVisibleCount < draftTemplates.length) {
                setDraftVisibleCount((prev) => prev + PAGE_SIZE);
              }
            }
          )}
        </ScrollView>
      </View>

      {/* Calendar Date Range Picker */}
      {calendarOpen ? (
        <DateRangeCalendar
          visible={calendarOpen}
          onClose={() => setCalendarOpen(false)}
          startDate={fromDate}
          endDate={toDate}
          title="Filter Workflows by Date"
          onApply={(range) => {
            setFromDate(range.startDate);
            setToDate(range.endDate);
            resetPagination();
          }}
        />
      ) : null}

      {/* Workflow Entries, Schema & Steps Inspector Modal */}
      {detailTemplate ? (
        <AdminFmsDetailModal
          key={detailTemplate.id}
          visible={Boolean(detailTemplate)}
          onClose={() => setDetailTemplate(null)}
          apiUrl={apiUrl}
          token={token}
          template={detailTemplate}
          refreshNonce={detailRefreshNonce}
          references={references}
          canStart={canStartFlow}
          canCancelInstance={canCancelInstance}
          onStartEntry={(tpl) => {
            setStartState({
              visible: true,
              template: tpl,
              editingInstance: null,
            });
          }}
          onEditEntry={(tpl, instance) => {
            setStartState({
              visible: true,
              template: tpl,
              editingInstance: instance,
            });
          }}
          onRefreshParent={() => loadData({ silent: true })}
        />
      ) : null}

      {/* Launch Workflow Instance / Edit Entry Fields Modal */}
      {startState.visible && startState.template ? (
        <AdminFmsStartModal
          key={`${startState.template.id}-${startState.editingInstance?.id || 'new'}`}
          visible={startState.visible}
          onClose={() =>
            setStartState({
              visible: false,
              template: null,
              editingInstance: null,
            })
          }
          apiUrl={apiUrl}
          token={token}
          template={startState.template}
          allTemplates={templates}
          references={references}
          editingInstance={startState.editingInstance}
          onSuccess={() => {
            loadData({ silent: true });
            setDetailRefreshNonce((n) => n + 1);
          }}
        />
      ) : null}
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
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderBottomWidth: 1,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    width: 72,
  },
  backBtnText: {
    fontSize: 13.5,
    fontWeight: '600',
    marginLeft: 2,
  },
  navTitleContainer: {
    flex: 1,
    alignItems: 'center',
  },
  navTitle: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  navRightSpacer: {
    width: 72,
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
    paddingBottom: 24,
  },
  emptyBox: {
    marginHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1,
    padding: 28,
    alignItems: 'center',
    marginTop: 6,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  emptySub: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
  },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 9,
    backgroundColor: 'rgba(249, 115, 22, 0.12)',
  },
  retryText: {
    fontSize: 12,
    fontWeight: '700',
    color: Brand.orange,
  },
  footerMoreWrap: {
    alignItems: 'center',
    marginTop: 4,
  },
  loadMoreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  loadMoreText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
