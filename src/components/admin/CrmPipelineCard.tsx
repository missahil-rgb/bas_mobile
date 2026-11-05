import React from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../hooks/useTheme';
import { StatusBadge } from '../../common/ui/StatusBadge';

export const CrmPipelineCard: React.FC = () => {
  const { theme, isDark } = useTheme();

  const activeDeals = [
    {
      id: 'deal-1',
      client: 'Apex Logistics Pvt Ltd',
      service: 'Annual GST & Audit Retainer',
      value: '₹3,50,000',
      stage: 'Proposal Sent',
      variant: 'purple' as const,
    },
    {
      id: 'deal-2',
      client: 'Zenith Tech Solutions',
      service: 'TDS & Payroll Compliance',
      value: '₹1,20,000',
      stage: 'Negotiation',
      variant: 'warning' as const,
    },
    {
      id: 'deal-3',
      client: 'BlueSky Exports',
      service: 'FMS Workflow Setup',
      value: '₹85,000',
      stage: 'Deal Won',
      variant: 'success' as const,
    },
  ];

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.card,
          borderColor: theme.cardBorder,
        },
      ]}
    >
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View
            style={[
              styles.iconBox,
              { backgroundColor: isDark ? 'rgba(168,85,247,0.18)' : '#faf5ff' },
            ]}
          >
            <Feather name="target" size={16} color="#a855f7" />
          </View>
          <Text style={[styles.title, { color: theme.text }]}>CRM Sales Pipeline</Text>
        </View>
        <Text style={[styles.totalValue, { color: '#a855f7' }]}>₹5,55,000</Text>
      </View>

      <View style={styles.list}>
        {activeDeals.map((deal, idx) => (
          <View
            key={deal.id}
            style={[
              styles.dealRow,
              idx > 0 && { borderTopWidth: 1, borderTopColor: theme.border },
            ]}
          >
            <View style={styles.dealLeft}>
              <Text style={[styles.clientName, { color: theme.text }]}>{deal.client}</Text>
              <Text style={[styles.serviceName, { color: theme.textSecondary }]}>
                {deal.service}
              </Text>
            </View>

            <View style={styles.dealRight}>
              <Text style={[styles.dealValue, { color: theme.text }]}>{deal.value}</Text>
              <StatusBadge label={deal.stage} variant={deal.variant} size="sm" />
            </View>
          </View>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 20,
    marginTop: 18,
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 8,
      },
      android: {
        elevation: 2,
      },
      web: {
        boxShadow: '0 2px 10px rgba(0,0,0,0.03)',
      },
    }),
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconBox: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 15,
    fontWeight: '800',
  },
  totalValue: {
    fontSize: 14,
    fontWeight: '900',
  },
  list: {
    gap: 10,
  },
  dealRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
  },
  dealLeft: {
    flex: 1,
    paddingRight: 10,
  },
  clientName: {
    fontSize: 13,
    fontWeight: '700',
  },
  serviceName: {
    fontSize: 11,
    marginTop: 2,
  },
  dealRight: {
    alignItems: 'flex-end',
    gap: 4,
  },
  dealValue: {
    fontSize: 13,
    fontWeight: '800',
  },
});
