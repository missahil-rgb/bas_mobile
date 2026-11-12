// Breadcrumb: bas_mobile/src/components/staff/penalty/PenaltyCard.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Penalty } from './penaltyService';

interface PenaltyCardProps {
  item: Penalty;
  onPress: (penalty: Penalty) => void;
  isAdminMode?: boolean;
}

export const PenaltyCard: React.FC<PenaltyCardProps> = ({
  item,
  onPress,
  isAdminMode = false,
}) => {
  const { theme, isDark } = useTheme();

  const dateObj = new Date(item.penaltyDate);
  const isValidDate = !isNaN(dateObj.getTime());
  const formattedDate = isValidDate
    ? dateObj.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : item.penaltyDate;

  // Status Styling Configuration
  const getStatusConfig = (status: string) => {
    const s = (status || '').toUpperCase();
    switch (s) {
      case 'ISSUED':
        return {
          label: 'Issued',
          stripColor: '#ef4444',
          bg: isDark ? '#2e1316' : '#fef2f2',
          border: isDark ? 'rgba(239, 68, 68, 0.3)' : '#fecaca',
          text: '#ef4444',
          dot: '#ef4444',
          icon: 'alert-circle',
        };
      case 'PAID':
        return {
          label: 'Paid',
          stripColor: '#10b981',
          bg: isDark ? '#062d1a' : '#f0fdf4',
          border: isDark ? 'rgba(16, 185, 129, 0.3)' : '#bbf7d0',
          text: isDark ? '#34d399' : '#16a34a',
          dot: '#10b981',
          icon: 'check-circle',
        };
      case 'DEDUCTED':
        return {
          label: 'Deducted',
          stripColor: '#3b82f6',
          bg: isDark ? '#112240' : '#eff6ff',
          border: isDark ? 'rgba(59, 130, 246, 0.3)' : '#bfdbfe',
          text: isDark ? '#60a5fa' : '#2563eb',
          dot: '#3b82f6',
          icon: 'file-text',
        };
      case 'WAIVED':
        return {
          label: 'Waived',
          stripColor: '#64748b',
          bg: isDark ? '#222222' : '#f1f5f9',
          border: isDark ? '#333333' : '#e2e8f0',
          text: isDark ? '#a3a3a3' : '#64748b',
          dot: '#94a3b8',
          icon: 'slash',
        };
      default:
        return {
          label: s,
          stripColor: '#64748b',
          bg: isDark ? '#1f1f1f' : '#f8fafc',
          border: isDark ? '#2a2a2a' : '#e2e8f0',
          text: isDark ? '#a3a3a3' : '#64748b',
          dot: '#94a3b8',
          icon: 'info',
        };
    }
  };

  const statusConfig = getStatusConfig(item.status);
  const displayId = item.uniqueId
    ? item.uniqueId.startsWith('PEN-')
      ? item.uniqueId
      : `#${item.uniqueId.slice(-6)}`
    : '#PENALTY';

  const employeeName = item.employee
    ? `${item.employee.firstName} ${item.employee.lastName || ''}`.trim()
    : null;

  return (
    <TouchableOpacity
      style={[
        styles.cardContainer,
        {
          backgroundColor: isDark ? '#141414' : '#ffffff',
          borderColor: isDark ? '#262626' : '#f1f5f9',
        },
      ]}
      onPress={() => onPress(item)}
      activeOpacity={0.75}
    >
      {/* 1. Left Color Indicator Strip */}
      <View
        style={[
          styles.accentStrip,
          { backgroundColor: statusConfig.stripColor },
        ]}
      />

      <View style={styles.cardInner}>
        {/* Top Header: Monospace ID + Status Pill + Big Amount */}
        <View style={styles.cardHeader}>
          <View style={styles.idStatusRow}>
            {/* Monospace Unique ID */}
            <View
              style={[
                styles.idBadge,
                {
                  backgroundColor: isDark ? '#1e1e1e' : '#f1f5f9',
                  borderColor: isDark ? '#2c2c2c' : '#e2e8f0',
                },
              ]}
            >
              <Text
                style={[
                  styles.idText,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                {displayId}
              </Text>
            </View>

            {/* Status Pill with dot */}
            <View
              style={[
                styles.statusPill,
                {
                  backgroundColor: statusConfig.bg,
                  borderColor: statusConfig.border,
                },
              ]}
            >
              <View
                style={[
                  styles.statusDot,
                  { backgroundColor: statusConfig.dot },
                ]}
              />
              <Text
                style={[styles.statusText, { color: statusConfig.text }]}
              >
                {statusConfig.label}
              </Text>
            </View>
          </View>

          {/* Amount Badge */}
          <Text
            style={[
              styles.amountText,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
          >
            ₹{Number(item.amount || 0).toLocaleString()}
          </Text>
        </View>

        {/* If Admin Mode: Employee info */}
        {isAdminMode && employeeName && (
          <View style={styles.employeeRow}>
            <View
              style={[
                styles.empAvatarMini,
                { backgroundColor: isDark ? '#2a1a1f' : '#fff1f2' },
              ]}
            >
              <Feather name="user" size={11} color="#ef4444" />
            </View>
            <Text
              style={[
                styles.employeeText,
                { color: isDark ? '#ffffff' : '#0f172a' },
              ]}
              numberOfLines={1}
            >
              {employeeName}
              {item.employee?.designation ? (
                <Text style={{ color: isDark ? '#737373' : '#94a3b8' }}>
                  {' '}
                  ({item.employee.designation})
                </Text>
              ) : null}
            </Text>
          </View>
        )}

        {/* Reason / Description */}
        <Text
          style={[
            styles.reasonText,
            { color: isDark ? '#e5e5e5' : '#334155' },
          ]}
          numberOfLines={2}
        >
          {item.reason}
        </Text>

        {/* Footer Meta Row */}
        <View
          style={[
            styles.footerRow,
            { borderTopColor: isDark ? '#1e1e1e' : '#f8fafc' },
          ]}
        >
          <View style={styles.footerMetaLeft}>
            <Feather
              name="calendar"
              size={12}
              color={isDark ? '#737373' : '#94a3b8'}
            />
            <Text
              style={[
                styles.footerMetaText,
                { color: isDark ? '#737373' : '#94a3b8' },
              ]}
            >
              {formattedDate}
            </Text>
            <Text
              style={[
                styles.metaDot,
                { color: isDark ? '#3e3e3e' : '#cbd5e1' },
              ]}
            >
              •
            </Text>
            <Text
              style={[
                styles.footerMetaText,
                { color: isDark ? '#737373' : '#94a3b8' },
              ]}
            >
              by{' '}
              <Text
                style={{
                  color: isDark ? '#a3a3a3' : '#64748b',
                  fontWeight: '700',
                }}
              >
                {item.issuedBy?.username || 'Admin'}
              </Text>
            </Text>
          </View>

          <View style={styles.arrowWrap}>
            <Feather
              name="chevron-right"
              size={15}
              color={isDark ? '#525252' : '#cbd5e1'}
            />
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  cardContainer: {
    borderRadius: 18,
    borderWidth: 1,
    marginBottom: 10,
    flexDirection: 'row',
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 6,
      },
      android: {
        elevation: 1.5,
      },
    }),
  },
  accentStrip: {
    width: 5,
  },
  cardInner: {
    flex: 1,
    padding: 14,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  idStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  idBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 6,
    borderWidth: 1,
  },
  idText: {
    fontSize: 10,
    fontWeight: '800',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    letterSpacing: 0.2,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
  },
  statusDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  statusText: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  amountText: {
    fontSize: 17,
    fontWeight: '900',
    letterSpacing: -0.3,
  },
  employeeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  empAvatarMini: {
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  employeeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  reasonText: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500',
    marginBottom: 10,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
  },
  footerMetaLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  footerMetaText: {
    fontSize: 11,
    fontWeight: '500',
  },
  metaDot: {
    fontSize: 10,
  },
  arrowWrap: {
    paddingLeft: 4,
  },
});
