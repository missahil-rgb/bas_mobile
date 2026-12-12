// Breadcrumb: bas_mobile/src/components/admin/dashboard/MdDeskAndModulesSection.tsx

import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import {
  MdDeskAndDelegation,
  MdApprovalsInbox,
  formatShortDate,
} from './adminDashboardService';
import { hapticFeedback } from '../../../utils/haptics';

interface MdDeskAndModulesSectionProps {
  desk?: MdDeskAndDelegation;
  approvals?: MdApprovalsInbox;
  unreadChatCount?: number;
  onNavigate: (route: string) => void;
}

const DEFAULT_DESK: MdDeskAndDelegation = {
  taskQueue: {
    available: false,
    totalInQueue: 0,
    highPriorityWaiting: 0,
    allocatedToday: 0,
    completedToday: 0,
  },
  appointments: {
    available: false,
    todayCount: 0,
    pendingCount: 0,
  },
  meetings: {
    available: false,
    liveCount: 0,
    todayCount: 0,
  },
  parcels: {
    available: false,
    pendingCount: 0,
    totalCount: 0,
  },
  referrals: {
    available: false,
    pendingCount: 0,
    totalCount: 0,
  },
  nextHoliday: null,
};

type ModuleCategory = 'ALL' | 'OPERATIONS' | 'WORKFORCE' | 'FINANCE' | 'ADMIN';

interface ModuleItem {
  key: string;
  label: string;
  icon: keyof typeof Feather.glyphMap;
  route: string;
  color: string;
  category: Exclude<ModuleCategory, 'ALL'>;
  badgeCount?: number;
}

const CATEGORIES: { key: ModuleCategory; label: string }[] = [
  { key: 'ALL', label: 'All' },
  { key: 'OPERATIONS', label: 'Operations' },
  { key: 'WORKFORCE', label: 'Workforce' },
  { key: 'FINANCE', label: 'Finance & CRM' },
  { key: 'ADMIN', label: 'Desk & Admin' },
];

export const MdDeskAndModulesSection: React.FC<MdDeskAndModulesSectionProps> = ({
  desk: rawDesk,
  approvals: rawApprovals,
  unreadChatCount = 0,
  onNavigate,
}) => {
  const { theme, isDark } = useTheme();
  const [selectedCategory, setSelectedCategory] = useState<ModuleCategory>('ALL');
  const desk = rawDesk ?? DEFAULT_DESK;
  const approvalCounts = rawApprovals?.counts ?? {
    LEAVES: 0,
    COMPLAINTS: 0,
    CLAIMS: 0,
    HELP: 0,
    GRIEVANCES: 0,
  };

  const modules: ModuleItem[] = useMemo(
    () => [
      // Operations
      {
        key: 'delegation',
        label: 'Task Queue',
        icon: 'layers',
        route: '/admin/delegation',
        color: '#8B5CF6',
        category: 'OPERATIONS',
        badgeCount: desk.taskQueue.totalInQueue,
      },
      {
        key: 'client-delegation',
        label: 'Client Tasks',
        icon: 'check-circle',
        route: '/admin/client-delegation',
        color: '#0EA5E9',
        category: 'OPERATIONS',
      },
      {
        key: 'memos',
        label: 'Work Memos',
        icon: 'clipboard',
        route: '/admin/memos',
        color: Brand.orange,
        category: 'OPERATIONS',
      },
      {
        key: 'checklists',
        label: 'Checklists',
        icon: 'check-square',
        route: '/admin/checklists',
        color: '#10B981',
        category: 'OPERATIONS',
      },
      {
        key: 'fms',
        label: 'FMS Flows',
        icon: 'git-branch',
        route: '/admin/approvals',
        color: '#14B8A6',
        category: 'OPERATIONS',
      },
      {
        key: 'workflows',
        label: 'Workflows',
        icon: 'sliders',
        route: '/admin/workflows',
        color: '#6366F1',
        category: 'OPERATIONS',
      },
      {
        key: 'parcels',
        label: 'Parcels',
        icon: 'package',
        route: '/admin/parcels',
        color: '#D97706',
        category: 'OPERATIONS',
        badgeCount: desk.parcels.pendingCount,
      },
      {
        key: 'office-docs',
        label: 'Office Docs',
        icon: 'folder',
        route: '/admin/office-docs',
        color: '#64748B',
        category: 'OPERATIONS',
      },

      // Workforce & HR
      {
        key: 'employees',
        label: 'Employees',
        icon: 'users',
        route: '/admin/employees',
        color: '#2563EB',
        category: 'WORKFORCE',
      },
      {
        key: 'attendance',
        label: 'Attendance',
        icon: 'clock',
        route: '/admin/attendance',
        color: '#059669',
        category: 'WORKFORCE',
      },
      {
        key: 'leaves',
        label: 'Leaves',
        icon: 'calendar',
        route: '/admin/leaves',
        color: '#F59E0B',
        category: 'WORKFORCE',
        badgeCount: approvalCounts.LEAVES,
      },
      {
        key: 'payroll',
        label: 'Payroll',
        icon: 'dollar-sign',
        route: '/admin/payroll',
        color: '#16A34A',
        category: 'WORKFORCE',
      },
      {
        key: 'reimbursements',
        label: 'Claims',
        icon: 'file-plus',
        route: '/admin/reimbursements',
        color: '#EC4899',
        category: 'WORKFORCE',
        badgeCount: approvalCounts.CLAIMS,
      },
      {
        key: 'grievances',
        label: 'Grievances',
        icon: 'shield',
        route: '/admin/grievances',
        color: '#EF4444',
        category: 'WORKFORCE',
        badgeCount: approvalCounts.GRIEVANCES,
      },
      {
        key: 'penalties',
        label: 'Penalties',
        icon: 'alert-octagon',
        route: '/admin/penalties',
        color: '#DC2626',
        category: 'WORKFORCE',
      },
      {
        key: 'holidays',
        label: 'Holidays',
        icon: 'sun',
        route: '/admin/holidays',
        color: '#EAB308',
        category: 'WORKFORCE',
      },

      // Finance & CRM
      {
        key: 'crm',
        label: 'CRM Pipeline',
        icon: 'trending-up',
        route: '/admin/crm',
        color: '#0284C7',
        category: 'FINANCE',
      },
      {
        key: 'clients',
        label: 'Clients',
        icon: 'briefcase',
        route: '/admin/clients',
        color: '#0369A1',
        category: 'FINANCE',
      },
      {
        key: 'payments',
        label: 'Payments',
        icon: 'credit-card',
        route: '/admin/payments',
        color: '#7C3AED',
        category: 'FINANCE',
      },
      {
        key: 'gst',
        label: 'GST Portal',
        icon: 'file-text',
        route: '/admin/gst',
        color: '#059669',
        category: 'FINANCE',
      },
      {
        key: 'complaints',
        label: 'Complaints',
        icon: 'alert-triangle',
        route: '/admin/complaints',
        color: Brand.darkOrange,
        category: 'FINANCE',
        badgeCount: approvalCounts.COMPLAINTS,
      },
      {
        key: 'referrals',
        label: 'Referrals',
        icon: 'share-2',
        route: '/admin/referrals',
        color: '#8B5CF6',
        category: 'FINANCE',
        badgeCount: desk.referrals.pendingCount,
      },
      {
        key: 'tally',
        label: 'Tally Sync',
        icon: 'refresh-cw',
        route: '/admin/tally',
        color: '#0D9488',
        category: 'FINANCE',
      },

      // Desk & Admin
      {
        key: 'video',
        label: 'Video Calls',
        icon: 'video',
        route: '/admin/video',
        color: '#2563EB',
        category: 'ADMIN',
        badgeCount: desk.meetings.liveCount || desk.meetings.todayCount,
      },
      {
        key: 'appointments',
        label: 'Appointments',
        icon: 'book-open',
        route: '/admin/appointments',
        color: '#0EA5E9',
        category: 'ADMIN',
        badgeCount: desk.appointments.todayCount,
      },
      {
        key: 'visitors',
        label: 'Visitors',
        icon: 'user-check',
        route: '/admin/visitors',
        color: '#10B981',
        category: 'ADMIN',
      },
      {
        key: 'assets',
        label: 'Assets',
        icon: 'monitor',
        route: '/admin/assets',
        color: '#6366F1',
        category: 'ADMIN',
      },
      {
        key: 'help',
        label: 'Help Slips',
        icon: 'help-circle',
        route: '/admin/help',
        color: Brand.orange,
        category: 'ADMIN',
        badgeCount: approvalCounts.HELP,
      },
      {
        key: 'chat',
        label: 'Team Chat',
        icon: 'message-square',
        route: '/admin/chat',
        color: '#EC4899',
        category: 'ADMIN',
        badgeCount: unreadChatCount,
      },
      {
        key: 'notifications',
        label: 'Broadcasts',
        icon: 'bell',
        route: '/admin/notifications',
        color: '#F59E0B',
        category: 'ADMIN',
      },
      {
        key: 'users',
        label: 'Users',
        icon: 'user-plus',
        route: '/admin/users',
        color: '#3B82F6',
        category: 'ADMIN',
      },
      {
        key: 'roles',
        label: 'Roles',
        icon: 'lock',
        route: '/admin/roles',
        color: '#64748B',
        category: 'ADMIN',
      },
      {
        key: 'departments',
        label: 'Departments',
        icon: 'grid',
        route: '/admin/departments',
        color: '#0F766E',
        category: 'ADMIN',
      },
      {
        key: 'attendance-controls',
        label: 'Geo & IP',
        icon: 'map-pin',
        route: '/admin/attendance-controls',
        color: '#4F46E5',
        category: 'ADMIN',
      },
    ],
    [desk, approvalCounts, unreadChatCount]
  );

  const visibleModules = useMemo(() => {
    if (selectedCategory === 'ALL') return modules;
    return modules.filter((m) => m.category === selectedCategory);
  }, [modules, selectedCategory]);

  return (
    <View>
      {/* 1. Desk, Delegation & Logistics Live Summary */}
      <View
        style={[
          styles.card,
          { backgroundColor: theme.card, borderColor: theme.cardBorder },
        ]}
      >
        <View style={styles.headerRow}>
          <View style={styles.titleRow}>
            <View
              style={[
                styles.iconBox,
                {
                  backgroundColor: isDark
                    ? 'rgba(139,92,246,0.16)'
                    : 'rgba(139,92,246,0.1)',
                },
              ]}
            >
              <Feather name="compass" size={16} color="#8B5CF6" />
            </View>
            <View>
              <Text style={[styles.title, { color: theme.text }]}>
                Delegation, Meetings & Desk
              </Text>
              <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
                Live operational queues & front-desk pulse
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.pulseGrid}>
          {/* Tile 1: Task Queue */}
          <TouchableOpacity
            style={[
              styles.pulseTile,
              {
                backgroundColor: isDark ? 'rgba(255,255,255,0.03)' : '#F8FAFC',
                borderColor: theme.cardBorder,
              },
            ]}
            onPress={() => {
              hapticFeedback.selection();
              onNavigate('/admin/delegation');
            }}
            activeOpacity={0.8}
          >
            <View style={styles.pulseTileTop}>
              <Feather name="layers" size={14} color="#8B5CF6" />
              <Text style={[styles.pulseTileLabel, { color: theme.textSecondary }]}>
                Task Queue
              </Text>
            </View>
            <Text style={[styles.pulseTileValue, { color: theme.text }]}>
              {desk.taskQueue.totalInQueue} Open
            </Text>
            <Text style={[styles.pulseTileSub, { color: '#8B5CF6' }]} numberOfLines={1}>
              {desk.taskQueue.highPriorityWaiting > 0
                ? `${desk.taskQueue.highPriorityWaiting} high priority`
                : `${desk.taskQueue.allocatedToday} allocated today`}
            </Text>
          </TouchableOpacity>

          {/* Tile 2: Video & Appointments */}
          <TouchableOpacity
            style={[
              styles.pulseTile,
              {
                backgroundColor: isDark ? 'rgba(255,255,255,0.03)' : '#F8FAFC',
                borderColor: theme.cardBorder,
              },
            ]}
            onPress={() => {
              hapticFeedback.selection();
              onNavigate(
                desk.meetings.liveCount > 0 || desk.meetings.todayCount > 0
                  ? '/admin/video'
                  : '/admin/appointments'
              );
            }}
            activeOpacity={0.8}
          >
            <View style={styles.pulseTileTop}>
              <Feather name="video" size={14} color="#2563EB" />
              <Text style={[styles.pulseTileLabel, { color: theme.textSecondary }]}>
                Calls & Visits
              </Text>
            </View>
            <Text style={[styles.pulseTileValue, { color: theme.text }]}>
              {desk.meetings.todayCount + desk.appointments.todayCount} Today
            </Text>
            <Text style={[styles.pulseTileSub, { color: '#2563EB' }]} numberOfLines={1}>
              {desk.meetings.liveCount > 0
                ? `${desk.meetings.liveCount} live now`
                : `${desk.appointments.pendingCount} pending appts`}
            </Text>
          </TouchableOpacity>

          {/* Tile 3: Parcels */}
          <TouchableOpacity
            style={[
              styles.pulseTile,
              {
                backgroundColor: isDark ? 'rgba(255,255,255,0.03)' : '#F8FAFC',
                borderColor: theme.cardBorder,
              },
            ]}
            onPress={() => {
              hapticFeedback.selection();
              onNavigate('/admin/parcels');
            }}
            activeOpacity={0.8}
          >
            <View style={styles.pulseTileTop}>
              <Feather name="package" size={14} color="#D97706" />
              <Text style={[styles.pulseTileLabel, { color: theme.textSecondary }]}>
                Parcels
              </Text>
            </View>
            <Text style={[styles.pulseTileValue, { color: theme.text }]}>
              {desk.parcels.pendingCount} Pending
            </Text>
            <Text style={[styles.pulseTileSub, { color: '#D97706' }]} numberOfLines={1}>
              {desk.parcels.totalCount} total logged
            </Text>
          </TouchableOpacity>

          {/* Tile 4: Referrals & Holiday */}
          <TouchableOpacity
            style={[
              styles.pulseTile,
              {
                backgroundColor: isDark ? 'rgba(255,255,255,0.03)' : '#F8FAFC',
                borderColor: theme.cardBorder,
              },
            ]}
            onPress={() => {
              hapticFeedback.selection();
              onNavigate(
                desk.referrals.pendingCount > 0 ? '/admin/referrals' : '/admin/holidays'
              );
            }}
            activeOpacity={0.8}
          >
            <View style={styles.pulseTileTop}>
              <Feather name="sun" size={14} color="#059669" />
              <Text style={[styles.pulseTileLabel, { color: theme.textSecondary }]}>
                {desk.nextHoliday ? 'Next Holiday' : 'Referrals'}
              </Text>
            </View>
            <Text style={[styles.pulseTileValue, { color: theme.text }]} numberOfLines={1}>
              {desk.nextHoliday
                ? formatShortDate(desk.nextHoliday.date)
                : `${desk.referrals.pendingCount} Pending`}
            </Text>
            <Text style={[styles.pulseTileSub, { color: '#059669' }]} numberOfLines={1}>
              {desk.nextHoliday
                ? desk.nextHoliday.name
                : `${desk.referrals.totalCount} total referrals`}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* 2. Categorized All-App Module Hub */}
      <View
        style={[
          styles.card,
          { backgroundColor: theme.card, borderColor: theme.cardBorder },
        ]}
      >
        <View style={styles.headerRow}>
          <View style={styles.titleRow}>
            <View
              style={[
                styles.iconBox,
                {
                  backgroundColor: isDark
                    ? primaryAlpha(0.16)
                    : primaryAlpha(0.1),
                },
              ]}
            >
              <Feather name="grid" size={16} color={Brand.orange} />
            </View>
            <View>
              <Text style={[styles.title, { color: theme.text }]}>
                Workspace Modules
              </Text>
              <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
                Direct access to every admin screen
              </Text>
            </View>
          </View>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryScroll}
        >
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat.key;
            return (
              <TouchableOpacity
                key={cat.key}
                style={[
                  styles.categoryPill,
                  {
                    backgroundColor: active
                      ? Brand.orange
                      : isDark
                        ? 'rgba(255,255,255,0.05)'
                        : '#F1F5F9',
                    borderColor: active ? Brand.orange : theme.cardBorder,
                  },
                ]}
                onPress={() => {
                  hapticFeedback.selection();
                  setSelectedCategory(cat.key);
                }}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.categoryPillText,
                    { color: active ? '#FFFFFF' : theme.textSecondary },
                  ]}
                >
                  {cat.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <View style={styles.modulesGrid}>
          {visibleModules.map((mod) => (
            <TouchableOpacity
              key={mod.key}
              style={[
                styles.moduleTile,
                {
                  backgroundColor: isDark ? 'rgba(255,255,255,0.03)' : '#F8FAFC',
                  borderColor: theme.cardBorder,
                },
              ]}
              onPress={() => {
                hapticFeedback.selection();
                onNavigate(mod.route);
              }}
              activeOpacity={0.78}
            >
              <View style={[styles.moduleIconWrap, { backgroundColor: `${mod.color}18` }]}>
                <Feather name={mod.icon} size={16} color={mod.color} />
                {mod.badgeCount && mod.badgeCount > 0 ? (
                  <View style={styles.moduleBadge}>
                    <Text style={styles.moduleBadgeText}>
                      {mod.badgeCount > 99 ? '99+' : mod.badgeCount}
                    </Text>
                  </View>
                ) : null}
              </View>
              <Text style={[styles.moduleLabel, { color: theme.text }]} numberOfLines={1}>
                {mod.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    padding: 15,
    borderWidth: 1,
    marginBottom: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconBox: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 15,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 1,
  },
  pulseGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  pulseTile: {
    width: '48.6%',
    borderRadius: 14,
    borderWidth: 1,
    padding: 11,
  },
  pulseTileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 5,
  },
  pulseTileLabel: {
    fontSize: 11,
    fontWeight: '700',
  },
  pulseTileValue: {
    fontSize: 15,
    fontWeight: '800',
  },
  pulseTileSub: {
    fontSize: 10.5,
    fontWeight: '600',
    marginTop: 2,
  },
  categoryScroll: {
    gap: 7,
    paddingBottom: 12,
  },
  categoryPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  categoryPillText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  modulesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  moduleTile: {
    width: '23%',
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moduleIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
    position: 'relative',
  },
  moduleBadge: {
    position: 'absolute',
    top: -4,
    right: -6,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#EF4444',
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moduleBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
  },
  moduleLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    textAlign: 'center',
  },
});
