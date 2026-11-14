import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Brand } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';

interface QuickShortcutItem {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  onPress: () => void;
}

interface StaffQuickShortcutsProps {
  onNavigate: (route: string) => void;
}

export const StaffQuickShortcuts: React.FC<StaffQuickShortcutsProps> = ({
  onNavigate,
}) => {
  const { theme, isDark } = useTheme();

  const shortcuts: QuickShortcutItem[] = [
    {
      icon: 'calendar',
      label: 'Calendar',
      onPress: () => onNavigate('/staff/calendar'),
    },
    {
      icon: 'check-square',
      label: 'Tasks',
      onPress: () => onNavigate('/staff/tasks'),
    },
    {
      icon: 'target',
      label: 'Flows',
      onPress: () => onNavigate('/staff/fms'),
    },
    {
      icon: 'clock',
      label: 'Attendance',
      onPress: () => onNavigate('/staff/attendance'),
    },
    {
      icon: 'user',
      label: 'Profile',
      onPress: () => onNavigate('/staff/profile'),
    },
  ];

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: isDark ? '#141414' : '#ffffff',
          borderColor: isDark ? '#262626' : '#f1f5f9',
        },
      ]}
    >
      <View style={styles.grid}>
        {shortcuts.map((item, idx) => (
          <TouchableOpacity
            key={idx}
            style={styles.item}
            onPress={item.onPress}
            activeOpacity={0.7}
          >
            <View
              style={[
                styles.iconWrap,
                {
                  backgroundColor: isDark ? '#1f1f1f' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <Feather name={item.icon} size={18} color={Brand.orange} />
            </View>
            <Text style={[styles.label, { color: theme.textSecondary }]}>
              {item.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 14,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  grid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  item: {
    alignItems: 'center',
    gap: 6,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  label: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
});
