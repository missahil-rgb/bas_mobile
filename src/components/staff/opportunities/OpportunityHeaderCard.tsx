// Breadcrumb: bas_mobile/src/components/staff/opportunities/OpportunityHeaderCard.tsx

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';

interface OpportunityHeaderCardProps {
  activeCount?: number;
}

export const OpportunityHeaderCard: React.FC<OpportunityHeaderCardProps> = ({
  activeCount,
}) => {
  const { isDark } = useTheme();

  return (
    <View
      style={[
        styles.cardContainer,
        {
          backgroundColor: isDark ? '#141419' : '#1e1b4b',
          borderColor: isDark ? '#262633' : '#312e81',
        },
      ]}
    >
      {/* Decorative Glow */}
      <View
        style={[
          styles.decorativeGlow,
          {
            backgroundColor: isDark
              ? 'rgba(99, 102, 241, 0.08)'
              : 'rgba(99, 102, 241, 0.2)',
          },
        ]}
      />

      <View style={styles.contentWrap}>
        {/* Title Row with Columns Icon */}
        <View style={styles.titleRow}>
          <View
            style={[
              styles.iconBadge,
              {
                backgroundColor: isDark
                  ? 'rgba(99, 102, 241, 0.2)'
                  : 'rgba(255, 255, 255, 0.12)',
              },
            ]}
          >
            <Feather name="columns" size={16} color="#a5b4fc" />
          </View>
          <Text style={styles.headerTitle}>My Deals Pipeline</Text>
          {typeof activeCount === 'number' && activeCount > 0 ? (
            <View
              style={[
                styles.countBadge,
                {
                  backgroundColor: isDark
                    ? '#262633'
                    : 'rgba(255, 255, 255, 0.12)',
                },
              ]}
            >
              <Text style={styles.countBadgeText}>{activeCount} Active</Text>
            </View>
          ) : null}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  cardContainer: {
    marginHorizontal: 16,
    marginTop: 10,
    marginBottom: 8,
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 14,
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
  contentWrap: {
    zIndex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconBadge: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: -0.2,
    flex: 1,
  },
  countBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  countBadgeText: {
    color: '#c7d2fe',
    fontSize: 10.5,
    fontWeight: '700',
  },
});
