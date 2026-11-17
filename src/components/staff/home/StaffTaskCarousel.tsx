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

    // 3. Sort ascending by timestamp (closest due date first)
    list.sort((a, b) => a.timestamp - b.timestamp);

    // 4. Return top 5 closest due date tasks
    return list.slice(0, 5);
  }, [fmsTasks, delegationTasks]);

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
        color: isDark ? '#94a3b8' : '#64748b',
        bg: isDark ? '#1e2430' : '#f1f5f9',
        border: isDark ? '#2e384d' : '#e2e8f0',
        accentColor: '#94a3b8',
        dotColor: '#94a3b8',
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
        color: '#dc2626',
        bg: isDark ? 'rgba(239, 68, 68, 0.14)' : '#fee2e2',
        border: isDark ? 'rgba(239, 68, 68, 0.28)' : '#fecaca',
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
        color: '#d97706',
        bg: isDark ? 'rgba(245, 158, 11, 0.14)' : '#fef3c7',
        border: isDark ? 'rgba(245, 158, 11, 0.28)' : '#fde68a',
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
        color: '#2563eb',
        bg: isDark ? 'rgba(59, 130, 246, 0.14)' : '#eff6ff',
        border: isDark ? 'rgba(59, 130, 246, 0.28)' : '#bfdbfe',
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
      color: isDark ? '#94a3b8' : '#64748b',
      bg: isDark ? '#1e2430' : '#f1f5f9',
      border: isDark ? '#2e384d' : '#e2e8f0',
      accentColor: '#94a3b8',
      dotColor: '#94a3b8',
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

  // Caught up minimal card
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
        <Feather name="check-circle" size={15} color="#10b981" />
        <Text style={[styles.emptyText, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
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
          <View style={[styles.countBadge, { backgroundColor: isDark ? '#1e2430' : '#f1f5f9' }]}>
            <Text style={[styles.countBadgeText, { color: isDark ? '#94a3b8' : '#64748b' }]}>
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
                backgroundColor: isDark ? '#141824' : '#ffffff',
                borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#e2e8f0',
              },
            ]}
          >
            <TouchableOpacity
              onPress={handlePrev}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 4 }}
              activeOpacity={0.65}
              style={styles.pagerArrowBtn}
            >
              <Feather name="chevron-left" size={13} color={isDark ? '#94a3b8' : '#64748b'} />
            </TouchableOpacity>

            <Text style={[styles.pagerText, { color: isDark ? '#e2e8f0' : '#334155' }]}>
              {activeIndex + 1}/{slides.length}
            </Text>

            <TouchableOpacity
              onPress={handleNext}
              hitSlop={{ top: 8, bottom: 8, left: 4, right: 8 }}
              activeOpacity={0.65}
              style={styles.pagerArrowBtn}
            >
              <Feather name="chevron-right" size={13} color={isDark ? '#94a3b8' : '#64748b'} />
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
        renderItem={({ item }) => {
          const isFms = item.type === 'FMS';
          const urgency = getUrgencyInfo(item.timestamp, item.dueDateStr);
          const contextLabel = item.clientName || item.departmentName || '';

          return (
            <TouchableOpacity
              style={[
                styles.taskCard,
                {
                  width: cardWidth,
                  backgroundColor: isDark ? '#141824' : '#ffffff',
                  borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#e2e8f0',
                  borderLeftColor: urgency.accentColor,
                  borderLeftWidth: 3.5,
                },
              ]}
              activeOpacity={0.82}
              onPress={() => handleCardPress(item)}
            >
              {/* Row 1: Type Tag + Context Name + Urgency Pill */}
              <View style={styles.cardTopRow}>
                <View style={styles.cardTopLeft}>
                  <View
                    style={[
                      styles.typeBadge,
                      {
                        backgroundColor: isFms
                          ? isDark
                            ? 'rgba(139, 92, 246, 0.14)'
                            : '#f5f3ff'
                          : isDark
                            ? 'rgba(59, 130, 246, 0.14)'
                            : '#eff6ff',
                        borderColor: isFms
                          ? isDark
                            ? 'rgba(139, 92, 246, 0.28)'
                            : '#ddd6fe'
                          : isDark
                            ? 'rgba(59, 130, 246, 0.28)'
                            : '#bfdbfe',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.typeTag,
                        {
                          color: isFms
                            ? isDark
                              ? '#a78bfa'
                              : '#7c3aed'
                            : isDark
                              ? '#60a5fa'
                              : '#2563eb',
                        },
                      ]}
                    >
                      {isFms ? 'FMS' : 'DELEGATION'}
                    </Text>
                  </View>
                  {contextLabel ? (
                    <>
                      <Text style={[styles.metaDot, { color: isDark ? '#52525b' : '#cbd5e1' }]}>•</Text>
                      <Text
                        style={[styles.contextText, { color: isDark ? '#94a3b8' : '#64748b' }]}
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
                      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : '#f8fafc',
                      borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#e2e8f0',
                    },
                  ]}
                >
                  <Feather
                    name="arrow-up-right"
                    size={12}
                    color={isDark ? '#94a3b8' : '#64748b'}
                  />
                </View>
              </View>

              {/* Row 3: Subtitle / Stage / Assignor info with icon */}
              <View style={styles.cardBottomRow}>
                <Feather
                  name={isFms ? 'git-commit' : 'user'}
                  size={11}
                  color={isDark ? '#64748b' : '#94a3b8'}
                  style={{ marginRight: 5 }}
                />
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
    paddingVertical: 12,
    paddingHorizontal: 14,
    minHeight: 104,
    justifyContent: 'space-between',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 6,
      },
      android: {
        elevation: 2,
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
    gap: 5,
  },
  typeBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
    borderWidth: 1,
  },
  typeTag: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  metaDot: {
    fontSize: 10,
    fontWeight: '700',
  },
  contextText: {
    fontSize: 11.5,
    fontWeight: '600',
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
    fontSize: 14.5,
    fontWeight: '700',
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
    fontSize: 11.5,
    fontWeight: '500',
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
    fontWeight: '500',
  },
});
