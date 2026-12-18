import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { Brand } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import { EnhancedFmsTask, TaskStats } from '../../../staff/utils/staffHelpers';

interface StaffWorkflowExecutionProps {
  stats: TaskStats;
  fmsTasks: EnhancedFmsTask[];
  delegationTasks: any[];
  checklistTasks: any[];
  helpTasks: any[];
  grievanceTasks: any[];
  onTaskAction: (type: string, task: any) => void;
  onViewAll?: (type: string) => void;
}

type TabType = 'FMS' | 'DELEGATION' | 'CHECKLIST' | 'HELP' | 'GRIEVANCE';

export const StaffWorkflowExecution: React.FC<StaffWorkflowExecutionProps> = ({
  stats,
  fmsTasks = [],
  delegationTasks = [],
  checklistTasks = [],
  helpTasks = [],
  grievanceTasks = [],
  onTaskAction,
  onViewAll,
}) => {
  const { theme, isDark } = useTheme();
  const [activeTab, setActiveTab] = useState<TabType>('FMS');

  const totalTasks =
    stats.fms + stats.delegation + stats.checklist + stats.help + stats.grievance;

  const tabsData: Array<{
    id: TabType;
    label: string;
    icon: keyof typeof Feather.glyphMap;
    count: number;
    color: string;
  }> = [
      { id: 'FMS', label: 'FMS', icon: 'target', count: fmsTasks.length, color: Brand.orange },
      { id: 'DELEGATION', label: 'Delegation', icon: 'inbox', count: delegationTasks.length, color: '#6366f1' },
      { id: 'CHECKLIST', label: 'Checklist', icon: 'check-square', count: checklistTasks.length, color: '#10b981' },
      { id: 'HELP', label: 'Help', icon: 'help-circle', count: helpTasks.length, color: '#f43f5e' },
      { id: 'GRIEVANCE', label: 'Grievance', icon: 'message-square', count: grievanceTasks.length, color: '#dc2626' },
    ];

  const getActiveTabTasks = () => {
    switch (activeTab) {
      case 'FMS':
        return fmsTasks;
      case 'DELEGATION':
        return delegationTasks;
      case 'CHECKLIST':
        return checklistTasks;
      case 'HELP':
        return helpTasks;
      case 'GRIEVANCE':
        return grievanceTasks;
      default:
        return [];
    }
  };

  const tasksToRender = getActiveTabTasks();

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: isDark ? '#141414' : '#ffffff',
          borderColor: isDark ? '#262626' : '#f1f5f9',
        },
      ]}
    >
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={[styles.title, { color: theme.text }]}>
            Workflow Execution
          </Text>
          <Text style={[styles.subtitle, { color: theme.textMuted }]}>
            Awaiting digital response ({totalTasks} active)
          </Text>
        </View>

        {onViewAll && (
          <TouchableOpacity
            style={[
              styles.viewAllBtn,
              { backgroundColor: isDark ? '#1f1f1f' : '#f8fafc', borderColor: theme.border },
            ]}
            onPress={() => onViewAll(activeTab)}
            activeOpacity={0.7}
          >
            <Feather name="arrow-up-right" size={16} color={Brand.orange} />
          </TouchableOpacity>
        )}
      </View>

      {/* Task Distribution Donut & Analytics */}
      {totalTasks > 0 && (
        <View
          style={[
            styles.analyticsSection,
            {
              backgroundColor: isDark ? '#181818' : '#f8fafc',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
        >
          <View style={styles.donutAnalyticsRow}>
            {/* Circular Ring with Total */}
            <View
              style={[
                styles.donutCircle,
                {
                  borderColor: Brand.orange,
                  backgroundColor: isDark ? '#141414' : '#ffffff',
                },
              ]}
            >
              <Text style={[styles.donutTotalText, { color: theme.text }]}>
                {totalTasks}
              </Text>
              <Text style={[styles.donutSubText, { color: theme.textMuted }]}>
                TOTAL
              </Text>
            </View>

            {/* Distribution Legend 2-Column Grid */}
            <View style={styles.distributionRight}>
              <Text style={[styles.distributionTitle, { color: theme.textMuted }]}>
                TASK DISTRIBUTION
              </Text>
              <View style={styles.legendGrid}>
                {stats.fms > 0 && (
                  <View style={styles.legendItem}>
                    <View style={[styles.legendDot, { backgroundColor: Brand.orange }]} />
                    <Text style={[styles.legendText, { color: theme.text }]}>
                      FMS <Text style={{ color: Brand.orange, fontWeight: '800' }}>({stats.fms})</Text>
                    </Text>
                  </View>
                )}
                {stats.delegation > 0 && (
                  <View style={styles.legendItem}>
                    <View style={[styles.legendDot, { backgroundColor: '#6366f1' }]} />
                    <Text style={[styles.legendText, { color: theme.text }]}>
                      Delegation <Text style={{ color: '#6366f1', fontWeight: '800' }}>({stats.delegation})</Text>
                    </Text>
                  </View>
                )}
                {stats.checklist > 0 && (
                  <View style={styles.legendItem}>
                    <View style={[styles.legendDot, { backgroundColor: '#10b981' }]} />
                    <Text style={[styles.legendText, { color: theme.text }]}>
                      Checklist <Text style={{ color: '#10b981', fontWeight: '800' }}>({stats.checklist})</Text>
                    </Text>
                  </View>
                )}
                {stats.help > 0 && (
                  <View style={styles.legendItem}>
                    <View style={[styles.legendDot, { backgroundColor: '#f43f5e' }]} />
                    <Text style={[styles.legendText, { color: theme.text }]}>
                      Help <Text style={{ color: '#f43f5e', fontWeight: '800' }}>({stats.help})</Text>
                    </Text>
                  </View>
                )}
                {stats.grievance > 0 && (
                  <View style={styles.legendItem}>
                    <View style={[styles.legendDot, { backgroundColor: '#dc2626' }]} />
                    <Text style={[styles.legendText, { color: theme.text }]}>
                      Grievance <Text style={{ color: '#dc2626', fontWeight: '800' }}>({stats.grievance})</Text>
                    </Text>
                  </View>
                )}
              </View>
            </View>
          </View>

          {/* Segmented Multi-Color Progress Bar */}
          <View style={styles.progressBar}>
            {stats.fms > 0 && (
              <View
                style={{
                  flex: stats.fms,
                  backgroundColor: Brand.orange,
                  height: '100%',
                }}
              />
            )}
            {stats.delegation > 0 && (
              <View
                style={{
                  flex: stats.delegation,
                  backgroundColor: '#6366f1',
                  height: '100%',
                }}
              />
            )}
            {stats.checklist > 0 && (
              <View
                style={{
                  flex: stats.checklist,
                  backgroundColor: '#10b981',
                  height: '100%',
                }}
              />
            )}
            {stats.help > 0 && (
              <View
                style={{
                  flex: stats.help,
                  backgroundColor: '#f43f5e',
                  height: '100%',
                }}
              />
            )}
            {stats.grievance > 0 && (
              <View
                style={{
                  flex: stats.grievance,
                  backgroundColor: '#dc2626',
                  height: '100%',
                }}
              />
            )}
          </View>
        </View>
      )}

      {/* Workflow Tabs Strip */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.tabsStrip}
      >
        {tabsData.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <TouchableOpacity
              key={tab.id}
              style={[
                styles.tabBtn,
                {
                  backgroundColor: isActive
                    ? isDark
                      ? '#222222'
                      : '#ffffff'
                    : isDark
                      ? '#181818'
                      : '#f1f5f9',
                  borderColor: isActive ? tab.color : 'transparent',
                },
              ]}
              onPress={() => setActiveTab(tab.id)}
              activeOpacity={0.7}
            >
              <Feather
                name={tab.icon}
                size={12}
                color={isActive ? tab.color : theme.textSecondary}
              />
              <Text
                style={[
                  styles.tabLabel,
                  {
                    color: isActive ? theme.text : theme.textSecondary,
                    fontWeight: isActive ? '800' : '600',
                  },
                ]}
              >
                {tab.label}
              </Text>
              <View
                style={[
                  styles.badgePill,
                  {
                    backgroundColor: isActive
                      ? `${tab.color}25`
                      : isDark
                        ? '#2a2a2a'
                        : '#e2e8f0',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.badgeText,
                    { color: isActive ? tab.color : theme.textSecondary },
                  ]}
                >
                  {tab.count}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Task List */}
      <View style={styles.taskList}>
        {tasksToRender.length > 0 ? (
          tasksToRender.map((task: any, idx: number) => {
            let taskTitle = 'Task';
            let taskSubtitle = '';
            let actionLabel = 'View';
            let iconColor = Brand.orange;
            let iconName: keyof typeof Feather.glyphMap = 'target';

            if (activeTab === 'FMS') {
              taskTitle = task.uiTitle || 'Pending Step';
              taskSubtitle = task.uiSubtitle || 'Workflow Instance';
              actionLabel = 'Start';
              iconColor = Brand.orange;
              iconName = 'target';
            } else if (activeTab === 'DELEGATION') {
              taskTitle = task.title || 'Delegation Task';
              taskSubtitle = `From: ${task.assignor?.firstName || 'Lead'} ${task.assignor?.lastName || ''
                }`;
              actionLabel = 'View';
              iconColor = '#6366f1';
              iconName = 'inbox';
            } else if (activeTab === 'CHECKLIST') {
              taskTitle = task.master?.taskName || 'Checklist Item';
              taskSubtitle = task.scheduledAt
                ? `Due: ${new Date(task.scheduledAt).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })}`
                : 'Today';
              actionLabel = 'Do It';
              iconColor = '#10b981';
              iconName = 'check-square';
            } else if (activeTab === 'HELP') {
              taskTitle = task.title || task.ticketNumber || 'Help Ticket';
              taskSubtitle = `Status: ${String(task.status || 'Pending').replace(
                /_/g,
                ' '
              )}`;
              actionLabel = 'View';
              iconColor = '#f43f5e';
              iconName = 'help-circle';
            } else if (activeTab === 'GRIEVANCE') {
              taskTitle = task.title || task.subject || task.issue || 'Grievance Ticket';
              taskSubtitle = `Category: ${task.category || 'General'}`;
              actionLabel = 'View';
              iconColor = '#dc2626';
              iconName = 'message-square';
            }

            return (
              <View
                key={task.id || idx}
                style={[
                  styles.taskItem,
                  { borderBottomColor: isDark ? '#262626' : '#f1f5f9' },
                ]}
              >
                <View
                  style={[
                    styles.taskIconBox,
                    {
                      backgroundColor: `${iconColor}15`,
                    },
                  ]}
                >
                  <Feather name={iconName} size={15} color={iconColor} />
                </View>

                <View style={styles.taskContent}>
                  <Text
                    style={[styles.taskItemTitle, { color: theme.text }]}
                    numberOfLines={1}
                  >
                    {taskTitle}
                  </Text>
                  <Text
                    style={[styles.taskItemSub, { color: theme.textMuted }]}
                    numberOfLines={1}
                  >
                    {taskSubtitle}
                  </Text>
                </View>

                <TouchableOpacity
                  style={[
                    styles.taskActionBtn,
                    {
                      backgroundColor:
                        actionLabel === 'Start'
                          ? Brand.orange
                          : isDark
                            ? '#2a2a2a'
                            : '#0f172a',
                    },
                  ]}
                  onPress={() => onTaskAction(activeTab, task)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.taskActionText}>{actionLabel}</Text>
                  <Feather name="arrow-right" size={10} color="#ffffff" />
                </TouchableOpacity>
              </View>
            );
          })
        ) : (
          <View style={styles.emptyTasksContainer}>
            <View
              style={[
                styles.emptyIconCircle,
                { backgroundColor: isDark ? '#1a1a1a' : '#f8fafc' },
              ]}
            >
              <Feather name="check-circle" size={26} color={theme.textMuted} />
            </View>
            <Text style={[styles.emptyTasksTitle, { color: theme.textSecondary }]}>
              No Pending Tasks
            </Text>
            <Text style={[styles.emptyTasksSub, { color: theme.textMuted }]}>
              All {activeTab.toLowerCase()} tasks are currently up to date!
            </Text>
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  title: {
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: -0.3,
    textTransform: 'uppercase',
  },
  subtitle: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.4,
    marginTop: 2,
  },
  viewAllBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  analyticsSection: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    marginBottom: 14,
  },
  donutAnalyticsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 12,
  },
  donutCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: 3,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: Brand.orange,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  donutTotalText: {
    fontSize: 17,
    fontWeight: '900',
    lineHeight: 19,
  },
  donutSubText: {
    fontSize: 7.5,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  distributionRight: {
    flex: 1,
  },
  distributionTitle: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  legendGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minWidth: '45%',
  },
  legendDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  legendText: {
    fontSize: 10,
    fontWeight: '600',
  },
  progressBar: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
    flexDirection: 'row',
    backgroundColor: '#e2e8f0',
  },
  tabsStrip: {
    flexDirection: 'row',
    gap: 6,
    paddingBottom: 10,
  },
  tabBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  tabLabel: {
    fontSize: 11,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  badgePill: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 6,
  },
  badgeText: {
    fontSize: 9,
    fontWeight: '800',
  },
  taskList: {
    marginTop: 6,
  },
  taskItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    borderBottomWidth: 1,
  },
  taskIconBox: {
    width: 32,
    height: 32,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  taskContent: {
    flex: 1,
    marginRight: 8,
  },
  taskItemTitle: {
    fontSize: 12,
    fontWeight: '800',
  },
  taskItemSub: {
    fontSize: 10,
    fontWeight: '600',
    marginTop: 2,
  },
  taskActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  taskActionText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  emptyTasksContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 24,
  },
  emptyIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  emptyTasksTitle: {
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  emptyTasksSub: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
});
