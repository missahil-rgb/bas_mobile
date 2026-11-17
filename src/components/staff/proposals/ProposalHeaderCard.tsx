// Breadcrumb: bas_mobile/src/components/staff/proposals/ProposalHeaderCard.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { ProposalTabCounts } from '../../../services/crmProposalService';

interface ProposalHeaderCardProps {
  stats: ProposalTabCounts;
  onRequestProposal: () => void;
}

export const ProposalHeaderCard: React.FC<ProposalHeaderCardProps> = ({
  stats,
  onRequestProposal,
}) => {
  const { isDark } = useTheme();

  return (
    <View
      style={[
        styles.cardContainer,
        {
          backgroundColor: isDark ? '#141414' : '#1e1b4b',
          borderColor: isDark ? '#262626' : '#312e81',
        },
      ]}
    >
      {/* Decorative Glow */}
      <View
        style={[
          styles.decorativeGlow,
          { backgroundColor: isDark ? 'rgba(139, 92, 246, 0.08)' : 'rgba(139, 92, 246, 0.22)' },
        ]}
      />

      {/* Header Top Row */}
      <View style={styles.topRow}>
        <View style={styles.titleArea}>
          <View style={styles.iconBadge}>
            <Feather name="file-text" size={17} color="#c4b5fd" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitle}>My Proposals (RFPs)</Text>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.requestBtn, { backgroundColor: Brand.orange }]}
          onPress={onRequestProposal}
          activeOpacity={0.8}
        >
          <Feather name="plus" size={14} color="#ffffff" />
          <Text style={styles.requestBtnText}>Request</Text>
        </TouchableOpacity>
      </View>

      {/* Metrics Grid (2x2) */}
      <View
        style={[
          styles.statsGrid,
          {
            backgroundColor: isDark ? '#1a1a1a' : 'rgba(30, 27, 75, 0.65)',
            borderColor: isDark ? '#262626' : 'rgba(255, 255, 255, 0.12)',
          },
        ]}
      >
        {/* Row 1: Active & Rework, Awaiting Approval */}
        <View style={styles.gridRow}>
          <View style={[styles.statBox, styles.statBoxRightBorder]}>
            <Text style={styles.statLabel}>ACTIVE & REWORK</Text>
            <Text style={[styles.statValue, { color: '#818cf8' }]}>
              {stats.ACTIVE}
            </Text>
          </View>
          <View style={styles.statBox}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Text style={styles.statLabel}>AWAITING REVIEW</Text>
              {stats.PENDING_REVIEW > 0 && <View style={styles.urgentDot} />}
            </View>
            <Text
              style={[
                styles.statValue,
                { color: stats.PENDING_REVIEW > 0 ? '#f59e0b' : '#94a3b8' },
              ]}
            >
              {stats.PENDING_REVIEW}
            </Text>
          </View>
        </View>

        {/* Separator Line */}
        <View
          style={[
            styles.gridDivider,
            { backgroundColor: isDark ? '#262626' : 'rgba(255, 255, 255, 0.1)' },
          ]}
        />

        {/* Row 2: Requested by Me, Completed */}
        <View style={styles.gridRow}>
          <View style={[styles.statBox, styles.statBoxRightBorder]}>
            <Text style={styles.statLabel}>REQUESTED BY ME</Text>
            <Text style={[styles.statValue, { color: '#c084fc' }]}>
              {stats.MY_REQUESTS}
            </Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>COMPLETED</Text>
            <Text style={[styles.statValue, { color: '#34d399' }]}>
              {stats.COMPLETED}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  cardContainer: {
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 12,
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 3,
  },
  decorativeGlow: {
    position: 'absolute',
    top: -50,
    right: -40,
    width: 140,
    height: 140,
    borderRadius: 70,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
    gap: 12,
  },
  titleArea: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  iconBadge: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    color: '#cbd5e1',
    fontSize: 11.5,
    fontWeight: '500',
    marginTop: 1,
  },
  requestBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    shadowColor: '#ea580c',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 2,
  },
  requestBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  statsGrid: {
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 6,
  },
  gridRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  gridDivider: {
    height: 1,
    marginVertical: 8,
    marginHorizontal: 8,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 2,
  },
  statBoxRightBorder: {
    borderRightWidth: 1,
    borderRightColor: 'rgba(255, 255, 255, 0.08)',
  },
  statLabel: {
    color: '#94a3b8',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  statValue: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  urgentDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: '#ef4444',
  },
});

