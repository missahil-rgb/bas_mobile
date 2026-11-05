import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Brand } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';

interface DateStripProps {
  selectedDate: number;
  onSelectDate: (day: number) => void;
}

export const DateStrip: React.FC<DateStripProps> = ({ selectedDate, onSelectDate }) => {
  const { theme } = useTheme();
  const today = new Date();
  const days = [];

  for (let i = -2; i <= 4; i++) {
    const d = new Date();
    d.setDate(today.getDate() + i);
    days.push({
      dateNum: d.getDate(),
      dayName: d.toLocaleDateString('en-US', { weekday: 'narrow' }),
      isToday: i === 0,
    });
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.headerBg, borderBottomColor: theme.headerBorder }]}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {days.map((item, idx) => {
          const isSelected = item.dateNum === selectedDate;
          return (
            <TouchableOpacity
              key={idx}
              activeOpacity={0.7}
              onPress={() => onSelectDate(item.dateNum)}
              style={[
                styles.dayBox,
                { backgroundColor: theme.card, borderColor: theme.border },
                isSelected && styles.dayBoxSelected,
                item.isToday && !isSelected && styles.dayBoxToday,
              ]}
            >
              <Text style={[styles.dayName, { color: theme.textSecondary }, isSelected && styles.textWhite]}>
                {item.dayName}
              </Text>
              <Text style={[styles.dateNum, { color: theme.text }, isSelected && styles.textWhite]}>
                {item.dateNum}
              </Text>
              {item.isToday && <View style={[styles.todayDot, isSelected && { backgroundColor: '#ffffff' }]} />}
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#ffffff',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  scroll: {
    paddingHorizontal: 20,
    gap: 10,
  },
  dayBox: {
    width: 48,
    height: 64,
    borderRadius: 14,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  dayBoxSelected: {
    backgroundColor: Brand.orange,
    borderColor: Brand.orange,
  },
  dayBoxToday: {
    borderColor: Brand.orange,
  },
  dayName: {
    fontSize: 11,
    fontWeight: '700',
    color: Brand.slate,
  },
  dateNum: {
    fontSize: 15,
    fontWeight: '900',
    color: '#0f172a',
  },
  textWhite: {
    color: '#ffffff',
  },
  todayDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: Brand.orange,
  },
});
