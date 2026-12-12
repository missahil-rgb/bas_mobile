// Breadcrumb: bas_mobile/src/components/staff/leads/LeadCard.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Linking, Alert } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { CrmLead, crmLeadService } from '../../../services/crmLeadService';

export interface LeadCardProps {
  lead: CrmLead;
  index: number;
  onPress: () => void;
  onEdit: () => void;
  onQualify: () => void;
  onDisqualify: () => void;
  onConvert: () => void;
  onDelete?: () => void;
}

export const LeadCard: React.FC<LeadCardProps> = ({
  lead,
  index,
  onPress,
  onEdit,
  onQualify,
  onDisqualify,
  onConvert,
  onDelete,
}) => {
  const { isDark } = useTheme();

  const statusTheme = crmLeadService.getStatusTheme(lead.status);
  const formattedDate = crmLeadService.formatDate(lead.createdAt);
  const displayId = lead.displayId || lead.id?.substring(0, 8).toUpperCase() || 'LEAD';

  const handleCall = () => {
    if (lead.phoneNumber) {
      Linking.openURL(`tel:${lead.phoneNumber}`).catch(() => {
        Alert.alert('Call Failed', 'Unable to initiate call.');
      });
    }
  };

  const handleEmail = () => {
    if (lead.emailId) {
      Linking.openURL(`mailto:${lead.emailId}`).catch(() => {
        Alert.alert('Email Failed', 'Unable to open mail client.');
      });
    }
  };

  const isNewOrContacted = lead.status === 'NEW' || lead.status === 'CONTACTED';
  const isQualifiable = lead.status === 'QUALIFIED' || lead.status === 'CONTACTED';
  const isEditable = lead.status !== 'DISQUALIFIED' && lead.status !== 'CONVERTED';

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
      <TouchableOpacity
        onPress={onPress}
        activeOpacity={0.72}
        accessibilityRole="button"
        accessibilityLabel={`View details for ${lead.name}`}
      >
        {/* 1. Top Meta Row: S.No + Lead ID + Status Badge */}
        <View style={styles.topRow}>
          <View style={styles.idGroup}>
            <View
              style={[
                styles.snoBadge,
                { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
              ]}
            >
              <Text style={[styles.snoText, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
                #{index + 1}
              </Text>
            </View>
            <View
              style={[
                styles.leadIdBadge,
                { backgroundColor: isDark ? '#1f1f1f' : '#f8fafc', borderColor: isDark ? '#333333' : '#e2e8f0' },
              ]}
            >
              <Feather name="hash" size={10} color={isDark ? '#a3a3a3' : '#64748b'} />
              <Text style={[styles.leadIdText, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                {displayId}
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.statusBadge,
              {
                backgroundColor: statusTheme.bg,
                borderColor: statusTheme.border,
              },
            ]}
          >
            <Text style={[styles.statusText, { color: statusTheme.color }]}>
              {statusTheme.label}
            </Text>
          </View>
        </View>

        {/* 2. Lead Name & Company */}
        <View style={styles.mainInfo}>
          <Text
            style={[
              styles.leadName,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
            numberOfLines={1}
          >
            {lead.name}
          </Text>

          {lead.companyName ? (
            <View style={styles.companyRow}>
              <Feather name="briefcase" size={11} color={Brand.orange} />
              <Text
                style={[
                  styles.companyText,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
                numberOfLines={1}
              >
                {lead.companyName}
              </Text>
            </View>
          ) : null}
        </View>
      </TouchableOpacity>

      {/* 3. Contact Info Row */}
      {(lead.phoneNumber || lead.emailId) ? (
        <View style={[styles.contactRow, { borderTopColor: isDark ? '#1f1f1f' : '#f1f5f9' }]}>
          {lead.phoneNumber ? (
            <TouchableOpacity
              style={styles.contactItem}
              onPress={handleCall}
              activeOpacity={0.7}
            >
              <View style={[styles.contactIconBox, { backgroundColor: isDark ? '#1e293b' : '#eff6ff' }]}>
                <Feather name="phone" size={10} color="#3b82f6" />
              </View>
              <Text style={[styles.contactText, { color: isDark ? '#cbd5e1' : '#334155' }]} numberOfLines={1}>
                {lead.phoneNumber}
              </Text>
            </TouchableOpacity>
          ) : null}

          {lead.emailId ? (
            <TouchableOpacity
              style={styles.contactItem}
              onPress={handleEmail}
              activeOpacity={0.7}
            >
              <View style={[styles.contactIconBox, { backgroundColor: isDark ? '#2e1065' : '#faf5ff' }]}>
                <Feather name="mail" size={10} color="#a855f7" />
              </View>
              <Text style={[styles.contactText, { color: isDark ? '#cbd5e1' : '#334155' }]} numberOfLines={1}>
                {lead.emailId}
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>
      ) : null}

      {/* 4. Footer Row: Date & Contextual Actions */}
      <View style={[styles.footerRow, { borderTopColor: isDark ? '#1f1f1f' : '#f1f5f9' }]}>
        <TouchableOpacity
          style={styles.dateCol}
          onPress={onPress}
          activeOpacity={0.7}
        >
          <Feather name="calendar" size={11} color={isDark ? '#737373' : '#94a3b8'} />
          <Text style={[styles.dateText, { color: isDark ? '#737373' : '#94a3b8' }]}>
            {formattedDate}
          </Text>
        </TouchableOpacity>

        <View style={styles.actionsCol}>
          {/* Quick Qualify & Disqualify for NEW / CONTACTED */}
          {isNewOrContacted && (
            <>
              <TouchableOpacity
                style={[styles.miniActionBtn, { backgroundColor: isDark ? 'rgba(16, 185, 129, 0.15)' : '#ecfdf5' }]}
                onPress={onQualify}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                accessibilityLabel="Qualify Lead"
                activeOpacity={0.7}
              >
                <Feather name="check" size={13} color="#10b981" />
                <Text style={[styles.miniActionText, { color: '#10b981' }]}>Qualify</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.miniActionBtn, { backgroundColor: isDark ? 'rgba(239, 68, 68, 0.15)' : '#fef2f2' }]}
                onPress={onDisqualify}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                accessibilityLabel="Disqualify Lead"
                activeOpacity={0.7}
              >
                <Feather name="x" size={13} color="#ef4444" />
                <Text style={[styles.miniActionText, { color: '#ef4444' }]}>Disqualify</Text>
              </TouchableOpacity>
            </>
          )}

          {/* Quick Convert for QUALIFIED / CONTACTED */}
          {isQualifiable && (
            <TouchableOpacity
              style={[styles.convertBtn, { backgroundColor: isDark ? primaryAlpha(0.15) : Brand.orangeBg, borderColor: Brand.orange }]}
              onPress={onConvert}
              activeOpacity={0.8}
            >
              <Text style={styles.convertBtnText}>Convert</Text>
            </TouchableOpacity>
          )}

          {/* Edit Button */}
          {isEditable && (
            <TouchableOpacity
              style={[styles.iconActionBtn, { backgroundColor: isDark ? '#262626' : '#f1f5f9' }]}
              onPress={onEdit}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
              activeOpacity={0.7}
            >
              <Feather name="edit-2" size={12} color={isDark ? '#d4d4d4' : '#475569'} />
            </TouchableOpacity>
          )}

          <TouchableOpacity onPress={onPress} activeOpacity={0.7} hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}>
            <Feather name="chevron-right" size={15} color={isDark ? '#525252' : '#cbd5e1'} style={{ marginLeft: 2 }} />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginBottom: 8,
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 9,
    paddingHorizontal: 12,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 5,
  },
  idGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  snoBadge: {
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 4,
  },
  snoText: {
    fontSize: 9.5,
    fontWeight: '700',
  },
  leadIdBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 4,
    borderWidth: 1,
  },
  leadIdText: {
    fontSize: 10.5,
    fontWeight: '700',
    fontFamily: 'monospace',
  },
  statusBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 9.5,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  mainInfo: {
    marginBottom: 4,
  },
  leadName: {
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: -0.2,
    marginBottom: 1,
  },
  companyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 1,
  },
  companyText: {
    fontSize: 11.5,
    fontWeight: '500',
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
    paddingTop: 5,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  contactIconBox: {
    width: 17,
    height: 17,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contactText: {
    fontSize: 11,
    fontWeight: '500',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
    paddingTop: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  dateCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dateText: {
    fontSize: 10.5,
    fontWeight: '500',
  },
  actionsCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  miniActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 5,
  },
  miniActionText: {
    fontSize: 10,
    fontWeight: '700',
  },
  convertBtn: {
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 5,
    borderWidth: 1,
  },
  convertBtnText: {
    color: Brand.orange,
    fontSize: 10.5,
    fontWeight: '700',
  },
  iconActionBtn: {
    width: 22,
    height: 22,
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

