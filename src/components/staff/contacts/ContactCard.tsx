// Breadcrumb: bas_mobile/src/components/staff/contacts/ContactCard.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Linking, Alert } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { CrmContact } from '../../../services/crmContactService';

interface ContactCardProps {
  contact: CrmContact;
  index: number;
  onPress: () => void;
  onEdit: () => void;
  onDelete?: () => void;
}

export const ContactCard: React.FC<ContactCardProps> = ({
  contact,
  index,
  onPress,
  onEdit,
  onDelete,
}) => {
  const { isDark } = useTheme();

  const fullName =
    contact.name ||
    `${contact.firstName || ''} ${contact.lastName || ''}`.trim() ||
    'Unnamed Contact';

  const linkedEntityName =
    contact.client?.companyName ||
    (contact.client
      ? `${contact.client.firstName || ''} ${contact.client.lastName || ''}`.trim()
      : '') ||
    contact.account?.name ||
    contact.clientName ||
    contact.accountName ||
    '';

  const isClient = Boolean(contact.client || contact.clientName);

  const handleCall = () => {
    if (!contact.phoneNumber) {
      Alert.alert('Notice', 'No phone number available for this contact.');
      return;
    }
    Linking.openURL(`tel:${contact.phoneNumber}`).catch(() => {
      Alert.alert('Error', 'Unable to initiate phone call.');
    });
  };

  const handleEmail = () => {
    if (!contact.emailId) {
      Alert.alert('Notice', 'No email address available for this contact.');
      return;
    }
    Linking.openURL(`mailto:${contact.emailId}`).catch(() => {
      Alert.alert('Error', 'Unable to open mail application.');
    });
  };

  const handleDelete = () => {
    Alert.alert(
      'Delete Contact',
      `Are you sure you want to permanently delete ${fullName} from contacts?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            onDelete?.();
          },
        },
      ]
    );
  };

  // Avatar Initials
  const initials = fullName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('') || 'C';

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
      activeOpacity={0.85}
    >
      {/* Top Meta Row */}
      <View style={styles.topMetaRow}>
        <View style={styles.leftMeta}>
          <View
            style={[
              styles.avatarCircle,
              {
                backgroundColor: isDark ? '#1f2937' : '#ecfdf5',
                borderColor: isDark ? '#374151' : '#a7f3d0',
              },
            ]}
          >
            <Text style={[styles.avatarText, { color: isDark ? '#34d399' : '#059669' }]}>
              {initials}
            </Text>
          </View>

          <View style={{ flex: 1 }}>
            <View style={styles.nameRow}>
              <Text
                style={[styles.fullName, { color: isDark ? '#ffffff' : '#0f172a' }]}
                numberOfLines={1}
              >
                {fullName}
              </Text>
              {contact.gender && contact.gender !== 'ALL' && (
                <View
                  style={[
                    styles.genderBadge,
                    { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
                  ]}
                >
                  <Text
                    style={[styles.genderBadgeText, { color: isDark ? '#a3a3a3' : '#64748b' }]}
                  >
                    {contact.gender}
                  </Text>
                </View>
              )}
            </View>

            {contact.designation ? (
              <View style={styles.designationRow}>
                <Text
                  style={[styles.designationText, { color: '#059669' }]}
                  numberOfLines={1}
                >
                  {contact.designation}
                </Text>
              </View>
            ) : null}
          </View>
        </View>

        <View
          style={[
            styles.indexBadge,
            { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
          ]}
        >
          <Text style={[styles.indexText, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
            #{index + 1}
          </Text>
        </View>
      </View>

      {/* Linked Entity Chip */}
      {linkedEntityName ? (
        <View
          style={[
            styles.linkedEntityRow,
            {
              backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
        >
          <Feather
            name={isClient ? 'user' : 'briefcase'}
            size={12}
            color={isClient ? '#6366f1' : Brand.orange}
            style={{ marginRight: 6 }}
          />
          <Text
            style={[styles.linkedEntityText, { color: isDark ? '#d4d4d4' : '#334155' }]}
            numberOfLines={1}
          >
            {linkedEntityName}
          </Text>
        </View>
      ) : null}

      {/* Contact Details (Phone & Email) */}
      <View style={styles.contactDetailsRow}>
        {contact.phoneNumber ? (
          <TouchableOpacity
            style={styles.detailItem}
            onPress={handleCall}
            activeOpacity={0.7}
          >
            <Feather name="phone" size={12} color="#3b82f6" />
            <Text style={[styles.detailItemText, { color: '#3b82f6' }]} numberOfLines={1}>
              {contact.phoneNumber}
            </Text>
          </TouchableOpacity>
        ) : null}

        {contact.emailId ? (
          <TouchableOpacity
            style={styles.detailItem}
            onPress={handleEmail}
            activeOpacity={0.7}
          >
            <Feather name="mail" size={12} color="#a855f7" />
            <Text style={[styles.detailItemText, { color: '#a855f7' }]} numberOfLines={1}>
              {contact.emailId}
            </Text>
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Action Buttons Row */}
      <View
        style={[
          styles.actionRow,
          { borderTopColor: isDark ? '#1f1f1f' : '#f1f5f9' },
        ]}
      >
        <TouchableOpacity
          style={[
            styles.actionBtn,
            styles.callActionBtn,
            {
              backgroundColor: isDark ? 'rgba(59, 130, 246, 0.12)' : '#eff6ff',
              opacity: contact.phoneNumber ? 1 : 0.4,
            },
          ]}
          onPress={handleCall}
          disabled={!contact.phoneNumber}
        >
          <Feather name="phone-call" size={13} color="#3b82f6" />
          <Text style={[styles.actionBtnText, { color: '#3b82f6' }]}>Call</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.actionBtn,
            styles.emailActionBtn,
            {
              backgroundColor: isDark ? 'rgba(168, 85, 247, 0.12)' : '#faf5ff',
              opacity: contact.emailId ? 1 : 0.4,
            },
          ]}
          onPress={handleEmail}
          disabled={!contact.emailId}
        >
          <Feather name="mail" size={13} color="#a855f7" />
          <Text style={[styles.actionBtnText, { color: '#a855f7' }]}>Email</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.actionBtn,
            styles.editActionBtn,
            { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
          ]}
          onPress={onEdit}
        >
          <Feather name="edit-2" size={13} color={isDark ? '#d4d4d4' : '#64748b'} />
          <Text style={[styles.actionBtnText, { color: isDark ? '#d4d4d4' : '#475569' }]}>
            Edit
          </Text>
        </TouchableOpacity>

        {onDelete ? (
          <TouchableOpacity
            style={[
              styles.actionBtn,
              styles.deleteActionBtn,
              { backgroundColor: isDark ? 'rgba(239, 68, 68, 0.12)' : '#fef2f2' },
            ]}
            onPress={handleDelete}
          >
            <Feather name="trash-2" size={13} color="#ef4444" />
            <Text style={[styles.actionBtnText, { color: '#ef4444' }]}>
              Delete
            </Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginBottom: 10,
    borderRadius: 15,
    borderWidth: 1,
    padding: 14,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  topMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  leftMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    marginRight: 6,
  },
  avatarCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 14,
    fontWeight: '800',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  fullName: {
    fontSize: 14.5,
    fontWeight: '800',
  },
  genderBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
  },
  genderBadgeText: {
    fontSize: 9.5,
    fontWeight: '700',
  },
  designationRow: {
    marginTop: 2,
  },
  designationText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  indexBadge: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  indexText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  linkedEntityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 8,
  },
  linkedEntityText: {
    fontSize: 11.5,
    fontWeight: '600',
    flex: 1,
  },
  contactDetailsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 10,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  detailItemText: {
    fontSize: 12,
    fontWeight: '600',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
  },
  callActionBtn: {
    flex: 1,
  },
  emailActionBtn: {
    flex: 1,
  },
  editActionBtn: {
    paddingHorizontal: 11,
  },
  deleteActionBtn: {
    paddingHorizontal: 11,
  },
  actionBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
});

