// Breadcrumb: bas_mobile/src/components/admin/penalty/AdminPenaltyCard.tsx

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { AdminPenalty, adminPenaltyService } from './adminPenaltyService';

export interface AdminPenaltyCardProps {
  penalty: AdminPenalty;
  onPress: (penalty: AdminPenalty) => void;
  onMarkPaid: (penalty: AdminPenalty) => void;
  onWaive: (penalty: AdminPenalty) => void;
  canEdit?: boolean;
}

export const AdminPenaltyCard: React.FC<AdminPenaltyCardProps> = ({
  penalty,
  onPress,
  onMarkPaid,
  onWaive,
  canEdit = true,
}) => {
  const { isDark } = useTheme();

  const statusTheme = adminPenaltyService.getStatusTheme(penalty.status);
  const relativeDate = adminPenaltyService.getRelativeTime(penalty.createdAt || penalty.penaltyDate);
  const formattedDate = adminPenaltyService.formatDate(penalty.penaltyDate);

  const emp = penalty.employee;
  const employeeName = emp
    ? `${emp.firstName || ''} ${emp.lastName || ''}`.trim() || 'Unknown Employee'
    : 'Unknown Employee';
  const designation = emp?.designation || emp?.department || 'Employee';
  const initial = (employeeName || 'E').charAt(0).toUpperCase();

  const isIssued = (penalty.status || '').toUpperCase() === 'ISSUED';

  return (
    <TouchableOpacity
      style={[
        styles.card,
        {
          backgroundColor: isDark ? '#141414' : '#ffffff',
          borderColor: isDark ? '#262626' : '#e2e8f0',
        },
      ]}
      onPress={() => onPress(penalty)}
      activeOpacity={0.78}
    >
      {/* Top Row: Employee Avatar + Name + Status Badge */}
      <View style={styles.topRow}>
        <View style={styles.nameSection}>
          <View
            style={[
              styles.avatarBox,
              {
                backgroundColor: isDark
                  ? 'rgba(249, 115, 22, 0.15)'
                  : '#fff7ed',
              },
            ]}
          >
            <Text style={styles.avatarText}>{initial}</Text>
          </View>

          <View style={styles.nameWrapper}>
            <Text
              style={[
                styles.candidateName,
                { color: isDark ? '#ffffff' : '#0f172a' },
              ]}
              numberOfLines={1}
            >
              {employeeName}
            </Text>
            <View style={styles.locationRow}>
              <Feather
                name="briefcase"
                size={9}
                color={isDark ? '#737373' : '#94a3b8'}
              />
              <Text
                style={[
                  styles.locationText,
                  { color: isDark ? '#737373' : '#94a3b8' },
                ]}
                numberOfLines={1}
              >
                {designation}
              </Text>
            </View>
          </View>
        </View>

        {/* Status Badge */}
        <View
          style={[
            styles.statusBadge,
            {
              backgroundColor: statusTheme.bg,
              borderColor: statusTheme.border,
            },
          ]}
        >
          <Feather
            name={statusTheme.icon as any}
            size={9}
            color={statusTheme.color}
            style={{ marginRight: 3 }}
          />
          <Text style={[styles.statusText, { color: statusTheme.color }]}>
            {statusTheme.label}
          </Text>
        </View>
      </View>

      {/* Middle Row: Ref ID + Date Pill */}
      <View
        style={[
          styles.referrerRow,
          {
            backgroundColor: isDark ? '#1c1917' : '#f8fafc',
            borderColor: isDark ? '#292524' : '#e2e8f0',
          },
        ]}
      >
        <View style={styles.pillItem}>
          <Feather name="hash" size={10} color={Brand.orange} />
          <Text
            style={[
              styles.referrerText,
              { color: isDark ? '#a8a29e' : '#64748b' },
            ]}
            numberOfLines={1}
          >
            Ref:{' '}
            <Text
              style={[
                styles.referrerName,
                {
                  color: isDark ? '#f5f5f4' : '#0f172a',
                  fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
                },
              ]}
            >
              {penalty.uniqueId || `PEN-${penalty.id?.slice(-6) || 'N/A'}`}
            </Text>
          </Text>
        </View>

        <View style={styles.pillItem}>
          <Feather name="calendar" size={10} color={isDark ? '#a8a29e' : '#64748b'} />
          <Text
            style={[
              styles.referrerText,
              { color: isDark ? '#a8a29e' : '#64748b' },
            ]}
          >
            {formattedDate}
          </Text>
        </View>
      </View>

      {/* Reason Snippet */}
      {penalty.reason ? (
        <Text
          style={[
            styles.notesSnippet,
            { color: isDark ? '#a3a3a3' : '#64748b' },
          ]}
          numberOfLines={2}
        >
          "{penalty.reason}"
        </Text>
      ) : null}

      {/* Bottom Meta Row: Amount in RED + Actions */}
      <View
        style={[
          styles.bottomMetaRow,
          {
            borderTopColor: isDark
              ? 'rgba(255, 255, 255, 0.06)'
              : 'rgba(0, 0, 0, 0.05)',
          },
        ]}
      >
        {/* Left: Amount in RED color */}
        <View style={styles.contactDetails}>
          <View style={styles.amountPill}>
            <Text style={styles.currencySymbol}>₹</Text>
            <Text style={styles.amountValue}>
              {Number(penalty.amount || 0).toLocaleString('en-IN')}
            </Text>
          </View>

          {relativeDate ? (
            <View style={styles.dateMeta}>
              <Feather
                name="clock"
                size={10}
                color={isDark ? '#737373' : '#94a3b8'}
              />
              <Text
                style={[
                  styles.dateText,
                  { color: isDark ? '#737373' : '#94a3b8' },
                ]}
              >
                {relativeDate}
              </Text>
            </View>
          ) : null}
        </View>

        {/* Right: Actions */}
        <View style={styles.actionButtonGroup}>
          {isIssued && canEdit ? (
            <>
              {/* Waive Button */}
              <TouchableOpacity
                style={[
                  styles.waiveBtn,
                  {
                    backgroundColor: isDark ? '#262626' : '#f1f5f9',
                    borderColor: isDark ? '#333333' : '#e2e8f0',
                  },
                ]}
                onPress={() => onWaive(penalty)}
                activeOpacity={0.7}
              >
                <Feather
                  name="slash"
                  size={9}
                  color={isDark ? '#d4d4d4' : '#475569'}
                  style={{ marginRight: 3 }}
                />
                <Text
                  style={[
                    styles.waiveBtnText,
                    { color: isDark ? '#d4d4d4' : '#475569' },
                  ]}
                >
                  Waive
                </Text>
              </TouchableOpacity>

              {/* Paid Button */}
              <TouchableOpacity
                style={[
                  styles.statusBtn,
                  { backgroundColor: Brand.orange },
                ]}
                onPress={() => onMarkPaid(penalty)}
                activeOpacity={0.82}
              >
                <Feather
                  name="check"
                  size={9}
                  color="#ffffff"
                  style={{ marginRight: 3 }}
                />
                <Text style={styles.statusBtnText}>Paid</Text>
              </TouchableOpacity>
            </>
          ) : (
            <TouchableOpacity
              style={[
                styles.iconBtn,
                { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
              ]}
              onPress={() => onPress(penalty)}
              activeOpacity={0.7}
            >
              <Feather
                name="chevron-right"
                size={13}
                color={isDark ? '#d4d4d4' : '#475569'}
              />
            </TouchableOpacity>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginBottom: 8,
    borderRadius: 14,
    borderWidth: 1,
    padding: 11,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 3,
    elevation: 1,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 7,
  },
  nameSection: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 8,
  },
  avatarBox: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 9,
  },
  avatarText: {
    color: Brand.orange,
    fontSize: 14,
    fontWeight: '800',
  },
  nameWrapper: {
    flex: 1,
  },
  candidateName: {
    fontSize: 13.5,
    fontWeight: '700',
    letterSpacing: -0.2,
    marginBottom: 1,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  locationText: {
    fontSize: 11,
    fontWeight: '500',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 6,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  referrerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    marginBottom: 6,
  },
  pillItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  referrerText: {
    fontSize: 10.5,
    fontWeight: '500',
  },
  referrerName: {
    fontWeight: '700',
  },
  notesSnippet: {
    fontSize: 11.5,
    lineHeight: 15,
    fontStyle: 'italic',
    marginBottom: 6,
  },
  bottomMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 7,
    borderTopWidth: 1,
  },
  contactDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  amountPill: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 1.5,
  },
  currencySymbol: {
    fontSize: 11,
    fontWeight: '800',
    color: '#dc2626',
  },
  amountValue: {
    fontSize: 14,
    fontWeight: '800',
    color: '#dc2626',
    letterSpacing: -0.2,
  },
  dateMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  dateText: {
    fontSize: 10.5,
    fontWeight: '500',
  },
  actionButtonGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  waiveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
  },
  waiveBtnText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  statusBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 6,
  },
  statusBtnText: {
    color: '#ffffff',
    fontSize: 10.5,
    fontWeight: '700',
  },
  iconBtn: {
    width: 24,
    height: 24,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
