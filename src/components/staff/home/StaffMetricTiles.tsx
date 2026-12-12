import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal } from 'react-native';
import { Feather, MaterialCommunityIcons, FontAwesome5 } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';

export interface LeaveBreakdownItem {
  name: string;
  count: number;
}

interface StaffMetricTilesProps {
  availableLeaves: number;
  leaveBreakdown?: LeaveBreakdownItem[];
  claimsAmount: number;
  penaltiesCount: number;
}

export const StaffMetricTiles: React.FC<StaffMetricTilesProps> = ({
  availableLeaves = 0,
  leaveBreakdown = [],
  claimsAmount = 0,
  penaltiesCount = 0,
}) => {
  const router = useRouter();
  const { theme, isDark } = useTheme();
  const [breakdownModalVisible, setBreakdownModalVisible] = useState(false);

  return (
    <View style={styles.container}>
      <View style={styles.grid}>
        {/* Tile 1: Available Leaves */}
        <TouchableOpacity
          style={[
            styles.tile,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#f1f5f9',
            },
          ]}
          onPress={() => leaveBreakdown.length > 0 && setBreakdownModalVisible(true)}
          activeOpacity={0.7}
        >
          <View style={[styles.accentLine, { backgroundColor: Brand.orange }]} />
          <View style={styles.tileHeader}>
            <View style={[styles.iconWrap, { backgroundColor: isDark ? primaryAlpha(0.15) : Brand.orangeBg }]}>
              <MaterialCommunityIcons name="chart-pie" size={16} color={Brand.orange} />
            </View>
            {leaveBreakdown.length > 0 && (
              <Feather name="info" size={12} color={theme.textMuted} />
            )}
          </View>
          <Text style={[styles.tileLabel, { color: theme.textSecondary }]}>
            Available Leaves
          </Text>
          <Text style={[styles.tileValue, { color: theme.text }]}>
            {availableLeaves}d
          </Text>
        </TouchableOpacity>

        {/* Tile 2: Expense Claims */}
        <TouchableOpacity
          style={[
            styles.tile,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
          onPress={() => router.push('/staff/reimbursement' as any)}
          activeOpacity={0.7}
        >
          <View style={[styles.accentLine, { backgroundColor: '#10b981' }]} />
          <View style={styles.tileHeader}>
            <View style={[styles.iconWrap, { backgroundColor: isDark ? 'rgba(16,185,129,0.15)' : '#ecfdf5' }]}>
              <FontAwesome5 name="rupee-sign" size={13} color="#10b981" />
            </View>
            <Feather name="arrow-up-right" size={11} color={theme.textMuted} />
          </View>
          <Text style={[styles.tileLabel, { color: theme.textSecondary }]}>
            Claims
          </Text>
          <Text style={[styles.tileValue, { color: theme.text }]}>
            ₹{claimsAmount.toLocaleString()}
          </Text>
        </TouchableOpacity>

        {/* Tile 3: Penalty */}
        <TouchableOpacity
          style={[
            styles.tile,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#f1f5f9',
            },
          ]}
          onPress={() => router.push('/staff/penalty' as any)}
          activeOpacity={0.7}
        >
          <View
            style={[
              styles.accentLine,
              { backgroundColor: penaltiesCount > 0 ? '#ef4444' : '#64748b' },
            ]}
          />
          <View style={styles.tileHeader}>
            <View
              style={[
                styles.iconWrap,
                {
                  backgroundColor:
                    penaltiesCount > 0
                      ? isDark
                        ? 'rgba(239,68,68,0.15)'
                        : '#fee2e2'
                      : isDark
                        ? '#222222'
                        : '#f1f5f9',
                },
              ]}
            >
              <Feather
                name="shield"
                size={15}
                color={penaltiesCount > 0 ? '#ef4444' : theme.textSecondary}
              />
            </View>
          </View>
          <Text style={[styles.tileLabel, { color: theme.textSecondary }]}>
            Penalty
          </Text>
          <Text
            style={[
              styles.tileValue,
              { color: penaltiesCount > 0 ? '#ef4444' : theme.text },
            ]}
          >
            {penaltiesCount}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Leave Breakdown Modal */}
      <Modal
        visible={breakdownModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setBreakdownModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: isDark ? '#1a1a1a' : '#ffffff', borderColor: theme.border },
            ]}
          >
            <View style={styles.modalHeader}>
              <View style={styles.modalTitleRow}>
                <MaterialCommunityIcons name="chart-pie" size={18} color={Brand.orange} />
                <Text style={[styles.modalTitle, { color: theme.text }]}>
                  Leave Balances Breakdown
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setBreakdownModalVisible(false)}
                style={styles.closeBtn}
              >
                <Feather name="x" size={18} color={theme.textSecondary} />
              </TouchableOpacity>
            </View>

            <View style={styles.breakdownList}>
              {leaveBreakdown.map((item, idx) => (
                <View
                  key={idx}
                  style={[
                    styles.breakdownRow,
                    { borderBottomColor: isDark ? '#262626' : '#f1f5f9' },
                  ]}
                >
                  <Text style={[styles.breakdownName, { color: theme.text }]}>
                    {item.name}
                  </Text>
                  <View style={styles.breakdownPill}>
                    <Text style={styles.breakdownCount}>{item.count} days</Text>
                  </View>
                </View>
              ))}
            </View>

            <TouchableOpacity
              style={styles.openLeaveBtn}
              activeOpacity={0.85}
              onPress={() => {
                setBreakdownModalVisible(false);
                router.push('/staff/leave' as any);
              }}
            >
              <Text style={styles.openLeaveBtnText}>Open Time Off Center</Text>
              <Feather name="arrow-right" size={14} color="#ffffff" />
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  grid: {
    flexDirection: 'row',
    gap: 10,
  },
  tile: {
    flex: 1,
    borderRadius: 18,
    borderWidth: 1,
    padding: 13,
    position: 'relative',
    overflow: 'hidden',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  accentLine: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 3.5,
  },
  tileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    marginTop: 2,
  },
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tileLabel: {
    fontSize: 9,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  tileValue: {
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 340,
    borderRadius: 20,
    borderWidth: 1,
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  modalTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modalTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  closeBtn: {
    padding: 4,
  },
  breakdownList: {
    gap: 6,
  },
  breakdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  breakdownName: {
    fontSize: 13,
    fontWeight: '600',
  },
  breakdownPill: {
    backgroundColor: primaryAlpha(0.1),
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  breakdownCount: {
    color: Brand.orange,
    fontSize: 12,
    fontWeight: '800',
  },
  openLeaveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Brand.orange,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 14,
  },
  openLeaveBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
});
