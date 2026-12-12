// Breadcrumb: bas_mobile/src/components/admin/dashboard/MdOperationsAndDeptCard.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import {
  MdDepartmentRow,
  MdOperationsOverview,
  formatInrCompact,
} from './adminDashboardService';
import { hapticFeedback } from '../../../utils/haptics';
import { Brand, primaryAlpha } from '@/constants/theme';

interface MdOperationsAndDeptCardProps {
  operations: MdOperationsOverview;
  departments: MdDepartmentRow[];
  onNavigate: (route: string) => void;
}

export const MdOperationsAndDeptCard: React.FC<MdOperationsAndDeptCardProps> = ({
  operations,
  departments,
  onNavigate,
}) => {
  const { theme, isDark } = useTheme();
  const { memos, fmsTasks, fmsInstances, checklist } = operations;

  const memoDenom = Math.max(1, memos.total - memos.cancelled);
  const memoDonePct = Math.min(100, Math.round((memos.done / memoDenom) * 100));

  const fmsDenom = Math.max(1, fmsTasks.total - fmsTasks.cancelled);
  const fmsDonePct = Math.min(100, Math.round((fmsTasks.completed / fmsDenom) * 100));

  return (
    <View style={styles.wrapper}>
      {/* Operations Execution Engine */}
      {(operations.memosAvailable || operations.fmsAvailable || operations.checklistAvailable) ? (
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
                  { backgroundColor: isDark ? primaryAlpha(0.18) : Brand.orangeBg },
                ]}
              >
                <Feather name="cpu" size={16} color={Brand.orange} />
              </View>
              <View>
                <Text style={[styles.title, { color: theme.text }]}>
                  Execution Engine Health
                </Text>
                <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
                  Work memos, FMS workflows & routine compliance
                </Text>
              </View>
            </View>
            <TouchableOpacity
              onPress={() => {
                hapticFeedback.selection();
                onNavigate('/admin/memos');
              }}
              activeOpacity={0.7}
            >
              <Text style={styles.linkText}>Memos →</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.engineList}>
            {/* Row 1: Work Memos */}
            {operations.memosAvailable ? (
              <TouchableOpacity
                style={[styles.engineRow, { backgroundColor: theme.cardAlt }]}
                onPress={() => {
                  hapticFeedback.selection();
                  onNavigate('/admin/memos');
                }}
                activeOpacity={0.78}
              >
                <View style={styles.engineTop}>
                  <Text style={[styles.engineName, { color: theme.text }]}>
                    Work Memos Pipeline
                  </Text>
                  <Text style={[styles.engineStat, { color: theme.text }]}>
                    {memos.done}/{memos.total} Done ({memoDonePct}%)
                  </Text>
                </View>
                <View style={[styles.barTrack, { backgroundColor: theme.border }]}>
                  <View
                    style={[
                      styles.barFill,
                      { width: `${memoDonePct}%`, backgroundColor: Brand.orange },
                    ]}
                  />
                </View>
                <View style={styles.engineMetaRow}>
                  <Text style={[styles.metaChip, { color: theme.textSecondary }]}>
                    Active: {memos.active}
                  </Text>
                  <Text
                    style={[
                      styles.metaChip,
                      { color: memos.overdue > 0 ? '#EF4444' : theme.textSecondary },
                    ]}
                  >
                    Overdue: {memos.overdue}
                  </Text>
                  <Text
                    style={[
                      styles.metaChip,
                      { color: memos.notTransferred > 0 ? '#D97706' : theme.textSecondary },
                    ]}
                  >
                    No FMS: {memos.notTransferred}
                  </Text>
                </View>
              </TouchableOpacity>
            ) : null}

            {/* Row 2: FMS Workflows */}
            {operations.fmsAvailable ? (
              <TouchableOpacity
                style={[styles.engineRow, { backgroundColor: theme.cardAlt }]}
                onPress={() => {
                  hapticFeedback.selection();
                  onNavigate('/admin/approvals');
                }}
                activeOpacity={0.78}
              >
                <View style={styles.engineTop}>
                  <Text style={[styles.engineName, { color: theme.text }]}>
                    FMS Process Workflows
                  </Text>
                  <Text style={[styles.engineStat, { color: theme.text }]}>
                    {fmsInstances.inProgress} Live • {fmsDonePct}% Steps
                  </Text>
                </View>
                <View style={[styles.barTrack, { backgroundColor: theme.border }]}>
                  <View
                    style={[
                      styles.barFill,
                      { width: `${fmsDonePct}%`, backgroundColor: '#6366F1' },
                    ]}
                  />
                </View>
                <View style={styles.engineMetaRow}>
                  <Text style={[styles.metaChip, { color: theme.textSecondary }]}>
                    Pending Steps: {fmsTasks.pending}
                  </Text>
                  <Text
                    style={[
                      styles.metaChip,
                      { color: fmsTasks.overdue > 0 ? '#EF4444' : '#10B981' },
                    ]}
                  >
                    Overdue Steps: {fmsTasks.overdue}
                  </Text>
                </View>
              </TouchableOpacity>
            ) : null}

            {/* Row 3: Daily Checklists */}
            {operations.checklistAvailable ? (
              <View style={[styles.engineRow, { backgroundColor: theme.cardAlt }]}>
                <View style={styles.engineTop}>
                  <Text style={[styles.engineName, { color: theme.text }]}>
                    Routine Checklists
                  </Text>
                  <Text style={[styles.engineStat, { color: '#10B981' }]}>
                    {checklist.completionRate}% Completed
                  </Text>
                </View>
                <View style={[styles.barTrack, { backgroundColor: theme.border }]}>
                  <View
                    style={[
                      styles.barFill,
                      {
                        width: `${Math.min(100, checklist.completionRate)}%`,
                        backgroundColor: '#10B981',
                      },
                    ]}
                  />
                </View>
                <View style={styles.engineMetaRow}>
                  <Text style={[styles.metaChip, { color: theme.textSecondary }]}>
                    Open: {checklist.inProgress}
                  </Text>
                  <Text style={[styles.metaChip, { color: theme.textSecondary }]}>
                    Done: {checklist.completed}
                  </Text>
                  <Text
                    style={[
                      styles.metaChip,
                      { color: checklist.overdue > 0 ? '#EF4444' : theme.textSecondary },
                    ]}
                  >
                    Missed: {checklist.overdue}
                  </Text>
                </View>
              </View>
            ) : null}
          </View>
        </View>
      ) : null}

      {/* Department Revenue & Efficiency Leaderboard */}
      {departments.length > 0 ? (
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
                  { backgroundColor: isDark ? 'rgba(16,185,129,0.18)' : '#ECFDF5' },
                ]}
              >
                <Feather name="bar-chart-2" size={16} color="#059669" />
              </View>
              <View>
                <Text style={[styles.title, { color: theme.text }]}>
                  Department Revenue & Margin
                </Text>
                <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
                  Top {departments.length} billing units ranked by expected fees
                </Text>
              </View>
            </View>
            <TouchableOpacity
              onPress={() => {
                hapticFeedback.selection();
                onNavigate('/admin/departments');
              }}
              activeOpacity={0.7}
            >
              <Text style={styles.linkText}>All Depts →</Text>
            </TouchableOpacity>
          </View>

          <View style={{ gap: 10 }}>
            {departments.map((dept, index) => {
              const eff = Math.max(0, Math.min(100, Math.round(dept.collectionEfficiency)));
              const marginPos = dept.marginPercentPayroll >= 0;

              return (
                <View
                  key={dept.departmentId}
                  style={[styles.deptCard, { backgroundColor: theme.cardAlt }]}
                >
                  <View style={styles.deptTopRow}>
                    <View style={styles.deptRankRow}>
                      <View style={styles.rankBadge}>
                        <Text style={styles.rankText}>{index + 1}</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[styles.deptName, { color: theme.text }]}
                          numberOfLines={1}
                        >
                          {dept.departmentName}
                        </Text>
                        <Text style={[styles.deptMeta, { color: theme.textSecondary }]}>
                          {dept.totalMemos} memos • {dept.completedMemos} done
                        </Text>
                      </View>
                    </View>

                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={[styles.deptRev, { color: theme.text }]}>
                        {formatInrCompact(dept.expectedRevenue)}
                      </Text>
                      <Text
                        style={[
                          styles.deptMargin,
                          { color: marginPos ? '#10B981' : '#EF4444' },
                        ]}
                      >
                        {dept.marginPercentPayroll}% margin
                      </Text>
                    </View>
                  </View>

                  <View style={styles.deptProgressRow}>
                    <View style={[styles.deptTrack, { backgroundColor: theme.border }]}>
                      <View
                        style={[
                          styles.deptFill,
                          {
                            width: `${eff}%`,
                            backgroundColor:
                              eff >= 75 ? '#10B981' : eff >= 40 ? '#F59E0B' : '#6366F1',
                          },
                        ]}
                      />
                    </View>
                    <Text style={[styles.deptEffLabel, { color: theme.textSecondary }]}>
                      {eff}% collected
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    gap: 0,
  },
  card: {
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    paddingRight: 8,
  },
  iconBox: {
    width: 36,
    height: 36,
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
  linkText: {
    fontSize: 12,
    fontWeight: '800',
    color: Brand.orange,
  },
  engineList: {
    gap: 10,
  },
  engineRow: {
    borderRadius: 14,
    padding: 12,
  },
  engineTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 7,
  },
  engineName: {
    fontSize: 13,
    fontWeight: '800',
  },
  engineStat: {
    fontSize: 12,
    fontWeight: '700',
  },
  barTrack: {
    height: 6,
    borderRadius: 99,
    overflow: 'hidden',
    marginBottom: 7,
  },
  barFill: {
    height: '100%',
    borderRadius: 99,
  },
  engineMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  metaChip: {
    fontSize: 10,
    fontWeight: '700',
  },
  deptCard: {
    borderRadius: 14,
    padding: 12,
  },
  deptTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  deptRankRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  rankBadge: {
    width: 24,
    height: 24,
    borderRadius: 8,
    backgroundColor: '#0F172A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#F8FAFC',
  },
  deptName: {
    fontSize: 13,
    fontWeight: '800',
  },
  deptMeta: {
    fontSize: 10,
    fontWeight: '600',
    marginTop: 1,
  },
  deptRev: {
    fontSize: 14,
    fontWeight: '900',
  },
  deptMargin: {
    fontSize: 10,
    fontWeight: '700',
    marginTop: 1,
  },
  deptProgressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  deptTrack: {
    flex: 1,
    height: 5,
    borderRadius: 99,
    overflow: 'hidden',
  },
  deptFill: {
    height: '100%',
    borderRadius: 99,
  },
  deptEffLabel: {
    fontSize: 10,
    fontWeight: '700',
    minWidth: 68,
    textAlign: 'right',
  },
});

