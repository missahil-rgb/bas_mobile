import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';

interface UrgentTaskBannerProps {
  task: {
    _type: string;
    _title: string;
    _ts: number;
    _url?: string;
    [key: string]: any;
  } | null;
  onPress: () => void;
}

export const UrgentTaskBanner: React.FC<UrgentTaskBannerProps> = ({ task, onPress }) => {
  const { theme, isDark } = useTheme();

  if (!task) return null;

  const dueDate = new Date(task._ts);
  const dateFormatted = dueDate.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
  const timeFormatted = dueDate.toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <TouchableOpacity
      style={[
        styles.card,
        {
          backgroundColor: isDark ? '#18120c' : Brand.orangeBg,
          borderColor: isDark ? primaryAlpha(0.3) : Brand.orangeBorder,
        },
      ]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <View style={styles.leftRow}>
        <View style={styles.iconCircle}>
          <Feather name="clock" size={18} color={Brand.orange} />
        </View>

        <View style={styles.textColumn}>
          <View style={styles.badgeRow}>
            <View style={styles.alertBadge}>
              <Text style={styles.alertBadgeText}>Approaching Deadline</Text>
            </View>
            <Text style={[styles.typeBadge, { color: theme.textSecondary }]}>
              {task._type}
            </Text>
          </View>
          <Text
            style={[styles.taskTitle, { color: theme.text }]}
            numberOfLines={1}
            ellipsizeMode="tail"
          >
            {task._title}
          </Text>
        </View>
      </View>

      <View style={styles.rightColumn}>
        <Text style={styles.dueLabel}>Due By</Text>
        <Text style={[styles.dueDate, { color: theme.text }]}>{dateFormatted}</Text>
        <Text style={[styles.dueTime, { color: theme.textSecondary }]}>
          {timeFormatted}
        </Text>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 16,
    borderWidth: 1.5,
    marginBottom: 16,
    shadowColor: Brand.orange,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  leftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 12,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: primaryAlpha(0.15),
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  textColumn: {
    flex: 1,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 3,
  },
  alertBadge: {
    backgroundColor: primaryAlpha(0.18),
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  alertBadgeText: {
    color: Brand.orange,
    fontSize: 9,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  typeBadge: {
    fontSize: 9,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  taskTitle: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  rightColumn: {
    alignItems: 'flex-end',
    minWidth: 65,
  },
  dueLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: Brand.orange,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  dueDate: {
    fontSize: 12,
    fontWeight: '800',
    fontFamily: 'monospace',
    marginTop: 1,
  },
  dueTime: {
    fontSize: 10,
    fontWeight: '600',
    marginTop: 1,
  },
});
