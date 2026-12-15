// Breadcrumb: bas_mobile/src/components/staff/home/StaffTaskCarousel.tsx

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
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
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import { useAuth } from '../../../context/AuthContext';
import { EnhancedFmsTask } from '../../../staff/utils/staffHelpers';
import { getEffectiveDueDate, DelegationTask } from '../tasks/taskTabService';
import { fmsService } from '../../../services/fmsService';

export interface UnifiedSlideTask {
  id: string;
  originalId: string;
  type: 'FMS' | 'DELEGATION' | 'CHECKLIST' | string;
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
  checklistTasks?: any[];
  onTaskPress?: (task: UnifiedSlideTask) => void;
}

export const StaffTaskCarousel: React.FC<StaffTaskCarouselProps> = ({
  fmsTasks = [],
  delegationTasks = [],
  checklistTasks = [],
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
      fmsService.loadLookups(apiUrl, token).catch(() => { });
    }
  }, [token, apiUrl]);

  // Format date helper (concise and clean)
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
        title: t.uiTitle || t.name || 'FMS Task',
        subtitle: t.uiSubtitle || t.instance?.template?.name || 'Step execution pending',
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
          : t.description || 'Delegated task',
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

    // 3. Process Checklist Tasks
    checklistTasks.forEach((t: any) => {
      const effectiveDue = t.scheduledAt || t.dueDate || t.createdAt || '';
      const timestamp = effectiveDue ? new Date(effectiveDue).getTime() : Number.MAX_SAFE_INTEGER;

      list.push({
        id: `chk_${t.id}`,
        originalId: t.id,
        type: 'CHECKLIST',
        title: t.master?.taskName || t.taskName || t.title || 'Checklist Item',
        subtitle: t.scheduledAt
          ? `Scheduled: ${new Date(t.scheduledAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
          : 'Daily Checklist Execution',
        dueDateStr: effectiveDue,
        timestamp: isNaN(timestamp) ? Number.MAX_SAFE_INTEGER : timestamp,
        dueFormatted: formatDueDateTime(effectiveDue),
        clientName: t.clientName || t.client?.name || '',
        status: t.status,
        route: '/staff/tasks',
        raw: t,
      });
    });

    // 4. Sort ascending by timestamp (closest due date first)
    list.sort((a, b) => a.timestamp - b.timestamp);

    // 5. Return top 5 closest due date tasks
    return list.slice(0, 5);
  }, [fmsTasks, delegationTasks, checklistTasks]);

  // Automatic sliding timer (every 5 seconds)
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
    }, 5000);

    return () => clearInterval(interval);
  }, [slides.length]);

  // Urgency badge helper (engineering-grade, crisp, subtle)
  const getUrgencyInfo = (timestamp: number, dateStr?: string) => {
    if (!dateStr || timestamp === Number.MAX_SAFE_INTEGER) {
      return {
        label: 'Upcoming',
        color: isDark ? '#93c5fd' : '#1d4ed8',
        bg: isDark ? 'rgba(59, 130, 246, 0.22)' : '#ffffff',
        border: isDark ? 'rgba(59, 130, 246, 0.45)' : '#bfdbfe',
        accentColor: '#3b82f6',
        dotColor: '#3b82f6',
        isOverdue: false,
      };
    }

    const now = Date.now();
    const diffMs = timestamp - now;

    if (diffMs < 0) {
      const absHours = Math.round(Math.abs(diffMs) / (1000 * 60 * 60));
      const absDays = Math.round(Math.abs(diffMs) / (1000 * 60 * 60 * 24));
      const overdueText = absHours < 24 ? `Overdue • ${absHours}h` : `Overdue • ${absDays}d`;

      return {
        label: overdueText,
        color: isDark ? '#fca5a5' : '#b91c1c',
        bg: isDark ? 'rgba(239, 68, 68, 0.22)' : '#ffffff',
        border: isDark ? 'rgba(239, 68, 68, 0.45)' : '#fca5a5',
        accentColor: '#ef4444',
        dotColor: '#ef4444',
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
        label: `Today • ${timeFormatted}`,
        color: isDark ? '#fde68a' : '#b45309',
        bg: isDark ? 'rgba(245, 158, 11, 0.22)' : '#ffffff',
        border: isDark ? 'rgba(245, 158, 11, 0.45)' : '#fcd34d',
        accentColor: '#f59e0b',
        dotColor: '#f59e0b',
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
      return {
        label: 'Tomorrow',
        color: isDark ? '#93c5fd' : '#1d4ed8',
        bg: isDark ? 'rgba(59, 130, 246, 0.22)' : '#ffffff',
        border: isDark ? 'rgba(59, 130, 246, 0.45)' : '#bfdbfe',
        accentColor: '#3b82f6',
        dotColor: '#3b82f6',
        isOverdue: false,
      };
    }

    const formatted = due.toLocaleDateString('en-US', {
      day: 'numeric',
      month: 'short',
    });
    return {
      label: `Due ${formatted}`,
      color: isDark ? '#cbd5e1' : '#334155',
      bg: isDark ? 'rgba(255, 255, 255, 0.12)' : '#ffffff',
      border: isDark ? 'rgba(255, 255, 255, 0.2)' : '#fed7aa',
      accentColor: '#94a3b8',
      dotColor: Brand.orange,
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

  const handlePrev = useCallback(() => {
    if (slides.length <= 1) return;
    const prev = (activeIndex - 1 + slides.length) % slides.length;
    setActiveIndex(prev);
    flatListRef.current?.scrollToIndex({ index: prev, animated: true });
  }, [activeIndex, slides.length]);

  const handleNext = useCallback(() => {
    if (slides.length <= 1) return;
    const next = (activeIndex + 1) % slides.length;
    setActiveIndex(next);
    flatListRef.current?.scrollToIndex({ index: next, animated: true });
  }, [activeIndex, slides.length]);

  const onMomentumScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offsetX = e.nativeEvent.contentOffset.x;
    const index = Math.round(offsetX / cardWidth);
    if (index >= 0 && index < slides.length) {
      setActiveIndex(index);
    }
  };

  // Branded Type Label: Plain text (no card container), 15pt bold, with last 2 letters in Bizzomation color (#F97316)
  const renderBrandedTypeLabel = (type: string) => {
    const upper = (type || 'TASK').toUpperCase().trim();
    if (upper.length <= 2) {
      return (
        <Text style={styles.brandedTypeText}>
          <Text style={{ color: isDark ? Brand.lightOrange : Brand.orange }}>{upper}</Text>
        </Text>
      );
    }
    const prefix = upper.slice(0, -2);
    const suffix = upper.slice(-2);

    return (
      <Text style={styles.brandedTypeText}>
        <Text style={{ color: isDark ? '#ffffff' : '#0f172a' }}>{prefix}</Text>
        <Text style={{ color: isDark ? Brand.lightOrange : Brand.orange }}>{suffix}</Text>
      </Text>
    );
  };

  // Caught up minimal card
  if (slides.length === 0) {
    return (
      <View
        style={[
          styles.emptyCard,
          {
            backgroundColor: isDark ? '#1a1614' : Brand.orangeBg,
            borderColor: isDark ? primaryAlpha(0.28) : '#fed7aa',
          },
        ]}
      >
        <Feather name="check-circle" size={15} color="#10b981" />
        <Text style={[styles.emptyText, { color: isDark ? '#cbd5e1' : '#334155' }]}>
          All caught up — no urgent tasks due right now
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Sleek Minimal Section Header */}
      <View style={styles.sectionHeader}>
        <View style={styles.sectionTitleRow}>
          <Feather name="clock" size={13} color={Brand.orange} />
          <Text style={[styles.sectionTitle, { color: isDark ? '#ffffff' : '#0f172a' }]}>
            Closest Due Tasks
          </Text>
          <View
            style={[
              styles.countBadge,
              {
                backgroundColor: isDark ? primaryAlpha(0.15) : Brand.orangeBg,
                borderColor: isDark ? primaryAlpha(0.28) : '#fed7aa',
                borderWidth: 1,
              },
            ]}
          >
            <Text style={[styles.countBadgeText, { color: isDark ? Brand.lightOrange : Brand.orange }]}>
              {slides.length}
            </Text>
          </View>
        </View>

        {/* Compact, Unified ‹  1 / 5  › Capsule Controller */}
        {slides.length > 1 && (
          <View
            style={[
              styles.pagerCapsule,
              {
                backgroundColor: isDark ? '#1a1614' : Brand.orangeBg,
                borderColor: isDark ? primaryAlpha(0.28) : '#fed7aa',
              },
            ]}
          >
            <TouchableOpacity
              onPress={handlePrev}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 4 }}
              activeOpacity={0.65}
              style={styles.pagerArrowBtn}
            >
              <Feather name="chevron-left" size={13} color={isDark ? Brand.lightOrange : Brand.orange} />
            </TouchableOpacity>

            <Text style={[styles.pagerText, { color: isDark ? '#ffffff' : '#0f172a' }]}>
              {activeIndex + 1}/{slides.length}
            </Text>

            <TouchableOpacity
              onPress={handleNext}
              hitSlop={{ top: 8, bottom: 8, left: 4, right: 8 }}
              activeOpacity={0.65}
              style={styles.pagerArrowBtn}
            >
              <Feather name="chevron-right" size={13} color={isDark ? Brand.lightOrange : Brand.orange} />
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Horizontal Snap Task List */}
      <FlatList
        ref={flatListRef}
        data={slides}
        keyExtractor={(item) => item.id}
        horizontal
        pagingEnabled
        disableIntervalMomentum
        nestedScrollEnabled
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
        renderItem={({ item }) => {
          const urgency = getUrgencyInfo(item.timestamp, item.dueDateStr);
          const contextLabel = item.clientName || item.departmentName || '';

          return (
            <TouchableOpacity
              style={[
                styles.taskCard,
                {
                  width: cardWidth,
                  backgroundColor: isDark ? '#1a1614' : Brand.orangeBg,
                  borderColor: isDark ? primaryAlpha(0.28) : '#fed7aa',
                  borderLeftColor: urgency.accentColor,
                  borderLeftWidth: 3.5,
                },
              ]}
              activeOpacity={0.82}
              onPress={() => handleCardPress(item)}
            >
              {/* Row 1: Type Tag (Plain text, 15pt bold, last 2 letters in Bizzomation color) + Context + Urgency Pill */}
              <View style={styles.cardTopRow}>
                <View style={styles.cardTopLeft}>
                  {renderBrandedTypeLabel(item.type)}
                  {contextLabel ? (
                    <>
                      <Text style={[styles.metaDot, { color: isDark ? '#64748b' : '#94a3b8' }]}>•</Text>
                      <Text
                        style={[styles.contextText, { color: isDark ? '#cbd5e1' : '#334155' }]}
                        numberOfLines={1}
                      >
                        {contextLabel}
                      </Text>
                    </>
                  ) : null}
                </View>

                {/* Compact Urgency Badge with Live Color Dot */}
                <View
                  style={[
                    styles.urgencyBadge,
                    {
                      backgroundColor: urgency.bg,
                      borderColor: urgency.border,
                    },
                  ]}
                >
                  <View style={[styles.urgencyDot, { backgroundColor: urgency.dotColor }]} />
                  <Text style={[styles.urgencyText, { color: urgency.color }]} numberOfLines={1}>
                    {urgency.label}
                  </Text>
                </View>
              </View>

              {/* Row 2: Task Title + Executive Action Circle Button */}
              <View style={styles.cardMiddleRow}>
                <Text
                  style={[
                    styles.taskTitle,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                  numberOfLines={1}
                >
                  {item.title}
                </Text>
                <View
                  style={[
                    styles.actionCircle,
                    {
                      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.1)' : '#ffffff',
                      borderColor: isDark ? primaryAlpha(0.3) : '#fed7aa',
                    },
                  ]}
                >
                  <Feather
                    name="arrow-up-right"
                    size={12}
                    color={isDark ? Brand.lightOrange : Brand.darkOrange}
                  />
                </View>
              </View>

              {/* Row 3: Subtitle / Stage / Assignor info with icon */}
              <View style={styles.cardBottomRow}>
                <Feather
                  name={
                    item.type === 'FMS'
                      ? 'git-commit'
                      : item.type === 'CHECKLIST'
                      ? 'check-square'
                      : 'user'
                  }
                  size={12}
                  color={isDark ? Brand.lightOrange : Brand.darkOrange}
                  style={{ marginRight: 6 }}
                />
                <Text
                  style={[
                    styles.taskSubtitle,
                    { color: isDark ? '#cbd5e1' : '#334155' },
                  ]}
                  numberOfLines={1}
                >
                  {item.subtitle}
                </Text>
              </View>
            </TouchableOpacity>
          );
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
    paddingHorizontal: 2,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  countBadge: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 8,
  },
  countBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  pagerCapsule: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 4,
    height: 23,
    gap: 2,
  },
  pagerArrowBtn: {
    paddingHorizontal: 4,
    paddingVertical: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pagerText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.2,
    minWidth: 26,
    textAlign: 'center',
  },
  taskCard: {
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 13,
    paddingHorizontal: 15,
    minHeight: 125,
    justifyContent: 'space-between',
    ...Platform.select({
      ios: {
        shadowColor: Brand.darkOrange,
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.08,
        shadowRadius: 8,
      },
      android: {
        elevation: 2,
      },
      web: {
        boxShadow: '0 3px 12px rgba(234, 88, 12, 0.07)',
      },
    }),
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
    gap: 6,
  },
  cardTopLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  brandedTypeText: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  metaDot: {
    fontSize: 11,
    fontWeight: '700',
  },
  contextText: {
    fontSize: 12,
    fontWeight: '700',
    flexShrink: 1,
  },
  urgencyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 6,
    borderWidth: 1,
  },
  urgencyDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  urgencyText: {
    fontSize: 9.5,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  cardMiddleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
    gap: 8,
  },
  taskTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  actionCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  taskSubtitle: {
    fontSize: 12,
    fontWeight: '600',
    flexShrink: 1,
  },
  emptyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: 12,
  },
  emptyText: {
    fontSize: 12,
    fontWeight: '600',
  },
});
