// Breadcrumb: bas_mobile/src/components/staff/referral/ReferralCard.tsx

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Linking,
  Platform,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { ReferralCandidate, referralService } from './referralService';

export interface ReferralCardProps {
  referral: ReferralCandidate;
  onPress: () => void;
}

export const ReferralCard: React.FC<ReferralCardProps> = ({
  referral,
  onPress,
}) => {
  const { isDark } = useTheme();

  const statusTheme = referralService.getStatusTheme(referral.currentStatus);
  const relativeDate = referralService.getRelativeTime(referral.createdAt);

  const initial = (referral.fullName || 'C').charAt(0).toUpperCase();

  const handleCall = () => {
    if (referral.phone) {
      Linking.openURL(`tel:${referral.phone}`).catch(() => {});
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

      {/* Recommendation Snippet */}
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

      {/* Meta Bar: Phone / Email / Date */}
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
            <View style={styles.resumePill}>
              <Feather name="paperclip" size={11} color="#6366f1" />
              <Text style={styles.resumeText}>Resume</Text>
            </View>
          ) : null}
        </View>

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
    shadowRadius: 6,
    elevation: 1,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  nameSection: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 8,
  },
  avatarBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  avatarText: {
    fontSize: 16,
    fontWeight: '800',
    color: Brand.orange,
  },
  nameWrapper: {
    flex: 1,
  },
  candidateName: {
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 2,
  },
  locationText: {
    fontSize: 11,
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
    gap: 10,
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
    gap: 4,
  },
  dateText: {
    fontSize: 11,
    fontWeight: '500',
  },
});

