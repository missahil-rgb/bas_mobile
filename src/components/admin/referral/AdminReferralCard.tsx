// Breadcrumb: bas_mobile/src/components/admin/referral/AdminReferralCard.tsx

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Linking,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { ReferralCandidate, referralService } from '../../staff/referral/referralService';

export interface AdminReferralCardProps {
  referral: ReferralCandidate;
  onPress: () => void;
  onUpdateStatus: () => void;
  onDownloadResume?: () => void;
}

export const AdminReferralCard: React.FC<AdminReferralCardProps> = ({
  referral,
  onPress,
  onUpdateStatus,
  onDownloadResume,
}) => {
  const { isDark } = useTheme();

  const statusTheme = referralService.getStatusTheme(referral.currentStatus);
  const relativeDate = referralService.getRelativeTime(referral.createdAt);
  const initial = (referral.fullName || 'C').charAt(0).toUpperCase();

  const referrerName = referral.referredBy
    ? `${referral.referredBy.firstName || ''} ${referral.referredBy.lastName || ''}`.trim()
    : 'Direct Submission';

  const handleCall = () => {
    if (referral.phone) {
      Linking.openURL(`tel:${referral.phone}`).catch(() => {});
    }
  };

  const handleEmail = () => {
    if (referral.email) {
      Linking.openURL(`mailto:${referral.email}`).catch(() => {});
    }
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
      activeOpacity={0.78}
    >
      {/* Top Row: Candidate Avatar + Name + Status */}
      <View style={styles.topRow}>
        <View style={styles.nameSection}>
          <View
            style={[
              styles.avatarBox,
              {
                backgroundColor: isDark
                  ? primaryAlpha(0.15)
                  : Brand.orangeBg,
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
              {referral.fullName}
            </Text>
            {referral.location ? (
              <View style={styles.locationRow}>
                <Feather
                  name="map-pin"
                  size={10}
                  color={isDark ? '#737373' : '#94a3b8'}
                />
                <Text
                  style={[
                    styles.locationText,
                    { color: isDark ? '#737373' : '#94a3b8' },
                  ]}
                  numberOfLines={1}
                >
                  {referral.location}
                </Text>
              </View>
            ) : null}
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
            size={10}
            color={statusTheme.color}
            style={{ marginRight: 3 }}
          />
          <Text style={[styles.statusText, { color: statusTheme.color }]}>
            {statusTheme.label}
          </Text>
        </View>
      </View>

      {/* Referred By Pill */}
      <View
        style={[
          styles.referrerRow,
          {
            backgroundColor: isDark ? '#1c1917' : '#f8fafc',
            borderColor: isDark ? '#292524' : '#e2e8f0',
          },
        ]}
      >
        <Feather name="user-check" size={11} color={Brand.orange} />
        <Text
          style={[
            styles.referrerText,
            { color: isDark ? '#a8a29e' : '#64748b' },
          ]}
          numberOfLines={1}
        >
          Referred by{' '}
          <Text
            style={[
              styles.referrerName,
              { color: isDark ? '#f5f5f4' : '#0f172a' },
            ]}
          >
            {referrerName}
          </Text>
        </Text>
      </View>

      {/* Notes / Recommendation Snippet */}
      {referral.notes ? (
        <Text
          style={[
            styles.notesSnippet,
            { color: isDark ? '#a3a3a3' : '#64748b' },
          ]}
          numberOfLines={1}
        >
          "{referral.notes}"
        </Text>
      ) : null}

      {/* Bottom Meta Bar: Contact Info + Action Buttons */}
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
        <View style={styles.contactDetails}>
          {referral.phone ? (
            <TouchableOpacity
              style={styles.contactPill}
              onPress={handleCall}
              activeOpacity={0.7}
            >
              <Feather name="phone" size={11} color={Brand.orange} />
              <Text
                style={[
                  styles.contactText,
                  { color: isDark ? '#e5e5e5' : '#334155' },
                ]}
              >
                {referral.phone}
              </Text>
            </TouchableOpacity>
          ) : null}

          {referral.resumeUrl ? (
            <TouchableOpacity
              style={styles.resumePill}
              onPress={onDownloadResume || onPress}
              activeOpacity={0.75}
            >
              <Feather name="paperclip" size={11} color="#6366f1" />
              <Text style={styles.resumeText}>Resume</Text>
            </TouchableOpacity>
          ) : null}

          <View style={styles.dateMeta}>
            <Feather
              name="clock"
              size={11}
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
        </View>

        {/* Admin Quick Action Button: Status & Contacts */}
        <View style={styles.actionButtonGroup}>
          {referral.email ? (
            <TouchableOpacity
              style={[
                styles.iconBtn,
                { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
              ]}
              onPress={handleEmail}
              activeOpacity={0.7}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather
                name="mail"
                size={12}
                color={isDark ? '#d4d4d4' : '#475569'}
              />
            </TouchableOpacity>
          ) : null}

          <TouchableOpacity
            style={[
              styles.statusBtn,
              { backgroundColor: Brand.orange },
            ]}
            onPress={onUpdateStatus}
            activeOpacity={0.82}
          >
            <Feather name="edit-2" size={10} color="#ffffff" style={{ marginRight: 4 }} />
            <Text style={styles.statusBtnText}>Status</Text>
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
    marginBottom: 10,
  },
  nameSection: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 10,
  },
  avatarBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  avatarText: {
    color: Brand.orange,
    fontSize: 16,
    fontWeight: '800',
  },
  nameWrapper: {
    flex: 1,
  },
  candidateName: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: -0.2,
    marginBottom: 2,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  locationText: {
    fontSize: 12,
    fontWeight: '500',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  referrerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 8,
  },
  referrerText: {
    fontSize: 11,
    fontWeight: '500',
    flex: 1,
  },
  referrerName: {
    fontWeight: '700',
  },
  notesSnippet: {
    fontSize: 12,
    lineHeight: 16,
    fontStyle: 'italic',
    marginBottom: 10,
  },
  bottomMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
  },
  contactDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  contactPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  contactText: {
    fontSize: 11,
    fontWeight: '600',
  },
  resumePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: 'rgba(99, 102, 241, 0.1)',
  },
  resumeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#6366f1',
  },
  dateMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  dateText: {
    fontSize: 11,
    fontWeight: '500',
  },
  actionButtonGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconBtn: {
    width: 26,
    height: 26,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  statusBtnText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '700',
  },
});
