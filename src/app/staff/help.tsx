// Breadcrumb: bas_mobile/src/app/staff/help.tsx

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  ActivityIndicator,
  TouchableOpacity,
  Platform,
  PanResponder,
  BackHandler,
  Dimensions,
  Animated,
  Alert,
  Modal,
  TextInput,
  KeyboardAvoidingView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import { Brand } from '../../constants/theme';
import {
  HelpTicket,
  HelpBackendStats,
  HelpSubTab,
  helpService,
  HelpHeaderCard,
  HelpFilterBar,
  HelpTicketCard,
  HelpTicketDetailModal,
  CreateTicketModal,
} from '../../components/staff/help';

const PAGE_SIZE = 20;

export default function StaffHelpScreen() {
  const router = useRouter();
  const { token, apiUrl, user, hasCapability } = useAuth();
  const { theme, isDark } = useTheme();
  const screenWidth = Dimensions.get('window').width;

  // View Mode: 'todo' (Assigned to Me) vs 'asked' (My Tickets) - defaults to 'todo'
  const [viewMode, setViewMode] = useState<'todo' | 'asked'>('todo');
  const viewModeRef = useRef(viewMode);
  viewModeRef.current = viewMode;

  // Sub-Tab: 'pending' (Incoming / Pending) vs 'accepted' (Accepted / In-Progress) - defaults to 'pending'
  const [activeSubTab, setActiveSubTab] = useState<HelpSubTab>('pending');
  const activeSubTabRef = useRef(activeSubTab);
  activeSubTabRef.current = activeSubTab;

  // Search filter
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  // Debounce search
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchTerm);
    }, 320);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  // Tickets data & Pagination
  const [tickets, setTickets] = useState<HelpTicket[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Live Backend Stats
  const [stats, setStats] = useState<HelpBackendStats>({
    incomingPending: 0,
    incomingAccepted: 0,
    incomingCompleted: 0,
    myPending: 0,
    myAccepted: 0,
    myCompleted: 0,
    totalTodo: 0,
    totalAsked: 0,
  });

  // Card Action Spinner
  const [operatingTicketId, setOperatingTicketId] = useState<string | null>(null);

  // In-Card Rejection Prompt Modal
  const [rejectingTicket, setRejectingTicket] = useState<HelpTicket | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [submittingReject, setSubmittingReject] = useState(false);

  // Modals state
  const [selectedTicket, setSelectedTicket] = useState<HelpTicket | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Horizontal Slide Animation between "My Tickets" and "Assigned"
  const panTranslateX = useRef(
    new Animated.Value(viewMode === 'asked' ? 0 : -screenWidth)
  ).current;
  const isSwipingRef = useRef(false);

  // Capabilities
  const canCreateTicket = hasCapability
    ? hasCapability('create_help_request')
    : true;

  // Android hardware back handler: always return to /staff/settings
  useEffect(() => {
    const onBackPress = () => {
      router.replace('/staff/settings' as any);
      return true;
    };
    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, [router]);

  // Switch View Mode with Spring Animation
  const switchViewMode = useCallback(
    (newMode: 'asked' | 'todo') => {
      if (newMode === viewModeRef.current) return;
      setViewMode(newMode);
      setPage(1);

      Animated.spring(panTranslateX, {
        toValue: newMode === 'asked' ? 0 : -screenWidth,
        bounciness: 3,
        speed: 15,
        useNativeDriver: true,
      }).start(() => {
        isSwipingRef.current = false;
      });
    },
    [panTranslateX, screenWidth]
  );

  // PanResponder for Left-to-Right and Right-to-Left Swipe Gestures
  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onStartShouldSetPanResponderCapture: () => false,
        onMoveShouldSetPanResponder: (_, gestureState) => {
          return (
            Math.abs(gestureState.dx) > 16 &&
            Math.abs(gestureState.dx) > Math.abs(gestureState.dy) * 1.5
          );
        },
        onMoveShouldSetPanResponderCapture: (_, gestureState) => {
          return (
            Math.abs(gestureState.dx) > 16 &&
            Math.abs(gestureState.dx) > Math.abs(gestureState.dy) * 1.5
          );
        },
        onPanResponderGrant: () => {
          isSwipingRef.current = true;
        },
        onPanResponderMove: (_, gestureState) => {
          const base = viewModeRef.current === 'asked' ? 0 : -screenWidth;
          let nextX = base + gestureState.dx;
          if (nextX > 0) {
            nextX = gestureState.dx * 0.25;
          } else if (nextX < -screenWidth) {
            nextX = -screenWidth + gestureState.dx * 0.25;
          }
          panTranslateX.setValue(nextX);
        },
        onPanResponderRelease: (_, gestureState) => {
          if (viewModeRef.current === 'asked') {
            if (gestureState.dx < -50 || gestureState.vx < -0.3) {
              switchViewMode('todo');
            } else {
              Animated.spring(panTranslateX, {
                toValue: 0,
                bounciness: 4,
                speed: 14,
                useNativeDriver: true,
              }).start(() => {
                isSwipingRef.current = false;
              });
            }
          } else {
            if (gestureState.dx > 50 || gestureState.vx > 0.3) {
              switchViewMode('asked');
            } else {
              Animated.spring(panTranslateX, {
                toValue: -screenWidth,
                bounciness: 4,
                speed: 14,
                useNativeDriver: true,
              }).start(() => {
                isSwipingRef.current = false;
              });
            }
          }
        },
        onPanResponderTerminate: () => {
          const target = viewModeRef.current === 'asked' ? 0 : -screenWidth;
          Animated.spring(panTranslateX, {
            toValue: target,
            bounciness: 4,
            speed: 14,
            useNativeDriver: true,
          }).start(() => {
            isSwipingRef.current = false;
          });
        },
      }),
    [panTranslateX, screenWidth, switchViewMode]
  );

  // Core Data Loader: fetches chunks of 20 from backend
  const loadTickets = useCallback(
    async (
      pageToLoad: number,
      isRefresh = false,
      isLoadingMore = false
    ) => {
      if (!token || !apiUrl) return;

      if (isLoadingMore) {
        setLoadingMore(true);
      } else if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const res = await helpService.fetchDashboard(apiUrl, token, {
          page: pageToLoad,
          limit: PAGE_SIZE,
          tab: activeSubTabRef.current,
          type: viewModeRef.current,
          search: debouncedSearch.trim() || undefined,
        });

        const activeList =
          viewModeRef.current === 'asked' ? res.asked || [] : res.todo || [];

        if (pageToLoad === 1) {
          setTickets(activeList);
        } else {
          setTickets((prev) => [...prev, ...activeList]);
        }

        if (res.stats) {
          setStats(res.stats);
        }

        setPage(pageToLoad);
        setHasMore(Boolean(res.pagination?.hasMore));
      } catch (err: any) {
        console.warn('Error loading help tickets:', err.message);
      } finally {
        setLoading(false);
        setRefreshing(false);
        setLoadingMore(false);
      }
    },
    [apiUrl, token, debouncedSearch]
  );

  // Reload when viewMode, activeSubTab, or debouncedSearch changes
  useEffect(() => {
    setPage(1);
    loadTickets(1, false);
  }, [viewMode, activeSubTab, debouncedSearch, loadTickets]);

  // Load More (onEndReached)
  const handleLoadMore = () => {
    if (hasMore && !loading && !loadingMore && !refreshing) {
      loadTickets(page + 1, false, true);
    }
  };

  // In-Card Direct Accept
  const handleCardAccept = async (ticket: HelpTicket) => {
    if (!apiUrl || !token) return;
    setOperatingTicketId(ticket.id);
    try {
      await helpService.acceptTicket(apiUrl, token, ticket.id);
      Alert.alert('Accepted', `Ticket ${ticket.ticketNumber || ''} is now In Progress.`);
      loadTickets(1, true);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to accept ticket');
    } finally {
      setOperatingTicketId(null);
    }
  };

  // In-Card Direct Reject Prompt
  const handleOpenRejectModal = (ticket: HelpTicket) => {
    setRejectingTicket(ticket);
    setRejectReason('');
  };

  const handleConfirmCardReject = async () => {
    if (!rejectingTicket || !apiUrl || !token) return;
    if (!rejectReason.trim()) {
      Alert.alert('Required', 'Please provide a reason for rejecting this ticket.');
      return;
    }

    setSubmittingReject(true);
    try {
      await helpService.rejectTicket(
        apiUrl,
        token,
        rejectingTicket.id,
        rejectReason.trim()
      );
      Alert.alert('Rejected', `Ticket ${rejectingTicket.ticketNumber || ''} rejected.`);
      setRejectingTicket(null);
      setRejectReason('');
      loadTickets(1, true);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to reject ticket');
    } finally {
      setSubmittingReject(false);
    }
  };

  // In-Card Direct Complete
  const handleCardComplete = async (ticket: HelpTicket) => {
    if (!apiUrl || !token) return;
    setOperatingTicketId(ticket.id);
    try {
      await helpService.markDone(apiUrl, token, ticket.id);
      Alert.alert('Completed', `Ticket ${ticket.ticketNumber || ''} marked as completed!`);
      loadTickets(1, true);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to complete ticket');
    } finally {
      setOperatingTicketId(null);
    }
  };

  // Footer for Virtualized FlatList
  const renderFooter = () => {
    if (loadingMore) {
      return (
        <View style={styles.loadingMoreBox}>
          <ActivityIndicator size="small" color={Brand.orange} />
          <Text
            style={[
              styles.loadingMoreText,
              { color: isDark ? '#a3a3a3' : '#64748b' },
            ]}
          >
            Loading next 20 tickets...
          </Text>
        </View>
      );
    }

    if (!hasMore && tickets.length > 0) {
      return (
        <View style={styles.endOfListBox}>
          <View
            style={[
              styles.endOfListLine,
              { backgroundColor: isDark ? '#262626' : '#e2e8f0' },
            ]}
          />
          <Text
            style={[
              styles.endOfListText,
              { color: isDark ? '#737373' : '#94a3b8' },
            ]}
          >
            Showing all {tickets.length} tickets
          </Text>
          <View
            style={[
              styles.endOfListLine,
              { backgroundColor: isDark ? '#262626' : '#e2e8f0' },
            ]}
          />
        </View>
      );
    }

    return <View style={{ height: 80 }} />;
  };

  // Empty State
  const renderEmpty = () => {
    if (loading) {
      return (
        <View style={styles.initialLoadingContainer}>
          <ActivityIndicator size="large" color={Brand.orange} />
          <Text
            style={[
              styles.loadingText,
              { color: isDark ? '#a3a3a3' : '#64748b' },
            ]}
          >
            Loading support tickets...
          </Text>
        </View>
      );
    }

    const isPending = activeSubTab === 'pending';
    const isTodo = viewMode === 'todo';

    return (
      <View
        style={[
          styles.emptyContainer,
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
          <Feather
            name={isPending ? 'inbox' : 'check-circle'}
            size={26}
            color={Brand.orange}
          />
        </View>
        <Text
          style={[
            styles.emptyTitle,
            { color: isDark ? '#ffffff' : '#0f172a' },
          ]}
        >
          {isTodo
            ? isPending
              ? 'No Incoming Tickets'
              : 'No Accepted Tickets'
            : isPending
            ? 'No Pending Tickets'
            : 'No Active Tickets'}
        </Text>
        <Text
          style={[
            styles.emptySubtitle,
            { color: isDark ? '#8c8c8c' : '#64748b' },
          ]}
        >
          {searchTerm
            ? 'No tickets match your search query.'
            : isTodo
            ? isPending
              ? 'You have no incoming pending tickets awaiting your action.'
              : 'You have no accepted support tickets in progress.'
            : isPending
            ? 'You have not submitted any pending support tickets.'
            : 'You have no tickets currently being worked on.'}
        </Text>

        {searchTerm ? (
          <TouchableOpacity
            style={styles.resetBtn}
            onPress={() => setSearchTerm('')}
            activeOpacity={0.7}
          >
            <Feather
              name="rotate-ccw"
              size={13}
              color="#ffffff"
              style={{ marginRight: 6 }}
            />
            <Text style={styles.resetBtnText}>Clear Search</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    );
  };

  const currentPendingCount =
    viewMode === 'todo' ? stats.incomingPending : stats.myPending;
  const currentAcceptedCount =
    viewMode === 'todo' ? stats.incomingAccepted : stats.myAccepted;
  const currentCompletedCount =
    viewMode === 'todo' ? stats.incomingCompleted : stats.myCompleted;
  const currentTotalCount =
    viewMode === 'todo' ? stats.totalTodo : stats.totalAsked;

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor: isDark ? '#0a0a0a' : '#f8fafc' },
      ]}
      edges={['top', 'left', 'right']}
    >
      {/* 1. Top Minimalist Navigation Bar */}
      <View
        style={[
          styles.topNav,
          {
            backgroundColor: isDark ? '#0a0a0a' : '#f8fafc',
            borderBottomColor: isDark
              ? 'rgba(255, 255, 255, 0.06)'
              : 'rgba(0, 0, 0, 0.05)',
          },
        ]}
      >
        <TouchableOpacity
          style={[
            styles.backBtn,
            { backgroundColor: isDark ? '#1a1a1a' : '#ffffff' },
          ]}
          onPress={() => router.replace('/staff/settings' as any)}
          activeOpacity={0.7}
        >
          <Feather
            name="chevron-left"
            size={20}
            color={isDark ? '#ffffff' : '#0f172a'}
          />
        </TouchableOpacity>

        <View style={styles.navTitleCenter}>
          <Text
            style={[
              styles.navTitle,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
          >
            Support Tickets
          </Text>
        </View>

        <View style={{ width: 38 }} />
      </View>

      {/* Main Container with PanResponder Swiping */}
      <View style={styles.mainWrapper} {...panResponder.panHandlers}>
        <FlatList
          data={tickets}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <HelpTicketCard
              ticket={item}
              viewMode={viewMode}
              onPress={() => {
                setSelectedTicket(item);
                setShowDetailModal(true);
              }}
              onAccept={handleCardAccept}
              onReject={handleOpenRejectModal}
              onComplete={handleCardComplete}
              isAccepting={operatingTicketId === item.id}
              isCompleting={operatingTicketId === item.id}
            />
          )}
          ListHeaderComponent={
            <>
              {/* Header Live Stats Card (Text Form Only) */}
              <HelpHeaderCard
                pendingCount={currentPendingCount}
                acceptedCount={currentAcceptedCount}
                completedCount={currentCompletedCount}
                totalCount={currentTotalCount}
              />

              {/* Search Bar + Text-Form Perspective Toggle + 3 Sub-Tabs */}
              <HelpFilterBar
                searchTerm={searchTerm}
                onSearchChange={setSearchTerm}
                viewMode={viewMode}
                onViewModeChange={switchViewMode}
                activeSubTab={activeSubTab}
                onSelectSubTab={setActiveSubTab}
                incomingPendingCount={stats.incomingPending}
                incomingAcceptedCount={stats.incomingAccepted}
                incomingCompletedCount={stats.incomingCompleted}
                myPendingCount={stats.myPending}
                myAcceptedCount={stats.myAccepted}
                myCompletedCount={stats.myCompleted}
              />
            </>
          }
          ListEmptyComponent={renderEmpty}
          ListFooterComponent={renderFooter}
          contentContainerStyle={styles.flatListContent}
          showsVerticalScrollIndicator={false}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.3}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadTickets(1, true)}
              colors={[Brand.orange]}
              tintColor={Brand.orange}
            />
          }
        />

        {/* Floating Action Button (FAB) at Bottom Screen (Leave Apply Style) */}
        {canCreateTicket && (
          <View style={styles.floatingActionContainer} pointerEvents="box-none">
            <TouchableOpacity
              style={styles.floatingActionBtn}
              activeOpacity={0.88}
              onPress={() => setShowCreateModal(true)}
            >
              <Feather name="plus" size={17} color="#ffffff" />
              <Text style={styles.floatingActionBtnText}>Create Ticket</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Ticket Details Modal */}
      <HelpTicketDetailModal
        visible={showDetailModal}
        onClose={() => {
          setShowDetailModal(false);
          setSelectedTicket(null);
        }}
        ticket={selectedTicket}
        apiUrl={apiUrl || ''}
        token={token || ''}
        currentUserId={user?.id}
        viewMode={viewMode}
        onActionComplete={() => loadTickets(1, true)}
      />

      {/* Create Ticket Modal */}
      <CreateTicketModal
        visible={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        apiUrl={apiUrl || ''}
        token={token || ''}
        onCreated={() => loadTickets(1, true)}
      />

      {/* In-Card Quick Rejection Dialog */}
      <Modal
        visible={Boolean(rejectingTicket)}
        transparent
        animationType="fade"
        onRequestClose={() => setRejectingTicket(null)}
      >
        <KeyboardAvoidingView
          style={styles.dialogBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <TouchableOpacity
            style={styles.dialogOverlay}
            activeOpacity={1}
            onPress={() => setRejectingTicket(null)}
          />

          <View
            style={[
              styles.dialogCard,
              {
                backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
              },
            ]}
          >
            <View style={styles.dialogHeader}>
              <Feather name="alert-triangle" size={18} color="#ef4444" />
              <Text
                style={[
                  styles.dialogTitle,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                Reject Ticket
              </Text>
            </View>

            <Text
              style={[
                styles.dialogSub,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
            >
              Specify a reason for rejecting ticket{' '}
              <Text style={{ fontWeight: '700', color: Brand.orange }}>
                {rejectingTicket?.ticketNumber || ''}
              </Text>
              :
            </Text>

            <TextInput
              style={[
                styles.dialogInput,
                {
                  backgroundColor: isDark ? '#141414' : '#f8fafc',
                  borderColor: isDark ? '#333333' : '#cbd5e1',
                  color: isDark ? '#ffffff' : '#0f172a',
                },
              ]}
              placeholder="E.g. Not within my scope, duplicate request..."
              placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
              value={rejectReason}
              onChangeText={setRejectReason}
              multiline
              autoFocus
            />

            <View style={styles.dialogBtnRow}>
              <TouchableOpacity
                style={[
                  styles.dialogCancelBtn,
                  { borderColor: isDark ? '#333333' : '#e2e8f0' },
                ]}
                onPress={() => setRejectingTicket(null)}
                disabled={submittingReject}
              >
                <Text
                  style={[
                    styles.dialogCancelText,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                >
                  Cancel
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.dialogRejectBtn}
                onPress={handleConfirmCardReject}
                disabled={submittingReject}
              >
                {submittingReject ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Text style={styles.dialogRejectText}>Confirm Reject</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  topNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.06,
        shadowRadius: 3,
      },
      android: {
        elevation: 1,
      },
    }),
  },
  navTitleCenter: {
    alignItems: 'center',
    flex: 1,
  },
  navTitle: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  mainWrapper: {
    flex: 1,
    position: 'relative',
  },
  flatListContent: {
    paddingBottom: 90,
  },
  loadingMoreBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 8,
  },
  loadingMoreText: {
    fontSize: 12,
    fontWeight: '500',
  },
  endOfListBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
    paddingHorizontal: 32,
    gap: 12,
  },
  endOfListLine: {
    flex: 1,
    height: 1,
  },
  endOfListText: {
    fontSize: 11,
    fontWeight: '500',
  },
  initialLoadingContainer: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 13,
    marginTop: 10,
    fontWeight: '500',
  },
  emptyContainer: {
    marginHorizontal: 16,
    marginTop: 16,
    padding: 24,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
  },
  emptyIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 6,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 12,
    lineHeight: 17,
    textAlign: 'center',
    marginBottom: 14,
  },
  resetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Brand.orange,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  resetBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  floatingActionContainer: {
    position: 'absolute',
    bottom: 20,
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
    paddingVertical: 12,
    paddingHorizontal: 22,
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
    }),
  },
  floatingActionBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
  dialogBackdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  dialogOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
  },
  dialogCard: {
    width: '100%',
    borderRadius: 18,
    borderWidth: 1,
    padding: 18,
    zIndex: 10,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 12,
      },
      android: {
        elevation: 8,
      },
    }),
  },
  dialogHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  dialogTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  dialogSub: {
    fontSize: 12,
    lineHeight: 16,
    marginBottom: 12,
  },
  dialogInput: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 10,
    fontSize: 12,
    minHeight: 70,
    textAlignVertical: 'top',
    marginBottom: 14,
  },
  dialogBtnRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  dialogCancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  dialogCancelText: {
    fontSize: 12,
    fontWeight: '600',
  },
  dialogRejectBtn: {
    backgroundColor: '#ef4444',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
  },
  dialogRejectText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
});
