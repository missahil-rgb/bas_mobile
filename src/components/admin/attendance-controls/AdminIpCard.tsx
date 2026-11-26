// Breadcrumb: bas_mobile/src/components/admin/attendance-controls/AdminIpCard.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { hapticFeedback } from '../../../utils/haptics';
import {
  IpEntry,
  adminAttendanceControlService,
} from './adminAttendanceControlService';

export interface AdminIpCardProps {
  entry: IpEntry;
  isCopied: boolean;
  onPress: () => void;
  onCopy: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

export const AdminIpCard: React.FC<AdminIpCardProps> = ({
  entry,
  isCopied,
  onPress,
  onCopy,
  onEdit,
  onDelete,
}) => {
  const { isDark } = useTheme();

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
        hapticFeedback.selection();
        onPress();
      }}
      activeOpacity={0.78}
    >
      {/* Top Row: Icon + Location Label + Status Badge */}
      <View style={styles.topRow}>
        <View style={styles.titleSection}>
          <View
            style={[
              styles.iconBox,
              {
                backgroundColor: isDark
                  ? 'rgba(59, 130, 246, 0.16)'
                  : '#eff6ff',
              },
            ]}
          >
            <Feather
              name="globe"
              size={17}
              color={isDark ? '#60a5fa' : '#2563eb'}
            />
          </View>

          <View style={styles.labelWrapper}>
            <Text
              style={[
                styles.labelText,
                { color: isDark ? '#ffffff' : '#0f172a' },
              ]}
              numberOfLines={1}
            >
              {entry.label}
            </Text>
            <Text
              style={[
                styles.subDateText,
                { color: isDark ? '#737373' : '#94a3b8' },
              ]}
            >
              Added {adminAttendanceControlService.formatDate(entry.createdAt)} •{' '}
              {adminAttendanceControlService.formatTime(entry.createdAt)}
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.activeBadge,
            {
              backgroundColor: isDark
                ? 'rgba(16, 185, 129, 0.14)'
                : '#ecfdf5',
              borderColor: isDark ? 'rgba(16, 185, 129, 0.3)' : '#a7f3d0',
            },
          ]}
        >
          <View style={styles.activeDot} />
          <Text style={styles.activeBadgeText}>Allowed</Text>
        </View>
      </View>

      {/* Highlight Box: IPv4 Address + One-Tap Copy */}
      <View
        style={[
          styles.ipBox,
          {
            backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
            borderColor: isDark ? '#262626' : '#e2e8f0',
          },
        ]}
      >
        <View style={styles.ipLeft}>
          <Feather
            name="wifi"
            size={13}
            color={Brand.orange}
            style={{ marginRight: 8 }}
          />
          <View>
            <Text
              style={[
                styles.ipCaption,
                { color: isDark ? '#737373' : '#94a3b8' },
              ]}
            >
              IPv4 ADDRESS
            </Text>
            <Text
              style={[
                styles.ipValue,
                { color: isDark ? '#ffffff' : '#0f172a' },
              ]}
            >
              {entry.ip}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          onPress={(e) => {
            e.stopPropagation();
            hapticFeedback.selection();
            onCopy();
          }}
          style={[
            styles.copyBtn,
            {
              backgroundColor: isCopied
                ? isDark
                  ? 'rgba(16, 185, 129, 0.16)'
                  : '#ecfdf5'
                : isDark
                ? '#262626'
                : '#ffffff',
              borderColor: isCopied
                ? '#10b981'
                : isDark
                ? '#333333'
                : '#cbd5e1',
            },
          ]}
          activeOpacity={0.75}
        >
          <Feather
            name={isCopied ? 'check' : 'copy'}
            size={12}
            color={isCopied ? '#10b981' : isDark ? '#d4d4d4' : '#475569'}
          />
          <Text
            style={[
              styles.copyBtnText,
              {
                color: isCopied
                  ? '#10b981'
                  : isDark
                  ? '#d4d4d4'
                  : '#475569',
              },
            ]}
          >
            {isCopied ? 'Copied' : 'Copy'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Bottom Action Footer */}
      <View
        style={[
          styles.footerRow,
          {
            borderTopColor: isDark
              ? 'rgba(255,255,255,0.06)'
              : 'rgba(0,0,0,0.05)',
          },
        ]}
      >
        <Text
          style={[
            styles.footerHint,
            { color: isDark ? '#737373' : '#94a3b8' },
          ]}
        >
          Tap card for details
        </Text>

        <View style={styles.actionsGroup}>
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

          <TouchableOpacity
            onPress={(e) => {
              e.stopPropagation();
              hapticFeedback.selection();
              onEdit();
            }}
            style={styles.editBtn}
            activeOpacity={0.82}
          >
            <Feather
              name="edit-2"
              size={12}
              color="#ffffff"
              style={{ marginRight: 5 }}
            />
            <Text style={styles.editBtnText}>Edit IP</Text>
          </TouchableOpacity>
        </View>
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
    padding: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 10,
  },
  titleSection: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 10,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  labelWrapper: {
    flex: 1,
  },
  labelText: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  subDateText: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
  activeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  activeDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#10b981',
  },
  activeBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#10b981',
    textTransform: 'uppercase',
  },
  ipBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 10,
  },
  ipLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  ipCaption: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  ipValue: {
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.4,
    marginTop: 1,
  },
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  copyBtnText: {
    fontSize: 11,
    fontWeight: '700',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
  },
  footerHint: {
    fontSize: 11,
    fontWeight: '600',
  },
  actionsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    width: 30,
    height: 30,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Brand.orange,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  editBtnText: {
    color: '#ffffff',
    fontSize: 11.5,
    fontWeight: '800',
  },
});

