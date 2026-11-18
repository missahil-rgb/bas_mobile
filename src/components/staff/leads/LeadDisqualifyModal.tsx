// Breadcrumb: bas_mobile/src/components/staff/leads/LeadDisqualifyModal.tsx

import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Platform,
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { CrmLead, crmLeadService } from '../../../services/crmLeadService';

export interface LeadDisqualifyModalProps {
  visible: boolean;
  onClose: () => void;
  lead: CrmLead | null;
  apiUrl: string;
  token: string;
  currentUserEmployeeId?: string;
  currentUserName?: string;
  currentUserDesignation?: string;
  onSuccess: () => void;
}

export const LeadDisqualifyModal: React.FC<LeadDisqualifyModalProps> = ({
  visible,
  onClose,
  lead,
  apiUrl,
  token,
  currentUserEmployeeId,
  currentUserName,
  currentUserDesignation,
  onSuccess,
}) => {
  const { isDark } = useTheme();

  const {
    translateY,
    panResponder,
    closeWithAnimation,
    handleBackdropPress,
  } = useBottomSheetDismiss({
    visible,
    onClose,
  });

  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (visible) {
      setReason('');
    }
  }, [visible]);

  if (!lead) return null;

  const handleDisqualify = async () => {
    if (!reason.trim()) {
      Alert.alert('Validation Error', 'Please provide a reason for disqualification.');
      return;
    }
    if (!apiUrl || !token) return;

    setSubmitting(true);
    try {
      await crmLeadService.disqualifyLead(apiUrl, token, lead.id, {
        reason: reason.trim(),
        disqualifiedById: currentUserEmployeeId || 'USER',
        disqualifiedByName: currentUserName || 'Staff Member',
        disqualifiedByDesignation: currentUserDesignation || 'Staff',
      });
      Alert.alert('Success', 'Lead marked as disqualified.');
      onSuccess();
      closeWithAnimation();
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to disqualify lead.');
    } finally {
      setSubmitting(false);
    }
  };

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
          <View style={[styles.handle, { backgroundColor: isDark ? '#333333' : '#cbd5e1' }]} />

          {/* Header */}
          <View style={[styles.headerRow, { borderBottomColor: isDark ? '#262626' : '#f1f5f9' }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(239, 68, 68, 0.15)' : '#fef2f2' }]}>
                <Feather name="x-circle" size={18} color="#ef4444" />
              </View>
              <View>
                <Text style={[styles.title, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                  Disqualify Lead
                </Text>
                <Text style={[styles.subtitle, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
                  Mark this prospective client as disqualified
                </Text>
              </View>
            </View>
            <TouchableOpacity
              onPress={closeWithAnimation}
              style={[styles.closeBtn, { backgroundColor: isDark ? '#1e1e1e' : '#f1f5f9' }]}
            >
              <Feather name="x" size={16} color={isDark ? '#d4d4d4' : '#64748b'} />
            </TouchableOpacity>
          </View>

          {/* Body */}
          <View style={styles.body}>
            <Text style={[styles.leadTargetText, { color: isDark ? '#d4d4d4' : '#334155' }]}>
              You are disqualifying <Text style={{ fontWeight: '800', color: isDark ? '#ffffff' : '#0f172a' }}>{lead.name}</Text>.
              {lead.companyName ? ` (${lead.companyName})` : ''}
            </Text>

            {/* Warning Banner */}
            <View style={[styles.warningBox, { backgroundColor: isDark ? '#1c1515' : '#fff5f5', borderColor: isDark ? '#3f1f1f' : '#fee2e2' }]}>
              <Feather name="alert-triangle" size={15} color="#ef4444" />
              <Text style={[styles.warningText, { color: isDark ? '#fca5a5' : '#b91c1c' }]}>
                Disqualified leads will no longer be available for opportunity conversion.
              </Text>
            </View>

            {/* Reason Field */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                Reason for Disqualification *
              </Text>
              <TextInput
                style={[
                  styles.textArea,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                    color: isDark ? '#ffffff' : '#0f172a',
                  },
                ]}
                placeholder="e.g. Budget mismatch, competitor chosen, unresponsive..."
                placeholderTextColor={isDark ? '#64748b' : '#94a3b8'}
                multiline
                numberOfLines={3}
                value={reason}
                onChangeText={setReason}
              />
            </View>
          </View>

          {/* Action Footer */}
          <View style={[styles.footer, { borderTopColor: isDark ? '#262626' : '#f1f5f9' }]}>
            <TouchableOpacity
              style={[styles.cancelBtn, { borderColor: isDark ? '#333333' : '#cbd5e1' }]}
              onPress={closeWithAnimation}
              disabled={submitting}
            >
              <Text style={[styles.cancelBtnText, { color: isDark ? '#d4d4d4' : '#475569' }]}>
                Cancel
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.disqualifyBtn, { backgroundColor: '#ef4444' }]}
              onPress={handleDisqualify}
              disabled={submitting}
              activeOpacity={0.8}
            >
              {submitting ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <>
                  <Feather name="x" size={15} color="#ffffff" />
                  <Text style={styles.disqualifyBtnText}>Confirm Disqualify</Text>
                </>
              )}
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
  iconBox: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 11.5,
    marginTop: 1,
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    paddingHorizontal: 20,
    paddingVertical: 14,
    gap: 12,
  },
  leadTargetText: {
    fontSize: 13,
  },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  warningText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
  },
  inputGroup: {
    gap: 5,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
  },
  textArea: {
    minHeight: 70,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
    textAlignVertical: 'top',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  cancelBtn: {
    flex: 1,
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  disqualifyBtn: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 42,
    borderRadius: 10,
  },
  disqualifyBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
});

