import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';

interface PenaltyItem {
  id?: string;
  uniqueId?: string;
  reason?: string;
  amount: number | string;
  penaltyDate: string;
  status: string;
}

interface ActivePenaltiesBannerProps {
  penalties: PenaltyItem[];
  onViewDetails?: () => void;
}

export const ActivePenaltiesBanner: React.FC<ActivePenaltiesBannerProps> = ({
  penalties = [],
  onViewDetails,
}) => {
  const { theme, isDark } = useTheme();

  if (!penalties || penalties.length === 0) return null;

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: isDark ? '#1a0c0e' : '#fff1f2',
          borderColor: isDark ? 'rgba(239,68,68,0.3)' : '#fecdd3',
        },
      ]}
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.alertIconBadge}>
            <MaterialCommunityIcons name="alert-octagon" size={16} color="#ef4444" />
          </View>
          <View>
            <Text style={[styles.headerTitle, { color: theme.text }]}>Active Penalties</Text>
            <Text style={styles.headerSubtitle}>
              Action Required: {penalties.length} Pending
            </Text>
          </View>
        </View>

        {onViewDetails && (
          <TouchableOpacity
            style={styles.viewDetailsBtn}
            onPress={onViewDetails}
            activeOpacity={0.7}
          >
            <Text style={styles.viewDetailsText}>Details</Text>
            <Feather name="arrow-right" size={12} color="#ef4444" />
          </TouchableOpacity>
        )}
      </View>

      {/* Penalties List */}
      <View style={styles.penaltiesList}>
        {penalties.slice(0, 3).map((item, idx) => (
          <View
            key={item.id || idx}
            style={[
              styles.penaltyCard,
              {
                backgroundColor: isDark ? '#141414' : '#ffffff',
                borderColor: isDark ? '#262626' : '#ffe4e6',
              },
            ]}
          >
            <View style={styles.cardLeft}>
              <Text style={[styles.reasonText, { color: theme.text }]}>
                {item.reason || 'Policy Violation'}
              </Text>
              <View style={styles.metaRow}>
                <Text style={[styles.metaText, { color: theme.textSecondary }]}>
                  ID: #{item.uniqueId || `PEN-${idx + 1}`}
                </Text>
                <Text style={[styles.metaDot, { color: theme.textMuted }]}>•</Text>
                <Text style={[styles.metaText, { color: theme.textSecondary }]}>
                  {new Date(item.penaltyDate).toLocaleDateString()}
                </Text>
              </View>
            </View>

            <View style={styles.amountPill}>
              <Text style={styles.amountText}>
                ₹{Number(item.amount).toLocaleString()}
              </Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 18,
    borderWidth: 1.5,
    padding: 14,
    marginBottom: 16,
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
  alertIconBadge: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: 'rgba(239,68,68,0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 13,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  headerSubtitle: {
    fontSize: 10,
    fontWeight: '700',
    color: '#ef4444',
  },
  viewDetailsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(239,68,68,0.1)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  viewDetailsText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#ef4444',
    textTransform: 'uppercase',
  },
  penaltiesList: {
    gap: 8,
  },
  penaltyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  cardLeft: {
    flex: 1,
    marginRight: 10,
  },
  reasonText: {
    fontSize: 12,
    fontWeight: '700',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  metaText: {
    fontSize: 10,
    fontWeight: '600',
  },
  metaDot: {
    fontSize: 10,
  },
  amountPill: {
    backgroundColor: '#fee2e2',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  amountText: {
    color: '#dc2626',
    fontSize: 12,
    fontWeight: '900',
  },
});
