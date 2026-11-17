// Breadcrumb: bas_mobile/src/components/staff/contacts/ContactHeaderCard.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { ContactStatsSummary } from '../../../services/crmContactService';

interface ContactHeaderCardProps {
  stats: ContactStatsSummary;
  onNewContact: () => void;
}

export const ContactHeaderCard: React.FC<ContactHeaderCardProps> = ({
  stats,
  onNewContact,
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
      {/* Decorative Blur / Highlight */}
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
            <Feather name="users" size={17} color="#6ee7b7" />
          </View>
          <View>
            <Text style={styles.headerTitle}>Contacts Directory</Text>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.newContactBtn, { backgroundColor: Brand.orange }]}
          onPress={onNewContact}
          activeOpacity={0.8}
        >
          <Feather name="plus" size={15} color="#ffffff" />
          <Text style={styles.newContactBtnText}>New Contact</Text>
        </TouchableOpacity>
      </View>

      {/* Metrics Grid (2 columns) */}
      <View
        style={[
          styles.statsGrid,
          {
            backgroundColor: isDark ? '#1a1a1a' : 'rgba(6, 78, 59, 0.5)',
            borderColor: isDark ? '#262626' : 'rgba(255, 255, 255, 0.1)',
          },
        ]}
      >
        {/* Row 1: Total Contacts & Verified Phone */}
        <View style={styles.gridRow}>
          <View style={[styles.statBox, styles.statBoxRightBorder]}>
            <Text style={styles.statLabel}>TOTAL CONTACTS</Text>
            <Text style={styles.statValue}>{stats.totalCount}</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>PHONE VERIFIED</Text>
            <Text style={[styles.statValue, { color: '#34d399' }]}>
              {stats.withPhoneCount}
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.gridDivider,
            { backgroundColor: isDark ? '#262626' : 'rgba(255, 255, 255, 0.1)' },
          ]}
        />

        {/* Row 2: Linked Entities & Email Verified */}
        <View style={styles.gridRow}>
          <View style={[styles.statBox, styles.statBoxRightBorder]}>
            <Text style={styles.statLabel}>LINKED ENTITIES</Text>
            <Text style={[styles.statValue, { color: '#38bdf8' }]}>
              {stats.linkedEntityCount}
            </Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>EMAIL VERIFIED</Text>
            <Text style={[styles.statValue, { color: '#a78bfa' }]}>
              {stats.withEmailCount}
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
    marginBottom: 8,
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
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
    paddingRight: 8,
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
  headerSubtitle: {
    color: '#a7f3d0',
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
  newContactBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 9,
    shadowColor: Brand.orange,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 3,
  },
  newContactBtnText: {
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
    color: '#cbd5e1',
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
});

