// Breadcrumb: bas_mobile/src/components/common/Skeleton.tsx

import React, { useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  Animated,
  Easing,
  StyleProp,
  ViewStyle,
  DimensionValue,
  ScrollView,
} from 'react-native';
import { useTheme } from '../../hooks/useTheme';
import { primaryAlpha } from '@/constants/theme';

export interface SkeletonBoxProps {
  width?: DimensionValue;
  height?: number;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
  variant?: 'rect' | 'circle' | 'text';
  color?: string;
}

/**
 * Single animated skeleton placeholder with smooth shimmer breathing wave
 */
export const SkeletonBox: React.FC<SkeletonBoxProps> = ({
  width = '100%',
  height = 16,
  borderRadius = 6,
  style,
  variant = 'rect',
  color,
}) => {
  const { isDark } = useTheme();
  const shimmerAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(shimmerAnim, {
          toValue: 1,
          duration: 850,
          easing: Easing.bezier(0.4, 0, 0.6, 1),
          useNativeDriver: true,
        }),
        Animated.timing(shimmerAnim, {
          toValue: 0,
          duration: 850,
          easing: Easing.bezier(0.4, 0, 0.6, 1),
          useNativeDriver: true,
        }),
      ])
    );
    pulse.start();
    return () => pulse.stop();
  }, [shimmerAnim]);

  const opacity = shimmerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [isDark ? 0.35 : 0.45, isDark ? 0.85 : 0.95],
  });

  const defaultBg = color || (isDark ? '#262830' : '#e2e8f0');
  const computedRadius =
    variant === 'circle' && typeof height === 'number'
      ? height / 2
      : variant === 'text'
        ? 4
        : borderRadius;

  return (
    <Animated.View
      style={[
        {
          width,
          height,
          borderRadius: computedRadius,
          backgroundColor: defaultBg,
          opacity,
        },
        style,
      ]}
    />
  );
};

export const SkeletonCircle: React.FC<{
  size?: number;
  style?: StyleProp<ViewStyle>;
}> = ({ size = 44, style }) => (
  <SkeletonBox
    width={size}
    height={size}
    borderRadius={size / 2}
    variant="circle"
    style={style}
  />
);

export const SkeletonLine: React.FC<{
  width?: DimensionValue;
  height?: number;
  style?: StyleProp<ViewStyle>;
}> = ({ width = '100%', height = 14, style }) => (
  <SkeletonBox width={width} height={height} variant="text" style={style} />
);

/**
 * Card container for skeleton groups
 */
export const SkeletonCard: React.FC<{
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
}> = ({ style, children }) => {
  const { isDark } = useTheme();
  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: isDark ? '#141414' : '#ffffff',
          borderColor: isDark ? '#262626' : '#f1f5f9',
        },
        style,
      ]}
    >
      {children}
    </View>
  );
};

// ---------------------------------------------------------------------------
// PRESET SKELETON LAYOUTS
// ---------------------------------------------------------------------------

/**
 * Home Module Skeleton (Hero, Punch dial, score card, leave metrics, quick hub)
 */
export const HomeSkeleton: React.FC<{ style?: StyleProp<ViewStyle> }> = ({ style }) => {
  const { isDark } = useTheme();

  return (
    <ScrollView
      style={[styles.container, style]}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      {/* 1. Header Greeting & Profile Avatar */}
      <View style={styles.homeHeaderRow}>
        <View style={{ flex: 1 }}>
          <SkeletonLine width={90} height={13} style={{ marginBottom: 6 }} />
          <SkeletonLine width={160} height={22} />
        </View>
        <SkeletonCircle size={44} />
      </View>

      {/* 2. Closest Due Task Slider Card */}
      <SkeletonCard style={{ padding: 16, marginBottom: 16 }}>
        <View style={styles.rowBetween}>
          <SkeletonBox width={85} height={20} borderRadius={10} />
          <SkeletonBox width={65} height={14} />
        </View>
        <SkeletonLine width="80%" height={17} style={{ marginTop: 12, marginBottom: 8 }} />
        <SkeletonLine width="55%" height={13} style={{ marginBottom: 12 }} />
        <View style={styles.rowBetween}>
          <SkeletonBox width={100} height={14} />
          <SkeletonBox width={90} height={28} borderRadius={14} />
        </View>
      </SkeletonCard>

      {/* 3. Shift Attendance Card with Tactile Dial */}
      <SkeletonCard style={{ padding: 18, marginBottom: 16 }}>
        <View style={styles.rowBetween}>
          <SkeletonBox width={120} height={16} />
          <SkeletonBox width={75} height={22} borderRadius={11} />
        </View>
        <View style={[styles.rowBetween, { marginTop: 16, alignItems: 'center' }]}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            <SkeletonLine width={100} height={12} style={{ marginBottom: 6 }} />
            <SkeletonLine width={140} height={18} style={{ marginBottom: 8 }} />
            <SkeletonLine width={180} height={13} style={{ marginBottom: 12 }} />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <SkeletonBox width={70} height={24} borderRadius={6} />
              <SkeletonBox width={70} height={24} borderRadius={6} />
            </View>
          </View>
          {/* Circular Punch Button Chassis Skeleton */}
          <View
            style={[
              styles.punchDialChassis,
              {
                backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                borderColor: isDark ? '#262626' : '#e2e8f0',
              },
            ]}
          >
            <SkeletonCircle size={76} />
          </View>
        </View>
      </SkeletonCard>

      {/* 4. Overall Score & Attendance Combined Border Card */}
      <SkeletonCard
        style={{
          padding: 16,
          marginBottom: 16,
          borderColor: isDark ? primaryAlpha(0.28) : '#fed7aa',
        }}
      >
        <View style={styles.rowBetween}>
          <SkeletonBox width={140} height={16} />
          <SkeletonBox width={80} height={20} borderRadius={10} />
        </View>
        <View style={[styles.rowBetween, { marginTop: 14 }]}>
          <SkeletonBox width="48%" height={68} borderRadius={10} />
          <SkeletonBox width="48%" height={68} borderRadius={10} />
        </View>
      </SkeletonCard>

      {/* 5. 4-Grid Metrics (Leave, Claims, Pending Tasks, Penalties) */}
      <View style={styles.grid2x2}>
        {[1, 2, 3, 4].map((i) => (
          <SkeletonCard key={i} style={styles.gridCard}>
            <View style={styles.rowBetween}>
              <SkeletonCircle size={32} />
              <SkeletonBox width={40} height={14} borderRadius={7} />
            </View>
            <SkeletonLine width={60} height={22} style={{ marginTop: 12, marginBottom: 4 }} />
            <SkeletonLine width={80} height={12} />
          </SkeletonCard>
        ))}
      </View>

      {/* 6. Quick Services Hub (8-icon grid) */}
      <SkeletonCard
        style={{
          padding: 16,
          marginBottom: 20,
          borderColor: isDark ? primaryAlpha(0.28) : '#fed7aa',
        }}
      >
        <SkeletonBox width={150} height={14} style={{ marginBottom: 16 }} />
        <View style={styles.hubGrid}>
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <View key={i} style={styles.hubCol}>
              <SkeletonCircle size={40} style={{ marginBottom: 6 }} />
              <SkeletonLine width={44} height={10} />
            </View>
          ))}
        </View>
      </SkeletonCard>
    </ScrollView>
  );
};

/**
 * List / Records Module Skeleton
 * Used by: Tasks, Approvals, Leads, Claims, Penalties, Activities, Assets, Contacts, FMS, etc.
 */
export const ListSkeleton: React.FC<{
  count?: number;
  style?: StyleProp<ViewStyle>;
}> = ({ count = 5, style }) => {
  return (
    <ScrollView
      style={[styles.container, style]}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      {/* Filter Tabs / Search Pill Skeleton */}
      <View style={styles.filterRow}>
        <SkeletonBox width={84} height={32} borderRadius={16} />
        <SkeletonBox width={92} height={32} borderRadius={16} />
        <SkeletonBox width={76} height={32} borderRadius={16} />
        <SkeletonBox width={88} height={32} borderRadius={16} />
      </View>

      {/* List Card Skeletons */}
      {Array.from({ length: count }).map((_, index) => (
        <SkeletonCard key={index} style={styles.listCard}>
          <View style={styles.rowBetween}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <SkeletonBox width={72} height={20} borderRadius={10} />
              <SkeletonBox width={85} height={14} />
            </View>
            <SkeletonCircle size={18} />
          </View>

          <SkeletonLine width="85%" height={16} style={{ marginTop: 12, marginBottom: 8 }} />
          <SkeletonLine width="60%" height={13} style={{ marginBottom: 12 }} />

          <View style={[styles.rowBetween, { marginTop: 4 }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <SkeletonCircle size={22} />
              <SkeletonLine width={80} height={12} />
            </View>
            <SkeletonBox width={70} height={24} borderRadius={12} />
          </View>
        </SkeletonCard>
      ))}
    </ScrollView>
  );
};

/**
 * Attendance Module Skeleton
 */
export const AttendanceSkeleton: React.FC<{ style?: StyleProp<ViewStyle> }> = ({ style }) => {
  return (
    <ScrollView
      style={[styles.container, style]}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      {/* Top Date & Mode Pill */}
      <View style={styles.rowBetween}>
        <SkeletonLine width={140} height={20} />
        <SkeletonBox width={100} height={26} borderRadius={13} />
      </View>

      {/* Hero Circular Dial Clock */}
      <View style={styles.clockHeroCenter}>
        <SkeletonCircle size={150} style={{ marginVertical: 18 }} />
        <SkeletonLine width={130} height={24} style={{ marginBottom: 8 }} />
        <SkeletonLine width={170} height={14} />
      </View>

      {/* IN / OUT Timing Chips */}
      <View style={[styles.rowBetween, { marginVertical: 16 }]}>
        <SkeletonBox width="48%" height={56} borderRadius={12} />
        <SkeletonBox width="48%" height={56} borderRadius={12} />
      </View>

      {/* 4-Stat Metric Row */}
      <View style={styles.grid2x2}>
        {[1, 2, 3, 4].map((i) => (
          <SkeletonCard key={i} style={[styles.gridCard, { padding: 12 }]}>
            <SkeletonLine width={50} height={22} style={{ marginBottom: 4 }} />
            <SkeletonLine width={75} height={11} />
          </SkeletonCard>
        ))}
      </View>

      {/* Monthly Attendance Calendar Card */}
      <SkeletonCard style={{ padding: 16, marginTop: 14 }}>
        <SkeletonLine width={140} height={16} style={{ marginBottom: 14 }} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 }}>
          {[1, 2, 3, 4, 5, 6, 7].map((d) => (
            <SkeletonBox key={d} width={34} height={34} borderRadius={8} />
          ))}
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 }}>
          {[1, 2, 3, 4, 5, 6, 7].map((d) => (
            <SkeletonBox key={d} width={34} height={34} borderRadius={8} />
          ))}
        </View>
      </SkeletonCard>
    </ScrollView>
  );
};

/**
 * Calendar Module Skeleton
 */
export const CalendarSkeleton: React.FC<{ style?: StyleProp<ViewStyle> }> = ({ style }) => {
  return (
    <ScrollView
      style={[styles.container, style]}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      {/* Month & Nav Controls */}
      <View style={[styles.rowBetween, { marginBottom: 16 }]}>
        <SkeletonLine width={120} height={22} />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <SkeletonBox width={32} height={32} borderRadius={16} />
          <SkeletonBox width={32} height={32} borderRadius={16} />
        </View>
      </View>

      {/* Calendar Grid Box */}
      <SkeletonCard style={{ padding: 14, marginBottom: 16 }}>
        <View style={[styles.rowBetween, { marginBottom: 12 }]}>
          {[1, 2, 3, 4, 5, 6, 7].map((i) => (
            <SkeletonBox key={i} width={32} height={14} />
          ))}
        </View>
        {[1, 2, 3, 4].map((row) => (
          <View key={row} style={[styles.rowBetween, { marginBottom: 10 }]}>
            {[1, 2, 3, 4, 5, 6, 7].map((col) => (
              <SkeletonBox key={col} width={34} height={34} borderRadius={8} />
            ))}
          </View>
        ))}
      </SkeletonCard>

      {/* Selected Day Agenda Items */}
      <SkeletonLine width={110} height={16} style={{ marginBottom: 12 }} />
      {[1, 2, 3].map((item) => (
        <SkeletonCard key={item} style={{ padding: 14, marginBottom: 10 }}>
          <View style={styles.rowBetween}>
            <SkeletonBox width={80} height={18} borderRadius={9} />
            <SkeletonLine width={60} height={12} />
          </View>
          <SkeletonLine width="75%" height={15} style={{ marginTop: 8, marginBottom: 4 }} />
          <SkeletonLine width="50%" height={12} />
        </SkeletonCard>
      ))}
    </ScrollView>
  );
};

/**
 * Chat Module Skeleton
 */
export const ChatSkeleton: React.FC<{ style?: StyleProp<ViewStyle> }> = ({ style }) => {
  return (
    <ScrollView
      style={[styles.container, style]}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      {/* Search Input Bar */}
      <SkeletonBox width="100%" height={42} borderRadius={21} style={{ marginBottom: 14 }} />

      {/* Filter Tabs */}
      <View style={[styles.filterRow, { marginBottom: 14 }]}>
        <SkeletonBox width={70} height={28} borderRadius={14} />
        <SkeletonBox width={85} height={28} borderRadius={14} />
        <SkeletonBox width={75} height={28} borderRadius={14} />
      </View>

      {/* Chat Thread Rows */}
      {[1, 2, 3, 4, 5, 6].map((i) => (
        <View key={i} style={styles.chatThreadRow}>
          <SkeletonCircle size={50} style={{ marginRight: 12 }} />
          <View style={{ flex: 1 }}>
            <View style={[styles.rowBetween, { marginBottom: 6 }]}>
              <SkeletonLine width="45%" height={15} />
              <SkeletonLine width={45} height={11} />
            </View>
            <SkeletonLine width="75%" height={13} />
          </View>
        </View>
      ))}
    </ScrollView>
  );
};

/**
 * Chat Message Feed Skeleton (Alternating left/right speech bubbles)
 */
export const ChatMessageSkeleton: React.FC<{ style?: StyleProp<ViewStyle> }> = ({ style }) => {
  return (
    <View style={[{ padding: 16, gap: 12 }, style]}>
      <View style={{ alignSelf: 'flex-start', maxWidth: '75%', width: '60%' }}>
        <SkeletonBox height={42} borderRadius={16} />
      </View>
      <View style={{ alignSelf: 'flex-end', maxWidth: '75%', width: '45%' }}>
        <SkeletonBox height={36} borderRadius={16} />
      </View>
      <View style={{ alignSelf: 'flex-start', maxWidth: '80%', width: '70%' }}>
        <SkeletonBox height={54} borderRadius={16} />
      </View>
      <View style={{ alignSelf: 'flex-end', maxWidth: '75%', width: '55%' }}>
        <SkeletonBox height={42} borderRadius={16} />
      </View>
      <View style={{ alignSelf: 'flex-start', maxWidth: '70%', width: '40%' }}>
        <SkeletonBox height={36} borderRadius={16} />
      </View>
      <View style={{ alignSelf: 'flex-end', maxWidth: '80%', width: '68%' }}>
        <SkeletonBox height={50} borderRadius={16} />
      </View>
    </View>
  );
};

/**
 * Dashboard Module Skeleton (Admin / Client Dashboard)
 */
export const DashboardSkeleton: React.FC<{ style?: StyleProp<ViewStyle> }> = ({ style }) => {
  return (
    <ScrollView
      style={[styles.container, style]}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      {/* Top Header Row */}
      <View style={[styles.rowBetween, { marginBottom: 16 }]}>
        <View style={{ flex: 1 }}>
          <SkeletonLine width={100} height={13} style={{ marginBottom: 6 }} />
          <SkeletonLine width={170} height={22} />
        </View>
        <SkeletonCircle size={40} />
      </View>

      {/* Key Metrics 2x2 Grid */}
      <View style={styles.grid2x2}>
        {[1, 2, 3, 4].map((i) => (
          <SkeletonCard key={i} style={styles.gridCard}>
            <View style={styles.rowBetween}>
              <SkeletonCircle size={32} />
              <SkeletonBox width={40} height={14} borderRadius={7} />
            </View>
            <SkeletonLine width={55} height={24} style={{ marginTop: 12, marginBottom: 4 }} />
            <SkeletonLine width={85} height={12} />
          </SkeletonCard>
        ))}
      </View>

      {/* Chart Section Card */}
      <SkeletonCard style={{ padding: 16, marginVertical: 14 }}>
        <View style={[styles.rowBetween, { marginBottom: 14 }]}>
          <SkeletonLine width={130} height={16} />
          <SkeletonBox width={70} height={20} borderRadius={10} />
        </View>
        <SkeletonBox width="100%" height={150} borderRadius={8} />
      </SkeletonCard>

      {/* Recent Activity List */}
      <SkeletonLine width={120} height={16} style={{ marginBottom: 10 }} />
      {[1, 2, 3].map((i) => (
        <SkeletonCard key={i} style={{ padding: 14, marginBottom: 10 }}>
          <View style={styles.rowBetween}>
            <SkeletonLine width="60%" height={15} />
            <SkeletonLine width={50} height={11} />
          </View>
          <SkeletonLine width="80%" height={12} style={{ marginTop: 6 }} />
        </SkeletonCard>
      ))}
    </ScrollView>
  );
};

/**
 * Profile / Detail Module Skeleton
 */
export const ProfileSkeleton: React.FC<{ style?: StyleProp<ViewStyle> }> = ({ style }) => {
  return (
    <ScrollView
      style={[styles.container, style]}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      {/* Profile Avatar & Hero */}
      <View style={{ alignItems: 'center', marginVertical: 16 }}>
        <SkeletonCircle size={84} style={{ marginBottom: 12 }} />
        <SkeletonLine width={150} height={20} style={{ marginBottom: 6 }} />
        <SkeletonBox width={90} height={22} borderRadius={11} />
      </View>

      {/* Information Cards */}
      {[1, 2, 3].map((sec) => (
        <SkeletonCard key={sec} style={{ padding: 16, marginBottom: 14 }}>
          <SkeletonLine width={110} height={15} style={{ marginBottom: 12 }} />
          {[1, 2, 3].map((row) => (
            <View key={row} style={[styles.rowBetween, { paddingVertical: 8 }]}>
              <SkeletonLine width="35%" height={13} />
              <SkeletonLine width="50%" height={13} />
            </View>
          ))}
        </SkeletonCard>
      ))}
    </ScrollView>
  );
};

// ---------------------------------------------------------------------------
// UNIVERSAL SKELETON LOADER
// ---------------------------------------------------------------------------

export type SkeletonType =
  | 'home'
  | 'list'
  | 'attendance'
  | 'calendar'
  | 'chat'
  | 'chat-messages'
  | 'dashboard'
  | 'profile'
  | 'card';

export interface SkeletonLoaderProps {
  type?: SkeletonType;
  count?: number;
  style?: StyleProp<ViewStyle>;
}

export const SkeletonLoader: React.FC<SkeletonLoaderProps> = ({
  type = 'list',
  count = 5,
  style,
}) => {
  switch (type) {
    case 'home':
      return <HomeSkeleton style={style} />;
    case 'attendance':
      return <AttendanceSkeleton style={style} />;
    case 'calendar':
      return <CalendarSkeleton style={style} />;
    case 'chat':
      return <ChatSkeleton style={style} />;
    case 'chat-messages':
      return <ChatMessageSkeleton style={style} />;
    case 'dashboard':
      return <DashboardSkeleton style={style} />;
    case 'profile':
      return <ProfileSkeleton style={style} />;
    case 'list':
    default:
      return <ListSkeleton count={count} style={style} />;
  }
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 110,
  },
  card: {
    borderRadius: 14,
    borderWidth: 1,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  homeHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    marginBottom: 12,
  },
  punchDialChassis: {
    width: 90,
    height: 90,
    borderRadius: 45,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clockHeroCenter: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 10,
  },
  grid2x2: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 16,
  },
  gridCard: {
    width: '48%',
    padding: 14,
  },
  hubGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  hubCol: {
    width: '25%',
    alignItems: 'center',
    paddingVertical: 10,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  listCard: {
    padding: 16,
    marginBottom: 12,
  },
  chatThreadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: 'rgba(150,150,150,0.15)',
  },
});
