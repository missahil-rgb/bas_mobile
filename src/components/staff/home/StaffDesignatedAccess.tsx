import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { Brand } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import { maskIp } from '../../../staff/utils/staffHelpers';

interface StaffDesignatedAccessProps {
  allowedModes: string[];
  selectedMarkMode: string;
  allowedIps: Array<{ label?: string; ip: string }>;
  officeLocations: Array<{ name: string; radius: number }>;
}

export const StaffDesignatedAccess: React.FC<StaffDesignatedAccessProps> = ({
  allowedModes = [],
  selectedMarkMode,
  allowedIps = [],
  officeLocations = [],
}) => {
  const { theme, isDark } = useTheme();

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: isDark ? '#111827' : '#0f172a',
          borderColor: isDark ? '#1f2937' : '#1e293b',
        },
      ]}
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTitleRow}>
          <Feather name="lock" size={14} color={Brand.orange} />
          <Text style={styles.headerTitle}>DESIGNATED ACCESS & SECURITY</Text>
        </View>
        <Feather name="shield" size={16} color="rgba(255,255,255,0.2)" />
      </View>

      {/* 1. Attendance Modes */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Feather name="activity" size={12} color={Brand.orange} />
          <Text style={styles.sectionTitle}>ATTENDANCE MODES</Text>
        </View>

        {allowedModes.length > 0 ? (
          <View style={styles.itemsList}>
            {allowedModes.map((mode, idx) => {
              const isSelected = selectedMarkMode === mode;
              return (
                <View
                  key={`${mode}-${idx}`}
                  style={[
                    styles.itemRow,
                    isSelected && styles.itemRowActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.itemLabel,
                      isSelected && { color: '#ffffff', fontWeight: '800' },
                    ]}
                  >
                    {mode.replace(/_/g, ' ')}
                  </Text>
                  <View
                    style={[
                      styles.itemBadge,
                      isSelected ? styles.badgeActive : styles.badgeInactive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.badgeText,
                        isSelected ? styles.badgeTextActive : styles.badgeTextInactive,
                      ]}
                    >
                      {isSelected ? 'SELECTED' : 'ALLOWED'}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        ) : (
          <Text style={styles.emptyNotice}>No attendance mode configured</Text>
        )}
      </View>

      {/* 2. Allowed Networks */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Feather name="globe" size={12} color="#6366f1" />
          <Text style={styles.sectionTitle}>ALLOWED NETWORKS</Text>
        </View>

        {allowedIps.length > 0 ? (
          <View style={styles.itemsList}>
            {allowedIps.map((ipItem, idx) => (
              <View key={idx} style={styles.itemRow}>
                <Text style={styles.itemLabel}>{ipItem.label || 'Office Network'}</Text>
                <View style={[styles.itemBadge, styles.badgeIp]}>
                  <Text style={styles.badgeTextIp}>{maskIp(ipItem.ip)}</Text>
                </View>
              </View>
            ))}
          </View>
        ) : (
          <Text style={styles.emptyNotice}>Global Network (No IP restrictions)</Text>
        )}
      </View>

      {/* 3. Office Zones */}
      <View style={[styles.section, { borderBottomWidth: 0, paddingBottom: 0 }]}>
        <View style={styles.sectionHeader}>
          <Feather name="map-pin" size={12} color="#10b981" />
          <Text style={styles.sectionTitle}>OFFICE GEOFENCE ZONES</Text>
        </View>

        {officeLocations.length > 0 ? (
          <View style={styles.itemsList}>
            {officeLocations.map((loc, idx) => (
              <View key={idx} style={styles.itemRow}>
                <Text style={styles.itemLabel}>{loc.name}</Text>
                <View style={[styles.itemBadge, styles.badgeZone]}>
                  <Text style={styles.badgeTextZone}>{loc.radius}m Radius</Text>
                </View>
              </View>
            ))}
          </View>
        ) : (
          <Text style={styles.emptyNotice}>Global Access (No Geo-Fence)</Text>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 3,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.08)',
    paddingBottom: 12,
    marginBottom: 14,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1,
  },
  section: {
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
    paddingBottom: 14,
    marginBottom: 14,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  sectionTitle: {
    color: '#94a3b8',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  itemsList: {
    gap: 6,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.04)',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  itemRowActive: {
    backgroundColor: 'rgba(249,115,22,0.12)',
    borderColor: 'rgba(249,115,22,0.3)',
  },
  itemLabel: {
    color: '#cbd5e1',
    fontSize: 11,
    fontWeight: '600',
  },
  itemBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  badgeActive: {
    backgroundColor: 'rgba(249,115,22,0.2)',
  },
  badgeInactive: {
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  badgeText: {
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  badgeTextActive: {
    color: Brand.orange,
  },
  badgeTextInactive: {
    color: '#64748b',
  },
  badgeIp: {
    backgroundColor: 'rgba(99,102,241,0.2)',
  },
  badgeTextIp: {
    color: '#818cf8',
    fontFamily: 'monospace',
    fontSize: 9,
    fontWeight: '700',
  },
  badgeZone: {
    backgroundColor: 'rgba(16,185,129,0.2)',
  },
  badgeTextZone: {
    color: '#34d399',
    fontSize: 9,
    fontWeight: '700',
  },
  emptyNotice: {
    color: '#64748b',
    fontSize: 10,
    fontStyle: 'italic',
  },
});
