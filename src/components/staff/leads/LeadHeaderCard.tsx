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
          backgroundColor: isDark ? '#141414' : '#ffffff',
          borderColor: isDark ? '#262626' : '#e2e8f0',
        },
      ]}
    >
      {/* Title Row with "+ New Lead" Action Button */}
      <View style={styles.titleRow}>
        <View style={styles.titleLeft}>
          <View
            style={[
              styles.iconBox,
              {
                backgroundColor: isDark ? 'rgba(249, 115, 22, 0.15)' : '#fff7ed',
              },
            ]}
          >
            <Feather name="target" size={17} color={Brand.orange} />
          </View>
          <Text style={[styles.title, { color: isDark ? '#ffffff' : '#0f172a' }]}>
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
            borderTopColor: isDark ? '#262626' : '#f1f5f9',
          },
        ]}
      >
        {/* Row 1: Total & New */}
        <View style={styles.gridRow}>
          <View style={styles.gridCol}>
            <Text style={[styles.statText, { color: isDark ? '#d4d4d4' : '#334155' }]}>
              <Text style={styles.statLabel}>Total: </Text>
              <Text style={[styles.statBold, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                {stats.total}
              </Text>
            </Text>
          </View>
          <View style={[styles.gridCol, styles.gridColRight]}>
            <Text style={[styles.statText, { color: isDark ? '#d4d4d4' : '#334155' }]}>
              <Text style={[styles.statLabel, { color: '#3b82f6' }]}>New: </Text>
              <Text style={[styles.statBold, { color: '#3b82f6' }]}>{stats.new}</Text>
            </Text>
          </View>
        </View>

        {/* Row 2: Qualified & Contacted */}
        <View style={[styles.gridRow, { marginTop: 6 }]}>
          <View style={styles.gridCol}>
            <Text style={[styles.statText, { color: isDark ? '#d4d4d4' : '#334155' }]}>
              <Text style={[styles.statLabel, { color: '#f97316' }]}>Qualified: </Text>
              <Text style={[styles.statBold, { color: '#f97316' }]}>{stats.qualified}</Text>
            </Text>
          </View>
          <View style={[styles.gridCol, styles.gridColRight]}>
            <Text style={[styles.statText, { color: isDark ? '#d4d4d4' : '#334155' }]}>
              <Text style={[styles.statLabel, { color: '#a855f7' }]}>Contacted: </Text>
              <Text style={[styles.statBold, { color: '#a855f7' }]}>{stats.contacted}</Text>
            </Text>
          </View>
        </View>

        {/* Row 3: Converted & Disqualified */}
        <View style={[styles.gridRow, { marginTop: 6 }]}>
          <View style={styles.gridCol}>
            <Text style={[styles.statText, { color: isDark ? '#d4d4d4' : '#334155' }]}>
              <Text style={[styles.statLabel, { color: '#10b981' }]}>Converted: </Text>
              <Text style={[styles.statBold, { color: '#10b981' }]}>{stats.converted}</Text>
            </Text>
          </View>
          <View style={[styles.gridCol, styles.gridColRight]}>
            <Text style={[styles.statText, { color: isDark ? '#d4d4d4' : '#334155' }]}>
              <Text style={[styles.statLabel, { color: '#ef4444' }]}>Disqualified: </Text>
              <Text style={[styles.statBold, { color: '#ef4444' }]}>{stats.disqualified}</Text>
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
    borderRadius: 14,
    borderWidth: 1,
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

