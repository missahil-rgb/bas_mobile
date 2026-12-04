// Breadcrumb: bas_mobile/src/app/admin/video.tsx

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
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
  Linking,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import { Brand } from '../../constants/theme';
import { SkeletonLoader } from '../../components/common';
import { connectSocket } from '../../utils/socketClient';
import { hapticFeedback } from '../../utils/haptics';
import { decodeJwt } from '../../utils/jwt';
import {
  VideoMeetingRecord,
  VideoMeetingScope,
  VideoMeetingSortKey,
  VideoMeetingStatusFilter,
  VideoParticipantOption,
  StorageMetrics,
  adminVideoService,
  calculateVideoStats,
  formatMeetingDateTime,
  getMeetingHostName,
  isMeetingPast,
  isMeetingToday,
  AdminVideoHeaderCard,
  AdminVideoFilterBar,
  AdminVideoFiltersModal,
  VideoSourceFilter,
  AdminVideoCard,
  AdminVideoFormModal,
  AdminVideoDetailModal,
} from '../../components/admin/video';

const PAGE_SIZE = 20;

const SORT_CYCLE: {
  key: VideoMeetingSortKey;
  dir: 'asc' | 'desc';
  label: string;
}[] = [
    { key: 'createdAt', dir: 'desc', label: 'Newest' },
    { key: 'createdAt', dir: 'asc', label: 'Oldest' },
    { key: 'scheduledAt', dir: 'asc', label: 'Upcoming' },
    { key: 'scheduledAt', dir: 'desc', label: 'Latest Sched.' },
    { key: 'title', dir: 'asc', label: 'Title (A-Z)' },
  ];

export default function AdminVideoMeetingsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { apiUrl, token, user, hasCapability, isAdministrator } = useAuth();
  const { theme, isDark } = useTheme();

  const hasPermissionMap = useMemo(() => {
    const hasDirectCaps =
      Array.isArray(user?.capabilities) && user.capabilities.length > 0;
    const portalObj = (user as any)?.portals || (user as any)?.rawPortals;
    const hasPortalCaps = Boolean(
      portalObj && typeof portalObj === 'object' && Object.keys(portalObj).length > 0
    );
    return hasDirectCaps || hasPortalCaps;
  }, [user]);

  const hasCap = useCallback(
    (cap: string) => {
      if (!hasPermissionMap) return Boolean(isAdministrator);
      return hasCapability ? hasCapability(cap) : false;
    },
    [hasPermissionMap, isAdministrator, hasCapability]
  );

  const canListAll =
    hasCap('list_all_meetings') ||
    (Boolean(isAdministrator) && !hasCap('list_own_meetings'));
  const canStartInstant = hasCap('start_meeting');
  const canSchedule = hasCap('schedule_meeting');
  const canEdit = hasCap('edit_meeting');
  const canDelete = hasCap('edit_meeting') || hasCap('update_meeting_status');
  const canSyncZoom = hasCap('sync_zoom_portal') || hasCap('sync_zoom_account');

  const currentUserId = useMemo(() => {
    if (token) {
      const decoded = decodeJwt(token);
      if (decoded?.userId) return String(decoded.userId);
    }
    if (user?.userId) return String(user.userId);
    if (user?.id) return String(user.id);
    return '';
  }, [token, user?.userId, user?.id]);

  // Data States
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [startingInstant, setStartingInstant] = useState(false);
  const [syncingZoom, setSyncingZoom] = useState(false);
  const [meetings, setMeetings] = useState<VideoMeetingRecord[]>([]);
  const [employees, setEmployees] = useState<VideoParticipantOption[]>([]);
  const [clients, setClients] = useState<VideoParticipantOption[]>([]);
  const [storageMetrics, setStorageMetrics] = useState<StorageMetrics | null>(null);
  const [storageLoading, setStorageLoading] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  // Filter & Sort States
  const userToggledScopeRef = useRef(false);
  const [viewScope, setViewScope] = useState<VideoMeetingScope>(
    canListAll ? 'all' : 'mine'
  );
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] =
    useState<VideoMeetingStatusFilter>('ALL');

  const handleChangeScope = useCallback((nextScope: VideoMeetingScope) => {
    userToggledScopeRef.current = true;
    setViewScope(nextScope);
  }, []);

  useEffect(() => {
    if (!userToggledScopeRef.current) {
      setViewScope(canListAll ? 'all' : 'mine');
    } else if (!canListAll) {
      setViewScope('mine');
    }
  }, [canListAll]);
  const [sourceFilter, setSourceFilter] = useState<VideoSourceFilter>('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [sortIndex, setSortIndex] = useState(0);
  const [isChipsScrolling, setIsChipsScrolling] = useState(false);

  // Modal States
  const [selectedMeeting, setSelectedMeeting] =
    useState<VideoMeetingRecord | null>(null);
  const [editingMeeting, setEditingMeeting] =
    useState<VideoMeetingRecord | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showFormModal, setShowFormModal] = useState(false);
  const [showFiltersModal, setShowFiltersModal] = useState(false);

  const currentSort = SORT_CYCLE[sortIndex] || SORT_CYCLE[0];

  const handleBack = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/admin/settings' as any);
    }
  }, [router]);

  useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        if (showFiltersModal) {
          setShowFiltersModal(false);
          return true;
        }
        if (showDetailModal) {
          setShowDetailModal(false);
          setSelectedMeeting(null);
          return true;
        }
        if (showFormModal) {
          setShowFormModal(false);
          setEditingMeeting(null);
          return true;
        }
        handleBack();
        return true;
      };
      const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
      return () => sub.remove();
    }, [showFiltersModal, showDetailModal, showFormModal, handleBack])
  );

  const loadStorage = useCallback(async () => {
    if (!apiUrl || !token || !canListAll) return;
    setStorageLoading(true);
    try {
      const m = await adminVideoService.getStorageMetrics(apiUrl, token);
      setStorageMetrics(m);
    } catch {
    } finally {
      setStorageLoading(false);
    }
  }, [apiUrl, token, canListAll]);

  const loadData = useCallback(
    async (opts?: { refresh?: boolean; silent?: boolean }) => {
      if (!apiUrl || !token) return;
      if (opts?.refresh) setRefreshing(true);
      else if (!opts?.silent) setLoading(true);

      try {
        const [meetingsList, options] = await Promise.all([
          adminVideoService.getMeetings(apiUrl, token, {
            scope: viewScope,
          }),
          adminVideoService
            .getParticipantOptions(apiUrl, token)
            .catch(() => ({ employees: [], clients: [] })),
        ]);
        setMeetings(meetingsList || []);
        if (options.employees.length > 0) setEmployees(options.employees);
        if (options.clients.length > 0) setClients(options.clients);
      } catch (err: any) {
        if (!opts?.silent) {
          Alert.alert(
            'Error',
            err?.message || 'Unable to load video meetings.'
          );
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [apiUrl, token, viewScope]
  );

  const participantNameMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const p of [...employees, ...clients]) {
      if (p.notifyId && p.name) map[String(p.notifyId)] = p.name;
      if (p.id && p.name) map[String(p.id)] = p.name;
    }
    return map;
  }, [employees, clients]);

  useEffect(() => {
    loadData();
    loadStorage();
  }, [loadData, loadStorage]);

  useFocusEffect(
    useCallback(() => {
      loadData({ silent: true });
      loadStorage();
    }, [loadData, loadStorage])
  );

  useEffect(() => {
    if (!token || !apiUrl) return;
    const socket = connectSocket(token, apiUrl);
    const onRealtime = () => {
      loadData({ silent: true });
    };
    socket.on('new_notification', onRealtime);
    return () => {
      socket.off('new_notification', onRealtime);
    };
  }, [token, apiUrl, loadData]);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [viewScope, searchTerm, statusFilter, sourceFilter, startDate, endDate, sortIndex]);

  // Scope filtered meetings (All vs Mine)
  const scopedMeetings = useMemo(() => {
    if (viewScope === 'all' || !currentUserId) return meetings;
    return meetings.filter((m) => {
      if (String(m.createdBy || '') === currentUserId) return true;
      if (String(m.participantId || '') === currentUserId) return true;
      if (String(m.host?.id || '') === currentUserId) return true;
      return (m.participants || []).some(
        (p) => String(p.userId || p.id || '') === currentUserId
      );
    });
  }, [meetings, viewScope, currentUserId]);

  // Active (non-cancelled) meetings for stats matching web default + separate cancelled count
  const activeMeetings = useMemo(
    () =>
      scopedMeetings.filter(
        (m) => (m.status || '').toUpperCase() !== 'CANCELLED'
      ),
    [scopedMeetings]
  );

  const cancelledCount = useMemo(
    () =>
      scopedMeetings.filter(
        (m) => (m.status || '').toUpperCase() === 'CANCELLED'
      ).length,
    [scopedMeetings]
  );

  const stats = useMemo(
    () => calculateVideoStats(activeMeetings),
    [activeMeetings]
  );

  const activeAdvancedCount = useMemo(() => {
    let c = 0;
    if (sourceFilter !== 'ALL') c += 1;
    if (startDate || endDate) c += 1;
    return c;
  }, [sourceFilter, startDate, endDate]);

  const isFiltered = useMemo(
    () =>
      Boolean(searchTerm.trim()) ||
      statusFilter !== 'ALL' ||
      activeAdvancedCount > 0,
    [searchTerm, statusFilter, activeAdvancedCount]
  );

  const processedMeetings = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();

    const baseList =
      statusFilter === 'CANCELLED'
        ? scopedMeetings.filter(
          (m) => (m.status || '').toUpperCase() === 'CANCELLED'
        )
        : activeMeetings;

    const filtered = baseList.filter((m) => {
      if (statusFilter === 'TODAY' && !isMeetingToday(m.scheduledAt)) {
        return false;
      }
      if (statusFilter === 'UPCOMING') {
        const s = (m.status || '').toUpperCase();
        if (s === 'DONE' || s === 'COMPLETED' || (isMeetingPast(m) && s !== 'LIVE')) {
          return false;
        }
      }
      if (statusFilter === 'COMPLETED') {
        const s = (m.status || '').toUpperCase();
        if (s !== 'DONE' && s !== 'COMPLETED' && (s === 'LIVE' || !isMeetingPast(m))) {
          return false;
        }
      }

      if (sourceFilter !== 'ALL' && (m.source || 'APP') !== sourceFilter) {
        return false;
      }

      if (startDate || endDate) {
        const refDate = m.scheduledAt || m.createdAt;
        if (!refDate) return false;
        const ts = new Date(refDate).getTime();
        if (isNaN(ts)) return false;

        if (startDate) {
          const [sy, sm, sd] = startDate.split('-').map(Number);
          const sTs = new Date(sy, sm - 1, sd, 0, 0, 0, 0).getTime();
          if (ts < sTs) return false;
        }
        if (endDate) {
          const [ey, em, ed] = endDate.split('-').map(Number);
          const eTs = new Date(ey, em - 1, ed, 23, 59, 59, 999).getTime();
          if (ts > eTs) return false;
        }
      }

      if (q) {
        const title = (m.title || '').toLowerCase();
        const zoomId = (m.zoomMeetingId || '').toLowerCase();
        const host = getMeetingHostName(m).toLowerCase();
        const guests = [
          ...(m.participants || []).map((p) => {
            const pid = String(p.userId || p.id || '');
            return (participantNameMap[pid] || p.name || '').toLowerCase();
          }),
          m.participantId
            ? (participantNameMap[String(m.participantId)] || '').toLowerCase()
            : '',
        ].join(' ');
        const tz = (m.timezone || '').toLowerCase();
        const schedText = m.scheduledAt
          ? formatMeetingDateTime(m.scheduledAt, m.timezone).toLowerCase()
          : 'instant';

        if (
          !title.includes(q) &&
          !zoomId.includes(q) &&
          !host.includes(q) &&
          !guests.includes(q) &&
          !tz.includes(q) &&
          !schedText.includes(q)
        ) {
          return false;
        }
      }

      return true;
    });

    filtered.sort((a, b) => {
      let cmp = 0;
      if (currentSort.key === 'title') {
        cmp = (a.title || '').localeCompare(b.title || '');
      } else if (currentSort.key === 'scheduledAt') {
        const ta = new Date(a.scheduledAt || a.createdAt || 0).getTime();
        const tb = new Date(b.scheduledAt || b.createdAt || 0).getTime();
        cmp = ta - tb;
      } else {
        const ta = new Date(a.createdAt || a.scheduledAt || 0).getTime();
        const tb = new Date(b.createdAt || b.scheduledAt || 0).getTime();
        cmp = ta - tb;
      }
      return currentSort.dir === 'asc' ? cmp : -cmp;
    });

    return filtered;
  }, [
    scopedMeetings,
    activeMeetings,
    statusFilter,
    sourceFilter,
    startDate,
    endDate,
    searchTerm,
    currentSort,
    participantNameMap,
  ]);

  const pagedMeetings = useMemo(
    () => processedMeetings.slice(0, visibleCount),
    [processedMeetings, visibleCount]
  );

  const handleLoadMore = () => {
    if (visibleCount < processedMeetings.length) {
      setVisibleCount((prev) =>
        Math.min(prev + PAGE_SIZE, processedMeetings.length)
      );
    }
  };

  const handleCycleSort = () => {
    hapticFeedback.selection();
    setSortIndex((prev) => (prev + 1) % SORT_CYCLE.length);
  };

  const handleResetFilters = () => {
    setSearchTerm('');
    setStatusFilter('ALL');
    setSourceFilter('ALL');
    setStartDate('');
    setEndDate('');
  };

  const handleStartInstantCall = async () => {
    if (!apiUrl || !token || startingInstant) return;
    setStartingInstant(true);
    try {
      const created = await adminVideoService.startInstantMeeting(apiUrl, token);
      hapticFeedback.success();
      setMeetings((prev) => [
        created,
        ...prev.filter((m) => m.id !== created.id),
      ]);

      const targetUrl = created.startUrl || created.joinUrl;
      if (targetUrl) {
        Linking.openURL(targetUrl).catch(() => {
          Alert.alert(
            'Meeting Ready',
            'Instant Zoom room created. Tap Join on the card to launch.'
          );
        });
      }
    } catch (err: any) {
      hapticFeedback.error();
      Alert.alert(
        'Instant Call Failed',
        err?.message || 'Unable to start instant Zoom call.'
      );
    } finally {
      setStartingInstant(false);
    }
  };

  const handleSyncZoom = async () => {
    if (!apiUrl || !token || syncingZoom) return;
    setSyncingZoom(true);
    try {
      await adminVideoService.syncZoomPortal(apiUrl, token);
      await Promise.all([loadData({ silent: true }), loadStorage()]);
      hapticFeedback.success();
      Alert.alert(
        'Sync Complete',
        'Zoom account meetings and cloud records have been synchronized.'
      );
    } catch (err: any) {
      hapticFeedback.error();
      Alert.alert(
        'Sync Failed',
        err?.message || 'Failed to sync with Zoom portal.'
      );
    } finally {
      setSyncingZoom(false);
    }
  };

  const handleDeleteMeeting = (meeting: VideoMeetingRecord) => {
    if (!apiUrl || !token) return;
    hapticFeedback.selection();
    Alert.alert(
      'Delete / Cancel Meeting',
      meeting.source === 'ZOOM_SYNC'
        ? `Permanently delete "${meeting.title || 'this meeting'}" from Zoom Portal?`
        : `Cancel and delete "${meeting.title || 'this meeting'}" across BAS and Zoom?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await adminVideoService.deleteMeetingFully(
                apiUrl,
                token,
                meeting.id
              );
              hapticFeedback.success();
              loadData({ silent: true });
            } catch (err: any) {
              hapticFeedback.error();
              Alert.alert(
                'Delete Failed',
                err?.message || 'Unable to delete meeting.'
              );
            }
          },
        },
      ]
    );
  };

  const handleSavedMeeting = (saved: VideoMeetingRecord, isEdit: boolean) => {
    setMeetings((prev) => {
      if (isEdit) {
        return prev.map((m) => (m.id === saved.id ? saved : m));
      }
      return [saved, ...prev.filter((m) => m.id !== saved.id)];
    });
    if (selectedMeeting && selectedMeeting.id === saved.id) {
      setSelectedMeeting(saved);
    }
  };

  const handleUpdatedMeeting = (updated: VideoMeetingRecord) => {
    setMeetings((prev) =>
      prev.map((m) => (m.id === updated.id ? updated : m))
    );
    if (selectedMeeting && selectedMeeting.id === updated.id) {
      setSelectedMeeting(updated);
    }
  };

  const renderEmpty = () => {
    if (loading) {
      return (
        <View style={styles.skeletonWrap}>
          <SkeletonLoader type="list" count={4} />
        </View>
      );
    }

    return (
      <View style={styles.emptyWrap}>
        <View
          style={[
            styles.emptyIconCircle,
            { backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9' },
          ]}
        >
          <Feather
            name="video"
            size={30}
            color={isDark ? '#737373' : '#94a3b8'}
          />
        </View>
        <Text
          style={[
            styles.emptyTitle,
            { color: isDark ? '#ffffff' : '#0f172a' },
          ]}
        >
          No Video Meetings Found
        </Text>
        <Text
          style={[
            styles.emptySubtitle,
            { color: isDark ? '#a3a3a3' : '#64748b' },
          ]}
        >
          {isFiltered
            ? 'No meetings match your current search or filter criteria.'
            : 'Tap "New Meeting" below to schedule a Zoom video call or start an instant huddle.'}
        </Text>

        {isFiltered ? (
          <TouchableOpacity
            style={[
              styles.emptyActionBtn,
              { backgroundColor: isDark ? '#1a1a1a' : '#fff7ed' },
            ]}
            onPress={() => {
              hapticFeedback.selection();
              handleResetFilters();
            }}
          >
            <Feather
              name="rotate-ccw"
              size={13}
              color={Brand.orange}
              style={{ marginRight: 6 }}
            />
            <Text style={styles.emptyResetText}>Reset Filters</Text>
          </TouchableOpacity>
        ) : canSchedule ? (
          <TouchableOpacity
            style={[
              styles.emptyPrimaryBtn,
              { backgroundColor: Brand.orange },
            ]}
            onPress={() => {
              hapticFeedback.selection();
              setEditingMeeting(null);
              setShowFormModal(true);
            }}
          >
            <Feather
              name="plus"
              size={14}
              color="#ffffff"
              style={{ marginRight: 6 }}
            />
            <Text style={styles.emptyPrimaryBtnText}>Schedule Meeting</Text>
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

      {/* Clean Top Navbar matching all Management screens (No top-right button) */}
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
            Video Meetings
          </Text>
        </View>

        <View style={styles.topRightSpacer} />
      </View>

      {/* Main Content */}
      <View style={styles.body}>
        <FlatList
          data={loading ? [] : pagedMeetings}
          keyExtractor={(item) => item.id}
          scrollEnabled={!isChipsScrolling}
          keyboardShouldPersistTaps="handled"
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.35}
          renderItem={({ item }) => (
            <View style={styles.cardWrap}>
              <AdminVideoCard
                meeting={item}
                canEdit={canEdit}
                canDelete={canDelete}
                participantNameMap={participantNameMap}
                onPress={() => {
                  setSelectedMeeting(item);
                  setShowDetailModal(true);
                }}
                onReschedule={() => {
                  setEditingMeeting(item);
                  setShowFormModal(true);
                }}
                onDelete={() => handleDeleteMeeting(item)}
              />
            </View>
          )}
          ListHeaderComponent={
            <>
              <AdminVideoHeaderCard
                stats={stats}
                storageMetrics={storageMetrics}
                storageLoading={storageLoading}
                canListAllMeetings={canListAll}
                viewScope={viewScope}
                onChangeScope={handleChangeScope}
                canStartMeeting={canStartInstant}
                startingInstant={startingInstant}
                onStartInstant={handleStartInstantCall}
                canSyncZoom={canSyncZoom}
                syncingZoom={syncingZoom}
                onSyncZoom={handleSyncZoom}
                onPressStorageWarning={() => {
                  setStatusFilter('COMPLETED');
                  Alert.alert(
                    'Zoom Storage Warning',
                    `Cloud storage is at ${storageMetrics?.percentage ?? 0}%. Showing completed meetings so you can review and clean up old recordings.`
                  );
                }}
              />

              <AdminVideoFilterBar
                searchTerm={searchTerm}
                onSearchChange={setSearchTerm}
                selectedStatus={statusFilter}
                onSelectStatus={setStatusFilter}
                stats={stats}
                cancelledCount={cancelledCount}
                activeAdvancedCount={activeAdvancedCount}
                onOpenAdvancedFilters={() => setShowFiltersModal(true)}
                onResetFilters={handleResetFilters}
                isFiltered={isFiltered}
                sortLabel={currentSort.label}
                sortDir={currentSort.dir}
                onCycleSort={handleCycleSort}
                onChipsTouchStart={() => setIsChipsScrolling(true)}
                onChipsTouchEnd={() => setIsChipsScrolling(false)}
              />
            </>
          }
          ListEmptyComponent={renderEmpty}
          ListFooterComponent={
            <View style={styles.footerPad}>
              {!loading && visibleCount < processedMeetings.length ? (
                <TouchableOpacity
                  style={[
                    styles.loadMoreBtn,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                  onPress={handleLoadMore}
                  activeOpacity={0.8}
                >
                  <Text
                    style={[
                      styles.loadMoreText,
                      { color: isDark ? '#e5e5e5' : '#334155' },
                    ]}
                  >
                    Load More ({processedMeetings.length - visibleCount}{' '}
                    remaining)
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>
          }
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                loadData({ refresh: true });
                loadStorage();
              }}
              colors={[Brand.orange]}
              tintColor={Brand.orange}
            />
          }
        />

        {/* Down-center Floating Action Button matching Management standard */}
        {canSchedule ? (
          <View style={[styles.floatingActionContainer, { bottom: Math.max(insets.bottom + 14, 22) }]}
            pointerEvents="box-none"
          >
            <TouchableOpacity
              style={styles.floatingActionBtn}
              activeOpacity={0.88}
              onPress={() => {
                hapticFeedback.selection();
                setEditingMeeting(null);
                setShowFormModal(true);
              }}
            >
              <Feather name="plus" size={17} color="#ffffff" />
              <Text style={styles.floatingActionBtnText}>New Meeting</Text>
            </TouchableOpacity>
          </View>
        ) : null}
      </View>

      {/* Schedule / Reschedule Form Modal */}
      <AdminVideoFormModal
        visible={showFormModal}
        onClose={() => {
          setShowFormModal(false);
          setEditingMeeting(null);
        }}
        apiUrl={apiUrl || ''}
        token={token || ''}
        initialData={editingMeeting}
        employees={employees}
        clients={clients}
        onSaved={handleSavedMeeting}
      />

      {/* Meeting Details + AI Summary + Recordings Sheet */}
      <AdminVideoDetailModal
        visible={showDetailModal}
        meeting={selectedMeeting}
        onClose={() => {
          setShowDetailModal(false);
          setSelectedMeeting(null);
        }}
        apiUrl={apiUrl || ''}
        token={token || ''}
        canEdit={canEdit}
        canDelete={canDelete}
        participantNameMap={participantNameMap}
        onReschedule={(m) => {
          setEditingMeeting(m);
          setShowFormModal(true);
        }}
        onDeleted={(id) => {
          setMeetings((prev) =>
            prev.map((m) =>
              m.id === id ? { ...m, status: 'CANCELLED' } : m
            )
          );
          loadData({ silent: true });
        }}
        onUpdated={handleUpdatedMeeting}
      />

      {/* Advanced Filters Modal (with DateRangeCalendar) */}
      <AdminVideoFiltersModal
        visible={showFiltersModal}
        onClose={() => setShowFiltersModal(false)}
        sourceFilter={sourceFilter}
        setSourceFilter={setSourceFilter}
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
    height: 48,
    borderBottomWidth: 1,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingRight: 8,
  },
  backBtnText: {
    fontSize: 14,
    fontWeight: '500',
    marginLeft: 2,
  },
  navTitleContainer: {
    flex: 1,
    alignItems: 'center',
  },
  navTitle: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  topRightSpacer: {
    width: 54,
    height: 32,
  },
  body: {
    flex: 1,
  },
  cardWrap: {
    paddingHorizontal: 16,
    marginBottom: 10,
  },
  skeletonWrap: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  emptyWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingVertical: 48,
  },
  emptyIconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyTitle: {
    fontSize: 16.5,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 18,
  },
  emptyActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  emptyResetText: {
    color: Brand.orange,
    fontSize: 13,
    fontWeight: '700',
  },
  emptyPrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 11,
  },
  emptyPrimaryBtnText: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '700',
  },
  footerPad: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 92,
  },
  loadMoreBtn: {
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadMoreText: {
    fontSize: 13,
    fontWeight: '700',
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
    shadowRadius: 8,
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
