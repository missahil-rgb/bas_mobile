// Breadcrumb: bas_mobile/src/components/staff/contacts/ContactDetailModal.tsx

import React from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Linking,
  Alert,
  Platform,
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { CrmContact } from '../../../services/crmContactService';

interface ContactDetailModalProps {
  visible: boolean;
  onClose: () => void;
  contact: CrmContact | null;
  onEdit: (contact: CrmContact) => void;
  onDelete: (id: string) => void;
}

export const ContactDetailModal: React.FC<ContactDetailModalProps> = ({
  visible,
  onClose,
  contact,
  onEdit,
  onDelete,
}) => {
  const { isDark } = useTheme();

  const {
    translateY,
    panResponder,
    closeWithAnimation,
    handleBackdropPress,
    handleScroll,
    handleScrollEndDrag,
  } = useBottomSheetDismiss({
    visible,
    onClose,
  });

  if (!contact) return null;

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
    '-';

  const isClient = Boolean(contact.client || contact.clientName);

  const createdDate = contact.createdAt
    ? new Date(contact.createdAt).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : '-';

  const handleCall = () => {
    if (!contact.phoneNumber) return;
    Linking.openURL(`tel:${contact.phoneNumber}`).catch(() => {
      Alert.alert('Error', 'Unable to initiate phone call.');
    });
  };

  const handleEmail = () => {
    if (!contact.emailId) return;
    Linking.openURL(`mailto:${contact.emailId}`).catch(() => {
      Alert.alert('Error', 'Unable to open mail client.');
    });
  };

  const handleDeleteConfirm = () => {
    Alert.alert(
      'Delete Contact',
      `Are you sure you want to permanently delete ${fullName} from contacts?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            closeWithAnimation();
            onDelete(contact.id);
          },
        },
      ]
    );
  };

  const initials = fullName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('') || 'C';

  return (
    <Modal visible={visible} animationType="none" transparent onRequestClose={closeWithAnimation}>
      <View style={styles.overlay}>
        <TouchableOpacity style={styles.dismissArea} activeOpacity={1} onPress={handleBackdropPress} />

        <Animated.View
          style={[
            styles.sheet,
            {
              backgroundColor: isDark ? '#121212' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
              transform: [{ translateY }],
            },
          ]}
          {...panResponder.panHandlers}
        >
          {/* Top Sheet Handle */}
          <View style={[styles.handle, { backgroundColor: isDark ? '#333333' : '#cbd5e1' }]} />

          {/* Header Row */}
          <View style={[styles.headerRow, { borderBottomColor: isDark ? '#262626' : '#f1f5f9' }]}>
            <View style={styles.headerInfoArea}>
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
                <Text style={[styles.sheetTitle, { color: isDark ? '#ffffff' : '#0f172a' }]} numberOfLines={1}>
                  {fullName}
                </Text>
                {contact.designation ? (
                  <Text style={[styles.sheetSubtitle, { color: '#059669' }]} numberOfLines={1}>
                    {contact.designation}
                  </Text>
                ) : null}
              </View>
            </View>

            <TouchableOpacity
              onPress={closeWithAnimation}
              style={[styles.closeBtn, { backgroundColor: isDark ? '#1e1e1e' : '#f1f5f9' }]}
            >
              <Feather name="x" size={16} color={isDark ? '#d4d4d4' : '#64748b'} />
            </TouchableOpacity>
          </View>

          {/* Quick Action Bar (Call & Email) */}
          <View style={[styles.quickBar, { borderBottomColor: isDark ? '#262626' : '#f1f5f9' }]}>
            <TouchableOpacity
              style={[
                styles.quickBtn,
                {
                  backgroundColor: isDark ? 'rgba(59, 130, 246, 0.12)' : '#eff6ff',
                  opacity: contact.phoneNumber ? 1 : 0.4,
                },
              ]}
              onPress={handleCall}
              disabled={!contact.phoneNumber}
            >
              <Feather name="phone-call" size={15} color="#3b82f6" />
              <Text style={[styles.quickBtnText, { color: '#3b82f6' }]}>Call Direct</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.quickBtn,
                {
                  backgroundColor: isDark ? 'rgba(168, 85, 247, 0.12)' : '#faf5ff',
                  opacity: contact.emailId ? 1 : 0.4,
                },
              ]}
              onPress={handleEmail}
              disabled={!contact.emailId}
            >
              <Feather name="mail" size={15} color="#a855f7" />
              <Text style={[styles.quickBtnText, { color: '#a855f7' }]}>Send Email</Text>
            </TouchableOpacity>
          </View>

          {/* Details Scroll Body */}
          <ScrollView
            showsVerticalScrollIndicator={false}
            style={styles.body}
            contentContainerStyle={styles.bodyContent}
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
          >
            {/* Section 1: Contact Information */}
            <View
              style={[
                styles.detailSection,
                {
                  backgroundColor: isDark ? '#181818' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <Text style={[styles.sectionHeading, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
                CONTACT DETAILS
              </Text>

              <View style={styles.detailRow}>
                <Text style={[styles.detailLabel, { color: isDark ? '#737373' : '#64748b' }]}>Mobile</Text>
                <TouchableOpacity
                  onPress={handleCall}
                  disabled={!contact.phoneNumber}
                  style={styles.clickableValue}
                >
                  <Text
                    style={[
                      styles.detailValue,
                      { color: contact.phoneNumber ? '#3b82f6' : isDark ? '#737373' : '#94a3b8' },
                    ]}
                  >
                    {contact.phoneNumber || 'Not provided'}
                  </Text>
                  {contact.phoneNumber && <Feather name="external-link" size={12} color="#3b82f6" />}
                </TouchableOpacity>
              </View>

              <View style={styles.detailRow}>
                <Text style={[styles.detailLabel, { color: isDark ? '#737373' : '#64748b' }]}>Email</Text>
                <TouchableOpacity
                  onPress={handleEmail}
                  disabled={!contact.emailId}
                  style={styles.clickableValue}
                >
                  <Text
                    style={[
                      styles.detailValue,
                      { color: contact.emailId ? '#a855f7' : isDark ? '#737373' : '#94a3b8' },
                    ]}
                  >
                    {contact.emailId || 'Not provided'}
                  </Text>
                  {contact.emailId && <Feather name="external-link" size={12} color="#a855f7" />}
                </TouchableOpacity>
              </View>

              {contact.gender && contact.gender !== 'ALL' && (
                <View style={[styles.detailRow, { borderBottomWidth: 0 }]}>
                  <Text style={[styles.detailLabel, { color: isDark ? '#737373' : '#64748b' }]}>Gender</Text>
                  <Text style={[styles.detailValue, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                    {contact.gender}
                  </Text>
                </View>
              )}
            </View>

            {/* Section 2: Organization & Entity */}
            <View
              style={[
                styles.detailSection,
                {
                  backgroundColor: isDark ? '#181818' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <Text style={[styles.sectionHeading, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
                ORGANIZATION & ROLE
              </Text>

              <View style={styles.detailRow}>
                <Text style={[styles.detailLabel, { color: isDark ? '#737373' : '#64748b' }]}>Linked Entity</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Feather
                    name={isClient ? 'user' : 'briefcase'}
                    size={12}
                    color={isClient ? '#6366f1' : Brand.orange}
                  />
                  <Text style={[styles.detailValue, { color: isDark ? '#ffffff' : '#0f172a', fontWeight: '700' }]}>
                    {linkedEntityName}
                  </Text>
                </View>
              </View>

              <View style={styles.detailRow}>
                <Text style={[styles.detailLabel, { color: isDark ? '#737373' : '#64748b' }]}>Designation</Text>
                <Text style={[styles.detailValue, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                  {contact.designation || '-'}
                </Text>
              </View>

              <View style={[styles.detailRow, { borderBottomWidth: 0 }]}>
                <Text style={[styles.detailLabel, { color: isDark ? '#737373' : '#64748b' }]}>Added On</Text>
                <Text style={[styles.detailValue, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                  {createdDate}
                </Text>
              </View>
            </View>

            {/* Section 3: Notes / Background */}
            {contact.notes ? (
              <View
                style={[
                  styles.detailSection,
                  {
                    backgroundColor: isDark ? '#181818' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <Text style={[styles.sectionHeading, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
                  NOTES & BACKGROUND
                </Text>
                <Text style={[styles.notesText, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                  {contact.notes}
                </Text>
              </View>
            ) : null}
          </ScrollView>

          {/* Action Footer */}
          <View style={[styles.footer, { borderTopColor: isDark ? '#262626' : '#f1f5f9' }]}>
            <TouchableOpacity
              style={[styles.deleteBtn, { backgroundColor: isDark ? 'rgba(239, 68, 68, 0.12)' : '#fef2f2' }]}
              onPress={handleDeleteConfirm}
            >
              <Feather name="trash-2" size={15} color="#ef4444" />
              <Text style={styles.deleteBtnText}>Delete</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.editBtn, { backgroundColor: '#059669' }]}
              onPress={() => {
                closeWithAnimation();
                onEdit(contact);
              }}
            >
              <Feather name="edit-2" size={15} color="#ffffff" />
              <Text style={styles.editBtnText}>Edit Contact</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  dismissArea: {
    flex: 1,
  },
  sheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
    borderBottomWidth: 0,
    maxHeight: '90%',
    paddingBottom: Platform.OS === 'ios' ? 24 : 14,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: 8,
    marginBottom: 4,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerInfoArea: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
    paddingRight: 10,
  },
  avatarCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 16,
    fontWeight: '800',
  },
  sheetTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  sheetSubtitle: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickBar: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  quickBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: 8,
  },
  quickBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  body: {
    paddingHorizontal: 20,
  },
  bodyContent: {
    paddingVertical: 14,
    gap: 12,
  },
  detailSection: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
  },
  sectionHeading: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(150, 150, 150, 0.1)',
  },
  detailLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  detailValue: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  clickableValue: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  notesText: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 42,
    paddingHorizontal: 16,
    borderRadius: 10,
  },
  deleteBtnText: {
    color: '#ef4444',
    fontSize: 13,
    fontWeight: '700',
  },
  editBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 42,
    borderRadius: 10,
  },
  editBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
});

