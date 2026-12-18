// Breadcrumb: bas_mobile/src/components/admin/holidays/AdminHolidayCard.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { hapticFeedback } from '../../../utils/haptics';
import {
  HolidayItem,
  MONTH_SHORT,
  WEEKDAY_NAMES,
} from './adminHolidayService';

export interface AdminHolidayCardProps {
  holiday: HolidayItem;
  canEdit: boolean;
  canDelete: boolean;
  onEdit: () => void;
  onDelete: () => void;
}

export const AdminHolidayCard: React.FC<AdminHolidayCardProps> = ({
  holiday,
  canEdit,
  canDelete,
  onEdit,
  onDelete,
}) => {
  const { isDark } = useTheme();
  const d = new Date(holiday.date);
  const dayNum = isNaN(d.getTime()) ? '--' : String(d.getDate()).padStart(2, '0');
  const monthShort = isNaN(d.getTime())
    ? ''
    : MONTH_SHORT[d.getMonth()].toUpperCase();
  const weekday = isNaN(d.getTime()) ? '' : WEEKDAY_NAMES[d.getDay()];

  const isWeekend = holiday.type === 'WEEKEND';
  const isMandatory = holiday.isMandatory && !isWeekend;

  const badgeTheme = isWeekend
    ? {
        bg: isDark ? 'rgba(99, 102, 241, 0.14)' : '#eef2ff',
        border: isDark ? 'rgba(99, 102, 241, 0.3)' : '#c7d2fe',
        text: isDark ? '#a5b4fc' : '#4f46e5',
        label: 'WEEKEND OFF',
      }
    : isMandatory
    ? {
        bg: isDark ? 'rgba(244, 63, 94, 0.14)' : '#fff1f2',
        border: isDark ? 'rgba(244, 63, 94, 0.3)' : '#fecdd3',
        text: isDark ? '#fda4af' : '#be123c',
        label: 'MANDATORY',
      }
    : {
        bg: isDark ? 'rgba(16, 185, 129, 0.14)' : '#ecfdf5',
        border: isDark ? 'rgba(16, 185, 129, 0.3)' : '#a7f3d0',
        text: isDark ? '#6ee7b7' : '#047857',
        label: 'OPTIONAL',
      };

  return (
    <TouchableOpacity
      style={[
        styles.card,
        {
          backgroundColor: isDark ? '#141414' : '#ffffff',
          borderColor: isDark ? '#262626' : '#e2e8f0',
        },
      ]}
      onPress={() => {
        if (!canEdit) return;
        hapticFeedback.selection();
        onEdit();
      }}
      activeOpacity={canEdit ? 0.78 : 1}
    >
      <View style={styles.row}>
        {/* Date Tile */}
        <View
          style={[
            styles.dateTile,
            {
              backgroundColor: isWeekend
                ? isDark
                  ? 'rgba(99, 102, 241, 0.14)'
                  : '#eef2ff'
                : isMandatory
                ? isDark
                  ? primaryAlpha(0.15)
                  : Brand.orangeBg
                : isDark
                ? 'rgba(16, 185, 129, 0.14)'
                : '#ecfdf5',
              borderColor: isWeekend
                ? isDark
                  ? 'rgba(99, 102, 241, 0.25)'
                  : '#c7d2fe'
                : isMandatory
                ? isDark
                  ? primaryAlpha(0.28)
                  : '#fed7aa'
                : isDark
                ? 'rgba(16, 185, 129, 0.28)'
                : '#a7f3d0',
            },
          ]}
        >
          <Text
            style={[
              styles.dateDay,
              {
                color: isWeekend
                  ? '#6366f1'
                  : isMandatory
                  ? Brand.orange
                  : '#10b981',
              },
            ]}
          >
            {dayNum}
          </Text>
          <Text
            style={[
              styles.dateMonth,
              {
                color: isDark ? '#a3a3a3' : '#64748b',
              },
            ]}
          >
            {monthShort}
          </Text>
        </View>

        {/* Center Info */}
        <View style={styles.infoCol}>
          <Text
            style={[
              styles.holidayName,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
            numberOfLines={1}
          >
            {holiday.name}
          </Text>

          <View style={styles.metaLine}>
            <Text
              style={[
                styles.weekdayText,
                { color: isDark ? '#737373' : '#64748b' },
              ]}
            >
              {weekday}
            </Text>

            <View
              style={[
                styles.typeBadge,
                {
                  backgroundColor: badgeTheme.bg,
                  borderColor: badgeTheme.border,
                },
              ]}
            >
              <Text style={[styles.typeBadgeText, { color: badgeTheme.text }]}>
                {badgeTheme.label}
              </Text>
            </View>
          </View>
        </View>

        {/* Right Actions */}
        {(canEdit || canDelete) ? (
          <View style={styles.actionsCol}>
            {canEdit ? (
              <TouchableOpacity
                onPress={(e) => {
                  e.stopPropagation();
                  hapticFeedback.selection();
                  onEdit();
                }}
                style={[
                  styles.iconBtn,
                  {
                    backgroundColor: isDark ? '#1e1e1e' : '#f1f5f9',
                    borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                  },
                ]}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
              >
                <Feather
                  name="edit-2"
                  size={13}
                  color={isDark ? '#d4d4d4' : '#475569'}
                />
              </TouchableOpacity>
            ) : null}

            {canDelete ? (
              <TouchableOpacity
                onPress={(e) => {
                  e.stopPropagation();
                  hapticFeedback.selection();
                  onDelete();
                }}
                style={[
                  styles.iconBtn,
                  {
                    backgroundColor: isDark
                      ? 'rgba(239, 68, 68, 0.12)'
                      : '#fef2f2',
                    borderColor: isDark
                      ? 'rgba(239, 68, 68, 0.28)'
                      : '#fecaca',
                  },
                ]}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
              >
                <Feather name="trash-2" size={13} color="#ef4444" />
              </TouchableOpacity>
            ) : null}
          </View>
        ) : null}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginBottom: 10,
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  dateTile: {
    width: 48,
    height: 48,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateDay: {
    fontSize: 16,
    fontWeight: '900',
    lineHeight: 18,
  },
  dateMonth: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginTop: 1,
  },
  infoCol: {
    flex: 1,
  },
  holidayName: {
    fontSize: 14.5,
    fontWeight: '800',
    letterSpacing: -0.2,
    marginBottom: 4,
  },
  metaLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  weekdayText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  typeBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  typeBadgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  actionsCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconBtn: {
    width: 32,
    height: 32,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

