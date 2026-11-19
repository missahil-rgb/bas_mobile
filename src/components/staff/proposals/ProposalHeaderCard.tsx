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
          backgroundColor: isDark ? '#141414' : '#064e3b',
          borderColor: isDark ? '#262626' : '#047857',
        },
      ]}
    >
      {/* Decorative Glow */}
      <View
        style={[
          styles.decorativeGlow,
          { backgroundColor: isDark ? 'rgba(16, 185, 129, 0.08)' : 'rgba(16, 185, 129, 0.2)' },
        ]}
      />

      {/* Header Top Row */}
      <View style={styles.topRow}>
        <View style={styles.titleArea}>
          <View style={styles.iconBadge}>
            <Feather name="file-text" size={17} color="#6ee7b7" />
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
            backgroundColor: isDark ? '#1a1a1a' : 'rgba(6, 78, 59, 0.5)',
            borderColor: isDark ? '#262626' : 'rgba(255, 255, 255, 0.1)',
          },
        ]}
      >
        {/* Row 1: Active & Rework, Awaiting Approval */}
        <View style={styles.gridRow}>
          <View style={[styles.statBox, styles.statBoxRightBorder]}>
            <Text style={styles.statLabel}>ACTIVE & REWORK</Text>
            <Text style={[styles.statValue, { color: '#38bdf8' }]}>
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
            <Text style={[styles.statValue, { color: '#a78bfa' }]}>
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
    borderRadius: 18,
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
  },
  titleArea: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  iconBadge: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: 'rgba(16, 185, 129, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  requestBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 9,
    shadowColor: Brand.orange,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 3,
  },
  requestBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
  },
  statsGrid: {
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 4,
  },
  gridRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statBox: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  statBoxRightBorder: {
    borderRightWidth: StyleSheet.hairlineWidth,
    borderRightColor: 'rgba(255, 255, 255, 0.1)',
  },
  gridDivider: {
    height: StyleSheet.hairlineWidth,
    width: '100%',
  },
  statLabel: {
    color: '#a7f3d0',
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.4,
    marginBottom: 2,
  },
  statValue: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '800',
  },
  urgentDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#f59e0b',
  },
});
