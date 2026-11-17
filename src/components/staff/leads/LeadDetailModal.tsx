// Breadcrumb: bas_mobile/src/components/staff/leads/LeadDetailModal.tsx

import React from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Linking,
  Platform,
  Alert,
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { CrmLead, crmLeadService } from '../../../services/crmLeadService';

export interface LeadDetailModalProps {
  visible: boolean;
  onClose: () => void;
  lead: CrmLead | null;
  onEdit: (lead: CrmLead) => void;
  onQualify: (lead: CrmLead) => void;
  onDisqualify: (lead: CrmLead) => void;
  onConvert: (lead: CrmLead) => void;
  onDelete: (lead: CrmLead) => void;
}

export const LeadDetailModal: React.FC<LeadDetailModalProps> = ({
  visible,
  onClose,
  lead,
  onEdit,
  onQualify,
  onDisqualify,
  onConvert,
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

  if (!lead) return null;

  const statusTheme = crmLeadService.getStatusTheme(lead.status);
  const createdDate = crmLeadService.formatDate(lead.createdAt);
  const updatedDate = crmLeadService.formatDate(lead.updatedAt);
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
          {/* Top Handle */}
          <View style={[styles.handle, { backgroundColor: isDark ? '#333333' : '#cbd5e1' }]} />

          {/* Header Row */}
          <View style={[styles.headerRow, { borderBottomColor: isDark ? '#262626' : '#f1f5f9' }]}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <View style={styles.headerIdRow}>
                <View style={[styles.idChip, { backgroundColor: isDark ? '#1f1f1f' : '#f1f5f9' }]}>
                  <Feather name="hash" size={10} color={isDark ? '#a3a3a3' : '#64748b'} />
                  <Text style={[styles.idChipText, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                    {displayId}
                  </Text>
                </View>
                <View style={[styles.statusBadge, { backgroundColor: statusTheme.bg, borderColor: statusTheme.border }]}>
                  <Text style={[styles.statusText, { color: statusTheme.color }]}>{statusTheme.label}</Text>
                </View>
              </View>

              <Text style={[styles.sheetTitle, { color: isDark ? '#ffffff' : '#0f172a' }]} numberOfLines={1}>
                {lead.name}
              </Text>
              {lead.companyName ? (
                <Text style={[styles.sheetSubTitle, { color: isDark ? '#a3a3a3' : '#64748b' }]} numberOfLines={1}>
                  {lead.companyName}
                </Text>
              ) : null}
            </View>

            <TouchableOpacity
              onPress={closeWithAnimation}
              style={[styles.closeBtn, { backgroundColor: isDark ? '#1e1e1e' : '#f1f5f9' }]}
            >
              <Feather name="x" size={16} color={isDark ? '#d4d4d4' : '#64748b'} />
            </TouchableOpacity>
          </View>

          {/* Quick Contact Action Bar */}
          <View style={[styles.quickBar, { borderBottomColor: isDark ? '#262626' : '#f1f5f9' }]}>
            <TouchableOpacity
              style={[styles.quickBtn, { backgroundColor: isDark ? '#1e293b' : '#eff6ff' }]}
              onPress={handleCall}
              disabled={!lead.phoneNumber}
            >
              <Feather name="phone" size={15} color="#3b82f6" />
              <Text style={[styles.quickBtnText, { color: '#3b82f6' }]}>Call</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.quickBtn, { backgroundColor: isDark ? '#2e1065' : '#faf5ff' }]}
              onPress={handleEmail}
              disabled={!lead.emailId}
            >
              <Feather name="mail" size={15} color="#a855f7" />
              <Text style={[styles.quickBtnText, { color: '#a855f7' }]}>Email</Text>
            </TouchableOpacity>
          </View>

          {/* Scrollable Details Body */}
          <ScrollView
            showsVerticalScrollIndicator={false}
            style={styles.body}
            contentContainerStyle={styles.bodyContent}
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
          >
            {/* Section: Contact & Identity */}
            <View style={[styles.detailSection, { backgroundColor: isDark ? '#181818' : '#f8fafc', borderColor: isDark ? '#262626' : '#e2e8f0' }]}>
              <Text style={[styles.sectionHeading, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
                CONTACT & LOCATION
              </Text>

              <View style={styles.detailRow}>
                <Text style={[styles.detailLabel, { color: isDark ? '#737373' : '#64748b' }]}>Phone</Text>
                <Text style={[styles.detailValue, { color: isDark ? '#ffffff' : '#0f172a' }]}>{lead.phoneNumber || '-'}</Text>
              </View>

              <View style={styles.detailRow}>
                <Text style={[styles.detailLabel, { color: isDark ? '#737373' : '#64748b' }]}>Email</Text>
                <Text style={[styles.detailValue, { color: isDark ? '#ffffff' : '#0f172a' }]}>{lead.emailId || '-'}</Text>
              </View>

              <View style={styles.detailRow}>
                <Text style={[styles.detailLabel, { color: isDark ? '#737373' : '#64748b' }]}>Company</Text>
                <Text style={[styles.detailValue, { color: isDark ? '#ffffff' : '#0f172a' }]}>{lead.companyName || '-'}</Text>
              </View>

              <View style={[styles.detailRow, { borderBottomWidth: 0 }]}>
                <Text style={[styles.detailLabel, { color: isDark ? '#737373' : '#64748b' }]}>Location</Text>
                <Text style={[styles.detailValue, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                  {[lead.city, lead.state, lead.country].filter(Boolean).join(', ') || '-'}
                </Text>
              </View>
            </View>

            {/* Section: Pipeline Details */}
            <View style={[styles.detailSection, { backgroundColor: isDark ? '#181818' : '#f8fafc', borderColor: isDark ? '#262626' : '#e2e8f0' }]}>
              <Text style={[styles.sectionHeading, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
                PIPELINE & TRACKING
              </Text>

              <View style={styles.detailRow}>
                <Text style={[styles.detailLabel, { color: isDark ? '#737373' : '#64748b' }]}>Status</Text>
                <Text style={[styles.detailValue, { color: statusTheme.color, fontWeight: '800' }]}>{lead.status}</Text>
              </View>

              <View style={styles.detailRow}>
                <Text style={[styles.detailLabel, { color: isDark ? '#737373' : '#64748b' }]}>Source</Text>
                <Text style={[styles.detailValue, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                  {lead.source?.name || lead.sourceName || 'Direct'}
                </Text>
              </View>

              <View style={styles.detailRow}>
                <Text style={[styles.detailLabel, { color: isDark ? '#737373' : '#64748b' }]}>Follow-ups</Text>
                <Text style={[styles.detailValue, { color: isDark ? '#ffffff' : '#0f172a' }]}>{lead.followupCount || 0}</Text>
              </View>

              <View style={[styles.detailRow, { borderBottomWidth: 0 }]}>
                <Text style={[styles.detailLabel, { color: isDark ? '#737373' : '#64748b' }]}>Created On</Text>
                <Text style={[styles.detailValue, { color: isDark ? '#ffffff' : '#0f172a' }]}>{createdDate}</Text>
              </View>
            </View>

            {/* Section: Notes */}
            {lead.notes ? (
              <View style={[styles.detailSection, { backgroundColor: isDark ? '#181818' : '#f8fafc', borderColor: isDark ? '#262626' : '#e2e8f0' }]}>
                <Text style={[styles.sectionHeading, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
                  REMARKS & NOTES
                </Text>
                <Text style={[styles.notesText, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                  {lead.notes}
                </Text>
              </View>
            ) : null}
          </ScrollView>

          {/* Bottom Actions Row */}
          <View style={[styles.bottomActionBar, { borderTopColor: isDark ? '#262626' : '#f1f5f9' }]}>
            {isNewOrContacted && (
              <>
                <TouchableOpacity
                  style={[styles.primaryActionBtn, { backgroundColor: '#10b981' }]}
                  onPress={() => {
                    closeWithAnimation();
                    onQualify(lead);
                  }}
                >
                  <Feather name="check" size={15} color="#ffffff" />
                  <Text style={styles.primaryActionBtnText}>Qualify</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.secondaryActionBtn, { borderColor: '#ef4444' }]}
                  onPress={() => {
                    closeWithAnimation();
                    onDisqualify(lead);
                  }}
                >
                  <Feather name="x" size={15} color="#ef4444" />
                  <Text style={[styles.secondaryActionBtnText, { color: '#ef4444' }]}>Disqualify</Text>
                </TouchableOpacity>
              </>
            )}

            {isQualifiable && (
              <TouchableOpacity
                style={[styles.primaryActionBtn, { backgroundColor: Brand.orange }]}
                onPress={() => {
                  closeWithAnimation();
                  onConvert(lead);
                }}
              >
                <Feather name="arrow-right-circle" size={15} color="#ffffff" />
                <Text style={styles.primaryActionBtnText}>Convert to Opportunity</Text>
              </TouchableOpacity>
            )}

            {isEditable && (
              <TouchableOpacity
                style={[styles.iconButton, { backgroundColor: isDark ? '#1f1f1f' : '#f1f5f9' }]}
                onPress={() => {
                  closeWithAnimation();
                  onEdit(lead);
                }}
                accessibilityLabel="Edit Lead"
              >
                <Feather name="edit-2" size={16} color={isDark ? '#ffffff' : '#0f172a'} />
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={[styles.iconButton, { backgroundColor: isDark ? 'rgba(239, 68, 68, 0.15)' : '#fee2e2' }]}
              onPress={() => {
                closeWithAnimation();
                onDelete(lead);
              }}
              accessibilityLabel="Delete Lead"
            >
              <Feather name="trash-2" size={16} color="#ef4444" />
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
    maxHeight: '88%',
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
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerIdRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  idChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  idChipText: {
    fontSize: 11,
    fontWeight: '700',
    fontFamily: 'monospace',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  sheetSubTitle: {
    fontSize: 13,
    fontWeight: '500',
    marginTop: 1,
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
    alignItems: 'center',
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
    height: 38,
    borderRadius: 10,
  },
  quickBtnText: {
    fontSize: 13,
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
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  sectionHeading: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
    marginBottom: 6,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 7,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(0,0,0,0.06)',
  },
  detailLabel: {
    fontSize: 12.5,
    fontWeight: '500',
  },
  detailValue: {
    fontSize: 12.5,
    fontWeight: '600',
    maxWidth: '65%',
    textAlign: 'right',
  },
  notesText: {
    fontSize: 12.5,
    lineHeight: 18,
    fontWeight: '500',
    marginTop: 2,
  },
  bottomActionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  primaryActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 42,
    borderRadius: 10,
  },
  primaryActionBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  secondaryActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    height: 42,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
  },
  secondaryActionBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  iconButton: {
    width: 42,
    height: 42,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

