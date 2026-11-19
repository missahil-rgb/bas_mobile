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
          backgroundColor: isDark ? '#141414' : '#064e3b',
          borderColor: isDark ? '#262626' : '#047857',
        },
      ]}
    >
      {/* Decorative Glow */}
      <View
        style={[
          styles.decorativeGlow,
          {
            backgroundColor: isDark
              ? 'rgba(16, 185, 129, 0.08)'
              : 'rgba(16, 185, 129, 0.2)',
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
                  ? 'rgba(16, 185, 129, 0.2)'
                  : 'rgba(16, 185, 129, 0.25)',
              },
            ]}
          >
            <Feather name="columns" size={16} color="#6ee7b7" />
          </View>
          <Text style={styles.headerTitle}>My Deals Pipeline</Text>
          {typeof activeCount === 'number' && activeCount > 0 ? (
            <View
              style={[
                styles.countBadge,
                {
                  backgroundColor: isDark
                    ? '#262626'
                    : 'rgba(16, 185, 129, 0.3)',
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
    borderRadius: 18,
    borderWidth: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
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
    width: 32,
    height: 32,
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
    color: '#a7f3d0',
    fontSize: 10.5,
    fontWeight: '700',
  },
});
