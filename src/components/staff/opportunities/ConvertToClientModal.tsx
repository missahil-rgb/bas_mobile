// Breadcrumb: bas_mobile/src/components/staff/opportunities/ConvertToClientModal.tsx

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
import { CrmOpportunity } from '../../../services/crmOpportunityService';

interface ConvertToClientModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (id: string, payload: any) => Promise<void>;
  opportunity: CrmOpportunity | null;
}

export const ConvertToClientModal: React.FC<ConvertToClientModalProps> = ({
  visible,
  onClose,
  onSubmit,
  opportunity,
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

  const [companyName, setCompanyName] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [emailId, setEmailId] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [createPortalAccount, setCreatePortalAccount] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (visible && opportunity) {
      const company =
        opportunity.client?.companyName ||
        opportunity.lead?.companyName ||
        opportunity.account?.name ||
        opportunity.title ||
        '';

      const fName =
        opportunity.client?.firstName ||
        (opportunity.lead?.name ? opportunity.lead.name.split(' ')[0] : '');

      const lName =
        opportunity.client?.lastName ||
        (opportunity.lead?.name
          ? opportunity.lead.name.split(' ').slice(1).join(' ')
          : '');

      setCompanyName(company);
      setFirstName(fName);
      setLastName(lName);
      setEmailId(opportunity.client?.emailId || opportunity.lead?.emailId || '');
      setPhoneNumber(
        opportunity.client?.phoneNumber || opportunity.lead?.phoneNumber || ''
      );
      setCity('');
      setStateName('');
      setCreatePortalAccount(true);
    }
  }, [visible, opportunity]);

  if (!opportunity) return null;

  const handleConvert = async () => {
    if (!companyName.trim() && !firstName.trim()) {
      Alert.alert('Validation Error', 'Please enter Company Name or Contact Name.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        companyName: companyName.trim(),
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        emailId: emailId.trim(),
        phoneNumber: phoneNumber.trim(),
        city: city.trim(),
        state: stateName.trim(),
        createPortalAccount,
      };

      await onSubmit(opportunity.id, payload);
      closeWithAnimation();
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to convert opportunity to client.');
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
          {/* Top Sheet Handle */}
          <View style={[styles.handle, { backgroundColor: isDark ? '#333333' : '#cbd5e1' }]} />

          {/* Header */}
          <View style={[styles.headerRow, { borderBottomColor: isDark ? '#262626' : '#f1f5f9' }]}>
            <View>
              <Text style={[styles.title, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                Convert to Client Account
              </Text>
              <Text
                style={[styles.subtitle, { color: isDark ? '#a3a3a3' : '#64748b' }]}
                numberOfLines={1}
              >
                Onboard {opportunity.title} as a permanent client
              </Text>
            </View>
            <TouchableOpacity
              onPress={closeWithAnimation}
              style={[styles.closeBtn, { backgroundColor: isDark ? '#1e1e1e' : '#f1f5f9' }]}
            >
              <Feather name="x" size={16} color={isDark ? '#d4d4d4' : '#64748b'} />
            </TouchableOpacity>
          </View>

          {/* Form Scroll Body */}
          <ScrollView
            showsVerticalScrollIndicator={false}
            style={styles.body}
            contentContainerStyle={styles.bodyContent}
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
          >
            {/* Company / Client Name */}
            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                Company / Business Name *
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
                placeholder="e.g. Acme Corporation Pvt Ltd"
                placeholderTextColor={isDark ? '#64748b' : '#94a3b8'}
                value={companyName}
                onChangeText={setCompanyName}
              />
            </View>

            {/* Primary Contact First & Last Name */}
            <View style={styles.rowTwoCol}>
              <View style={[styles.formGroup, { flex: 1 }]}>
                <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                  First Name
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
                  placeholder="e.g. Rajesh"
                  placeholderTextColor={isDark ? '#64748b' : '#94a3b8'}
                  value={firstName}
                  onChangeText={setFirstName}
                />
              </View>

              <View style={[styles.formGroup, { flex: 1 }]}>
                <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                  Last Name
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
                  placeholder="e.g. Verma"
                  placeholderTextColor={isDark ? '#64748b' : '#94a3b8'}
                  value={lastName}
                  onChangeText={setLastName}
                />
              </View>
            </View>

            {/* Phone & Email */}
            <View style={styles.rowTwoCol}>
              <View style={[styles.formGroup, { flex: 1 }]}>
                <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                  Phone Number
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
                  placeholder="Mobile number"
                  placeholderTextColor={isDark ? '#64748b' : '#94a3b8'}
                  keyboardType="phone-pad"
                  value={phoneNumber}
                  onChangeText={setPhoneNumber}
                />
              </View>

              <View style={[styles.formGroup, { flex: 1 }]}>
                <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                  Email Address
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
                  placeholder="client@domain.com"
                  placeholderTextColor={isDark ? '#64748b' : '#94a3b8'}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={emailId}
                  onChangeText={setEmailId}
                />
              </View>
            </View>

            {/* City & State */}
            <View style={styles.rowTwoCol}>
              <View style={[styles.formGroup, { flex: 1 }]}>
                <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                  City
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
                  placeholder="e.g. Mumbai"
                  placeholderTextColor={isDark ? '#64748b' : '#94a3b8'}
                  value={city}
                  onChangeText={setCity}
                />
              </View>

              <View style={[styles.formGroup, { flex: 1 }]}>
                <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                  State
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
                  placeholder="e.g. Maharashtra"
                  placeholderTextColor={isDark ? '#64748b' : '#94a3b8'}
                  value={stateName}
                  onChangeText={setStateName}
                />
              </View>
            </View>

            {/* Portal Account Checkbox Toggle */}
            <TouchableOpacity
              style={styles.checkboxRow}
              onPress={() => setCreatePortalAccount(!createPortalAccount)}
              activeOpacity={0.7}
            >
              <View
                style={[
                  styles.checkbox,
                  {
                    backgroundColor: createPortalAccount
                      ? '#a855f7'
                      : isDark
                      ? '#1a1a1a'
                      : '#f8fafc',
                    borderColor: createPortalAccount
                      ? '#a855f7'
                      : isDark
                      ? '#333333'
                      : '#cbd5e1',
                  },
                ]}
              >
                {createPortalAccount && <Feather name="check" size={13} color="#ffffff" />}
              </View>
              <Text
                style={[styles.checkboxLabel, { color: isDark ? '#ffffff' : '#0f172a' }]}
              >
                Enable Client Portal Access
              </Text>
            </TouchableOpacity>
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
              style={[styles.submitBtn, { backgroundColor: '#a855f7' }]}
              onPress={handleConvert}
              disabled={submitting}
              activeOpacity={0.8}
            >
              {submitting ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Text style={styles.submitBtnText}>Convert & Onboard</Text>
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
  title: {
    fontSize: 17,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 12,
    marginTop: 2,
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
  formGroup: {
    gap: 5,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.1,
  },
  input: {
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 13,
  },
  rowTwoCol: {
    flexDirection: 'row',
    gap: 10,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 5,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxLabel: {
    fontSize: 13,
    fontWeight: '600',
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
  submitBtn: {
    flex: 2,
    alignItems: 'center',
    justifyContent: 'center',
    height: 42,
    borderRadius: 10,
  },
  submitBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
  },
});

