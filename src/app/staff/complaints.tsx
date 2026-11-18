// Breadcrumb: bas_mobile/src/app/staff/complaints.tsx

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
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import { Brand } from '../../constants/theme';
import {
  Complaint,
  ComplaintStats,
  complaintService,
} from '../../components/staff/complaint/complaintService';
import { ComplaintHeaderCard } from '../../components/staff/complaint/ComplaintHeaderCard';
import { ComplaintFilterBar } from '../../components/staff/complaint/ComplaintFilterBar';
import { ComplaintCard } from '../../components/staff/complaint/ComplaintCard';
import { ComplaintDetailModal } from '../../components/staff/complaint/ComplaintDetailModal';
import { CreateComplaintModal } from '../../components/staff/complaint/CreateComplaintModal';

export default function ComplaintsScreen() {
  const router = useRouter();
  const { apiUrl, token } = useAuth();
  const { theme, isDark } = useTheme();

  // Mode: "assigned" (Assigned to Me) vs "raised" (Raised by Me)
  const [viewMode, setViewMode] = useState<'assigned' | 'raised'>('assigned');
  const viewModeRef = useRef<'assigned' | 'raised'>('assigned');
  viewModeRef.current = viewMode;

  // Slide Animation for smooth tab switching
  const slideAnim = useRef(new Animated.Value(0)).current;

  const handleViewModeChange = useCallback(
    (newMode: 'assigned' | 'raised') => {
      if (newMode === viewModeRef.current) return;
      const direction = newMode === 'raised' ? -1 : 1;
      Animated.timing(slideAnim, {
        toValue: direction * -24,
        duration: 90,
        useNativeDriver: true,
      }).start(() => {
        setViewMode(newMode);
        slideAnim.setValue(direction * 24);
        Animated.spring(slideAnim, {
          toValue: 0,
          friction: 8,
          tension: 60,
          useNativeDriver: true,
        }).start();
      });
    },
    [slideAnim]
  );

  // Swipe gesture: horizontal swiping switches between Assigned to Me & Raised by Me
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
          if (viewModeRef.current === 'assigned') {
            if (gestureState.dx < -35 || gestureState.vx < -0.3) {
              handleViewModeChange('raised');
            }
          } else if (viewModeRef.current === 'raised') {
            if (gestureState.dx > 35 || gestureState.vx > 0.3) {
              handleViewModeChange('assigned');
            }
          }
        },
      }),
    [handleViewModeChange]
  );

  // Data States
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [complaints, setComplaints] = useState<Complaint[]>([]);

  // Filter States
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Modal States
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Fetch complaints from API based on active viewMode
  const loadComplaints = useCallback(
    async (isRefresh = false) => {
      if (!apiUrl || !token) return;

      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const res = await complaintService.fetchComplaints(apiUrl, token, {
          mode: viewMode,
          limit: 100,
        });

        setComplaints(res.complaints);

        // If detail modal is open, update selected complaint in place
        if (selectedComplaint) {
          const updated = res.complaints.find((c) => c.id === selectedComplaint.id);
          if (updated) {
            setSelectedComplaint(updated);
          }
        }
      } catch (err: any) {
        console.warn('Failed to load complaints:', err.message);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [apiUrl, token, viewMode, selectedComplaint]
  );

  useEffect(() => {
    loadComplaints(false);
  }, [viewMode]);

  // Calculated Stats
  const stats: ComplaintStats = useMemo(() => {
    return complaintService.calculateStats(complaints);
  }, [complaints]);

  // Status Counts for Filter Chips
  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {
      ALL: complaints.length,
      OPEN: 0,
      IN_PROGRESS: 0,
      RESOLVED: 0,
      CLOSED: 0,
    };

    for (const c of complaints) {
      const s = (c.status || '').toUpperCase();
      if (counts[s] !== undefined) {
        counts[s]++;
      }
    }
    return counts;
  }, [complaints]);

  // Filtered List
  const filteredComplaints = useMemo(() => {
    return complaints.filter((item) => {
      const q = searchTerm.toLowerCase().trim();
      const ticket = (item.ticketNo || '').toLowerCase();
      const client = (item.clientName || '').toLowerCase();
      const firm = (item.client?.companyName || '').toLowerCase();
      const phone = (item.phoneNumber || '').toLowerCase();
      const desc = (item.description || '').toLowerCase();
      const dept = (item.targetDept?.name || '').toLowerCase();
      const emp = (
        `${item.targetEmp?.firstName || ''} ${item.targetEmp?.lastName || ''}`
      ).toLowerCase();

      const matchesSearch =
        !q ||
        ticket.includes(q) ||
        client.includes(q) ||
        firm.includes(q) ||
        phone.includes(q) ||
        desc.includes(q) ||
        dept.includes(q) ||
        emp.includes(q);

      const matchesStatus =
        statusFilter === 'ALL' ||
        (item.status || '').toUpperCase() === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [complaints, searchTerm, statusFilter]);

  const handleResetFilters = () => {
    setSearchTerm('');
    setStatusFilter('ALL');
  };

  const handleBack = useCallback(() => {
    router.replace('/staff/settings' as any);
  }, [router]);

  // Android hardware back handler: returns to settings page
  useEffect(() => {
    const onBackPress = () => {
      handleBack();
      return true;
    };
    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, [handleBack]);

  // Render Empty State
  const renderEmpty = () => {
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
            Loading client complaints...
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
                ? 'rgba(239, 68, 68, 0.12)'
                : '#fef2f2',
            },
          ]}
        >
          <Feather name="alert-circle" size={26} color="#ef4444" />
        </View>

        <Text
          style={[
            styles.emptyTitle,
            { color: isDark ? '#ffffff' : '#0f172a' },
          ]}
        >
          {searchTerm || statusFilter !== 'ALL'
            ? 'No Escalations Found'
            : viewMode === 'assigned'
              ? 'No Assigned Complaints'
              : 'No Complaints Logged'}
        </Text>

        <Text
          style={[
            styles.emptySubtitle,
            {
              color: isDark ? '#8c8c8c' : '#64748b',
              marginBottom: searchTerm || statusFilter !== 'ALL' ? 16 : 0,
            },
          ]}
        >
          {searchTerm || statusFilter !== 'ALL'
            ? 'No recorded client complaints match your current search and filter criteria.'
            : viewMode === 'assigned'
              ? 'You have zero pending customer complaints assigned to your desk or department.'
              : 'You have not logged any client service escalations yet.'}
        </Text>

        {Boolean(searchTerm || statusFilter !== 'ALL') && (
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
        )}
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
            Client Complaints
          </Text>
          <Text
            style={[
              styles.navSub,
              { color: isDark ? '#737373' : '#94a3b8' },
            ]}
          >
            {complaints.length} {complaints.length === 1 ? 'ticket' : 'tickets'}
          </Text>
        </View>

        <TouchableOpacity
          style={[
            styles.navRightBtn,
            { backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9' },
          ]}
          onPress={() => loadComplaints(true)}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Feather
            name="refresh-cw"
            size={16}
            color={isDark ? '#d4d4d4' : '#475569'}
          />
        </TouchableOpacity>
      </View>

      {/* Content Container with PanResponder for Swipe/Slide */}
      <View style={styles.body} {...panResponder.panHandlers}>
        <Animated.View
          style={{
            flex: 1,
            transform: [{ translateX: slideAnim }],
          }}
        >
          <FlatList
            data={filteredComplaints}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <ComplaintCard
                complaint={item}
                onPress={() => {
                  setSelectedComplaint(item);
                  setShowDetailModal(true);
                }}
              />
            )}
            ListHeaderComponent={
              <>
                {/* Header Card with Stats in Text Form */}
                <ComplaintHeaderCard stats={stats} viewMode={viewMode} />

                {/* Filter & View Mode Switcher */}
                <ComplaintFilterBar
                  viewMode={viewMode}
                  onViewModeChange={handleViewModeChange}
                  searchTerm={searchTerm}
                  onSearchChange={setSearchTerm}
                  selectedStatus={statusFilter}
                  onSelectStatus={setStatusFilter}
                  statusCounts={statusCounts}
                  onReset={handleResetFilters}
                />
              </>
            }
            ListEmptyComponent={renderEmpty}
            ListFooterComponent={<View style={{ height: 90 }} />}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => loadComplaints(true)}
                colors={[Brand.orange]}
                tintColor={Brand.orange}
              />
            }
          />
        </Animated.View>

        {/* Floating Action Button (FAB) */}
        <View style={styles.floatingActionContainer} pointerEvents="box-none">
          <TouchableOpacity
            style={styles.floatingActionBtn}
            activeOpacity={0.88}
            onPress={() => setShowCreateModal(true)}
          >
            <Feather name="plus" size={17} color="#ffffff" />
            <Text style={styles.floatingActionBtnText}>Log Complaint</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Complaint Details Modal */}
      <ComplaintDetailModal
        visible={showDetailModal}
        onClose={() => {
          setShowDetailModal(false);
          setSelectedComplaint(null);
        }}
        complaint={selectedComplaint}
        apiUrl={apiUrl || ''}
        token={token || ''}
        onUpdated={() => loadComplaints(true)}
      />

      {/* Create Complaint Modal */}
      <CreateComplaintModal
        visible={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        apiUrl={apiUrl || ''}
        token={token || ''}
        onCreated={() => loadComplaints(true)}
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
    position: 'relative',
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

