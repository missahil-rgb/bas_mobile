// Breadcrumb: bas_mobile/src/components/admin/dashboard/AdminCommandHome.tsx

import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  useWindowDimensions,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import Animated, {
  Easing,
  FadeInDown,
  LinearTransition,
  SlideInLeft,
  SlideInRight,
  type SharedValue,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
  runOnJS,
} from 'react-native-reanimated';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import {
  MdDashboardSnapshot,
  MdTimeframe,
  MdApprovalTab,
  MdApprovalItem,
  formatInrCompact,
  formatInrFull,
  formatShortDate,
  formatTimeLabel,
} from './adminDashboardService';
import { hapticFeedback } from '../../../utils/haptics';

interface AdminCommandHomeProps {
  executiveName: string;
  profilePictureUrl?: string | null;
  onProfileImageError?: () => void;
  timeframe: MdTimeframe;
  onTimeframeChange: (tf: MdTimeframe) => void;
  snapshot: MdDashboardSnapshot;
  unreadNotifCount: number;
  canSwitchPortal: boolean;
  onSwitchPortal: () => void;
  onOpenNotifications: () => void;
  scrollY?: SharedValue<number>;
  shiftSection?: React.ReactNode;
  lastSyncedAt?: string;
  onNavigate: (route: string) => void;
}

const ScrollRevealSection: React.FC<{
  scrollY?: SharedValue<number>;
  parentOffsetY?: number;
  windowHeight: number;
  style?: StyleProp<ViewStyle>;
  onReveal?: () => void;
  children: React.ReactNode;
}> = ({ scrollY, parentOffsetY = 0, windowHeight, style, onReveal, children }) => {
  const revealed = useSharedValue(0);
  const layoutY = useSharedValue(-1);

  useAnimatedReaction(
    () => ({
      y: layoutY.value,
      sy: scrollY ? scrollY.value : 0,
    }),
    ({ y, sy }) => {
      if (revealed.value === 1 || y < 0) return;
      const absoluteY = y + parentOffsetY;
      if (absoluteY <= sy + windowHeight * 0.88) {
        revealed.value = withTiming(1, {
          duration: 520,
          easing: Easing.out(Easing.cubic),
        });
        if (onReveal) {
          runOnJS(onReveal)();
        }
      }
    },
    [windowHeight, parentOffsetY]
  );

  const animStyle = useAnimatedStyle(() => ({
    opacity: revealed.value,
    transform: [
      { translateY: (1 - revealed.value) * 28 },
      { scale: 0.95 + revealed.value * 0.05 },
    ],
  }));

  return (
    <Animated.View
      onLayout={(e) => {
        const y = e.nativeEvent.layout.y;
        layoutY.value = y;
        const currentScroll = scrollY ? scrollY.value : 0;
        const absoluteY = y + parentOffsetY;
        if (revealed.value === 0 && absoluteY <= currentScroll + windowHeight * 0.88) {
          revealed.value = withTiming(1, {
            duration: 520,
            easing: Easing.out(Easing.cubic),
          });
          if (onReveal) {
            onReveal();
          }
        }
      }}
      style={[style, animStyle]}
    >
      {children}
    </Animated.View>
  );
};

const AnimatedMeterBar: React.FC<{
  percent: number;
  color: string;
  active: boolean;
}> = ({ percent, color, active }) => {
  const widthPct = useSharedValue(0);
  const shimmerX = useSharedValue(-60);

  useEffect(() => {
    if (!active) return;
    widthPct.value = 0;
    widthPct.value = withTiming(Math.max(4, Math.min(100, percent)), {
      duration: 1050,
      easing: Easing.out(Easing.cubic),
    });
    shimmerX.value = -60;
    shimmerX.value = withRepeat(
      withTiming(260, { duration: 1800, easing: Easing.inOut(Easing.ease) }),
      -1,
      false
    );
  }, [percent, active, widthPct, shimmerX]);

  const barStyle = useAnimatedStyle(() => ({
    width: `${widthPct.value}%`,
    backgroundColor: color,
  }));

  const shimmerStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shimmerX.value }],
  }));

  return (
    <Animated.View style={[styles.meterFill, { overflow: 'hidden' }, barStyle]}>
      <Animated.View style={[styles.meterShimmer, shimmerStyle]} />
    </Animated.View>
  );
};

const AnimatedSegmentedBar: React.FC<{
  presentPct: number;
  absentPct: number;
  leavePct: number;
  active: boolean;
  trackBg: string;
}> = ({ presentPct, absentPct, leavePct, active, trackBg }) => {
  const revealScale = useSharedValue(0.05);

  useEffect(() => {
    if (!active) return;
    revealScale.value = 0.05;
    revealScale.value = withTiming(1, {
      duration: 1050,
      easing: Easing.out(Easing.cubic),
    });
  }, [active, presentPct, absentPct, leavePct, revealScale]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${revealScale.value * 100}%`,
  }));

  return (
    <View style={[styles.segmentedTrack, { backgroundColor: trackBg }]}>
      <Animated.View style={[{ flexDirection: 'row', height: '100%' }, fillStyle]}>
        {presentPct > 0 ? (
          <View
            style={[
              styles.segmentedPiece,
              { width: `${presentPct}%`, backgroundColor: '#10B981' },
            ]}
          />
        ) : null}
        {absentPct > 0 ? (
          <View
            style={[
              styles.segmentedPiece,
              { width: `${absentPct}%`, backgroundColor: '#EF4444' },
            ]}
          />
        ) : null}
        {leavePct > 0 ? (
          <View
            style={[
              styles.segmentedPiece,
              { width: `${leavePct}%`, backgroundColor: '#EAB308' },
            ]}
          />
        ) : null}
      </Animated.View>
    </View>
  );
};

const AnimatedKpiCard: React.FC<{
  isActive: boolean;
  isDark: boolean;
  surfaceBg: string;
  surfaceBorder: string;
  onPress: () => void;
  children: React.ReactNode;
}> = ({ isActive, isDark, surfaceBg, surfaceBorder, onPress, children }) => {
  const scale = useSharedValue(1);

  useEffect(() => {
    if (isActive) {
      scale.value = withSpring(1.025, { damping: 14, stiffness: 180 });
    } else {
      scale.value = withSpring(1, { damping: 16, stiffness: 180 });
    }
  }, [isActive, scale]);

  const cardAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View style={[styles.kpiGridCardWrap, cardAnimStyle]}>
      <TouchableOpacity
        style={[
          styles.kpiGridCard,
          {
            backgroundColor: isActive
              ? isDark
                ? primaryAlpha(0.12)
                : Brand.orangeBg
              : surfaceBg,
            borderColor: isActive ? Brand.orange : surfaceBorder,
            borderWidth: isActive ? 1.8 : 1,
          },
          !isDark && !isActive && styles.cardShadow,
        ]}
        onPress={onPress}
        activeOpacity={0.85}
      >
        {children}
      </TouchableOpacity>
    </Animated.View>
  );
};

type HomeTab = 'OVERVIEW' | 'APPROVALS' | 'FINANCE';

const TIMEFRAMES: { key: MdTimeframe; label: string }[] = [
  { key: 'TODAY', label: 'Today' },
  { key: 'MONTH', label: 'This Month' },
  { key: 'ALL', label: 'All Time' },
];

const TRIAGE_TABS: { key: 'ALL' | MdApprovalTab; label: string }[] = [
  { key: 'ALL', label: 'All' },
  { key: 'LEAVES', label: 'Leaves' },
  { key: 'COMPLAINTS', label: 'Complaints' },
  { key: 'CLAIMS', label: 'Claims' },
  { key: 'GRIEVANCES', label: 'Grievances' },
  { key: 'HELP', label: 'Help' },
];

export const AdminCommandHome: React.FC<AdminCommandHomeProps> = ({
  executiveName,
  profilePictureUrl,
  onProfileImageError,
  timeframe,
  onTimeframeChange,
  snapshot,
  unreadNotifCount,
  canSwitchPortal,
  onSwitchPortal,
  onOpenNotifications,
  scrollY,
  shiftSection,
  lastSyncedAt,
  onNavigate,
}) => {
  const { theme, isDark } = useTheme();
  const { height: windowHeight } = useWindowDimensions();
  const [activeTab, setActiveTab] = useState<HomeTab>('OVERVIEW');
  const [tabDirection, setTabDirection] = useState<'forward' | 'backward'>('forward');
  const [triageFilter, setTriageFilter] = useState<'ALL' | MdApprovalTab>('ALL');
  const [highlightedKpi, setHighlightedKpi] = useState(0);
  const [tabTrackWidth, setTabTrackWidth] = useState(0);
  const [tabBodyOffsetY, setTabBodyOffsetY] = useState(0);
  const [healthRevealed, setHealthRevealed] = useState(false);
  const tabIndicatorX = useSharedValue(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setHighlightedKpi((prev) => (prev + 1) % 4);
    }, 3500);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (tabTrackWidth <= 0) return;
    const idx = activeTab === 'OVERVIEW' ? 0 : activeTab === 'APPROVALS' ? 1 : 2;
    const itemWidth = (tabTrackWidth - 8) / 3;
    tabIndicatorX.value = withSpring(idx * itemWidth, {
      damping: 18,
      stiffness: 190,
      mass: 0.7,
    });
  }, [activeTab, tabTrackWidth, tabIndicatorX]);

  const handleSelectTab = (nextTab: HomeTab) => {
    if (nextTab === activeTab) return;
    const order: Record<HomeTab, number> = { OVERVIEW: 0, APPROVALS: 1, FINANCE: 2 };
    setTabDirection(order[nextTab] >= order[activeTab] ? 'forward' : 'backward');
    setActiveTab(nextTab);
  };

  const tabEnteringAnimation =
    tabDirection === 'forward'
      ? SlideInRight.duration(280).easing(Easing.out(Easing.cubic))
      : SlideInLeft.duration(280).easing(Easing.out(Easing.cubic));

  const tabIndicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: tabIndicatorX.value }],
  }));

  const {
    financial,
    workforce,
    growth,
    approvals,
    deskAndDelegation,
    todayAgenda = [],
    lowScoreEmployees = [],
    monthlyHealth,
    schedule,
    recentPayments,
  } = snapshot;

  const monthlyRevPct = monthlyHealth?.revenueCollectionPct ?? Math.max(
    0,
    Math.min(100, Math.round(financial.collectionEfficiency || 0))
  );
  const monthlyWorkPct = monthlyHealth?.workCompletionPct ?? 0;

  const totalStaffForBar = Math.max(
    workforce.activeEmployees || workforce.totalEmployees || 0,
    workforce.presentToday + workforce.onLeaveToday
  );
  const absentToday = Math.max(
    0,
    totalStaffForBar - workforce.presentToday - workforce.onLeaveToday
  );
  const presentBarPct =
    totalStaffForBar > 0 ? (workforce.presentToday / totalStaffForBar) * 100 : 0;
  const absentBarPct =
    totalStaffForBar > 0 ? (absentToday / totalStaffForBar) * 100 : 0;
  const leaveBarPct =
    totalStaffForBar > 0 ? (workforce.onLeaveToday / totalStaffForBar) * 100 : 0;

  const initials = useMemo(() => {
    const parts = executiveName.trim().split(/\s+/);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return executiveName.slice(0, 2).toUpperCase() || 'AD';
  }, [executiveName]);

  const efficiencyPct = Math.max(
    0,
    Math.min(100, Math.round(financial.collectionEfficiency || 0))
  );

  const cashHeadline =
    timeframe === 'TODAY' && financial.todayCollected > 0 && financial.collectedTotal === 0
      ? financial.todayCollected
      : financial.collectedTotal;

  const urgentItems: MdApprovalItem[] = useMemo(() => {
    const all = [
      ...(approvals.items.COMPLAINTS || []),
      ...(approvals.items.LEAVES || []),
      ...(approvals.items.CLAIMS || []),
      ...(approvals.items.GRIEVANCES || []),
      ...(approvals.items.HELP || []),
    ];
    return all.slice(0, 3);
  }, [approvals.items]);

  const filteredApprovals: MdApprovalItem[] = useMemo(() => {
    if (triageFilter === 'ALL') {
      return [
        ...(approvals.items.COMPLAINTS || []),
        ...(approvals.items.LEAVES || []),
        ...(approvals.items.CLAIMS || []),
        ...(approvals.items.GRIEVANCES || []),
        ...(approvals.items.HELP || []),
      ];
    }
    return approvals.items[triageFilter] || [];
  }, [approvals.items, triageFilter]);

  const surfaceBg = isDark ? '#151922' : '#FFFFFF';
  const surfaceBorder = isDark ? 'rgba(255,255,255,0.08)' : '#E8ECF2';
  const mutedSurface = isDark ? '#1D2230' : '#F2F4F8';

  return (
    <View style={styles.root}>
      {/* 1. Minimalist Editorial Top Bar */}
      <Animated.View entering={FadeInDown.duration(320)} style={styles.topBar}>
        <TouchableOpacity
          style={styles.identityWrap}
          onPress={() => {
            hapticFeedback.selection();
            onNavigate('/profile');
          }}
          activeOpacity={0.75}
          accessibilityLabel="Open Profile"
        >
          <View
            style={[
              styles.avatarCircle,
              {
                backgroundColor: profilePictureUrl
                  ? 'transparent'
                  : isDark
                    ? Brand.orange
                    : '#111827',
              },
            ]}
          >
            {profilePictureUrl ? (
              <Image
                source={{ uri: profilePictureUrl }}
                style={styles.avatarImage}
                onError={onProfileImageError}
              />
            ) : (
              <Text style={styles.avatarText}>{initials}</Text>
            )}
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.microTag, { color: theme.textMuted }]}>
              {new Date().toLocaleDateString('en-IN', {
                weekday: 'long',
                day: 'numeric',
                month: 'short',
              })}
              {lastSyncedAt ? ` • ${lastSyncedAt}` : ''}
            </Text>
            <Text style={[styles.execName, { color: theme.text }]} numberOfLines={1}>
              {executiveName}
            </Text>
          </View>
        </TouchableOpacity>

        <View style={styles.topActions}>
          {canSwitchPortal ? (
            <TouchableOpacity
              style={[
                styles.circleIconBtn,
                {
                  backgroundColor: isDark
                    ? primaryAlpha(0.16)
                    : Brand.orangeBg,
                  borderColor: isDark
                    ? primaryAlpha(0.35)
                    : '#FED7AA',
                },
              ]}
              onPress={() => {
                hapticFeedback.selection();
                onSwitchPortal();
              }}
              activeOpacity={0.8}
              accessibilityLabel="Switch Portal"
            >
              <Feather name="repeat" size={17} color={Brand.orange} />
            </TouchableOpacity>
          ) : null}

          <TouchableOpacity
            style={[
              styles.circleIconBtn,
              { backgroundColor: surfaceBg, borderColor: surfaceBorder },
            ]}
            onPress={() => {
              hapticFeedback.selection();
              onOpenNotifications();
            }}
            activeOpacity={0.8}
            accessibilityLabel="Notifications"
          >
            <Feather name="bell" size={18} color={theme.text} />
            {unreadNotifCount > 0 ? (
              <View style={styles.dotBadge}>
                <Text style={styles.dotBadgeText}>
                  {unreadNotifCount > 9 ? '9+' : unreadNotifCount}
                </Text>
              </View>
            ) : null}
          </TouchableOpacity>
        </View>
      </Animated.View>

      {/* Shift Attendance at the top in a clean elevated card */}
      {shiftSection ? (
        <Animated.View
          entering={FadeInDown.delay(60).duration(360)}
          style={[
            styles.shiftCard,
            {
              backgroundColor: surfaceBg,
              borderColor: surfaceBorder,
            },
            !isDark && styles.cardShadow,
          ]}
        >
          {shiftSection}
        </Animated.View>
      ) : null}

      {/* 2. Segmented Tab Switcher with Sliding Pill */}
      <Animated.View
        entering={FadeInDown.delay(110).duration(360)}
        onLayout={(e) => setTabTrackWidth(e.nativeEvent.layout.width)}
        style={[styles.segmentTrack, { backgroundColor: mutedSurface }]}
      >
        {tabTrackWidth > 0 ? (
          <Animated.View
            style={[
              styles.segmentSlidingBg,
              {
                width: (tabTrackWidth - 8) / 3,
                backgroundColor: surfaceBg,
              },
              tabIndicatorStyle,
            ]}
          />
        ) : null}
        {(
          [
            { key: 'OVERVIEW', label: 'Overview' },
            {
              key: 'APPROVALS',
              label:
                approvals.totalPending > 0
                  ? `Approvals (${approvals.totalPending})`
                  : 'Approvals',
            },
            { key: 'FINANCE', label: 'Finance' },
          ] as { key: HomeTab; label: string }[]
        ).map((tab) => {
          const active = activeTab === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              style={styles.segmentItem}
              onPress={() => {
                hapticFeedback.selection();
                handleSelectTab(tab.key);
              }}
              activeOpacity={0.85}
            >
              <Text
                style={[
                  styles.segmentText,
                  {
                    color: active ? theme.text : theme.textSecondary,
                    fontWeight: active ? '800' : '600',
                  },
                ]}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </Animated.View>

      {/* ================= TAB 1: OVERVIEW ================= */}
      {activeTab === 'OVERVIEW' ? (
        <Animated.View
          key="tab-overview"
          entering={tabEnteringAnimation}
          layout={LinearTransition.springify().damping(18)}
          onLayout={(e) => setTabBodyOffsetY(e.nativeEvent.layout.y)}
          style={styles.tabBody}
        >
          {/* 2x2 Balanced Executive KPI Grid */}
          <Animated.View
            entering={FadeInDown.delay(150).duration(380)}
            style={styles.kpiGrid}
          >
            {/* 1. Cash Collected */}
            <AnimatedKpiCard
              isActive={highlightedKpi === 0}
              isDark={isDark}
              surfaceBg={surfaceBg}
              surfaceBorder={surfaceBorder}
              onPress={() => {
                hapticFeedback.selection();
                setHighlightedKpi(0);
                handleSelectTab('FINANCE');
              }}
            >
              <View style={styles.kpiGridTop}>
                <View style={[styles.kpiIconCircle, { backgroundColor: 'rgba(79,70,229,0.12)' }]}>
                  <Feather name="trending-up" size={15} color="#4F46E5" />
                </View>
                <View style={[styles.kpiPill, { backgroundColor: 'rgba(79,70,229,0.1)' }]}>
                  <Text style={[styles.kpiPillText, { color: '#4F46E5' }]}>
                    {efficiencyPct}%
                  </Text>
                </View>
              </View>
              <Text style={[styles.kpiValue, { color: theme.text }]} numberOfLines={1}>
                {formatInrCompact(cashHeadline)}
              </Text>
              <Text style={[styles.kpiLabel, { color: theme.textSecondary }]}>
                Cash Collected
              </Text>
            </AnimatedKpiCard>

            {/* 2. Staff Present Today */}
            <AnimatedKpiCard
              isActive={highlightedKpi === 1}
              isDark={isDark}
              surfaceBg={surfaceBg}
              surfaceBorder={surfaceBorder}
              onPress={() => {
                hapticFeedback.selection();
                setHighlightedKpi(1);
                onNavigate('/admin/attendance');
              }}
            >
              <View style={styles.kpiGridTop}>
                <View style={[styles.kpiIconCircle, { backgroundColor: 'rgba(16,185,129,0.12)' }]}>
                  <Feather name="users" size={15} color="#059669" />
                </View>
                <View style={[styles.kpiPill, { backgroundColor: 'rgba(16,185,129,0.1)' }]}>
                  <Text style={[styles.kpiPillText, { color: '#059669' }]}>
                    {workforce.attendanceRate}%
                  </Text>
                </View>
              </View>
              <Text style={[styles.kpiValue, { color: theme.text }]} numberOfLines={1}>
                {workforce.presentToday}
                <Text style={[styles.kpiValueSub, { color: theme.textMuted }]}>
                  /{workforce.activeEmployees || workforce.totalEmployees}
                </Text>
              </Text>
              <Text style={[styles.kpiLabel, { color: theme.textSecondary }]}>
                Staff Present Today
              </Text>
            </AnimatedKpiCard>

            {/* 3. Total Clients (beside Staff Present Today) */}
            <AnimatedKpiCard
              isActive={highlightedKpi === 2}
              isDark={isDark}
              surfaceBg={surfaceBg}
              surfaceBorder={surfaceBorder}
              onPress={() => {
                hapticFeedback.selection();
                setHighlightedKpi(2);
                onNavigate('/admin/clients');
              }}
            >
              <View style={styles.kpiGridTop}>
                <View style={[styles.kpiIconCircle, { backgroundColor: 'rgba(8,145,178,0.12)' }]}>
                  <Feather name="briefcase" size={15} color="#0891B2" />
                </View>
                <View style={[styles.kpiPill, { backgroundColor: 'rgba(8,145,178,0.1)' }]}>
                  <Text style={[styles.kpiPillText, { color: '#0891B2' }]}>
                    {growth.activeClients} active
                  </Text>
                </View>
              </View>
              <Text style={[styles.kpiValue, { color: theme.text }]} numberOfLines={1}>
                {growth.totalClients}
              </Text>
              <Text style={[styles.kpiLabel, { color: theme.textSecondary }]}>
                Total Clients
              </Text>
            </AnimatedKpiCard>

            {/* 4. Pending Decisions -> Opens Complaints in Approvals */}
            <AnimatedKpiCard
              isActive={highlightedKpi === 3}
              isDark={isDark}
              surfaceBg={surfaceBg}
              surfaceBorder={surfaceBorder}
              onPress={() => {
                hapticFeedback.selection();
                setHighlightedKpi(3);
                setTriageFilter('COMPLAINTS');
                handleSelectTab('APPROVALS');
              }}
            >
              <View style={styles.kpiGridTop}>
                <View style={[styles.kpiIconCircle, { backgroundColor: 'rgba(225,29,72,0.12)' }]}>
                  <Feather name="inbox" size={15} color="#E11D48" />
                </View>
                <View style={[styles.kpiPill, { backgroundColor: 'rgba(225,29,72,0.1)' }]}>
                  <Text style={[styles.kpiPillText, { color: '#E11D48' }]}>
                    {approvals.counts.COMPLAINTS} open
                  </Text>
                </View>
              </View>
              <Text style={[styles.kpiValue, { color: theme.text }]} numberOfLines={1}>
                {approvals.totalPending}
              </Text>
              <Text style={[styles.kpiLabel, { color: theme.textSecondary }]}>
                Pending Decisions
              </Text>
            </AnimatedKpiCard>
          </Animated.View>

          {/* Compact Non-Clickable Open Task Queue Strip */}
          <Animated.View
            entering={FadeInDown.delay(200).duration(380)}
            style={[
              styles.queueStrip,
              { backgroundColor: surfaceBg, borderColor: surfaceBorder },
              !isDark && styles.cardShadow,
            ]}
          >
            <View style={styles.queueStripLeft}>
              <View style={[styles.kpiIconCircle, { backgroundColor: 'rgba(217,119,6,0.12)' }]}>
                <Feather name="layers" size={15} color="#D97706" />
              </View>
              <View>
                <Text style={[styles.queueStripTitle, { color: theme.text }]}>
                  Open Task Queue
                </Text>
                <Text style={[styles.queueStripSub, { color: theme.textSecondary }]}>
                  {deskAndDelegation?.taskQueue?.highPriorityWaiting || 0} high priority waiting
                </Text>
              </View>
            </View>
            <Text style={[styles.queueStripCount, { color: '#D97706' }]}>
              {deskAndDelegation?.taskQueue?.totalInQueue || 0}
            </Text>
          </Animated.View>

          {/* Company Health Progress Card (Monthly Basis) */}
          <ScrollRevealSection
            scrollY={scrollY}
            parentOffsetY={tabBodyOffsetY}
            windowHeight={windowHeight}
            onReveal={() => setHealthRevealed(true)}
            style={[
              styles.sectionCard,
              { backgroundColor: surfaceBg, borderColor: surfaceBorder },
              !isDark && styles.cardShadow,
            ]}
          >
            <View style={styles.sectionHeaderRow}>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>
                Company Health
              </Text>
              <View style={[styles.monthBadge, { backgroundColor: mutedSurface }]}>
                <Text style={[styles.monthBadgeText, { color: theme.textSecondary }]}>
                  This Month
                </Text>
              </View>
            </View>

            <View style={styles.meterList}>
              <View style={styles.meterItem}>
                <View style={styles.meterHeader}>
                  <Text style={[styles.meterLabel, { color: theme.textSecondary }]}>
                    Revenue Collection
                  </Text>
                  <Text style={[styles.meterVal, { color: theme.text }]}>
                    {monthlyRevPct}%
                  </Text>
                </View>
                <View style={[styles.meterTrack, { backgroundColor: mutedSurface }]}>
                  <AnimatedMeterBar percent={monthlyRevPct} color="#4F46E5" active={healthRevealed} />
                </View>
              </View>

              <View style={styles.meterItem}>
                <View style={styles.meterHeader}>
                  <Text style={[styles.meterLabel, { color: theme.textSecondary }]}>
                    Staff Attendance
                  </Text>
                  <Text style={[styles.meterVal, { color: theme.text }]}>
                    {workforce.attendanceRate}%
                  </Text>
                </View>
                <AnimatedSegmentedBar
                  presentPct={presentBarPct}
                  absentPct={absentBarPct}
                  leavePct={leaveBarPct}
                  active={healthRevealed}
                  trackBg={mutedSurface}
                />
                <View style={styles.attLegendRow}>
                  <View style={styles.attLegendItem}>
                    <View style={[styles.attLegendDot, { backgroundColor: '#10B981' }]} />
                    <Text style={[styles.attLegendText, { color: theme.textMuted }]}>
                      Present ({workforce.presentToday})
                    </Text>
                  </View>
                  <View style={styles.attLegendItem}>
                    <View style={[styles.attLegendDot, { backgroundColor: '#EF4444' }]} />
                    <Text style={[styles.attLegendText, { color: theme.textMuted }]}>
                      Absent ({absentToday})
                    </Text>
                  </View>
                  <View style={styles.attLegendItem}>
                    <View style={[styles.attLegendDot, { backgroundColor: '#EAB308' }]} />
                    <Text style={[styles.attLegendText, { color: theme.textMuted }]}>
                      Leave ({workforce.onLeaveToday})
                    </Text>
                  </View>
                </View>
              </View>

              <View style={styles.meterItem}>
                <View style={styles.meterHeader}>
                  <Text style={[styles.meterLabel, { color: theme.textSecondary }]}>
                    Work Completion
                  </Text>
                  <Text style={[styles.meterVal, { color: theme.text }]}>
                    {monthlyWorkPct}%
                  </Text>
                </View>
                <View style={[styles.meterTrack, { backgroundColor: mutedSurface }]}>
                  <AnimatedMeterBar percent={monthlyWorkPct} color={Brand.orange} active={healthRevealed} />
                </View>
              </View>
            </View>
          </ScrollRevealSection>

          {/* Attention */}
          <ScrollRevealSection
            scrollY={scrollY}
            parentOffsetY={tabBodyOffsetY}
            windowHeight={windowHeight}
            style={[
              styles.sectionCard,
              { backgroundColor: surfaceBg, borderColor: surfaceBorder },
              !isDark && styles.cardShadow,
            ]}
          >
            <View style={styles.sectionHeaderRow}>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>
                Attention
              </Text>
              {approvals.totalPending > 3 ? (
                <TouchableOpacity
                  onPress={() => {
                    hapticFeedback.selection();
                    handleSelectTab('APPROVALS');
                  }}
                >
                  <Text style={styles.linkText}>See all ({approvals.totalPending})</Text>
                </TouchableOpacity>
              ) : null}
            </View>

            {urgentItems.length === 0 ? (
              <View style={[styles.clearStateBox, { backgroundColor: mutedSurface }]}>
                <Feather name="check-circle" size={18} color="#10B981" />
                <Text style={[styles.clearStateText, { color: theme.textSecondary }]}>
                  No urgent escalations or pending approvals.
                </Text>
              </View>
            ) : (
              <View style={styles.attentionList}>
                {urgentItems.map((item) => {
                  const accent =
                    item.urgency === 'high'
                      ? '#EF4444'
                      : item.urgency === 'medium'
                        ? '#F59E0B'
                        : '#3B82F6';
                  return (
                    <TouchableOpacity
                      key={`${item.tab}-${item.id}`}
                      style={styles.cleanListRow}
                      onPress={() => {
                        hapticFeedback.selection();
                        onNavigate(item.route);
                      }}
                      activeOpacity={0.75}
                    >
                      <View style={[styles.attentionDot, { backgroundColor: accent }]} />
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[styles.attentionTitle, { color: theme.text }]}
                          numberOfLines={1}
                        >
                          {item.title}
                        </Text>
                        <Text
                          style={[styles.attentionSub, { color: theme.textSecondary }]}
                          numberOfLines={1}
                        >
                          {item.subtitle}
                        </Text>
                      </View>
                      <View style={styles.reviewPill}>
                        <Text style={styles.reviewPillText}>Review</Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </ScrollRevealSection>

          {/* Today's Appointments & Video Meetings */}
          <ScrollRevealSection
            scrollY={scrollY}
            parentOffsetY={tabBodyOffsetY}
            windowHeight={windowHeight}
            style={[
              styles.sectionCard,
              { backgroundColor: surfaceBg, borderColor: surfaceBorder },
              !isDark && styles.cardShadow,
            ]}
          >
            <View style={styles.sectionHeaderRow}>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>
                Today&apos;s Appointments &amp; Calls
              </Text>
              <TouchableOpacity
                onPress={() => {
                  hapticFeedback.selection();
                  onNavigate('/admin/calendar');
                }}
              >
                <Text style={styles.linkText}>See all</Text>
              </TouchableOpacity>
            </View>

            {todayAgenda.length === 0 ? (
              <View style={[styles.clearStateBox, { backgroundColor: mutedSurface }]}>
                <Feather name="calendar" size={16} color={theme.textMuted} />
                <Text style={[styles.clearStateText, { color: theme.textSecondary }]}>
                  No appointments or video meetings today.
                </Text>
              </View>
            ) : (
              <View style={styles.attentionList}>
                {todayAgenda.slice(0, 6).map((item) => {
                  const badgeBg =
                    item.type === 'MEETING'
                      ? 'rgba(37,99,235,0.14)'
                      : item.type === 'APPOINTMENT'
                        ? 'rgba(16,185,129,0.14)'
                        : 'rgba(139,92,246,0.14)';
                  const badgeColor =
                    item.type === 'MEETING'
                      ? '#2563EB'
                      : item.type === 'APPOINTMENT'
                        ? '#059669'
                        : '#7C3AED';
                  const badgeLabel =
                    item.type === 'MEETING'
                      ? 'VIDEO'
                      : item.type === 'APPOINTMENT'
                        ? 'APPT'
                        : 'TASK';
                  return (
                    <View
                      key={item.id}
                      style={styles.cleanListRow}
                    >
                      <View style={[styles.agendaTypeBadge, { backgroundColor: badgeBg }]}>
                        <Text style={[styles.agendaTypeText, { color: badgeColor }]}>
                          {badgeLabel}
                        </Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[styles.attentionTitle, { color: theme.text }]}
                          numberOfLines={1}
                        >
                          {item.title}
                        </Text>
                        <Text
                          style={[styles.attentionSub, { color: theme.textSecondary }]}
                          numberOfLines={1}
                        >
                          {item.subtitle}
                        </Text>
                      </View>
                      <Text
                        style={[
                          styles.agendaTimeText,
                          { color: item.isLive ? '#EF4444' : theme.textMuted },
                        ]}
                      >
                        {item.timeLabel}
                      </Text>
                    </View>
                  );
                })}
              </View>
            )}
          </ScrollRevealSection>

          {/* Low Score Employees Alert (Strictly < -20) */}
          {lowScoreEmployees.length > 0 ? (
            <ScrollRevealSection
              scrollY={scrollY}
              parentOffsetY={tabBodyOffsetY}
              windowHeight={windowHeight}
              style={[
                styles.sectionCard,
                { backgroundColor: surfaceBg, borderColor: surfaceBorder },
                !isDark && styles.cardShadow,
              ]}
            >
              <View style={styles.sectionHeaderRow}>
                <Text style={[styles.sectionTitle, { color: theme.text }]}>
                  Low Score Employees (&lt; -20)
                </Text>
                <TouchableOpacity
                  onPress={() => {
                    hapticFeedback.selection();
                    onNavigate('/admin/employees');
                  }}
                >
                  <Text style={styles.linkText}>See all</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.attentionList}>
                {lowScoreEmployees.slice(0, 5).map((emp) => (
                  <View
                    key={emp.id}
                    style={styles.cleanListRow}
                  >
                    <View style={[styles.attentionDot, { backgroundColor: '#EF4444' }]} />
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[styles.attentionTitle, { color: theme.text }]}
                        numberOfLines={1}
                      >
                        {emp.name}
                      </Text>
                      <Text
                        style={[styles.attentionSub, { color: theme.textSecondary }]}
                        numberOfLines={1}
                      >
                        {emp.role || 'Employee'} • {emp.totalTasks} tasks
                      </Text>
                    </View>
                    <View style={styles.lowScoreBadge}>
                      <Text style={styles.lowScoreBadgeText}>{emp.score}</Text>
                    </View>
                  </View>
                ))}
              </View>
            </ScrollRevealSection>
          ) : null}

          {/* Today's Timeline */}
          <ScrollRevealSection
            scrollY={scrollY}
            parentOffsetY={tabBodyOffsetY}
            windowHeight={windowHeight}
            style={[
              styles.sectionCard,
              { backgroundColor: surfaceBg, borderColor: surfaceBorder },
              !isDark && styles.cardShadow,
            ]}
          >
            <View style={styles.sectionHeaderRow}>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>
                Upcoming Schedule
              </Text>
            </View>

            {schedule.length === 0 ? (
              <View style={[styles.clearStateBox, { backgroundColor: mutedSurface }]}>
                <Feather name="calendar" size={16} color={theme.textMuted} />
                <Text style={[styles.clearStateText, { color: theme.textSecondary }]}>
                  No upcoming events on the calendar.
                </Text>
              </View>
            ) : (
              <View style={styles.timelineWrap}>
                {schedule.slice(0, 4).map((ev, idx) => (
                  <View
                    key={ev.id}
                    style={styles.timelineRow}
                  >
                    <View style={styles.timelineRail}>
                      <View
                        style={[
                          styles.timelineNode,
                          { backgroundColor: ev.isToday ? Brand.orange : '#64748B' },
                        ]}
                      />
                      {idx < Math.min(schedule.length, 4) - 1 ? (
                        <View
                          style={[
                            styles.timelineLine,
                            { backgroundColor: surfaceBorder },
                          ]}
                        />
                      ) : null}
                    </View>
                    <View style={styles.timelineContent}>
                      <Text
                        style={[styles.timelineTime, { color: ev.isToday ? Brand.orange : theme.textMuted }]}
                      >
                        {ev.isToday ? 'TODAY' : formatShortDate(ev.start)} •{' '}
                        {ev.isAllDay ? 'All Day' : formatTimeLabel(ev.start)}
                      </Text>
                      <Text
                        style={[styles.timelineTitle, { color: theme.text }]}
                        numberOfLines={1}
                      >
                        {ev.title}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </ScrollRevealSection>
        </Animated.View>
      ) : null}

      {/* ================= TAB 2: APPROVALS ================= */}
      {activeTab === 'APPROVALS' ? (
        <Animated.View
          key="tab-approvals"
          entering={tabEnteringAnimation}
          layout={LinearTransition.springify().damping(18)}
          style={styles.tabBody}
        >
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterChipsScroll}
          >
            {TRIAGE_TABS.map((tab) => {
              const count =
                tab.key === 'ALL'
                  ? approvals.totalPending
                  : approvals.counts[tab.key] || 0;
              const active = triageFilter === tab.key;
              return (
                <TouchableOpacity
                  key={tab.key}
                  style={[
                    styles.filterChip,
                    {
                      backgroundColor: active ? theme.text : surfaceBg,
                      borderColor: active ? theme.text : surfaceBorder,
                    },
                  ]}
                  onPress={() => {
                    hapticFeedback.selection();
                    setTriageFilter(tab.key);
                  }}
                  activeOpacity={0.8}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      { color: active ? (isDark ? '#111827' : '#FFFFFF') : theme.textSecondary },
                    ]}
                  >
                    {tab.label} ({count})
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {filteredApprovals.length === 0 ? (
            <View style={[styles.clearStateBox, { backgroundColor: mutedSurface }]}>
              <Feather name="check-circle" size={18} color="#10B981" />
              <Text style={[styles.clearStateText, { color: theme.textSecondary }]}>
                Nothing pending in this category.
              </Text>
            </View>
          ) : (
            <View style={styles.approvalsListWrap}>
              {filteredApprovals.slice(0, 12).map((item, idx, arr) => {
                const accent =
                  item.urgency === 'high'
                    ? '#EF4444'
                    : item.urgency === 'medium'
                      ? '#F59E0B'
                      : '#3B82F6';
                const isLast = idx === arr.length - 1;
                return (
                  <TouchableOpacity
                    key={`${item.tab}-${item.id}`}
                    style={[
                      styles.approvalsListRow,
                      !isLast && {
                        borderBottomWidth: 1,
                        borderBottomColor: surfaceBorder,
                      },
                    ]}
                    onPress={() => {
                      hapticFeedback.selection();
                      onNavigate(item.route);
                    }}
                    activeOpacity={0.75}
                  >
                    <View style={[styles.attentionDot, { backgroundColor: accent }]} />
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[styles.attentionTitle, { color: theme.text }]}
                        numberOfLines={1}
                      >
                        {item.title}
                      </Text>
                      <Text
                        style={[styles.attentionSub, { color: theme.textSecondary }]}
                        numberOfLines={1}
                      >
                        {item.subtitle}
                      </Text>
                      {item.meta ? (
                        <Text
                          style={[styles.approvalsListMeta, { color: theme.textMuted }]}
                          numberOfLines={1}
                        >
                          {item.meta}
                        </Text>
                      ) : null}
                    </View>
                    <View style={styles.approvalsListRight}>
                      <Text style={[styles.approvalsListStatus, { color: accent }]}>
                        {item.statusLabel}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </Animated.View>
      ) : null}

      {/* ================= TAB 3: FINANCE ================= */}
      {activeTab === 'FINANCE' ? (
        <Animated.View
          key="tab-finance"
          entering={tabEnteringAnimation}
          layout={LinearTransition.springify().damping(18)}
          style={styles.tabBody}
        >
          {/* Period Selector */}
          <View style={[styles.segmentTrack, { backgroundColor: mutedSurface }]}>
            {TIMEFRAMES.map((tf) => {
              const active = timeframe === tf.key;
              return (
                <TouchableOpacity
                  key={tf.key}
                  style={[
                    styles.segmentItem,
                    active && [styles.segmentItemActive, { backgroundColor: surfaceBg }],
                  ]}
                  onPress={() => {
                    if (!active) {
                      hapticFeedback.selection();
                      onTimeframeChange(tf.key);
                    }
                  }}
                  activeOpacity={0.85}
                >
                  <Text
                    style={[
                      styles.segmentText,
                      {
                        color: active ? theme.text : theme.textSecondary,
                        fontWeight: active ? '800' : '600',
                      },
                    ]}
                  >
                    {tf.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Financial Ledger */}
          <View
            style={[
              styles.sectionCard,
              { backgroundColor: surfaceBg, borderColor: surfaceBorder },
            ]}
          >
            <Text style={[styles.microTag, { color: theme.textMuted }]}>
              COLLECTED REVENUE
            </Text>
            <Text style={[styles.financeHeroAmount, { color: theme.text }]}>
              {formatInrFull(cashHeadline)}
            </Text>

            <View style={styles.ledgerGrid}>
              <View style={[styles.ledgerCell, { backgroundColor: mutedSurface }]}>
                <Text style={[styles.ledgerLabel, { color: theme.textSecondary }]}>
                  Expected
                </Text>
                <Text style={[styles.ledgerVal, { color: theme.text }]}>
                  {formatInrCompact(financial.expectedRevenue)}
                </Text>
              </View>
              <View style={[styles.ledgerCell, { backgroundColor: mutedSurface }]}>
                <Text style={[styles.ledgerLabel, { color: theme.textSecondary }]}>
                  Outstanding
                </Text>
                <Text style={[styles.ledgerVal, { color: '#D97706' }]}>
                  {formatInrCompact(financial.outstandingRevenue)}
                </Text>
              </View>
              <View style={[styles.ledgerCell, { backgroundColor: mutedSurface }]}>
                <Text style={[styles.ledgerLabel, { color: theme.textSecondary }]}>
                  Payroll Cost
                </Text>
                <Text style={[styles.ledgerVal, { color: theme.text }]}>
                  {formatInrCompact(financial.payrollActualCost)}
                </Text>
              </View>
              <View style={[styles.ledgerCell, { backgroundColor: mutedSurface }]}>
                <Text style={[styles.ledgerLabel, { color: theme.textSecondary }]}>
                  Net Margin
                </Text>
                <Text
                  style={[
                    styles.ledgerVal,
                    {
                      color:
                        financial.grossMarginPayroll >= 0 ? '#10B981' : '#EF4444',
                    },
                  ]}
                >
                  {formatInrCompact(financial.grossMarginPayroll)}
                </Text>
              </View>
            </View>
          </View>

          {/* CRM & Clients */}
          <View
            style={[
              styles.sectionCard,
              { backgroundColor: surfaceBg, borderColor: surfaceBorder },
            ]}
          >
            <View style={styles.sectionHeaderRow}>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>
                CRM & Clients
              </Text>
              <TouchableOpacity onPress={() => onNavigate('/admin/crm')}>
                <Text style={styles.linkText}>Open CRM</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.crmRow}>
              <View style={[styles.crmPill, { backgroundColor: mutedSurface }]}>
                <Text style={[styles.ledgerLabel, { color: theme.textSecondary }]}>
                  Open Pipeline
                </Text>
                <Text style={[styles.ledgerVal, { color: '#0284C7' }]}>
                  {formatInrCompact(growth.openPipelineAmount)}
                </Text>
              </View>
              <View style={[styles.crmPill, { backgroundColor: mutedSurface }]}>
                <Text style={[styles.ledgerLabel, { color: theme.textSecondary }]}>
                  Active Clients
                </Text>
                <Text style={[styles.ledgerVal, { color: theme.text }]}>
                  {growth.activeClients}/{growth.totalClients}
                </Text>
              </View>
            </View>
          </View>

          {/* Recent Payments */}
          {recentPayments.length > 0 ? (
            <View
              style={[
                styles.sectionCard,
                { backgroundColor: surfaceBg, borderColor: surfaceBorder },
              ]}
            >
              <View style={styles.sectionHeaderRow}>
                <Text style={[styles.sectionTitle, { color: theme.text }]}>
                  Recent Receipts
                </Text>
                <TouchableOpacity onPress={() => onNavigate('/admin/payments')}>
                  <Text style={styles.linkText}>All Payments</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.attentionList}>
                {recentPayments.slice(0, 4).map((p) => (
                  <TouchableOpacity
                    key={p.id}
                    style={[styles.attentionRow, { backgroundColor: mutedSurface }]}
                    onPress={() => onNavigate('/admin/payments')}
                    activeOpacity={0.8}
                  >
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[styles.attentionTitle, { color: theme.text }]}
                        numberOfLines={1}
                      >
                        {p.clientName}
                      </Text>
                      <Text style={[styles.attentionSub, { color: theme.textSecondary }]}>
                        {formatShortDate(p.paymentDate)} • {p.paymentMode}
                      </Text>
                    </View>
                    <Text style={[styles.paymentAmount, { color: '#10B981' }]}>
                      +{formatInrFull(p.amount)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          ) : null}
        </Animated.View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    gap: 16,
  },
  shiftCard: {
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
  },
  cardShadow: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  glowCardShadow: {
    shadowColor: Brand.orange,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.22,
    shadowRadius: 12,
    elevation: 4,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  kpiGridCardWrap: {
    width: '48.5%',
  },
  kpiGridCard: {
    width: '100%',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
  },
  kpiGridTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  kpiIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  kpiPillText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  kpiValueSub: {
    fontSize: 14,
    fontWeight: '700',
  },
  queueStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
  },
  queueStripLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  queueStripTitle: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  queueStripSub: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 1,
  },
  queueStripCount: {
    fontSize: 20,
    fontWeight: '900',
  },
  cleanListRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 9,
    paddingHorizontal: 2,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingTop: 4,
  },
  identityWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    flex: 1,
  },
  avatarCircle: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  microTag: {
    fontSize: 11,
    fontWeight: '600',
  },
  execName: {
    fontSize: 19,
    fontWeight: '800',
    letterSpacing: -0.3,
    marginTop: 1,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  circleIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  dotBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: '#EF4444',
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotBadgeText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    fontWeight: '800',
  },
  segmentTrack: {
    flexDirection: 'row',
    borderRadius: 14,
    padding: 4,
    gap: 4,
    position: 'relative',
  },
  segmentSlidingBg: {
    position: 'absolute',
    top: 4,
    bottom: 4,
    left: 4,
    borderRadius: 11,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  segmentItem: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentItemActive: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  segmentText: {
    fontSize: 12.5,
  },
  tabBody: {
    gap: 14,
  },
  kpiCarousel: {
    gap: 10,
    paddingRight: 4,
  },
  kpiStoryCard: {
    width: 154,
    borderRadius: 20,
    padding: 15,
    borderWidth: 1,
  },
  kpiStoryTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  kpiTag: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  kpiValue: {
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: -0.4,
  },
  kpiLabel: {
    fontSize: 11.5,
    fontWeight: '600',
    marginTop: 4,
  },
  sectionCard: {
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 15.5,
    fontWeight: '800',
    marginBottom: 10,
  },
  linkText: {
    color: Brand.orange,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 10,
  },
  meterList: {
    gap: 12,
  },
  meterItem: {
    gap: 6,
  },
  meterHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  meterLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  meterVal: {
    fontSize: 12,
    fontWeight: '800',
  },
  meterTrack: {
    height: 7,
    borderRadius: 4,
    overflow: 'hidden',
  },
  meterFill: {
    height: '100%',
    borderRadius: 4,
  },
  meterShimmer: {
    width: 48,
    height: '100%',
    backgroundColor: 'rgba(255,255,255,0.38)',
    borderRadius: 4,
  },
  monthBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    marginBottom: 10,
  },
  monthBadgeText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  segmentedTrack: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    flexDirection: 'row',
  },
  segmentedPiece: {
    height: '100%',
  },
  attLegendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 2,
  },
  attLegendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  attLegendDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  attLegendText: {
    fontSize: 10.5,
    fontWeight: '600',
  },
  clearStateBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    borderRadius: 14,
  },
  clearStateText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  attentionList: {
    gap: 8,
  },
  attentionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 14,
  },
  attentionDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  attentionTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  attentionSub: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 2,
  },
  reviewPill: {
    backgroundColor: primaryAlpha(0.14),
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  reviewPillText: {
    color: Brand.orange,
    fontSize: 11,
    fontWeight: '800',
  },
  agendaTypeBadge: {
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 7,
  },
  agendaTypeText: {
    fontSize: 9.5,
    fontWeight: '800',
  },
  agendaTimeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  lowScoreBadge: {
    backgroundColor: 'rgba(239,68,68,0.14)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  lowScoreBadgeText: {
    color: '#EF4444',
    fontSize: 12,
    fontWeight: '800',
  },
  timelineWrap: {
    gap: 2,
  },
  timelineRow: {
    flexDirection: 'row',
    gap: 12,
    minHeight: 48,
  },
  timelineRail: {
    width: 14,
    alignItems: 'center',
  },
  timelineNode: {
    width: 9,
    height: 9,
    borderRadius: 5,
    marginTop: 4,
  },
  timelineLine: {
    width: 2,
    flex: 1,
    marginVertical: 4,
  },
  timelineContent: {
    flex: 1,
    paddingBottom: 12,
  },
  timelineTime: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  timelineTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    marginTop: 2,
  },
  filterChipsScroll: {
    gap: 8,
  },
  approvalsListWrap: {
    paddingHorizontal: 2,
  },
  approvalsListRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 13,
  },
  approvalsListMeta: {
    fontSize: 10.5,
    fontWeight: '500',
    marginTop: 2,
  },
  approvalsListRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  approvalsListStatus: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  filterChip: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  financeHeroAmount: {
    fontSize: 30,
    fontWeight: '900',
    letterSpacing: -0.6,
    marginTop: 4,
    marginBottom: 16,
  },
  ledgerGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  ledgerCell: {
    width: '48.6%',
    borderRadius: 14,
    padding: 12,
  },
  ledgerLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  ledgerVal: {
    fontSize: 16,
    fontWeight: '800',
    marginTop: 3,
  },
  crmRow: {
    flexDirection: 'row',
    gap: 8,
  },
  crmPill: {
    flex: 1,
    borderRadius: 14,
    padding: 12,
  },
  paymentAmount: {
    fontSize: 13,
    fontWeight: '800',
  },
});
