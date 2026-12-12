import React from 'react';
import { View, StyleSheet } from 'react-native';
import { StatCard } from '../../common/ui/StatCard';
import { ClientOverviewStats } from '../../client/types';
import { Brand, primaryAlpha } from '@/constants/theme';

interface ClientStatsGridProps {
  stats?: ClientOverviewStats;
}

export const ClientStatsGrid: React.FC<ClientStatsGridProps> = ({ stats }) => {
  const data: ClientOverviewStats = stats || {
    activeServices: 3,
    pendingInvoicesCount: 1,
    pendingAmount: '₹28,500',
    taxChallansReady: 5,
    openTickets: 1,
  };

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <StatCard
          title="Active Workflows"
          value={data.activeServices}
          subtitle="FMS & compliance"
          icon="activity"
          iconColor="#6366f1"
          iconBgLight="#eef2ff"
          iconBgDark="rgba(99, 102, 241, 0.18)"
          badge="Live"
        />
        <StatCard
          title="Pending Due"
          value={data.pendingAmount}
          subtitle={`${data.pendingInvoicesCount} invoice pending`}
          icon="file-text"
          iconColor={Brand.orange}
          iconBgLight={Brand.orangeBg}
          iconBgDark={primaryAlpha(0.18)}
          badge="Due Soon"
          badgeColor="rgba(239,68,68,0.18)"
        />
      </View>

      <View style={styles.row}>
        <StatCard
          title="Tax Challans"
          value={data.taxChallansReady}
          subtitle="GSTR & Advance Tax"
          icon="check-circle"
          iconColor="#10b981"
          iconBgLight="#ecfdf5"
          iconBgDark="rgba(16, 185, 129, 0.18)"
          badge="Verified"
        />
        <StatCard
          title="Support Tickets"
          value={data.openTickets}
          subtitle="Response in < 2 hrs"
          icon="message-circle"
          iconColor="#0ea5e9"
          iconBgLight="#f0f9ff"
          iconBgDark="rgba(14, 165, 233, 0.18)"
          badge="Priority"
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
