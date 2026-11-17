// Breadcrumb: bas_mobile/src/components/staff/proposals/ProposalActionModal.tsx

import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Platform,
  Animated,
  Alert,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { useTheme } from '../../../hooks/useTheme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import {
  CrmProposalRequest,
  ProcessProposalActionPayload,
} from '../../../services/crmProposalService';

export type ProposalActionType = 'SUBMIT' | 'APPROVE' | 'REJECT';

interface ProposalActionModalProps {
  visible: boolean;
  proposal: CrmProposalRequest | null;
  actionType: ProposalActionType;
  onClose: () => void;
  onSubmit: (payload: ProcessProposalActionPayload) => Promise<void>;
}

export const ProposalActionModal: React.FC<ProposalActionModalProps> = ({
  visible,
  proposal,
  actionType,
  onClose,
  onSubmit,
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

  const [remarks, setRemarks] = useState('');
  const [pickedFile, setPickedFile] = useState<{
    uri: string;
    name: string;
    type?: string;
    size?: number;
  } | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    if (visible) {
      setRemarks('');
      setPickedFile(null);
      setIsProcessing(false);
    }
  }, [visible, actionType]);

  if (!proposal) return null;

  const handlePickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: [
          'application/pdf',
          'application/msword',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'image/*',
        ],
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        setPickedFile({
          uri: asset.uri,
          name: asset.name,
          type: asset.mimeType || 'application/octet-stream',
          size: asset.size,
        });
      }
    } catch {
      Alert.alert('File Picker', 'Unable to pick a document.');
    }
  };

  const handleProcessSubmit = async () => {
    if (actionType === 'SUBMIT' && !pickedFile && !proposal.attachmentUrl) {
      Alert.alert(
        'Document Required',
        'Please attach the drafted proposal document for the requester to review.'
      );
      return;
    }

    if (actionType === 'REJECT' && !remarks.trim()) {
      Alert.alert(
        'Reason Required',
        'Please detail the feedback or reasons for rework in the remarks field.'
      );
      return;
    }

    try {
      setIsProcessing(true);

      const decisionStatus: 'PENDING_REVIEW' | 'VERIFIED' | 'REJECTED' =
        actionType === 'SUBMIT'
          ? 'PENDING_REVIEW'
          : actionType === 'APPROVE'
          ? 'VERIFIED'
          : 'REJECTED';

      const decisionLabel =
        actionType === 'SUBMIT'
          ? 'SUBMITTED FOR REVIEW'
          : actionType === 'APPROVE'
          ? 'VERIFIED & APPROVED'
          : 'REJECTED FOR REWORK';

      const timestamp = new Date().toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });

      const baseDetails = proposal.details || '';
      const appendedDetails = `${baseDetails}\n\n--- [${decisionLabel} on ${timestamp}] ---\n  Remarks: ${
        remarks.trim() || 'None'
      }`;

      await onSubmit({
        status: decisionStatus,
        details: appendedDetails,
        attachmentFile: pickedFile,
      });

      closeWithAnimation();
    } catch (err: any) {
      Alert.alert('Action Error', err.message || 'Failed to process proposal action');
    } finally {
      setIsProcessing(false);
    }
  };

  // Header Colors & Text based on actionType
  const getActionConfig = () => {
    switch (actionType) {
      case 'SUBMIT':
        return {
          title: 'Submit for Verification',
          subtitle: 'Upload the drafted proposal document for requester review.',
          icon: 'send',
          btnText: 'Submit to Requester',
          btnColor: '#2563eb',
          iconColor: '#3b82f6',
        };
      case 'APPROVE':
        return {
          title: 'Approve & Complete',
          subtitle: 'Confirm that this verified proposal is ready for the client.',
          icon: 'check-circle',
          btnText: 'Approve Document',
          btnColor: '#059669',
          iconColor: '#10b981',
        };
      case 'REJECT':
      default:
        return {
          title: 'Reject Request for Rework',
          subtitle: 'Detail constructive feedback and changes needed.',
          icon: 'alert-circle',
          btnText: 'Reject & Request Rework',
          btnColor: '#dc2626',
          iconColor: '#ef4444',
        };
    }
  };

  const config = getActionConfig();

  return (
    <Modal
      visible={visible}
      animationType="none"
      transparent
      onRequestClose={closeWithAnimation}
    >
      <View style={styles.overlay}>
        <TouchableOpacity
          style={styles.dismissArea}
          activeOpacity={1}
          onPress={handleBackdropPress}
        />

        <Animated.View
          style={[
            styles.sheetContainer,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              transform: [{ translateY }],
            },
          ]}
          {...panResponder.panHandlers}
        >
          {/* Drag Handle */}
          <View style={styles.dragHandleContainer}>
            <View
              style={[
                styles.dragHandle,
                { backgroundColor: isDark ? '#404040' : '#cbd5e1' },
              ]}
            />
          </View>

          {/* Modal Header */}
          <View
            style={[
              styles.headerRow,
              { borderBottomColor: isDark ? '#262626' : '#f1f5f9' },
            ]}
          >
            <View style={{ flex: 1, paddingRight: 8 }}>
              <View style={styles.headerTitleRow}>
                <Feather
                  name={config.icon as any}
                  size={16}
                  color={config.iconColor}
                  style={{ marginRight: 6 }}
                />
                <Text
                  style={[
                    styles.titleText,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  {config.title}
                </Text>
              </View>
              <Text style={styles.subtitleText}>{config.subtitle}</Text>
            </View>

            <TouchableOpacity
              style={[
                styles.closeButton,
                { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
              ]}
              onPress={closeWithAnimation}
            >
              <Feather
                name="x"
                size={18}
                color={isDark ? '#a3a3a3' : '#64748b'}
              />
            </TouchableOpacity>
          </View>

          {/* Scrollable Form Body */}
          <ScrollView
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
          >
            {/* Subject Summary Card */}
            <View
              style={[
                styles.subjectCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <Text style={styles.subjectCardLabel}>PROPOSAL SUBJECT</Text>
              <Text
                style={[
                  styles.subjectCardValue,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                {proposal.subject}
              </Text>
            </View>

            {/* Document Picker for SUBMIT */}
            {actionType === 'SUBMIT' && (
              <View style={styles.formGroup}>
                <Text
                  style={[
                    styles.label,
                    { color: isDark ? '#d4d4d4' : '#334155' },
                  ]}
                >
                  Upload Proposal Document{' '}
                  {!proposal.attachmentUrl && (
                    <Text style={{ color: '#ef4444' }}>*</Text>
                  )}
                </Text>

                {pickedFile ? (
                  <View
                    style={[
                      styles.pickedFileBox,
                      {
                        backgroundColor: isDark ? '#1e293b' : '#eff6ff',
                        borderColor: '#3b82f6',
                      },
                    ]}
                  >
                    <Feather name="file-text" size={18} color="#2563eb" />
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[
                          styles.pickedFileName,
                          { color: isDark ? '#ffffff' : '#0f172a' },
                        ]}
                        numberOfLines={1}
                      >
                        {pickedFile.name}
                      </Text>
                      {pickedFile.size ? (
                        <Text style={styles.pickedFileSize}>
                          {(pickedFile.size / 1024).toFixed(1)} KB
                        </Text>
                      ) : null}
                    </View>
                    <TouchableOpacity
                      onPress={() => setPickedFile(null)}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      <Feather name="x-circle" size={16} color="#ef4444" />
                    </TouchableOpacity>
                  </View>
                ) : (
                  <TouchableOpacity
                    style={[
                      styles.uploadTrigger,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                        borderColor: isDark ? '#2e2e2e' : '#cbd5e1',
                      },
                    ]}
                    onPress={handlePickDocument}
                    activeOpacity={0.7}
                  >
                    <Feather name="upload-cloud" size={20} color="#3b82f6" />
                    <Text
                      style={[
                        styles.uploadTriggerText,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                    >
                      Choose PDF, Word, or Document
                    </Text>
                    <Text style={styles.uploadTriggerSub}>
                      Tap to browse files on your phone
                    </Text>
                  </TouchableOpacity>
                )}

                {proposal.attachmentUrl && (
                  <Text style={styles.existingAttachmentHint}>
                    A draft is currently attached. Uploading a new one replaces it.
                  </Text>
                )}
              </View>
            )}

            {/* Remarks Input */}
            <View style={styles.formGroup}>
              <Text
                style={[
                  styles.label,
                  { color: isDark ? '#d4d4d4' : '#334155' },
                ]}
              >
                Remarks / Action Taken{' '}
                {actionType === 'REJECT' ? (
                  <Text style={{ color: '#ef4444' }}>(Required) *</Text>
                ) : (
                  <Text style={{ color: '#94a3b8' }}>(Optional)</Text>
                )}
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
                placeholder={
                  actionType === 'REJECT'
                    ? 'State the specific reasons and changes required for rework...'
                    : 'Detail the work done, pricing notes, or verification comments...'
                }
                placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                value={remarks}
                onChangeText={setRemarks}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
              />
            </View>
          </ScrollView>

          {/* Action Footer */}
          <View
            style={[
              styles.footer,
              {
                backgroundColor: isDark ? '#141414' : '#ffffff',
                borderTopColor: isDark ? '#262626' : '#f1f5f9',
              },
            ]}
          >
            <TouchableOpacity
              style={[
                styles.cancelBtn,
                { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
              ]}
              onPress={closeWithAnimation}
              disabled={isProcessing}
            >
              <Text
                style={[
                  styles.cancelBtnText,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                Cancel
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.submitBtn, { backgroundColor: config.btnColor }]}
              onPress={handleProcessSubmit}
              disabled={isProcessing}
              activeOpacity={0.8}
            >
              <Feather name={config.icon as any} size={15} color="#ffffff" />
              <Text style={styles.submitBtnText}>
                {isProcessing ? 'Processing...' : config.btnText}
              </Text>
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
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'flex-end',
  },
  dismissArea: {
    flex: 1,
  },
  sheetContainer: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
    paddingBottom: Platform.OS === 'ios' ? 32 : 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 10,
  },
  dragHandleContainer: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  dragHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  titleText: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  subtitleText: {
    color: '#94a3b8',
    fontSize: 11.5,
    marginTop: 2,
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollView: {
    maxHeight: 450,
  },
  scrollContent: {
    padding: 20,
    gap: 14,
  },
  subjectCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
  },
  subjectCardLabel: {
    color: '#94a3b8',
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  subjectCardValue: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  formGroup: {
    gap: 6,
  },
  label: {
    fontSize: 11.5,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  uploadTrigger: {
    borderRadius: 12,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
    paddingHorizontal: 16,
    gap: 4,
  },
  uploadTriggerText: {
    fontSize: 13,
    fontWeight: '700',
    marginTop: 4,
  },
  uploadTriggerSub: {
    color: '#94a3b8',
    fontSize: 11,
  },
  pickedFileBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    gap: 10,
  },
  pickedFileName: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  pickedFileSize: {
    color: '#64748b',
    fontSize: 11,
    marginTop: 1,
  },
  existingAttachmentHint: {
    color: '#3b82f6',
    fontSize: 11,
    marginTop: 2,
  },
  textArea: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    fontSize: 12.5,
    lineHeight: 18,
    minHeight: 90,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  cancelBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  submitBtn: {
    flex: 1.6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    gap: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  submitBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
});

