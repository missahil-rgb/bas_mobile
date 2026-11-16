// Breadcrumb: bas_mobile/src/components/staff/home/StaffTaskCarousel.tsx

import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  useWindowDimensions,
  NativeSyntheticEvent,
  NativeScrollEvent,
  Platform,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Brand } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import { useAuth } from '../../../context/AuthContext';
import { EnhancedFmsTask } from '../../../staff/utils/staffHelpers';
import { getEffectiveDueDate, DelegationTask } from '../tasks/taskTabService';
import { fmsService } from '../../../services/fmsService';

export interface UnifiedSlideTask {
  id: string;
  originalId: string;
  type: 'FMS' | 'DELEGATION';
  title: string;
  subtitle: string;
  dueDateStr: string;
  timestamp: number;
  dueFormatted: string;
  clientName?: string;
  departmentName?: string;
  priority?: string;
  status?: string;
  route: string;
  raw: any;
}

interface StaffTaskCarouselProps {
  fmsTasks?: EnhancedFmsTask[];
  delegationTasks?: any[];
  onTaskPress?: (task: UnifiedSlideTask) => void;
}

export const StaffTaskCarousel: React.FC<StaffTaskCarouselProps> = ({
  fmsTasks = [],
  delegationTasks = [],
  onTaskPress,
}) => {
  const router = useRouter();
  const { theme, isDark } = useTheme();
  const { token, apiUrl } = useAuth();
  const { width: windowWidth } = useWindowDimensions();

  // Full available width inside contentContainer (paddingHorizontal: 16 on each side = -32)
  const cardWidth = Math.max(280, windowWidth - 32);

  const flatListRef = useRef<FlatList<UnifiedSlideTask>>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const isUserInteracting = useRef(false);

  // Pre-load lookups for client/department name resolution
  useEffect(() => {
    if (token && apiUrl) {
      fmsService.loadLookups(apiUrl, token).catch(() => {});
    }
  }, [token, apiUrl]);

  // Format date helper
  const formatDueDateTime = (dateStr?: string) => {
    if (!dateStr) return 'No due date';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return 'No due date';
      const now = new Date();
      const isToday =
        d.getDate() === now.getDate() &&
        d.getMonth() === now.getMonth() &&
        d.getFullYear() === now.getFullYear();

      if (isToday) {
        return `Today, ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
      }

      const tomorrow = new Date(now);
      tomorrow.setDate(tomorrow.getDate() + 1);
      const isTomorrow =
        d.getDate() === tomorrow.getDate() &&
        d.getMonth() === tomorrow.getMonth() &&
        d.getFullYear() === tomorrow.getFullYear();

      if (isTomorrow) {
        return `Tomorrow, ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
      }

      return d.toLocaleDateString('en-US', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return 'No due date';
    }
  };

  // Compile and sort the top 5 closest due date tasks (delegation + FMS)
  const slides: UnifiedSlideTask[] = useMemo(() => {
    const list: UnifiedSlideTask[] = [];
    const clientMap = fmsService.getClientMap();
    const deptMap = fmsService.getDepartmentMap();

    // 1. Process FMS Tasks
    fmsTasks.forEach((t) => {
      const dueDateStr =
        t.plannedEndDate || t.plannedDate || t.dueDate || t.createdAt || '';
      const timestamp = dueDateStr
        ? new Date(dueDateStr).getTime()
        : Number.MAX_SAFE_INTEGER;

      // Resolve client and department names from headerData
      let clientName = '';
      let departmentName = '';
      if (t.instance?.headerData && typeof t.instance.headerData === 'object') {
        for (const [k, v] of Object.entries(t.instance.headerData)) {
          if (!v || typeof v !== 'string') continue;
          const normKey = k.toLowerCase().replace(/[_-\s]/g, '');

          if (!clientName && (normKey.includes('client') || normKey.includes('customer'))) {
            clientName = clientMap[v] || v;
          }
          if (!departmentName && (normKey.includes('department') || normKey.includes('dept'))) {
            departmentName = deptMap[v] || v;
          }
        }
      }

      // If clientName/departmentName still look like raw UUIDs, cleanse or format
      if (clientName && /^[0-9a-fA-F-]{20,}$/.test(clientName)) {
        clientName = clientMap[clientName] || '';
      }
      if (departmentName && /^[0-9a-fA-F-]{20,}$/.test(departmentName)) {
        departmentName = deptMap[departmentName] || '';
      }

      list.push({
        id: `fms_${t.id}`,
        originalId: t.id,
        type: 'FMS',
        title: t.uiTitle || t.name || 'FMS Workflow Task',
        subtitle: t.uiSubtitle || t.instance?.template?.name || 'Step awaiting your execution',
        dueDateStr,
        timestamp: isNaN(timestamp) ? Number.MAX_SAFE_INTEGER : timestamp,
        dueFormatted: formatDueDateTime(dueDateStr),
        clientName,
        departmentName,
        status: t.status,
        route: '/staff/fms',
        raw: t,
      });
    });

    // 2. Process Delegation Tasks
    delegationTasks.forEach((t: DelegationTask | any) => {
      const effectiveDue = getEffectiveDueDate(t) || t.dueDate || t.createdAt || '';
      const timestamp = effectiveDue
        ? new Date(effectiveDue).getTime()
        : Number.MAX_SAFE_INTEGER;

      let assignorName = '';
      if (t.assignor) {
        assignorName = `${t.assignor.firstName || ''} ${t.assignor.lastName || ''}`.trim() || t.assignor.username || '';
      } else if (t.assigner) {
        assignorName = `${t.assigner.firstName || ''} ${t.assigner.lastName || ''}`.trim();
      }

      const clientName = t.clientName || t.client?.name || '';

      list.push({
        id: `del_${t.id}`,
        originalId: t.id,
        type: 'DELEGATION',
        title: t.title || 'Delegated Task',
        subtitle: assignorName
          ? `Assigned by ${assignorName}`
          : t.description || 'Delegated task requiring completion',
        dueDateStr: effectiveDue,
        timestamp: isNaN(timestamp) ? Number.MAX_SAFE_INTEGER : timestamp,
        dueFormatted: formatDueDateTime(effectiveDue),
        clientName,
        priority: t.priority || 'MEDIUM',
        status: t.status,
        route: '/staff/tasks',
        raw: t,
      });
    });

    // 3. Sort ascending by timestamp (closest due date first, including overdue tasks)
    list.sort((a, b) => a.timestamp - b.timestamp);

    // 4. Return top 5 closest due date tasks
    return list.slice(0, 5);
  }, [fmsTasks, delegationTasks]);

  // Automatic sliding timer (every 4.5 seconds)
  useEffect(() => {
    if (slides.length <= 1) return;

    const interval = setInterval(() => {
      if (isUserInteracting.current) return;
      setActiveIndex((prev) => {
        const nextIndex = (prev + 1) % slides.length;
        flatListRef.current?.scrollToIndex({
          index: nextIndex,
          animated: true,
        });
        return nextIndex;
      });
    }, 4500);

    return () => clearInterval(interval);
  }, [slides.length]);

  // Urgency badge helper
  const getUrgencyInfo = (timestamp: number, dateStr?: string) => {
    if (!dateStr || timestamp === Number.MAX_SAFE_INTEGER) {
      return {
        label: 'PENDING',
        color: '#64748b',
        bg: isDark ? 'rgba(100, 116, 139, 0.15)' : '#f1f5f9',
        border: isDark ? 'rgba(100, 116, 139, 0.3)' : '#e2e8f0',
        icon: 'clock' as const,
        isOverdue: false,
      };
    }

    const now = Date.now();
    const diffMs = timestamp - now;

    if (diffMs < 0) {
      const absHours = Math.round(Math.abs(diffMs) / (1000 * 60 * 60));
      const absDays = Math.round(Math.abs(diffMs) / (1000 * 60 * 60 * 24));
      const overdueText =
        absHours < 24
          ? `OVERDUE • ${absHours}h ago`
          : `OVERDUE • ${absDays}d ago`;

      return {
        label: overdueText,
        color: '#ef4444',
        bg: isDark ? 'rgba(239, 68, 68, 0.16)' : '#fee2e2',
        border: isDark ? 'rgba(239, 68, 68, 0.35)' : '#fca5a5',
        icon: 'alert-triangle' as const,
        isOverdue: true,
      };
    }

    const due = new Date(timestamp);
    const nowDate = new Date();
    const isToday =
      due.getDate() === nowDate.getDate() &&
      due.getMonth() === nowDate.getMonth() &&
      due.getFullYear() === nowDate.getFullYear();

    if (isToday) {
      const timeFormatted = due.toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });
      return {
        label: `DUE TODAY • ${timeFormatted}`,
        color: '#f59e0b',
        bg: isDark ? 'rgba(245, 158, 11, 0.16)' : '#fef3c7',
        border: isDark ? 'rgba(245, 158, 11, 0.35)' : '#fde68a',
        icon: 'clock' as const,
        isOverdue: false,
      };
    }

    const tomorrow = new Date(nowDate);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const isTomorrow =
      due.getDate() === tomorrow.getDate() &&
      due.getMonth() === tomorrow.getMonth() &&
      due.getFullYear() === tomorrow.getFullYear();

    if (isTomorrow) {
      const timeFormatted = due.toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });
      return {
        label: `DUE TOMORROW • ${timeFormatted}`,
        color: '#3b82f6',
        bg: isDark ? 'rgba(59, 130, 246, 0.16)' : '#eff6ff',
        border: isDark ? 'rgba(59, 130, 246, 0.35)' : '#bfdbfe',
        icon: 'calendar' as const,
        isOverdue: false,
      };
    }

    const formatted = due.toLocaleDateString('en-US', {
      day: 'numeric',
      month: 'short',
    });
    return {
      label: `DUE ${formatted.toUpperCase()}`,
      color: '#6366f1',
      bg: isDark ? 'rgba(99, 102, 241, 0.16)' : '#e0e7ff',
      border: isDark ? 'rgba(99, 102, 241, 0.35)' : '#c7d2fe',
      icon: 'calendar' as const,
      isOverdue: false,
    };
  };

  const handleCardPress = (task: UnifiedSlideTask) => {
    if (onTaskPress) {
      onTaskPress(task);
    } else {
      router.push(task.route as any);
    }
  };

  const handleDotPress = (index: number) => {
    setActiveIndex(index);
    flatListRef.current?.scrollToIndex({ index, animated: true });
  };

  const onMomentumScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offsetX = e.nativeEvent.contentOffset.x;
    const index = Math.round(offsetX / cardWidth);
    if (index >= 0 && index < slides.length) {
      setActiveIndex(index);
    }
  };

  // If no pending tasks exist, render a clean caught-up card
  if (slides.length === 0) {
    return (
      <View
        style={[
          styles.emptyCard,
          {
            backgroundColor: isDark ? '#141414' : '#ffffff',
            borderColor: isDark ? '#262626' : '#e2e8f0',
          },
        ]}
      >
        <View
          style={[
            styles.emptyIconBox,
            { backgroundColor: isDark ? 'rgba(16, 185, 129, 0.14)' : '#ecfdf5' },
          ]}
        >
          <Feather name="check-circle" size={18} color="#10b981" />
        </View>
        <View style={styles.emptyTextCol}>
          <Text
            style={[
              styles.emptyTitle,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
          >
            All Tasks Caught Up!
          </Text>
          <Text
            style={[
              styles.emptySubtitle,
              { color: isDark ? '#a3a3a3' : '#64748b' },
            ]}
          >
            No urgent FMS or delegation deadlines pending right now.
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Top Header: Section Title + Slide Counter + Nav Arrows */}
      <View style={styles.sectionHeader}>
        <View style={styles.sectionTitleRow}>
          <View
            style={[
              styles.titleIconBox,
              {
                backgroundColor: isDark
                  ? 'rgba(249, 115, 22, 0.16)'
                  : '#fff7ed',
              },
            ]}
          >
            <Feather name="clock" size={12} color={Brand.orange} />
          </View>
          <Text
            style={[
              styles.sectionTitle,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
          >
            Closest Due Tasks
          </Text>
          <View
            style={[
              styles.countBadge,
              { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
            ]}
          >
            <Text style={[styles.countBadgeText, { color: Brand.orange }]}>
              {slides.length}
            </Text>
          </View>
        </View>

        {slides.length > 1 && (
          <View style={styles.headerRightControls}>
            <View
              style={[
                styles.slideCounterPill,
                {
                  backgroundColor: isDark ? '#1e1e1e' : '#f8fafc',
                  borderColor: isDark ? '#2a2a2a' : '#e2e8f0',
                },
              ]}
            >
              <Text style={[styles.slideCounterText, { color: theme.textMuted }]}>
                {activeIndex + 1} of {slides.length}
              </Text>
            </View>

            {/* Quick Navigation Chevron Buttons */}
            <View style={styles.navArrowsGroup}>
              <TouchableOpacity
                onPress={() => {
                  const prev = (activeIndex - 1 + slides.length) % slides.length;
                  setActiveIndex(prev);
                  flatListRef.current?.scrollToIndex({ index: prev, animated: true });
                }}
                style={[
                  styles.arrowButton,
                  {
                    backgroundColor: isDark ? '#1e1e1e' : '#f8fafc',
                    borderColor: isDark ? '#2a2a2a' : '#e2e8f0',
                  },
                ]}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                activeOpacity={0.7}
              >
                <Feather
                  name="chevron-left"
                  size={14}
                  color={isDark ? '#a3a3a3' : '#64748b'}
                />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  const next = (activeIndex + 1) % slides.length;
                  setActiveIndex(next);
                  flatListRef.current?.scrollToIndex({ index: next, animated: true });
                }}
                style={[
                  styles.arrowButton,
                  {
                    backgroundColor: isDark ? '#1e1e1e' : '#f8fafc',
                    borderColor: isDark ? '#2a2a2a' : '#e2e8f0',
                  },
                ]}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                activeOpacity={0.7}
              >
                <Feather
                  name="chevron-right"
                  size={14}
                  color={isDark ? '#a3a3a3' : '#64748b'}
                />
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>

      {/* Main Horizontal Slide FlatList */}
      <FlatList
        ref={flatListRef}
        data={slides}
        keyExtractor={(item) => item.id}
        horizontal
        pagingEnabled={Platform.OS === 'ios'}
        snapToInterval={cardWidth}
        snapToAlignment="center"
        decelerationRate="fast"
        showsHorizontalScrollIndicator={false}
        getItemLayout={(_, index) => ({
          length: cardWidth,
          offset: cardWidth * index,
          index,
        })}
        onScrollToIndexFailed={(info) => {
          flatListRef.current?.scrollToOffset({
            offset: info.highestMeasuredFrameIndex * cardWidth,
            animated: true,
          });
        }}
        onScrollBeginDrag={() => {
          isUserInteracting.current = true;
        }}
        onScrollEndDrag={() => {
          setTimeout(() => {
            isUserInteracting.current = false;
          }, 3500);
        }}
        onMomentumScrollEnd={onMomentumScrollEnd}
        renderItem={({ item, index }) => {
          const isFms = item.type === 'FMS';
          const urgency = getUrgencyInfo(item.timestamp, item.dueDateStr);

          return (
            <TouchableOpacity
              style={[
                styles.taskCard,
                {
                  width: cardWidth,
                  backgroundColor: isDark ? '#141414' : '#ffffff',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
              activeOpacity={0.88}
              onPress={() => handleCardPress(item)}
            >
              {/* Card Header: Type Badge Pill + Urgency Badge */}
              <View style={styles.cardHeaderRow}>
                <View
                  style={[
                    styles.typePill,
                    {
                      backgroundColor: isFms
                        ? isDark
                          ? 'rgba(139, 92, 246, 0.16)'
                          : '#f3e8ff'
                        : isDark
                        ? 'rgba(59, 130, 246, 0.16)'
                        : '#eff6ff',
                      borderColor: isFms
                        ? isDark
                          ? 'rgba(139, 92, 246, 0.35)'
                          : '#d8b4fe'
                        : isDark
                        ? 'rgba(59, 130, 246, 0.35)'
                        : '#bfdbfe',
                    },
                  ]}
                >
                  <Feather
                    name={isFms ? 'layers' : 'user-check'}
                    size={11}
                    color={isFms ? '#a855f7' : '#3b82f6'}
                  />
                  <Text
                    style={[
                      styles.typePillText,
                      {
                        color: isFms
                          ? isDark
                            ? '#c084fc'
                            : '#7e22ce'
                          : isDark
                          ? '#60a5fa'
                          : '#1d4ed8',
                      },
                    ]}
                  >
                    {isFms ? 'FMS TASK' : 'DELEGATION'}
                  </Text>
                </View>

                {/* Urgency Badge (Overdue / Due Today / Due in X) */}
                <View
                  style={[
                    styles.urgencyPill,
                    {
                      backgroundColor: urgency.bg,
                      borderColor: urgency.border,
                    },
                  ]}
                >
                  <Feather
                    name={urgency.icon}
                    size={11}
                    color={urgency.color}
                  />
                  <Text
                    style={[
                      styles.urgencyPillText,
                      { color: urgency.color },
                    ]}
                    numberOfLines={1}
                  >
                    {urgency.label}
                  </Text>
                </View>
              </View>

              {/* Card Main: Task Title & Workflow/Subtitle */}
              <View style={styles.cardBody}>
                <Text
                  style={[
                    styles.taskTitle,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                  numberOfLines={1}
                >
                  {item.title}
                </Text>
                <Text
                  style={[
                    styles.taskSubtitle,
                    { color: isDark ? '#94a3b8' : '#64748b' },
                  ]}
                  numberOfLines={1}
                >
                  {item.subtitle}
                </Text>
              </View>

              {/* Context Chips: Client Name, Department Name, Due Date */}
              <View style={styles.chipsRow}>
                {item.clientName ? (
                  <View
                    style={[
                      styles.metaChip,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                        borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                      },
                    ]}
                  >
                    <Feather name="briefcase" size={10.5} color="#6366f1" />
                    <Text
                      style={[
                        styles.metaChipText,
                        { color: theme.textSecondary },
                      ]}
                      numberOfLines={1}
                    >
                      {item.clientName}
                    </Text>
                  </View>
                ) : null}

                {item.departmentName ? (
                  <View
                    style={[
                      styles.metaChip,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                        borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                      },
                    ]}
                  >
                    <Feather name="folder" size={10.5} color="#06b6d4" />
                    <Text
                      style={[
                        styles.metaChipText,
                        { color: theme.textSecondary },
                      ]}
                      numberOfLines={1}
                    >
                      {item.departmentName}
                    </Text>
                  </View>
                ) : null}

                <View
                  style={[
                    styles.metaChip,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                    },
                  ]}
                >
                  <Feather name="calendar" size={10.5} color={Brand.orange} />
                  <Text
                    style={[
                      styles.metaChipText,
                      { color: theme.textSecondary },
                    ]}
                    numberOfLines={1}
                  >
                    {item.dueFormatted}
                  </Text>
                </View>
              </View>

              {/* Card Footer: Action Hint & View / Execute Button */}
              <View
                style={[
                  styles.cardFooter,
                  {
                    borderTopColor: isDark
                      ? 'rgba(255, 255, 255, 0.07)'
                      : 'rgba(0, 0, 0, 0.05)',
                  },
                ]}
              >
                <View style={styles.footerHintRow}>
                  <View
                    style={[
                      styles.pulseDot,
                      {
                        backgroundColor: urgency.isOverdue
                          ? '#ef4444'
                          : Brand.orange,
                      },
                    ]}
                  />
                  <Text
                    style={[styles.footerHintText, { color: theme.textMuted }]}
                    numberOfLines={1}
                  >
                    {urgency.isOverdue
                      ? 'Immediate action required'
                      : 'Closest due date task'}
                  </Text>
                </View>

                <View style={styles.actionBtnPill}>
                  <Text style={styles.actionBtnText}>
                    {isFms ? 'Execute Step' : 'View Task'}
                  </Text>
                  <Feather name="arrow-right" size={12} color="#ffffff" />
                </View>
              </View>
            </TouchableOpacity>
          );
        }}
      />

      {/* Pagination Dots (Up to 5 slides) */}
      {slides.length > 1 && (
        <View style={styles.paginationRow}>
          {slides.map((_, i) => {
            const isActive = i === activeIndex;
            return (
              <TouchableOpacity
                key={`dot_${i}`}
                onPress={() => handleDotPress(i)}
                hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                activeOpacity={0.7}
              >
                <View
                  style={[
                    styles.dot,
                    isActive
                      ? [
                          styles.activeDot,
                          {
                            backgroundColor: Brand.orange,
                          },
                        ]
                      : {
                          backgroundColor: isDark ? '#333333' : '#d1d5db',
                        },
                  ]}
                />
              </TouchableOpacity>
            );
          })}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    paddingHorizontal: 2,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  titleIconBox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  countBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 10,
  },
  countBadgeText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  headerRightControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  slideCounterPill: {
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 8,
    borderWidth: 1,
  },
  slideCounterText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  navArrowsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  arrowButton: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  taskCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 14,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 10,
  },
  typePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 7,
    borderWidth: 1,
  },
  typePillText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  urgencyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 7,
    borderWidth: 1,
    maxWidth: '55%',
  },
  urgencyPillText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  cardBody: {
    marginBottom: 10,
  },
  taskTitle: {
    fontSize: 15.5,
    fontWeight: '800',
    letterSpacing: -0.2,
    marginBottom: 3,
  },
  taskSubtitle: {
    fontSize: 12,
    fontWeight: '500',
    lineHeight: 16,
  },
  chipsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 12,
  },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4.5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 7,
    borderWidth: 1,
    maxWidth: '100%',
  },
  metaChipText: {
    fontSize: 10.5,
    fontWeight: '600',
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
  },
  footerHintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
    paddingRight: 8,
  },
  pulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  footerHintText: {
    fontSize: 11,
    fontWeight: '600',
  },
  actionBtnPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Brand.orange,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 8,
  },
  actionBtnText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  paginationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    marginTop: 10,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  activeDot: {
    width: 18,
    borderRadius: 4,
  },
  emptyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    marginBottom: 16,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 6,
      },
      android: {
        elevation: 1,
      },
    }),
  },
  emptyIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTextCol: {
    flex: 1,
  },
  emptyTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    marginBottom: 2,
  },
  emptySubtitle: {
    fontSize: 11.5,
    fontWeight: '500',
    lineHeight: 15,
  },
});
