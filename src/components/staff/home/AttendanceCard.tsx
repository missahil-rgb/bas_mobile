import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';

export const AttendanceCard: React.FC = () => {
  const { theme, isDark } = useTheme();
  const [isCheckedIn, setIsCheckedIn] = useState(false);
  const [checkInTime, setCheckInTime] = useState<string | null>(null);
  const [checkOutTime, setCheckOutTime] = useState<string | null>(null);

  const handleToggle = () => {
    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    if (!isCheckedIn) {
      setIsCheckedIn(true);
      setCheckInTime(timeStr);
    } else {
      setIsCheckedIn(false);
      setCheckOutTime(timeStr);
    }
  };

  const todayFormatted = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  return (
    <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
      <View style={styles.topRow}>
        <View style={[styles.dateBadge, { backgroundColor: isDark ? primaryAlpha(0.15) : Brand.orangeBg }]}>
          <Feather name="clock" size={12} color={Brand.orange} />
          <Text style={styles.dateText}>{todayFormatted}</Text>
        </View>
        <View style={styles.statusPill}>
          <View style={[styles.statusDot, { backgroundColor: isCheckedIn ? '#22c55e' : theme.textMuted }]} />
          <Text style={[styles.statusLabel, { color: theme.textSecondary }]}>{isCheckedIn ? 'CLOCKED IN' : 'NOT CLOCKED'}</Text>
        </View>
      </View>

      <View style={[styles.timesContainer, { backgroundColor: theme.cardAlt, borderColor: theme.border }]}>
        <View style={styles.timeBox}>
          <Text style={[styles.timeLabel, { color: theme.textMuted }]}>CHECK IN</Text>
          <Text style={[styles.timeValue, { color: theme.text }]}>{checkInTime || '--:--'}</Text>
        </View>
        <View style={[styles.timeDivider, { backgroundColor: theme.border }]} />
        <View style={styles.timeBox}>
          <Text style={[styles.timeLabel, { color: theme.textMuted }]}>CHECK OUT</Text>
          <Text style={[styles.timeValue, { color: theme.text }]}>{checkOutTime || '--:--'}</Text>
        </View>
      </View>

      <TouchableOpacity
        activeOpacity={0.88}
        onPress={handleToggle}
        style={[
          styles.actionBtn,
          { backgroundColor: isCheckedIn ? '#ef4444' : Brand.orange },
        ]}
      >
        <Feather name={isCheckedIn ? 'log-out' : 'log-in'} size={16} color="#ffffff" />
        <Text style={styles.actionBtnText}>{isCheckedIn ? 'Check Out' : 'Check In'}</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 18,
    marginHorizontal: 20,
    marginTop: 16,
    borderWidth: 1,
    borderColor: '#f1f5f9',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 12,
      },
      android: {
        elevation: 2,
      },
      web: {
        boxShadow: '0 4px 16px rgba(0,0,0,0.04)',
      },
    }),
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  dateBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Brand.orangeBg,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  dateText: {
    fontSize: 11,
    fontWeight: '700',
    color: Brand.orange,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  statusLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: Brand.slate,
    letterSpacing: 0.5,
  },
  timesContainer: {
    flexDirection: 'row',
    backgroundColor: '#f8fafc',
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 16,
    justifyContent: 'space-around',
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  timeBox: {
    alignItems: 'center',
  },
  timeLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: Brand.slate,
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  timeValue: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0f172a',
  },
  timeDivider: {
    width: 1,
    height: 28,
    backgroundColor: '#cbd5e1',
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 46,
    borderRadius: 12,
  },
  actionBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
});
