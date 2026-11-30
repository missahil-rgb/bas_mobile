// Breadcrumb: bas_mobile/src/components/admin/visitor/AdminVisitorCard.tsx

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Linking,
  Alert,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { hapticFeedback } from '../../../utils/haptics';
import {
  Visit,
  formatVisitDate,
  formatVisitTime,
  formatVisitDuration,
  extractCreatorName,
  getInitials,
} from './adminVisitorService';

export interface AdminVisitorCardProps {
  visit: Visit;
  canEdit?: boolean;
  canDelete?: boolean;
  canCheckOut?: boolean;
  onPress: () => void;
  onCheckOut?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
}

export const AdminVisitorCard: React.FC<AdminVisitorCardProps> = ({
  visit,
  canEdit = true,
  canDelete = true,
  canCheckOut = true,
  onPress,
  onCheckOut,
  onEdit,
  onDelete,
}) => {
  const { isDark } = useTheme();

  const isOnSite = !visit.checkOutTime;
  const visitorName = visit.visitor?.name || 'Visitor';
  const mobile = visit.visitor?.mobile || '';
  const company = visit.visitor?.company || 'Individual Guest';
  const hostName = visit.host
    ? `${visit.host.firstName || ''} ${visit.host.lastName || ''}`.trim()
    : 'Staff Host';
  const creatorName = extractCreatorName(visit);
  const initials = getInitials(visitorName);

  const handlePhonePress = () => {
    if (!mobile) return;
    hapticFeedback.selection();
    Alert.alert('Contact Visitor', `Call ${visitorName} at ${mobile}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Call',
        onPress: () => {
          Linking.openURL(`tel:${mobile}`).catch(() => {});
        },
      },
    ]);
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
      onPress={onPress}
      activeOpacity={0.88}
    >
      {/* Top Header: Avatar + Name + Status Badge */}
      <View style={styles.headerRow}>
        <View style={styles.avatarAndName}>
          <View
            style={[
              styles.avatarCircle,
              {
                backgroundColor: isOnSite
                  ? isDark
                    ? 'rgba(16, 185, 129, 0.15)'
                    : '#ecfdf5'
                  : isDark
                  ? 'rgba(139, 92, 246, 0.15)'
                  : '#f5f3ff',
                borderColor: isOnSite
                  ? isDark
                    ? 'rgba(16, 185, 129, 0.3)'
                    : '#a7f3d0'
                  : isDark
                  ? 'rgba(139, 92, 246, 0.3)'
                  : '#ddd6fe',
              },
            ]}
          >
            <Text
              style={[
                styles.avatarText,
                { color: isOnSite ? '#10b981' : '#8b5cf6' },
              ]}
            >
              {initials}
            </Text>
          </View>

          <View style={styles.nameBlock}>
            <Text
              style={[
                styles.visitorName,
                { color: isDark ? '#ffffff' : '#0f172a' },
              ]}
              numberOfLines={1}
            >
              {visitorName}
            </Text>
            <View style={styles.companyRow}>
              <Feather
                name="briefcase"
                size={11}
                color={isDark ? '#a3a3a3' : '#64748b'}
                style={{ marginRight: 4 }}
              />
              <Text
                style={[
                  styles.companyText,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
                numberOfLines={1}
              >
                {company}
              </Text>
            </View>
          </View>
        </View>

        {/* Status Badge */}
        <View
          style={[
            styles.statusPill,
            isOnSite
              ? {
                  backgroundColor: isDark
                    ? 'rgba(16, 185, 129, 0.15)'
                    : '#d1fae5',
                  borderColor: isDark ? 'rgba(16, 185, 129, 0.3)' : '#a7f3d0',
                }
              : {
                  backgroundColor: isDark ? '#1e1e1e' : '#f1f5f9',
                  borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                },
          ]}
        >
          {isOnSite && (
            <View style={[styles.pulseDot, { backgroundColor: '#10b981' }]} />
          )}
          <Text
            style={[
              styles.statusPillText,
              { color: isOnSite ? '#059669' : isDark ? '#a3a3a3' : '#64748b' },
            ]}
          >
            {isOnSite ? 'On-Site' : 'Checked Out'}
          </Text>
        </View>
      </View>

      {/* Host & Mobile Row */}
      <View
        style={[
          styles.detailsRow,
          {
            backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
            borderColor: isDark ? '#262626' : '#e2e8f0',
          },
        ]}
      >
        {/* Host */}
        <View style={styles.detailCol}>
          <Text style={[styles.detailLabel, { color: isDark ? '#737373' : '#94a3b8' }]}>
            MEETING HOST
          </Text>
          <View style={styles.detailValueRow}>
            <Feather
              name="user"
              size={12}
              color={isDark ? '#d4d4d4' : '#334155'}
              style={{ marginRight: 5 }}
            />
            <Text
              style={[
                styles.detailValue,
                { color: isDark ? '#ffffff' : '#0f172a' },
              ]}
              numberOfLines={1}
            >
              {hostName}
            </Text>
          </View>
        </View>

        <View style={styles.detailDivider} />

        {/* Mobile */}
        <TouchableOpacity
          style={styles.detailCol}
          onPress={handlePhonePress}
          activeOpacity={0.7}
        >
          <Text style={[styles.detailLabel, { color: isDark ? '#737373' : '#94a3b8' }]}>
            CONTACT
          </Text>
          <View style={styles.detailValueRow}>
            <Feather
              name="phone"
              size={12}
              color="#3b82f6"
              style={{ marginRight: 5 }}
            />
            <Text
              style={[styles.detailValue, { color: '#3b82f6' }]}
              numberOfLines={1}
            >
              {mobile || '—'}
            </Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* Purpose of Visit */}
      <View style={styles.purposeBox}>
        <Text style={[styles.purposeLabel, { color: isDark ? '#737373' : '#94a3b8' }]}>
          PURPOSE:
        </Text>
        <Text
          style={[styles.purposeText, { color: isDark ? '#e5e5e5' : '#1e293b' }]}
          numberOfLines={2}
        >
          {visit.purpose}
        </Text>
      </View>

      {/* Timing Strip */}
      <View
        style={[
          styles.timingStrip,
          {
            borderTopColor: isDark ? '#262626' : '#f1f5f9',
          },
        ]}
      >
        <View style={styles.timeItem}>
          <Feather
            name="log-in"
            size={12}
            color={isDark ? '#a3a3a3' : '#64748b'}
            style={{ marginRight: 5 }}
          />
          <Text
            style={[styles.timeText, { color: isDark ? '#a3a3a3' : '#64748b' }]}
          >
            In: {formatVisitTime(visit.checkInTime)} (
            {formatVisitDate(visit.checkInTime)})
          </Text>
        </View>

        {!isOnSite && (
          <View style={styles.timeItem}>
            <Feather
              name="clock"
              size={12}
              color={isDark ? '#a3a3a3' : '#64748b'}
              style={{ marginRight: 5 }}
            />
            <Text
              style={[
                styles.timeText,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
            >
              Duration: {formatVisitDuration(visit.checkInTime, visit.checkOutTime)}
            </Text>
          </View>
        )}
      </View>

      {/* Bottom Footer Actions */}
      <View
        style={[
          styles.footerRow,
          {
            borderTopColor: isDark ? '#262626' : '#f1f5f9',
          },
        ]}
      >
        {/* Creator Info */}
        <View style={styles.creatorTag}>
          <Feather
            name="shield"
            size={11}
            color={isDark ? '#737373' : '#94a3b8'}
            style={{ marginRight: 4 }}
          />
          <Text
            style={[
              styles.creatorText,
              { color: isDark ? '#737373' : '#94a3b8' },
            ]}
          >
            Logged by {creatorName}
          </Text>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionBtns}>
          {/* Check-Out Quick Action Button */}
          {isOnSite && canCheckOut && onCheckOut && (
            <TouchableOpacity
              style={styles.checkOutBtn}
              onPress={(e) => {
                e.stopPropagation();
                hapticFeedback.selection();
                onCheckOut();
              }}
              activeOpacity={0.8}
            >
              <Feather
                name="log-out"
                size={12}
                color="#ffffff"
                style={{ marginRight: 4 }}
              />
              <Text style={styles.checkOutBtnText}>Check Out</Text>
            </TouchableOpacity>
          )}

          {/* Edit Button */}
          {canEdit && onEdit && (
            <TouchableOpacity
              style={[
                styles.iconBtn,
                { backgroundColor: isDark ? '#1f1f1f' : '#f1f5f9' },
              ]}
              onPress={(e) => {
                e.stopPropagation();
                hapticFeedback.selection();
                onEdit();
              }}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            >
              <Feather
                name="edit-2"
                size={13}
                color={isDark ? '#d4d4d4' : '#475569'}
              />
            </TouchableOpacity>
          )}

          {/* Delete Button */}
          {canDelete && onDelete && (
            <TouchableOpacity
              style={[
                styles.iconBtn,
                {
                  backgroundColor: isDark
                    ? 'rgba(239, 68, 68, 0.12)'
                    : '#fef2f2',
                },
              ]}
              onPress={(e) => {
                e.stopPropagation();
                hapticFeedback.selection();
                onDelete();
              }}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            >
              <Feather name="trash-2" size={13} color="#ef4444" />
            </TouchableOpacity>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  avatarAndName: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 10,
  },
  avatarCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  avatarText: {
    fontSize: 13,
    fontWeight: '800',
  },
  nameBlock: {
    flex: 1,
  },
  visitorName: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: -0.2,
    marginBottom: 2,
  },
  companyRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  companyText: {
    fontSize: 12,
    fontWeight: '500',
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 10,
    borderWidth: 1,
    gap: 5,
  },
  pulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  detailsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 10,
  },
  detailCol: {
    flex: 1,
  },
  detailDivider: {
    width: 1,
    height: 24,
    backgroundColor: '#cbd5e1',
    marginHorizontal: 10,
  },
  detailLabel: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  detailValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  detailValue: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  purposeBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  purposeLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.4,
    marginRight: 6,
    marginTop: 1,
  },
  purposeText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '500',
    lineHeight: 17,
  },
  timingStrip: {
    borderTopWidth: 1,
    paddingTop: 8,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  timeItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  timeText: {
    fontSize: 11.5,
    fontWeight: '500',
  },
  footerRow: {
    borderTopWidth: 1,
    paddingTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  creatorTag: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  creatorText: {
    fontSize: 10.5,
    fontWeight: '500',
  },
  actionBtns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  checkOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f59e0b',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
  },
  checkOutBtnText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '700',
  },
  iconBtn: {
    width: 28,
    height: 28,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
