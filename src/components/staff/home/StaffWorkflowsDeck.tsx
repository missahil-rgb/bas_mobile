import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
} from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import { EnhancedFmsTask, TaskStats } from '../../../staff/utils/staffHelpers';

interface StaffWorkflowsDeckProps {
  stats: TaskStats;
  fmsTasks: EnhancedFmsTask[];
  delegationTasks: any[];
  checklistTasks: any[];
  helpTasks: any[];
  grievanceTasks: any[];
  onTaskAction?: (type: string, task: any) => void;
  onViewAll?: () => void;
}

type WorkflowCategory = 'ALL' | 'FMS' | 'DELEGATION' | 'CHECKLIST' | 'HELP' | 'GRIEVANCE';

export const StaffWorkflowsDeck: React.FC<StaffWorkflowsDeckProps> = ({
  stats,
  fmsTasks = [],
  delegationTasks = [],
  checklistTasks = [],
  helpTasks = [],
  grievanceTasks = [],
  onTaskAction,
  onViewAll,
}) => {
  const router = useRouter();
  const { theme, isDark } = useTheme();
  const [activeTab, setActiveTab] = useState<WorkflowCategory>('ALL');

  const totalTasks =
    fmsTasks.length +
    delegationTasks.length +
    checklistTasks.length +
    helpTasks.length +
    grievanceTasks.length;

  const tabs: Array<{
    id: WorkflowCategory;
    label: string;
    count: number;
    color: string;
  }> = [
    { id: 'ALL', label: 'All Tasks', count: totalTasks, color: Brand.orange },
    { id: 'FMS', label: 'FMS Flow', count: fmsTasks.length, color: Brand.orange },
    { id: 'DELEGATION', label: 'Delegation', count: delegationTasks.length, color: '#6366f1' },
    { id: 'CHECKLIST', label: 'Checklists', count: checklistTasks.length, color: '#10b981' },
    { id: 'HELP', label: 'Help Desk', count: helpTasks.length, color: '#f43f5e' },
    { id: 'GRIEVANCE', label: 'Grievance', count: grievanceTasks.length, color: '#dc2626' },
  ];

  // Normalize all tasks for mobile card rendering
  const getAllTasks = () => {
    const list: Array<{
      id: string;
      type: string;
      title: string;
      subtitle: string;
      date: string;
      color: string;
      raw: any;
      route: string;
      actionLabel: string;
    }> = [];

    fmsTasks.forEach((t) => {
      list.push({
        id: `fms_${t.id}`,
        type: 'FMS FLOW',
        title: t.uiTitle || t.name || 'FMS Step',
        subtitle: t.uiSubtitle || 'Workflow step awaiting execution',
        date: t.plannedDate ? new Date(t.plannedDate).toLocaleDateString([], { month: 'short', day: 'numeric' }) : 'Pending',
        color: Brand.orange,
        raw: t,
        route: `/staff/fms`,
        actionLabel: 'Execute Step',
      });
    });

    delegationTasks.forEach((t) => {
      const assignor = t.assignor ? `${t.assignor.firstName || ''} ${t.assignor.lastName || ''}`.trim() : 'Manager';
      list.push({
        id: `del_${t.id}`,
        type: 'DELEGATION',
        title: t.title || 'Delegated Task',
        subtitle: `Assigned by ${assignor}`,
        date: t.dueDate ? new Date(t.dueDate).toLocaleDateString([], { month: 'short', day: 'numeric' }) : 'Open',
        color: '#6366f1',
        raw: t,
        route: `/staff/tasks`,
        actionLabel: 'Review',
      });
    });

    checklistTasks.forEach((t) => {
      list.push({
        id: `chk_${t.id}`,
        type: 'CHECKLIST',
        title: t.master?.taskName || t.taskName || 'Checklist Item',
        subtitle: t.scheduledAt ? `Scheduled: ${new Date(t.scheduledAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : 'Daily Check',
        date: 'Today',
        color: '#10b981',
        raw: t,
        route: `/staff/tasks`,
        actionLabel: 'Perform',
      });
    });

    helpTasks.forEach((t) => {
      list.push({
        id: `help_${t.id}`,
        type: 'HELP TICKET',
        title: t.title || t.ticketNumber || 'Help Desk Ticket',
        subtitle: `Priority: ${t.priority || 'Normal'} • ${t.category || 'Support'}`,
        date: t.createdAt ? new Date(t.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric' }) : 'Open',
        color: '#f43f5e',
        raw: t,
        route: `/staff/chat`,
        actionLabel: 'Reply',
      });
    });

    grievanceTasks.forEach((t) => {
      list.push({
        id: `grv_${t.id}`,
        type: 'GRIEVANCE',
        title: t.title || t.subject || 'Grievance Record',
        subtitle: `Category: ${t.category || 'General'}`,
        date: t.createdAt ? new Date(t.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric' }) : 'Open',
        color: '#dc2626',
        raw: t,
        route: `/staff/tasks`,
        actionLabel: 'View',
      });
    });

    return list;
  };

  const allItems = getAllTasks();

  const filteredItems = activeTab === 'ALL'
    ? allItems
    : allItems.filter((i) => {
        if (activeTab === 'FMS') return i.type === 'FMS FLOW';
        if (activeTab === 'DELEGATION') return i.type === 'DELEGATION';
        if (activeTab === 'CHECKLIST') return i.type === 'CHECKLIST';
        if (activeTab === 'HELP') return i.type === 'HELP TICKET';
        if (activeTab === 'GRIEVANCE') return i.type === 'GRIEVANCE';
        return true;
      });

  const handleItemPress = (item: any) => {
    if (onTaskAction) {
      onTaskAction(item.type, item.raw);
    } else {
      router.push(item.route as any);
    }
  };

  return (
    <View style={styles.container}>
      {/* Section Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>
            My Workflows
          </Text>
          <View
            style={[
              styles.countBadge,
              { backgroundColor: isDark ? primaryAlpha(0.18) : Brand.orangeBg },
            ]}
          >
            <Text style={[styles.countBadgeText, { color: Brand.orange }]}>
              {totalTasks} Active
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.viewAllBtn}
          onPress={() => {
            if (onViewAll) onViewAll();
            else router.push('/staff/tasks' as any);
          }}
          activeOpacity={0.7}
        >
          <Text style={[styles.viewAllText, { color: Brand.orange }]}>
            Task Center
          </Text>
          <Feather name="arrow-right" size={13} color={Brand.orange} />
        </TouchableOpacity>
      </View>

      {/* Horizontal Category Filter Pills */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.tabsContainer}
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <TouchableOpacity
              key={tab.id}
              style={[
                styles.tabPill,
                {
                  backgroundColor: isActive
                    ? Brand.orange
                    : isDark
                    ? '#1c1c1c'
                    : '#f1f5f9',
                  borderColor: isActive
                    ? Brand.orange
                    : isDark
                    ? '#262626'
                    : '#e2e8f0',
                },
              ]}
              onPress={() => setActiveTab(tab.id)}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.tabLabel,
                  {
                    color: isActive ? '#ffffff' : theme.textSecondary,
                    fontWeight: isActive ? '800' : '600',
                  },
                ]}
              >
                {tab.label}
              </Text>
              {tab.count > 0 && (
                <View
                  style={[
                    styles.tabCount,
                    {
                      backgroundColor: isActive
                        ? 'rgba(255,255,255,0.25)'
                        : isDark
                        ? '#2a2a2a'
                        : '#e2e8f0',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.tabCountText,
                      { color: isActive ? '#ffffff' : Brand.orange },
                    ]}
                  >
                    {tab.count}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Task Cards Deck */}
      <View style={styles.deckList}>
        {filteredItems.length > 0 ? (
          filteredItems.slice(0, 5).map((item) => (
            <TouchableOpacity
              key={item.id}
              style={[
                styles.taskCard,
                {
                  backgroundColor: isDark ? '#141414' : '#ffffff',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
              onPress={() => handleItemPress(item)}
              activeOpacity={0.75}
            >
              <View style={styles.cardTopRow}>
                <View style={styles.badgeRow}>
                  <View
                    style={[styles.typeDot, { backgroundColor: item.color }]}
                  />
                  <Text style={[styles.typeText, { color: item.color }]}>
                    {item.type}
                  </Text>
                </View>
                <View style={styles.dateChip}>
                  <Feather name="clock" size={10} color={theme.textMuted} />
                  <Text style={[styles.dateText, { color: theme.textMuted }]}>
                    {item.date}
                  </Text>
                </View>
              </View>

              <Text
                style={[styles.cardTitle, { color: theme.text }]}
                numberOfLines={2}
              >
                {item.title}
              </Text>
              <Text
                style={[styles.cardSubtitle, { color: theme.textSecondary }]}
                numberOfLines={1}
              >
                {item.subtitle}
              </Text>

              <View style={styles.cardBottomRow}>
                <TouchableOpacity
                  style={[
                    styles.actionBtn,
                    {
                      backgroundColor: isDark
                        ? primaryAlpha(0.15)
                        : Brand.orangeBg,
                      borderColor: isDark
                        ? primaryAlpha(0.3)
                        : '#fed7aa',
                    },
                  ]}
                  onPress={() => handleItemPress(item)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.actionBtnText}>{item.actionLabel}</Text>
                  <Feather name="arrow-right" size={12} color={Brand.orange} />
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          ))
        ) : (
          <View
            style={[
              styles.emptyCard,
              {
                backgroundColor: isDark ? '#141414' : '#ffffff',
                borderColor: isDark ? '#262626' : '#e2e8f0',
              },
            ]}
          >
            <View style={styles.emptyIconWrap}>
              <Feather name="check" size={24} color="#16a34a" />
            </View>
            <Text style={[styles.emptyTitle, { color: theme.text }]}>
              All Caught Up!
            </Text>
            <Text style={[styles.emptySub, { color: theme.textSecondary }]}>
              No pending tasks in this category. You're doing great!
            </Text>
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  countBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  countBadgeText: {
    fontSize: 11,
    fontWeight: '800',
  },
  viewAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  viewAllText: {
    fontSize: 12,
    fontWeight: '700',
  },
  tabsContainer: {
    gap: 8,
    paddingBottom: 4,
    marginBottom: 12,
  },
  tabPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  tabLabel: {
    fontSize: 11,
  },
  tabCount: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 6,
  },
  tabCountText: {
    fontSize: 10,
    fontWeight: '800',
  },
  deckList: {
    gap: 10,
  },
  taskCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.03,
        shadowRadius: 6,
      },
      android: {
        elevation: 1,
      },
    }),
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  typeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  typeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  dateChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dateText: {
    fontSize: 10,
    fontWeight: '600',
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '800',
    lineHeight: 19,
    marginBottom: 3,
  },
  cardSubtitle: {
    fontSize: 11,
    fontWeight: '500',
    marginBottom: 10,
  },
  cardBottomRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  actionBtnText: {
    color: Brand.orange,
    fontSize: 11,
    fontWeight: '800',
  },
  emptyCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#dcfce7',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 4,
  },
  emptySub: {
    fontSize: 12,
    textAlign: 'center',
  },
});

