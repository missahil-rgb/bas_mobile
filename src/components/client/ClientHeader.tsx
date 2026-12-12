import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Brand, primaryAlpha } from '../../constants/theme';
import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../hooks/useTheme';

interface ClientHeaderProps {
  companyName?: string;
  gstin?: string;
  assignedManager?: string;
}

export const ClientHeader: React.FC<ClientHeaderProps> = ({
  companyName,
  gstin = '07AABCU9603R1ZM',
  assignedManager = 'Vikram Malhotra',
}) => {
  const { user } = useAuth();
  const { theme, isDark } = useTheme();

  const businessTitle =
    companyName || user?.client?.companyName || user?.firstName || 'Client Portal';

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.headerBg,
          borderBottomColor: theme.headerBorder,
        },
      ]}
    >
      <View style={styles.leftRow}>
        <View
          style={[
            styles.avatar,
            { backgroundColor: isDark ? primaryAlpha(0.2) : Brand.orangeBg },
          ]}
        >
          <Feather name="briefcase" size={18} color={Brand.orange} />
        </View>

        <View>
          <View style={styles.titleRow}>
            <Text style={[styles.title, { color: theme.text }]}>{businessTitle}</Text>
            <View
              style={[
                styles.badge,
                { backgroundColor: isDark ? primaryAlpha(0.2) : Brand.orangeBg },
              ]}
            >
              <Text style={[styles.badgeText, { color: Brand.orange }]}>CLIENT</Text>
            </View>
          </View>
          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
            GSTIN: {gstin} • RM: {assignedManager}
          </Text>
        </View>
      </View>

      <TouchableOpacity
        style={[
          styles.actionBtn,
          {
            backgroundColor: theme.cardAlt,
            borderColor: theme.border,
          },
        ]}
        activeOpacity={0.7}
      >
        <Feather name="bell" size={18} color={theme.text} />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
  },
  leftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  badge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  badgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#6366f1',
    letterSpacing: 0.4,
  },
  subtitle: {
    fontSize: 11,
    marginTop: 2,
    fontWeight: '500',
  },
  actionBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
