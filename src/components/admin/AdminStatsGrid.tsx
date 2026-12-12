import React from 'react';
import { View, StyleSheet } from 'react-native';
import { StatCard } from '../../common/ui/StatCard';
import { AdminOverviewStats } from '../../admin/types';
import { Brand, primaryAlpha } from '@/constants/theme';

interface AdminStatsGridProps {
  stats?: AdminOverviewStats;
}

export const AdminStatsGrid: React.FC<AdminStatsGridProps> = ({ stats }) => {
  const data: AdminOverviewStats = stats || {
    totalEmployees: 48,
    presentToday: 42,
    pendingLeaves: 3,
    pendingReimbursements: 4,
    openLeads: 24,
    monthlyRevenue: '₹18.4L',
  };

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <StatCard
          title="Total Staff"
          value={data.totalEmployees}
          subtitle="4 Departments active"
          icon="users"
          iconColor="#3b82f6"
          iconBgLight="#eff6ff"
          iconBgDark="rgba(59, 130, 246, 0.18)"
          badge="Live"
        />
        <StatCard
          title="Present Today"
          value={`${data.presentToday}/${data.totalEmployees}`}
          subtitle="87.5% punctuality"
          icon="check-circle"
          iconColor="#22c55e"
          iconBgLight="#f0fdf4"
          iconBgDark="rgba(34, 197, 94, 0.18)"
          badge="+4 late"
          badgeColor="rgba(234,179,8,0.18)"
        />
      </View>

      <View style={styles.row}>
        <StatCard
          title="Pending Approvals"
          value={data.pendingLeaves + data.pendingReimbursements}
          subtitle="Leaves & claims"
          icon="clock"
          iconColor={Brand.orange}
          iconBgLight={Brand.orangeBg}
          iconBgDark={primaryAlpha(0.18)}
          badge="Action Req"
          badgeColor="rgba(239,68,68,0.18)"
        />
        <StatCard
          title="CRM Pipeline"
          value={data.openLeads}
          subtitle={data.monthlyRevenue ? `Valued ${data.monthlyRevenue}` : 'Active opportunities'}
          icon="trending-up"
          iconColor="#a855f7"
          iconBgLight="#faf5ff"
          iconBgDark="rgba(168, 85, 247, 0.18)"
          badge="Growth"
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 20,
    marginTop: 16,
    gap: 12,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
});
