// Breadcrumb: bas_mobile/src/components/staff/leads/LeadHeaderCard.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { LeadStatsSummary } from '../../../services/crmLeadService';

export interface LeadHeaderCardProps {
  stats: LeadStatsSummary;
  onNewLead: () => void;
}

export const LeadHeaderCard: React.FC<LeadHeaderCardProps> = ({ stats, onNewLead }) => {
  const { isDark } = useTheme();

  return (
    <View
      style={[
        styles.container,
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

      {/* Title Row with "+ New Lead" Action Button */}
      <View style={styles.titleRow}>
        <View style={styles.titleLeft}>
          <View
            style={[
              styles.iconBox,
              {
                backgroundColor: isDark ? 'rgba(16, 185, 129, 0.2)' : 'rgba(16, 185, 129, 0.25)',
              },
            ]}
          >
            <Feather name="target" size={17} color="#6ee7b7" />
          </View>
          <Text style={styles.title}>
            My Leads
          </Text>
        </View>

        <TouchableOpacity
          style={[styles.newBtn, { backgroundColor: Brand.orange }]}
          onPress={onNewLead}
          activeOpacity={0.8}
        >
          <Feather name="plus" size={14} color="#ffffff" />
          <Text style={styles.newBtnText}>New Lead</Text>
        </TouchableOpacity>
      </View>

      {/* Stats Summary Grid:
          Row 1: Total (left)     | New (right)
          Row 2: Qualified (left) | Contacted (right)
          Row 3: Converted (left) | Disqualified (right)
      */}
      <View
        style={[
          styles.statsGrid,
          {
            borderTopColor: isDark ? '#262626' : 'rgba(255, 255, 255, 0.15)',
          },
        ]}
      >
        {/* Row 1: Total & New */}
        <View style={styles.gridRow}>
          <View style={styles.gridCol}>
            <Text style={styles.statText}>
              <Text style={[styles.statLabel, { color: isDark ? '#a3a3a3' : '#a7f3d0' }]}>Total: </Text>
              <Text style={[styles.statBold, { color: '#ffffff' }]}>
                {stats.total}
              </Text>
            </Text>
          </View>
          <View style={[styles.gridCol, styles.gridColRight]}>
            <Text style={styles.statText}>
              <Text style={[styles.statLabel, { color: '#38bdf8' }]}>New: </Text>
              <Text style={[styles.statBold, { color: '#38bdf8' }]}>{stats.new}</Text>
            </Text>
          </View>
        </View>

        {/* Row 2: Qualified & Contacted */}
        <View style={[styles.gridRow, { marginTop: 6 }]}>
          <View style={styles.gridCol}>
            <Text style={styles.statText}>
              <Text style={[styles.statLabel, { color: Brand.lightOrange }]}>Qualified: </Text>
              <Text style={[styles.statBold, { color: Brand.lightOrange }]}>{stats.qualified}</Text>
            </Text>
          </View>
          <View style={[styles.gridCol, styles.gridColRight]}>
            <Text style={styles.statText}>
              <Text style={[styles.statLabel, { color: '#c084fc' }]}>Contacted: </Text>
              <Text style={[styles.statBold, { color: '#c084fc' }]}>{stats.contacted}</Text>
            </Text>
          </View>
        </View>

        {/* Row 3: Converted & Disqualified */}
        <View style={[styles.gridRow, { marginTop: 6 }]}>
          <View style={styles.gridCol}>
            <Text style={styles.statText}>
              <Text style={[styles.statLabel, { color: '#34d399' }]}>Converted: </Text>
              <Text style={[styles.statBold, { color: '#34d399' }]}>{stats.converted}</Text>
            </Text>
          </View>
          <View style={[styles.gridCol, styles.gridColRight]}>
            <Text style={styles.statText}>
              <Text style={[styles.statLabel, { color: '#f87171' }]}>Disqualified: </Text>
              <Text style={[styles.statBold, { color: '#f87171' }]}>{stats.disqualified}</Text>
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginTop: 8,
    marginBottom: 8,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  decorativeGlow: {
    position: 'absolute',
    top: -40,
    right: -40,
    width: 140,
    height: 140,
    borderRadius: 70,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  titleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBox: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  newBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  newBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  statsGrid: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 10,
  },
  gridRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  gridCol: {
    flex: 1,
  },
  gridColRight: {
    alignItems: 'flex-end',
  },
  statText: {
    fontSize: 12,
  },
  statLabel: {
    fontWeight: '500',
  },
  statBold: {
    fontWeight: '800',
  },
});
