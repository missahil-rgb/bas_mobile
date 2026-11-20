// Breadcrumb: bas_mobile/src/components/staff/referral/CreateReferralModal.tsx

import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Alert,
  Platform,
  KeyboardAvoidingView,
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { CreateReferralPayload, referralService } from './referralService';

export interface CreateReferralModalProps {
  visible: boolean;
  onClose: () => void;
  apiUrl: string;
  token: string;
  onCreated: () => void;
}

export const CreateReferralModal: React.FC<CreateReferralModalProps> = ({
  visible,
  onClose,
  apiUrl,
  token,
  onCreated,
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

  // Form State
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [location, setLocation] = useState('');
  const [notes, setNotes] = useState('');
  const [resumeFile, setResumeFile] = useState<{
    uri: string;
    name: string;
    type: string;
    size?: number;
  } | null>(null);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const resetForm = () => {
    setFullName('');
    setPhone('');
    setEmail('');
    setLocation('');
    setNotes('');
    setResumeFile(null);
    setErrors({});
  };

  const handlePickDocument = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: '*/*',
        copyToCacheDirectory: true,
      });

      if (!res.canceled && res.assets && res.assets.length > 0) {
        const asset = res.assets[0];
        setResumeFile({
          uri: asset.uri,
          name: asset.name || 'resume.pdf',
          type: asset.mimeType || 'application/pdf',
          size: asset.size,
        });
        setErrors((prev) => {
          const updated = { ...prev };
          delete updated.resume;
          return updated;
        });
      }
    } catch (err: any) {
      console.warn('DocumentPicker error:', err);
      Alert.alert('Error', err?.message || 'Failed to pick resume file.');
    }
  };

  const handlePickImage = async () => {
    try {
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permissionResult.granted) {
        Alert.alert('Permission Required', 'Permission to access media library is required to attach images.');
        return;
      }

      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 0.9,
      });

      if (!res.canceled && res.assets && res.assets.length > 0) {
        const asset = res.assets[0];
        const uriParts = asset.uri.split('/');
        const autoName = uriParts[uriParts.length - 1] || 'resume_image.jpg';
        setResumeFile({
          uri: asset.uri,
          name: asset.fileName || autoName,
          type: asset.mimeType || 'image/jpeg',
          size: asset.fileSize,
        });
        setErrors((prev) => {
          const updated = { ...prev };
          delete updated.resume;
          return updated;
        });
      }
    } catch (err: any) {
      console.warn('ImagePicker error:', err);
      Alert.alert('Error', err?.message || 'Failed to pick image.');
    }
  };

  const showResumePickerOptions = () => {
    Alert.alert(
      'Attach Resume',
      'Select how you would like to upload the candidate resume:',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Browse Documents (PDF, DOCX)', onPress: handlePickDocument },
        { text: 'Choose from Photos', onPress: handlePickImage },
      ]
    );
  };

  const validate = (): boolean => {
    const errs: Record<string, string> = {};

    if (!fullName.trim()) {
      errs.fullName = 'Candidate name is required';
    }

    const cleanPhone = phone.trim().replace(/\D/g, '');
    if (!cleanPhone) {
      errs.phone = 'Phone number is required';
    } else if (cleanPhone.length !== 10) {
      errs.phone = 'Enter valid 10-digit mobile number';
    }

    if (email.trim()) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email.trim())) {
        errs.email = 'Enter a valid email address';
      }
    }

    if (!notes.trim()) {
      errs.notes = 'Please provide recommendation notes';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate() || submitting) return;

    setSubmitting(true);
    try {
      const payload: CreateReferralPayload = {
        fullName: fullName.trim(),
        phone: phone.trim().replace(/\D/g, ''),
        email: email.trim() || undefined,
        location: location.trim() || undefined,
        notes: notes.trim(),
        file: resumeFile,
      };

      await referralService.createReferral(apiUrl, token, payload);
      Alert.alert('Success', 'Candidate referral submitted successfully!');
      resetForm();
      onCreated();
      closeWithAnimation();
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to submit candidate referral');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="none"
      transparent
      onRequestClose={closeWithAnimation}
    >
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <TouchableOpacity
          style={styles.backdropOverlay}
          activeOpacity={1}
          onPress={handleBackdropPress}
        />

        <Animated.View
          style={[
            styles.sheetContainer,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
              transform: [{ translateY }],
            },
          ]}
          {...panResponder.panHandlers}
        >
          {/* Sheet Handle */}
          <View style={styles.sheetHandleWrapper}>
            <View
              style={[
                styles.sheetHandle,
                { backgroundColor: isDark ? '#333333' : '#cbd5e1' },
              ]}
            />
          </View>

          {/* Header Bar */}
          <View
            style={[
              styles.headerBar,
              {
                borderBottomColor: isDark
                  ? 'rgba(255, 255, 255, 0.08)'
                  : 'rgba(0, 0, 0, 0.06)',
              },
            ]}
          >
            <View style={styles.headerTitleRow}>
              <View
                style={[
                  styles.headerIconBox,
                  {
                    backgroundColor: isDark
                      ? 'rgba(249, 115, 22, 0.15)'
                      : '#fff7ed',
                  },
                ]}
              >
                <Feather name="user-plus" size={16} color={Brand.orange} />
              </View>
              <Text
                style={[
                  styles.headerTitle,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                Refer Candidate
              </Text>
            </View>

            <TouchableOpacity
              onPress={closeWithAnimation}
              style={[
                styles.closeBtn,
                { backgroundColor: isDark ? '#222222' : '#f1f5f9' },
              ]}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Feather
                name="x"
                size={16}
                color={isDark ? '#d4d4d4' : '#475569'}
              />
            </TouchableOpacity>
          </View>

          {/* Form Fields */}
          <ScrollView
            style={styles.scrollWrapper}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            scrollEventThrottle={16}
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
          >
            {/* Candidate Name */}
            <View style={styles.formGroup}>
              <Text
                style={[
                  styles.fieldLabel,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                CANDIDATE FULL NAME <Text style={{ color: '#ef4444' }}>*</Text>
              </Text>
              <View
                style={[
                  styles.inputBox,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: errors.fullName
                      ? '#ef4444'
                      : isDark
                      ? '#262626'
                      : '#e2e8f0',
                  },
                ]}
              >
                <Feather
                  name="user"
                  size={15}
                  color={isDark ? '#737373' : '#94a3b8'}
                  style={styles.fieldIcon}
                />
                <TextInput
                  style={[
                    styles.textInput,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                  placeholder="e.g. Rahul Sharma"
                  placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
                  value={fullName}
                  onChangeText={(val) => {
                    setFullName(val);
                    if (errors.fullName) {
                      setErrors((p) => {
                        const copy = { ...p };
                        delete copy.fullName;
                        return copy;
                      });
                    }
                  }}
                />
              </View>
              {errors.fullName ? (
                <Text style={styles.errorText}>{errors.fullName}</Text>
              ) : null}
            </View>

            {/* Mobile & Email Row */}
            <View style={styles.formGroup}>
              <Text
                style={[
                  styles.fieldLabel,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                PHONE NUMBER <Text style={{ color: '#ef4444' }}>*</Text>
              </Text>
              <View
                style={[
                  styles.inputBox,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: errors.phone
                      ? '#ef4444'
                      : isDark
                      ? '#262626'
                      : '#e2e8f0',
                  },
                ]}
              >
                <Feather
                  name="phone"
                  size={15}
                  color={isDark ? '#737373' : '#94a3b8'}
                  style={styles.fieldIcon}
                />
                <TextInput
                  style={[
                    styles.textInput,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                  placeholder="10-digit mobile number"
                  placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
                  value={phone}
                  onChangeText={(val) => {
                    setPhone(val);
                    if (errors.phone) {
                      setErrors((p) => {
                        const copy = { ...p };
                        delete copy.phone;
                        return copy;
                      });
                    }
                  }}
                  keyboardType="phone-pad"
                  maxLength={10}
                />
              </View>
              {errors.phone ? (
                <Text style={styles.errorText}>{errors.phone}</Text>
              ) : null}
            </View>

            {/* Email */}
            <View style={styles.formGroup}>
              <Text
                style={[
                  styles.fieldLabel,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                EMAIL ADDRESS <Text style={styles.optionalText}>(optional)</Text>
              </Text>
              <View
                style={[
                  styles.inputBox,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: errors.email
                      ? '#ef4444'
                      : isDark
                      ? '#262626'
                      : '#e2e8f0',
                  },
                ]}
              >
                <Feather
                  name="mail"
                  size={15}
                  color={isDark ? '#737373' : '#94a3b8'}
                  style={styles.fieldIcon}
                />
                <TextInput
                  style={[
                    styles.textInput,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                  placeholder="candidate@example.com"
                  placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
                  value={email}
                  onChangeText={(val) => {
                    setEmail(val);
                    if (errors.email) {
                      setErrors((p) => {
                        const copy = { ...p };
                        delete copy.email;
                        return copy;
                      });
                    }
                  }}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>
              {errors.email ? (
                <Text style={styles.errorText}>{errors.email}</Text>
              ) : null}
            </View>

            {/* Location / City */}
            <View style={styles.formGroup}>
              <Text
                style={[
                  styles.fieldLabel,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                LOCATION / CITY <Text style={styles.optionalText}>(optional)</Text>
              </Text>
              <View
                style={[
                  styles.inputBox,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <Feather
                  name="map-pin"
                  size={15}
                  color={isDark ? '#737373' : '#94a3b8'}
                  style={styles.fieldIcon}
                />
                <TextInput
                  style={[
                    styles.textInput,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                  placeholder="e.g. Mumbai, Bangalore, Remote"
                  placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
                  value={location}
                  onChangeText={setLocation}
                />
              </View>
            </View>

            {/* Recommendation Notes */}
            <View style={styles.formGroup}>
              <Text
                style={[
                  styles.fieldLabel,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                RECOMMENDATION NOTES <Text style={{ color: '#ef4444' }}>*</Text>
              </Text>
              <View
                style={[
                  styles.textAreaBox,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: errors.notes
                      ? '#ef4444'
                      : isDark
                      ? '#262626'
                      : '#e2e8f0',
                  },
                ]}
              >
                <TextInput
                  style={[
                    styles.textArea,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                  placeholder="Why are you referring this candidate? What are their key strengths or experience?"
                  placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
                  value={notes}
                  onChangeText={(val) => {
                    setNotes(val);
                    if (errors.notes) {
                      setErrors((p) => {
                        const copy = { ...p };
                        delete copy.notes;
                        return copy;
                      });
                    }
                  }}
                  multiline
                  numberOfLines={4}
                  textAlignVertical="top"
                />
              </View>
              {errors.notes ? (
                <Text style={styles.errorText}>{errors.notes}</Text>
              ) : null}
            </View>

            {/* Resume Upload Box */}
            <View style={styles.formGroup}>
              <Text
                style={[
                  styles.fieldLabel,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                ATTACH RESUME <Text style={styles.optionalText}>(PDF, DOC, DOCX)</Text>
              </Text>

              {resumeFile ? (
                <View
                  style={[
                    styles.fileAttachedBox,
                    {
                      backgroundColor: isDark
                        ? 'rgba(99, 102, 241, 0.12)'
                        : '#eef2ff',
                      borderColor: '#6366f1',
                    },
                  ]}
                >
                  <View style={styles.fileLeft}>
                    <Feather name="file-text" size={18} color="#6366f1" />
                    <View style={{ flex: 1, marginLeft: 10 }}>
                      <Text
                        style={[
                          styles.fileNameText,
                          { color: isDark ? '#ffffff' : '#0f172a' },
                        ]}
                        numberOfLines={1}
                      >
                        {resumeFile.name}
                      </Text>
                      {resumeFile.size ? (
                        <Text
                          style={[
                            styles.fileSizeText,
                            { color: isDark ? '#a3a3a3' : '#64748b' },
                          ]}
                        >
                          {(resumeFile.size / 1024).toFixed(0)} KB • Ready to upload
                        </Text>
                      ) : null}
                    </View>
                  </View>

                  <TouchableOpacity
                    onPress={() => setResumeFile(null)}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    <Feather name="trash-2" size={16} color="#ef4444" />
                  </TouchableOpacity>
                </View>
              ) : (
                <TouchableOpacity
                  style={[
                    styles.uploadTrigger,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#333333' : '#cbd5e1',
                    },
                  ]}
                  onPress={showResumePickerOptions}
                  activeOpacity={0.7}
                >
                  <Feather
                    name="upload-cloud"
                    size={20}
                    color={Brand.orange}
                    style={{ marginBottom: 6 }}
                  />
                  <Text
                    style={[
                      styles.uploadTriggerText,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    Tap to Choose Resume File
                  </Text>
                  <Text
                    style={[
                      styles.uploadTriggerSub,
                      { color: isDark ? '#737373' : '#94a3b8' },
                    ]}
                  >
                    Supports PDF, DOC, DOCX, or Photos up to 50MB
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            <View style={{ height: 30 }} />
          </ScrollView>

          {/* Submit Action Bar */}
          <View
            style={[
              styles.bottomActionBar,
              {
                backgroundColor: isDark ? '#141414' : '#ffffff',
                borderTopColor: isDark
                  ? 'rgba(255, 255, 255, 0.08)'
                  : 'rgba(0, 0, 0, 0.06)',
              },
            ]}
          >
            <TouchableOpacity
              style={[styles.submitBtn, { backgroundColor: Brand.orange }]}
              onPress={handleSubmit}
              disabled={submitting}
              activeOpacity={0.85}
            >
              {submitting ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <>
                  <Feather name="send" size={16} color="#ffffff" />
                  <Text style={styles.submitBtnText}>Submit Referral</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdropOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
  },
  sheetContainer: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    height: '88%',
    display: 'flex',
    flexDirection: 'column',
  },
  sheetHandleWrapper: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  sheetHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerIconBox: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollWrapper: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 16,
  },
  formGroup: {
    marginBottom: 16,
  },
  fieldLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 6,
  },
  optionalText: {
    fontWeight: '500',
    letterSpacing: 0,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 46,
  },
  fieldIcon: {
    marginRight: 10,
  },
  textInput: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
  },
  textAreaBox: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    minHeight: 90,
  },
  textArea: {
    fontSize: 13,
    lineHeight: 18,
  },
  errorText: {
    color: '#ef4444',
    fontSize: 11,
    fontWeight: '600',
    marginTop: 4,
  },
  uploadTrigger: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderRadius: 14,
    padding: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadTriggerText: {
    fontSize: 13,
    fontWeight: '700',
  },
  uploadTriggerSub: {
    fontSize: 11,
    marginTop: 2,
  },
  fileAttachedBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  fileLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 10,
  },
  fileNameText: {
    fontSize: 12,
    fontWeight: '700',
  },
  fileSizeText: {
    fontSize: 10,
    marginTop: 1,
  },
  bottomActionBar: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: Platform.OS === 'ios' ? 28 : 20,
    borderTopWidth: 1,
    width: '100%',
  },
  submitBtn: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    gap: 8,
    width: '100%',
  },
  submitBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '800',
  },
});

