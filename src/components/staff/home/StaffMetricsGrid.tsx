import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Platform,
} from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Brand } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import { LeaveBreakdownItem } from './StaffMetricTiles';

interface StaffMetricsGridProps {
  availableLeaves: number;
  leaveBreakdown?: LeaveBreakdownItem[];
  claimsAmount: number;
  pendingTasksCount: number;
  penaltiesCount: number;
  onTasksPress?: () => void;
}

export const StaffMetricsGrid: React.FC<StaffMetricsGridProps> = ({
  availableLeaves = 0,
  leaveBreakdown = [],
  claimsAmount = 0,
  pendingTasksCount = 0,
  penaltiesCount = 0,
  onTasksPress,
}) => {
  const router = useRouter();
  const { theme, isDark } = useTheme();
  const [breakdownVisible, setBreakdownVisible] = useState(false);

  return (
    <View style={styles.container}>
      <View style={styles.grid}>
        {/* Metric 1: Available Leaves */}
        <TouchableOpacity
          style={[
            styles.card,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
          onPress={() => {
            if (leaveBreakdown.length > 0) setBreakdownVisible(true);
            else router.push('/staff/leave' as any);
          }}
          activeOpacity={0.7}
        >
          <View style={styles.cardHeader}>
            <View
              style={[
                styles.iconWrap,
                { backgroundColor: isDark ? 'rgba(249,115,22,0.15)' : '#fff7ed' },
              ]}
            >
              <Feather name="calendar" size={15} color={Brand.orange} />
            </View>
            <Feather name="arrow-up-right" size={13} color={theme.textMuted} />
          </View>
          <Text style={[styles.cardLabel, { color: theme.textSecondary }]}>
            LEAVE BALANCE
          </Text>
          <Text style={[styles.cardValue, { color: theme.text }]}>
            {availableLeaves} <Text style={styles.unitText}>Days</Text>
          </Text>
          <Text style={[styles.cardSub, { color: Brand.orange }]}>
            {leaveBreakdown.length > 0 ? 'View breakdown →' : 'Apply for leave'}
          </Text>
        </TouchableOpacity>

        {/* Metric 2: Reimbursements & Claims */}
        <TouchableOpacity
          style={[
            styles.card,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
          onPress={() => router.push('/staff/reimbursement' as any)}
          activeOpacity={0.7}
        >
          <View style={styles.cardHeader}>
            <View
              style={[
                styles.iconWrap,
                { backgroundColor: isDark ? 'rgba(16,185,129,0.15)' : '#ecfdf5' },
              ]}
            >
              <MaterialCommunityIcons
                name="cash-multiple"
                size={16}
                color="#10b981"
              />
            </View>
            <Feather name="arrow-up-right" size={13} color={theme.textMuted} />
          </View>
          <Text style={[styles.cardLabel, { color: theme.textSecondary }]}>
            EXPENSE CLAIMS
          </Text>
          <Text style={[styles.cardValue, { color: theme.text }]}>
            ₹{claimsAmount.toLocaleString()}
          </Text>
          <Text style={[styles.cardSub, { color: '#10b981' }]}>
            {claimsAmount > 0 ? 'Pending payout' : 'File a new claim'}
          </Text>
        </TouchableOpacity>

        {/* Metric 3: Active Workflows */}
        <TouchableOpacity
          style={[
            styles.card,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
          onPress={() => {
            if (onTasksPress) onTasksPress();
            else router.push('/staff/tasks' as any);
          }}
          activeOpacity={0.7}
        >
          <View style={styles.cardHeader}>
            <View
              style={[
                styles.iconWrap,
                { backgroundColor: isDark ? 'rgba(99,102,241,0.15)' : '#e0e7ff' },
              ]}
            >
              <Feather name="layers" size={15} color="#6366f1" />
            </View>
            <Feather name="arrow-up-right" size={13} color={theme.textMuted} />
          </View>
          <Text style={[styles.cardLabel, { color: theme.textSecondary }]}>
            OPEN WORKFLOWS
          </Text>
          <Text style={[styles.cardValue, { color: theme.text }]}>
            {pendingTasksCount} <Text style={styles.unitText}>Tasks</Text>
          </Text>
          <Text style={[styles.cardSub, { color: '#6366f1' }]}>
            {pendingTasksCount > 0 ? 'Action required' : 'All clear'}
          </Text>
        </TouchableOpacity>

        {/* Metric 4: Disciplinary & Penalties */}
        <TouchableOpacity
          style={[
            styles.card,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
          onPress={() => router.push('/staff/penalty' as any)}
          activeOpacity={0.7}
        >
          <View style={styles.cardHeader}>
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
                      ? 'rgba(34,197,94,0.15)'
                      : '#f0fdf4',
                },
              ]}
            >
              <Feather
                name={penaltiesCount > 0 ? 'alert-circle' : 'shield'}
                size={15}
                color={penaltiesCount > 0 ? '#ef4444' : '#16a34a'}
              />
            </View>
            <Feather name="arrow-up-right" size={13} color={theme.textMuted} />
          </View>
          <Text style={[styles.cardLabel, { color: theme.textSecondary }]}>
            COMPLIANCE STANDING
          </Text>
          <Text
            style={[
              styles.cardValue,
              { color: penaltiesCount > 0 ? '#ef4444' : theme.text },
            ]}
          >
            {penaltiesCount > 0 ? `${penaltiesCount} Active` : 'Clean'}
          </Text>
          <Text
            style={[
              styles.cardSub,
              { color: penaltiesCount > 0 ? '#ef4444' : '#16a34a' },
            ]}
          >
            {penaltiesCount > 0 ? 'View penalty ticket' : '0 violations recorded'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Leave Breakdown Modal */}
      <Modal
        visible={breakdownVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setBreakdownVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setBreakdownVisible(false)}
        >
          <View
            style={[
              styles.modalBox,
              { backgroundColor: isDark ? '#1a1a1a' : '#ffffff' },
            ]}
          >
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderLeft}>
                <Feather name="calendar" size={16} color={Brand.orange} />
                <Text style={[styles.modalTitle, { color: theme.text }]}>
                  Leave Balances Breakdown
                </Text>
              </View>
              <TouchableOpacity onPress={() => setBreakdownVisible(false)}>
                <Feather name="x" size={18} color={theme.textMuted} />
              </TouchableOpacity>
            </View>

            <View style={styles.breakdownList}>
              {leaveBreakdown.map((item, idx) => (
                <View
                  key={idx}
                  style={[
                    styles.breakdownRow,
                    idx > 0 && {
                      borderTopWidth: 1,
                      borderTopColor: isDark ? '#262626' : '#f1f5f9',
                    },
                  ]}
                >
                  <Text style={[styles.breakdownName, { color: theme.text }]}>
                    {item.name}
                  </Text>
                  <Text style={[styles.breakdownCount, { color: Brand.orange }]}>
                    {item.count} Days
                  </Text>
                </View>
              ))}
            </View>

            <TouchableOpacity
              style={styles.applyBtn}
              onPress={() => {
                setBreakdownVisible(false);
                router.push('/staff/leave' as any);
              }}
            >
              <Text style={styles.applyBtnText}>Apply for New Leave</Text>
              <Feather name="arrow-right" size={13} color="#ffffff" />
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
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
    flexWrap: 'wrap',
    gap: 12,
  },
  card: {
    flex: 1,
    minWidth: '47%',
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 6,
      },
      android: {
        elevation: 1,
      },
    }),
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardLabel: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  cardValue: {
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: -0.3,
  },
  unitText: {
    fontSize: 12,
    fontWeight: '700',
  },
  cardSub: {
    fontSize: 10,
    fontWeight: '700',
    marginTop: 6,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalBox: {
    width: '100%',
    maxWidth: 340,
    borderRadius: 20,
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  modalHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modalTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  breakdownList: {
    marginBottom: 16,
  },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
  },
  breakdownName: {
    fontSize: 13,
    fontWeight: '600',
  },
  breakdownCount: {
    fontSize: 13,
    fontWeight: '800',
  },
  applyBtn: {
    backgroundColor: Brand.orange,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
  },
  applyBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
  },
});
