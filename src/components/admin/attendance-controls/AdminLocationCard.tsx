// Breadcrumb: bas_mobile/src/components/admin/attendance-controls/AdminLocationCard.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { hapticFeedback } from '../../../utils/haptics';
import {
  OfficeLocation,
  adminAttendanceControlService,
} from './adminAttendanceControlService';

export interface AdminLocationCardProps {
  location: OfficeLocation;
  onDelete: () => void;
}

export const AdminLocationCard: React.FC<AdminLocationCardProps> = ({
  location,
  onDelete,
}) => {
  const { isDark } = useTheme();

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: isDark ? '#141414' : '#ffffff',
          borderColor: isDark ? '#262626' : '#e2e8f0',
        },
      ]}
    >
      <View style={styles.topRow}>
        <View style={styles.titleSection}>
          <View
            style={[
              styles.iconBox,
              {
                backgroundColor: isDark
                  ? 'rgba(249, 115, 22, 0.16)'
                  : '#fff7ed',
              },
            ]}
          >
            <Feather name="map-pin" size={17} color={Brand.orange} />
          </View>

          <View style={styles.nameWrap}>
            <Text
              style={[
                styles.nameText,
                { color: isDark ? '#ffffff' : '#0f172a' },
              ]}
              numberOfLines={1}
            >
              {location.name}
            </Text>
            <Text
              style={[
                styles.subMeta,
                { color: isDark ? '#737373' : '#94a3b8' },
              ]}
            >
              Office Geofence •{' '}
              {adminAttendanceControlService.formatDate(location.createdAt)}
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.statusBadge,
            {
              backgroundColor: location.isActive
                ? isDark
                  ? 'rgba(16, 185, 129, 0.14)'
                  : '#ecfdf5'
                : isDark
                ? '#262626'
                : '#f1f5f9',
              borderColor: location.isActive
                ? isDark
                  ? 'rgba(16, 185, 129, 0.3)'
                  : '#a7f3d0'
                : isDark
                ? '#333333'
                : '#cbd5e1',
            },
          ]}
        >
          <Text
            style={[
              styles.statusText,
              {
                color: location.isActive
                  ? '#10b981'
                  : isDark
                  ? '#a3a3a3'
                  : '#64748b',
              },
            ]}
          >
            {location.isActive ? 'ACTIVE' : 'INACTIVE'}
          </Text>
        </View>
      </View>

      {/* Coordinates & Radius Summary */}
      <View
        style={[
          styles.coordsBox,
          {
            backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
            borderColor: isDark ? '#262626' : '#e2e8f0',
          },
        ]}
      >
        <View style={{ flex: 1, marginRight: 10 }}>
          <Text
            style={[
              styles.coordsLabel,
              { color: isDark ? '#737373' : '#94a3b8' },
            ]}
          >
            COORDINATES (LAT, LON)
          </Text>
          <Text
            style={[
              styles.coordsValue,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
            numberOfLines={1}
          >
            {Number(location.latitude).toFixed(6)},{' '}
            {Number(location.longitude).toFixed(6)}
          </Text>
          {location.address ? (
            <Text
              style={[
                styles.addressText,
                { color: isDark ? '#8c8c8c' : '#64748b' },
              ]}
              numberOfLines={1}
            >
              {location.address}
            </Text>
          ) : null}
        </View>

        <View
          style={[
            styles.radiusPill,
            {
              backgroundColor: isDark ? 'rgba(249, 115, 22, 0.16)' : '#fff7ed',
              borderColor: isDark ? 'rgba(249, 115, 22, 0.3)' : '#fed7aa',
            },
          ]}
        >
          <Feather name="target" size={11} color={Brand.orange} />
          <Text style={styles.radiusText}>{location.radius}m</Text>
        </View>
      </View>

      {/* Footer */}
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
        <View style={styles.timeRow}>
          <Feather
            name="clock"
            size={12}
            color={isDark ? '#737373' : '#94a3b8'}
          />
          <Text
            style={[
              styles.timeText,
              { color: isDark ? '#8c8c8c' : '#64748b' },
            ]}
          >
            {adminAttendanceControlService.formatTime(location.createdAt)}
          </Text>
        </View>

        <TouchableOpacity
          onPress={() => {
            hapticFeedback.selection();
            onDelete();
          }}
          style={[
            styles.removeBtn,
            {
              backgroundColor: isDark ? 'rgba(239, 68, 68, 0.12)' : '#fef2f2',
              borderColor: isDark ? 'rgba(239, 68, 68, 0.28)' : '#fecaca',
            },
          ]}
          activeOpacity={0.78}
        >
          <Feather name="trash-2" size={12} color="#ef4444" />
          <Text style={styles.removeBtnText}>Remove Zone</Text>
        </TouchableOpacity>
      </View>
    </View>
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
  nameWrap: {
    flex: 1,
  },
  nameText: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  subMeta: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  coordsBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 10,
  },
  coordsLabel: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  coordsValue: {
    fontSize: 13,
    fontWeight: '800',
    marginTop: 2,
  },
  addressText: {
    fontSize: 11,
    marginTop: 2,
  },
  radiusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9,
    borderWidth: 1,
  },
  radiusText: {
    fontSize: 12,
    fontWeight: '800',
    color: Brand.orange,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  timeText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  removeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9,
    borderWidth: 1,
  },
  removeBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#ef4444',
  },
});

