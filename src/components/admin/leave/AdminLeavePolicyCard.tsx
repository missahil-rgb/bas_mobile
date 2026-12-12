// Breadcrumb: bas_mobile/src/components/admin/leave/AdminLeavePolicyCard.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather, FontAwesome5 } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { LeaveType } from '../../staff/leave/leaveService';

export interface AdminLeavePolicyCardProps {
  policy: LeaveType;
  onEdit: (policy: LeaveType) => void;
  onDelete: (policy: LeaveType) => void;
}

export const AdminLeavePolicyCard: React.FC<AdminLeavePolicyCardProps> = ({
  policy,
  onEdit,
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
      {/* Top Row: Icon, Title & Actions */}
      <View style={styles.topRow}>
        <View style={styles.leftMeta}>
          <View
            style={[
              styles.iconCircle,
              {
                backgroundColor: policy.isPaid
                  ? isDark
                    ? 'rgba(16, 185, 129, 0.15)'
                    : '#ecfdf5'
                  : isDark
                  ? 'rgba(100, 116, 139, 0.15)'
                  : '#f1f5f9',
                borderColor: policy.isPaid
                  ? isDark
                    ? 'rgba(16, 185, 129, 0.3)'
                    : '#a7f3d0'
                  : isDark
                  ? 'rgba(100, 116, 139, 0.3)'
                  : '#cbd5e1',
              },
            ]}
          >
            {policy.isPaid ? (
              <FontAwesome5 name="rupee-sign" size={11} color="#10b981" />
            ) : (
              <Feather name="briefcase" size={11} color="#64748b" />
            )}
          </View>

          <View style={{ flex: 1 }}>
            <View style={styles.titleRow}>
              <Text
                style={[
                  styles.policyName,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
                numberOfLines={1}
              >
                {policy.name}
              </Text>
              <View
                style={[
                  styles.codeBadge,
                  {
                    backgroundColor: isDark ? '#262626' : '#f1f5f9',
                    borderColor: isDark ? '#404040' : '#e2e8f0',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.codeBadgeText,
                    { color: isDark ? '#d4d4d4' : '#475569' },
                  ]}
                >
                  {policy.code}
                </Text>
              </View>
            </View>

            <View style={styles.badgeRow}>
              <View
                style={[
                  styles.paidBadge,
                  {
                    backgroundColor: policy.isPaid
                      ? isDark
                        ? 'rgba(16, 185, 129, 0.12)'
                        : '#ecfdf5'
                      : isDark
                      ? '#262626'
                      : '#f1f5f9',
                    borderColor: policy.isPaid
                      ? isDark
                        ? 'rgba(16, 185, 129, 0.3)'
                        : '#a7f3d0'
                      : isDark
                      ? '#404040'
                      : '#e2e8f0',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.paidBadgeText,
                    { color: policy.isPaid ? '#10b981' : '#64748b' },
                  ]}
                >
                  {policy.isPaid ? 'PAID' : 'UNPAID'}
                </Text>
              </View>

              {!policy.isActive && (
                <View
                  style={[
                    styles.inactiveBadge,
                    {
                      backgroundColor: isDark
                        ? 'rgba(239, 68, 68, 0.12)'
                        : '#fef2f2',
                      borderColor: isDark
                        ? 'rgba(239, 68, 68, 0.3)'
                        : '#fecaca',
                    },
                  ]}
                >
                  <Text style={styles.inactiveBadgeText}>INACTIVE</Text>
                </View>
              )}
            </View>
          </View>
        </View>

        {/* Action buttons (Edit & Delete) */}
        <View style={styles.actionsGroup}>
          <TouchableOpacity
            style={[
              styles.actionIconBtn,
              { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
            ]}
            onPress={() => onEdit(policy)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Feather
              name="edit-2"
              size={12}
              color={isDark ? '#d4d4d4' : '#475569'}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.actionIconBtn,
              {
                backgroundColor: isDark
                  ? 'rgba(239, 68, 68, 0.15)'
                  : '#fef2f2',
                marginLeft: 6,
              },
            ]}
            onPress={() => onDelete(policy)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Feather name="trash-2" size={12} color="#ef4444" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Description Snippet */}
      {!!policy.description && (
        <Text
          style={[
            styles.descriptionText,
            { color: isDark ? '#a3a3a3' : '#64748b' },
          ]}
          numberOfLines={2}
        >
          {policy.description}
        </Text>
      )}

      {/* Entitlement Numbers Matrix */}
      <View
        style={[
          styles.matrixBox,
          {
            backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
            borderColor: isDark ? '#262626' : '#e2e8f0',
          },
        ]}
      >
        <View style={styles.matrixCol}>
          <Text
            style={[
              styles.matrixLabel,
              { color: isDark ? '#737373' : '#94a3b8' },
            ]}
          >
            ANNUAL QUOTA
          </Text>
          <Text
            style={[
              styles.matrixValue,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
          >
            {policy.annualEntitlement ?? 0}{' '}
            <Text style={{ fontSize: 10, fontWeight: '600' }}>Days</Text>
          </Text>
        </View>

        <View
          style={[
            styles.matrixDivider,
            { backgroundColor: isDark ? '#262626' : '#e2e8f0' },
          ]}
        />

        <View style={styles.matrixCol}>
          <Text
            style={[
              styles.matrixLabel,
              { color: isDark ? '#737373' : '#94a3b8' },
            ]}
          >
            NOTICE PERIOD
          </Text>
          <Text
            style={[
              styles.matrixValue,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
          >
            {policy.minNoticeDays ? `${policy.minNoticeDays} Days` : 'Immediate'}
          </Text>
        </View>

        <View
          style={[
            styles.matrixDivider,
            { backgroundColor: isDark ? '#262626' : '#e2e8f0' },
          ]}
        />

        <View style={styles.matrixCol}>
          <Text
            style={[
              styles.matrixLabel,
              { color: isDark ? '#737373' : '#94a3b8' },
            ]}
          >
            MAX ADVANCE
          </Text>
          <Text
            style={[
              styles.matrixValue,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
          >
            {policy.maxAdvanceDays ? `${policy.maxAdvanceDays} Days` : 'No Limit'}
          </Text>
        </View>
      </View>

      {/* Rules Tags */}
      <View style={styles.rulesTagsRow}>
        {policy.allowHalfDay && (
          <View
            style={[
              styles.ruleTag,
              {
                backgroundColor: isDark ? '#222222' : '#f1f5f9',
                borderColor: isDark ? '#333333' : '#e2e8f0',
              },
            ]}
          >
            <Feather name="check" size={10} color="#10b981" />
            <Text
              style={[
                styles.ruleTagText,
                { color: isDark ? '#d4d4d4' : '#475569' },
              ]}
            >
              Half Day
            </Text>
          </View>
        )}

        {policy.requiresDocument && (
          <View
            style={[
              styles.ruleTag,
              {
                backgroundColor: isDark
                  ? primaryAlpha(0.1)
                  : Brand.orangeBg,
                borderColor: isDark
                  ? primaryAlpha(0.25)
                  : '#fed7aa',
              },
            ]}
          >
            <Feather name="paperclip" size={10} color={Brand.orange} />
            <Text
              style={[
                styles.ruleTagText,
                { color: isDark ? Brand.lightOrange : Brand.deepOrange },
              ]}
            >
              Doc Required
            </Text>
          </View>
        )}



        {policy.carryForwardEnabled && (
          <View
            style={[
              styles.ruleTag,
              {
                backgroundColor: isDark ? '#222222' : '#f1f5f9',
                borderColor: isDark ? '#333333' : '#e2e8f0',
              },
            ]}
          >
            <Feather name="repeat" size={10} color="#8b5cf6" />
            <Text
              style={[
                styles.ruleTagText,
                { color: isDark ? '#d4d4d4' : '#475569' },
              ]}
            >
              Carry Forward
            </Text>
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginBottom: 10,
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  leftMeta: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    flex: 1,
    marginRight: 8,
  },
  iconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  policyName: {
    fontSize: 13.5,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  codeBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 4,
    borderWidth: 1,
  },
  codeBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 3,
  },
  paidBadge: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
    borderWidth: 1,
  },
  paidBadgeText: {
    fontSize: 8.5,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  inactiveBadge: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
    borderWidth: 1,
  },
  inactiveBadgeText: {
    fontSize: 8.5,
    fontWeight: '800',
    color: '#ef4444',
    letterSpacing: 0.4,
  },
  actionsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionIconBtn: {
    width: 28,
    height: 28,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  descriptionText: {
    fontSize: 11,
    lineHeight: 15,
    marginBottom: 8,
    fontStyle: 'italic',
  },
  matrixBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 8,
    borderWidth: 1,
    paddingVertical: 7,
    paddingHorizontal: 10,
    marginBottom: 8,
  },
  matrixCol: {
    flex: 1,
    alignItems: 'center',
  },
  matrixDivider: {
    width: 1,
    height: 20,
  },
  matrixLabel: {
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  matrixValue: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  rulesTagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
  },
  ruleTag: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 2.5,
    borderRadius: 5,
    borderWidth: 1,
    gap: 3.5,
  },
  ruleTagText: {
    fontSize: 9.5,
    fontWeight: '700',
  },
});
