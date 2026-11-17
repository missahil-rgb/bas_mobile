// Breadcrumb: bas_mobile/src/components/staff/leads/LeadConvertModal.tsx

import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
  Platform,
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { CrmLead, crmLeadService } from '../../../services/crmLeadService';

export interface LeadConvertModalProps {
  visible: boolean;
  onClose: () => void;
  lead: CrmLead | null;
  apiUrl: string;
  token: string;
  onSuccess: () => void;
}

export const LeadConvertModal: React.FC<LeadConvertModalProps> = ({
  visible,
  onClose,
  lead,
  apiUrl,
  token,
  onSuccess,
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

  const [accountName, setAccountName] = useState('');
  const [opportunityTitle, setOpportunityTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [medium, setMedium] = useState<'CALL' | 'TEXT' | 'EMAIL' | ''>('CALL');
  const [remarks, setRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (visible && lead) {
      setAccountName(lead.companyName || lead.name || '');
      setOpportunityTitle(`${lead.companyName || lead.name || 'Client'} - Deal`);
      setAmount('');
      setMedium('CALL');
      setRemarks('');
    }
  }, [visible, lead]);

  if (!lead) return null;

  const handleConvert = async () => {
    if (!accountName.trim()) {
      Alert.alert('Validation Error', 'Please enter an account name.');
      return;
    }
    if (!opportunityTitle.trim()) {
      Alert.alert('Validation Error', 'Please enter an opportunity title.');
      return;
    }
    if (!apiUrl || !token) return;

    setSubmitting(true);
    try {
      const payload = {
        accountName: accountName.trim(),
        opportunityTitle: opportunityTitle.trim(),
        amount: amount ? Number(amount) : undefined,
        contactMedium: medium,
        remarks: remarks.trim() || undefined,
      };

      await crmLeadService.convertLead(apiUrl, token, lead.id, payload);
      onSuccess();
      closeWithAnimation();
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to convert lead.');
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
              <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(249, 115, 22, 0.15)' : '#fff7ed' }]}>
                <Feather name="trending-up" size={18} color={Brand.orange} />
              </View>
              <View>
                <Text style={[styles.title, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                  Convert Lead
                </Text>
                <Text style={[styles.subtitle, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
                  Promote lead into an active sales opportunity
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

          {/* Scrollable Form Body */}
          <ScrollView
            showsVerticalScrollIndicator={false}
            style={styles.body}
            contentContainerStyle={styles.bodyContent}
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
          >
            {/* Account Name */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                Account / Client Name *
              </Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                    color: isDark ? '#ffffff' : '#0f172a',
                  },
                ]}
                placeholder="e.g. Apex Corporation"
                placeholderTextColor={isDark ? '#64748b' : '#94a3b8'}
                value={accountName}
                onChangeText={setAccountName}
              />
            </View>

            {/* Opportunity Title */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                Opportunity Title *
              </Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                    color: isDark ? '#ffffff' : '#0f172a',
                  },
                ]}
                placeholder="e.g. Annual Compliance Package"
                placeholderTextColor={isDark ? '#64748b' : '#94a3b8'}
                value={opportunityTitle}
                onChangeText={setOpportunityTitle}
              />
            </View>

            {/* Expected Amount */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                Expected Deal Value (₹)
              </Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                    color: isDark ? '#ffffff' : '#0f172a',
                  },
                ]}
                placeholder="e.g. 50000"
                placeholderTextColor={isDark ? '#64748b' : '#94a3b8'}
                keyboardType="numeric"
                value={amount}
                onChangeText={setAmount}
              />
            </View>

            {/* Verified Contact Medium */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                Verification Contact Medium
              </Text>
              <View style={styles.mediumRow}>
                {(['CALL', 'TEXT', 'EMAIL'] as const).map((m) => {
                  const isSel = medium === m;
                  return (
                    <TouchableOpacity
                      key={m}
                      style={[
                        styles.mediumBtn,
                        {
                          backgroundColor: isSel
                            ? isDark
                              ? 'rgba(249, 115, 22, 0.15)'
                              : '#fff7ed'
                            : isDark
                            ? '#1a1a1a'
                            : '#f8fafc',
                          borderColor: isSel ? Brand.orange : isDark ? '#2e2e2e' : '#e2e8f0',
                        },
                      ]}
                      onPress={() => setMedium(m)}
                    >
                      <Feather
                        name={m === 'CALL' ? 'phone' : m === 'TEXT' ? 'message-square' : 'mail'}
                        size={12}
                        color={isSel ? Brand.orange : isDark ? '#a3a3a3' : '#64748b'}
                      />
                      <Text
                        style={[
                          styles.mediumBtnText,
                          {
                            color: isSel ? Brand.orange : isDark ? '#a3a3a3' : '#64748b',
                            fontWeight: isSel ? '700' : '500',
                          },
                        ]}
                      >
                        {m}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Remarks */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                Conversion Notes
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
                placeholder="Enter any handover instructions or onboarding notes..."
                placeholderTextColor={isDark ? '#64748b' : '#94a3b8'}
                multiline
                numberOfLines={3}
                value={remarks}
                onChangeText={setRemarks}
              />
            </View>
          </ScrollView>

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
              style={[styles.convertBtn, { backgroundColor: Brand.orange }]}
              onPress={handleConvert}
              disabled={submitting}
              activeOpacity={0.8}
            >
              {submitting ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <>
                  <Feather name="check" size={15} color="#ffffff" />
                  <Text style={styles.convertBtnText}>Confirm Conversion</Text>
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
  },
  bodyContent: {
    paddingVertical: 14,
    gap: 12,
  },
  inputGroup: {
    gap: 5,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
  },
  input: {
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 13,
  },
  textArea: {
    minHeight: 65,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
    textAlignVertical: 'top',
  },
  mediumRow: {
    flexDirection: 'row',
    gap: 8,
  },
  mediumBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 38,
    borderRadius: 8,
    borderWidth: 1,
  },
  mediumBtnText: {
    fontSize: 12,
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
  convertBtn: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 42,
    borderRadius: 10,
  },
  convertBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
});

