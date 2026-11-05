import React from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../hooks/useTheme';
import { StatusBadge } from '../../common/ui/StatusBadge';
import { ClientServiceItem } from '../../client/types';

export const ActiveServicesCard: React.FC = () => {
  const { theme, isDark } = useTheme();

  const services: ClientServiceItem[] = [
    {
      id: 'srv-1',
      name: 'GSTR-3B Monthly Return Filing',
      category: 'GST Compliance',
      currentStage: 'ITC Reconciliation & Validation',
      progressPercent: 75,
      assignedManager: 'Manish Rawat',
      targetDate: 'Nov 20, 2026',
      status: 'in_progress',
    },
    {
      id: 'srv-2',
      name: 'TDS Deposit & Quarter 2 Proofs',
      category: 'Direct Taxation',
      currentStage: 'Challan Generated & Verified',
      progressPercent: 100,
      assignedManager: 'Priya Sharma',
      targetDate: 'Nov 07, 2026',
      status: 'completed',
    },
    {
      id: 'srv-3',
      name: 'Quarterly Financial Health Report',
      category: 'Audit & Advisory',
      currentStage: 'Draft Review in Progress',
      progressPercent: 40,
      assignedManager: 'Rahul Verma',
      targetDate: 'Nov 28, 2026',
      status: 'in_progress',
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
              { backgroundColor: isDark ? 'rgba(99,102,241,0.18)' : '#eef2ff' },
            ]}
          >
            <Feather name="layers" size={16} color="#6366f1" />
          </View>
          <Text style={[styles.title, { color: theme.text }]}>Service Workflows</Text>
        </View>
        <Text style={[styles.activeCount, { color: '#6366f1' }]}>3 Active</Text>
      </View>

      <View style={styles.list}>
        {services.map((item, idx) => (
          <View
            key={item.id}
            style={[
              styles.serviceItem,
              idx > 0 && { borderTopWidth: 1, borderTopColor: theme.border },
            ]}
          >
            <View style={styles.topMeta}>
              <View style={styles.titleWrapper}>
                <Text style={[styles.serviceName, { color: theme.text }]}>{item.name}</Text>
                <Text style={[styles.category, { color: theme.textMuted }]}>
                  {item.category} • Target: {item.targetDate}
                </Text>
              </View>

              <StatusBadge
                label={item.status === 'completed' ? 'Ready' : `${item.progressPercent}%`}
                variant={item.status === 'completed' ? 'success' : 'purple'}
                size="sm"
              />
            </View>

            {/* Progress Bar */}
            <View style={[styles.progressBarBg, { backgroundColor: theme.cardAlt }]}>
              <View
                style={[
                  styles.progressBarFill,
                  {
                    width: `${item.progressPercent}%`,
                    backgroundColor: item.status === 'completed' ? '#10b981' : '#6366f1',
                  },
                ]}
              />
            </View>

            <View style={styles.bottomMeta}>
              <View style={styles.stageRow}>
                <Feather name="check" size={12} color={theme.textMuted} />
                <Text style={[styles.stageText, { color: theme.textSecondary }]}>
                  {item.currentStage}
                </Text>
              </View>
              <Text style={[styles.rmText, { color: theme.textMuted }]}>
                RM: {item.assignedManager}
              </Text>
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
  activeCount: {
    fontSize: 12,
    fontWeight: '800',
  },
  list: {
    gap: 12,
  },
  serviceItem: {
    paddingTop: 10,
  },
  topMeta: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  titleWrapper: {
    flex: 1,
    paddingRight: 10,
  },
  serviceName: {
    fontSize: 13,
    fontWeight: '700',
  },
  category: {
    fontSize: 11,
    marginTop: 2,
  },
  progressBarBg: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  bottomMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flex: 1,
  },
  stageText: {
    fontSize: 11,
    fontWeight: '500',
  },
  rmText: {
    fontSize: 10,
  },
});
