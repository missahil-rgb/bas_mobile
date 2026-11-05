import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../../hooks/useTheme';

export type StatusVariant =
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'
  | 'purple'
  | 'default';

interface StatusBadgeProps {
  label: string;
  variant?: StatusVariant;
  size?: 'sm' | 'md';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  label,
  variant = 'default',
  size = 'md',
}) => {
  const { isDark } = useTheme();

  const getColors = () => {
    switch (variant) {
      case 'success':
        return {
          bg: isDark ? 'rgba(34, 197, 94, 0.18)' : '#dcfce7',
          text: isDark ? '#4ade80' : '#15803d',
        };
      case 'warning':
        return {
          bg: isDark ? 'rgba(234, 179, 8, 0.18)' : '#fef9c3',
          text: isDark ? '#facc15' : '#a16207',
        };
      case 'danger':
        return {
          bg: isDark ? 'rgba(239, 68, 68, 0.18)' : '#fee2e2',
          text: isDark ? '#f87171' : '#b91c1c',
        };
      case 'info':
        return {
          bg: isDark ? 'rgba(14, 165, 233, 0.18)' : '#e0f2fe',
          text: isDark ? '#38bdf8' : '#0369a1',
        };
      case 'purple':
        return {
          bg: isDark ? 'rgba(168, 85, 247, 0.18)' : '#f3e8ff',
          text: isDark ? '#c084fc' : '#7e22ce',
        };
      case 'default':
      default:
        return {
          bg: isDark ? 'rgba(148, 163, 184, 0.18)' : '#f1f5f9',
          text: isDark ? '#cbd5e1' : '#475569',
        };
    }
  };

  const colors = getColors();

  return (
    <View
      style={[
        styles.badge,
        size === 'sm' ? styles.badgeSm : styles.badgeMd,
        { backgroundColor: colors.bg },
      ]}
    >
      <Text
        style={[
          styles.text,
          size === 'sm' ? styles.textSm : styles.textMd,
          { color: colors.text },
        ]}
      >
        {label}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    borderRadius: 8,
    alignSelf: 'flex-start',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeSm: {
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  badgeMd: {
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  text: {
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  textSm: {
    fontSize: 9,
    letterSpacing: 0.3,
  },
  textMd: {
    fontSize: 10,
    letterSpacing: 0.4,
  },
});
