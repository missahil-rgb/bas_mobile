import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Brand } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';

interface SettingsRowProps {
  icon: string;
  iconColor?: string;
  iconBg?: string;
  title: string;
  subtitle?: string;
  rightValue?: string;
  onPress?: () => void;
  destructive?: boolean;
}

export const SettingsRow: React.FC<SettingsRowProps> = ({
  icon,
  iconColor,
  iconBg,
  title,
  subtitle,
  rightValue,
  onPress,
  destructive = false,
}) => {
  const { theme, isDark } = useTheme();
  const defaultIconColor = iconColor || (isDark ? theme.text : Brand.navy);
  const defaultIconBg = iconBg || theme.cardAlt;

  return (
    <TouchableOpacity
      style={[styles.row, { backgroundColor: theme.card }]}
      activeOpacity={0.7}
      onPress={onPress}
    >
      <View style={[styles.iconBox, { backgroundColor: defaultIconBg }]}>
        <Feather name={icon as any} size={18} color={defaultIconColor} />
      </View>

      <View style={styles.textCol}>
        <Text style={[styles.title, { color: theme.text }, destructive && styles.titleDestructive]}>
          {title}
        </Text>
        {subtitle && <Text style={[styles.subtitle, { color: theme.textSecondary }]}>{subtitle}</Text>}
      </View>

      <View style={styles.rightCol}>
        {rightValue && <Text style={[styles.rightValue, { color: theme.textMuted }]}>{rightValue}</Text>}
        <Feather name="chevron-right" size={18} color={theme.textMuted} />
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: '#ffffff',
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  textCol: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
  },
  titleDestructive: {
    color: '#ef4444',
  },
  subtitle: {
    fontSize: 13,
    color: Brand.slate,
    marginTop: 2,
  },
  rightCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  rightValue: {
    fontSize: 14,
    color: Brand.slate,
    fontWeight: '600',
  },
});
