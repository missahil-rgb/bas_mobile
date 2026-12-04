// Breadcrumb: bas_mobile/src/components/admin/clients/AdminClientCard.tsx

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
import { Brand } from '../../../constants/theme';
import { hapticFeedback } from '../../../utils/haptics';
import {
  ClientRecord,
  formatClientTypeLabel,
  getClientDisplayTitle,
  getClientFullName,
  getClientLevelTheme,
} from './adminClientService';

export interface AdminClientCardProps {
  client: ClientRecord;
  canEdit?: boolean;
  onPress: () => void;
  onEdit?: () => void;
  onToggleStatus?: () => void;
}

export const AdminClientCard: React.FC<AdminClientCardProps> = ({
  client,
  canEdit = true,
  onPress,
  onEdit,
  onToggleStatus,
}) => {
  const { isDark } = useTheme();
  const displayTitle = getClientDisplayTitle(client);
  const fullName = getClientFullName(client);
  const initial = displayTitle.charAt(0).toUpperCase() || 'C';
  const levelTheme = getClientLevelTheme(client.clientlevel);
  const isActive = (client.clientStatus || '').toUpperCase() === 'ACTIVE';
  const gstCount = client.gstProfiles?.length || 0;
  const locationStr = [client.city, client.state].filter(Boolean).join(', ');

  const handleCall = () => {
    if (client.phoneNumber) {
      Linking.openURL(`tel:${client.phoneNumber}`).catch(() => {});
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
      onPress={() => {
        hapticFeedback.selection();
        onPress();
      }}
      activeOpacity={0.78}
    >
      {/* Top Row matching AdminReferralCard */}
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
                styles.clientName,
                { color: isDark ? '#ffffff' : '#0f172a' },
              ]}
              numberOfLines={1}
            >
              {displayTitle}
            </Text>

            <View style={styles.subMetaRow}>
              <Text
                style={[
                  styles.displayIdText,
                  { color: Brand.orange },
                ]}
              >
                {client.displayId || 'CLIENT'}
              </Text>
              {client.companyName ? (
                <Text
                  style={[
                    styles.contactPersonText,
                    { color: isDark ? '#8c8c8c' : '#64748b' },
                  ]}
                  numberOfLines={1}
                >
                  • {fullName}
                </Text>
              ) : null}
            </View>
          </View>
        </View>

        <Feather
          name="chevron-right"
          size={18}
          color={isDark ? '#737373' : '#94a3b8'}
        />
      </View>

      {/* Info Strip */}
      <View
        style={[
          styles.metaStrip,
          {
            backgroundColor: isDark ? '#1c1917' : '#f8fafc',
            borderColor: isDark ? '#292524' : '#e2e8f0',
          },
        ]}
      >
        <View style={styles.metaChipWrap}>
          <View
            style={[
              styles.levelPill,
              {
                backgroundColor: isDark ? levelTheme.darkBg : levelTheme.bg,
                borderColor: isDark ? levelTheme.darkBorder : levelTheme.border,
              },
            ]}
          >
            <Feather
              name="award"
              size={10}
              color={isDark ? levelTheme.darkColor : levelTheme.color}
            />
            <Text
              style={[
                styles.levelText,
                { color: isDark ? levelTheme.darkColor : levelTheme.color },
              ]}
            >
              {levelTheme.label}
            </Text>
          </View>

          <Text
            style={[
              styles.stripTypeText,
              { color: isDark ? '#d4d4d4' : '#334155' },
            ]}
            numberOfLines={1}
          >
            {formatClientTypeLabel(client.clientType)}
          </Text>

          {client.fileNo ? (
            <Text
              style={[
                styles.stripFileText,
                { color: isDark ? '#a8a29e' : '#64748b' },
              ]}
            >
              • #{client.fileNo}
            </Text>
          ) : null}

          {gstCount > 0 ? (
            <View style={styles.gstPill}>
              <Feather name="file-text" size={10} color="#6366f1" />
              <Text style={styles.gstText}>
                {gstCount} GST{gstCount > 1 ? 's' : ''}
              </Text>
            </View>
          ) : null}
        </View>

        {(locationStr || client.phoneNumber) ? (
          <View style={styles.locationPhoneRow}>
            {locationStr ? (
              <View style={styles.locationRow}>
                <Feather
                  name="map-pin"
                  size={10}
                  color={isDark ? '#737373' : '#94a3b8'}
                />
                <Text
                  style={[
                    styles.locationText,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                  numberOfLines={1}
                >
                  {locationStr}
                </Text>
              </View>
            ) : <View />}

            {client.phoneNumber ? (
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
                  {client.phoneNumber}
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>
        ) : null}
      </View>

      {/* Bottom Action Bar matching Employee Directory & Departments cards */}
      {canEdit && (onEdit || onToggleStatus) ? (
        <View
          style={[
            styles.cardFooter,
            {
              borderTopColor: isDark ? '#1f1f1f' : '#f1f5f9',
            },
          ]}
        >
          {onEdit ? (
            <TouchableOpacity
              style={[
                styles.editPillBtn,
                {
                  backgroundColor: isDark
                    ? 'rgba(249, 115, 22, 0.12)'
                    : '#fff7ed',
                  borderColor: isDark
                    ? 'rgba(249, 115, 22, 0.30)'
                    : '#ffedd5',
                },
              ]}
              onPress={() => {
                hapticFeedback.selection();
                onEdit();
              }}
              activeOpacity={0.7}
              hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
            >
              <Feather name="edit-2" size={12} color={Brand.orange} />
              <Text style={[styles.editPillText, { color: Brand.orange }]}>
                Edit
              </Text>
            </TouchableOpacity>
          ) : (
            <View />
          )}

          {onToggleStatus ? (
            <TouchableOpacity
              style={[
                styles.statusActionBtn,
                {
                  borderColor: isActive
                    ? 'rgba(239, 68, 68, 0.4)'
                    : '#10b981',
                  backgroundColor: isActive
                    ? isDark
                      ? 'rgba(239, 68, 68, 0.12)'
                      : '#fef2f2'
                    : isDark
                      ? 'rgba(16, 185, 129, 0.12)'
                      : '#ecfdf5',
                },
              ]}
              onPress={() => {
                hapticFeedback.selection();
                onToggleStatus();
              }}
              activeOpacity={0.7}
            >
              <Feather
                name={isActive ? 'user-x' : 'user-check'}
                size={12}
                color={isActive ? '#ef4444' : '#10b981'}
              />
              <Text
                style={[
                  styles.statusActionText,
                  { color: isActive ? '#ef4444' : '#10b981' },
                ]}
              >
                {isActive ? 'Deactivate' : 'Activate'}
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>
      ) : null}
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
    fontSize: 15,
    fontWeight: '800',
    color: Brand.orange,
  },
  nameWrapper: {
    flex: 1,
  },
  clientName: {
    fontSize: 14.5,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  subMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 2,
  },
  displayIdText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  contactPersonText: {
    fontSize: 11,
    fontWeight: '600',
    flex: 1,
  },
  metaStrip: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 10,
    gap: 5,
  },
  metaChipWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  levelPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  levelText: {
    fontSize: 9.5,
    fontWeight: '800',
  },
  stripTypeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  stripFileText: {
    fontSize: 11,
    fontWeight: '600',
  },
  locationPhoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flex: 1,
  },
  locationText: {
    fontSize: 11,
    fontWeight: '600',
  },
  contactPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  contactText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  gstPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: 'rgba(99, 102, 241, 0.12)',
  },
  gstText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#6366f1',
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 10,
    gap: 8,
  },
  editPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 14,
    borderWidth: 1,
  },
  editPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  statusActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 14,
    borderWidth: 1,
  },
  statusActionText: {
    fontSize: 11,
    fontWeight: '700',
  },
});

