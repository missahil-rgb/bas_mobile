// Breadcrumb: bas_mobile/src/components/staff/followups/CompleteFollowupModal.tsx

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
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { CrmFollowup, CrmStageInfo } from '../../../services/crmFollowupService';

interface CompleteFollowupModalProps {
  visible: boolean;
  followup: CrmFollowup | null;
  onClose: () => void;
  onSubmit: (activityData: {
    communicationMode?: string;
    description: string;
    nextDueAt?: string;
  }, intent: 'REPEAT' | 'ADVANCE') => Promise<void>;
  stages: CrmStageInfo[];
}

const COMMUNICATION_MODES = [
  { label: 'Phone Call', value: 'Call', icon: 'phone' },
  { label: 'Email', value: 'Email', icon: 'mail' },
  { label: 'Video Meeting', value: 'Video Meeting', icon: 'video' },
  { label: 'In-Person', value: 'In-Person Meeting', icon: 'users' },
  { label: 'WhatsApp / Text', value: 'Text Message', icon: 'message-circle' },
];

export const CompleteFollowupModal: React.FC<CompleteFollowupModalProps> = ({
  visible,
  followup,
  onClose,
  onSubmit,
  stages,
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

  const [communicationMode, setCommunicationMode] = useState('Call');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (visible && followup) {
      setCommunicationMode('Call');
      setNotes('');
    }
  }, [visible, followup]);

  if (!followup) return null;

  const isOpportunity = Boolean(followup.opportunityId);
  const currentStageName =
    followup.outcome ||
    followup.opportunity?.stage?.name ||
    (followup.leadId ? 'Lead Phase' : 'General');

  // Compute Next Stage Name
  let nextStageName = 'Next Pipeline Stage';
  if (isOpportunity && followup.opportunity?.pipelineId) {
    const oppPipelineId = followup.opportunity.pipelineId;
    const currentOrder = followup.opportunity.stage?.order || 0;
    const pipelineStages = stages
      .filter((s) => s.pipelineId === oppPipelineId)
      .sort((a, b) => (a.order || 0) - (b.order || 0));

    const nextStage = pipelineStages.find((s) => (s.order || 0) > currentOrder);
    if (nextStage) {
      nextStageName = nextStage.name;
    } else {
      nextStageName = 'Terminal / Final Phase';
    }
  }

  const handleSubmit = async () => {
    if (!notes.trim()) {
      Alert.alert('Required Field', 'Please enter Meeting / Call Notes before completing.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(
        {
          communicationMode,
          description: notes.trim(),
        },
        'ADVANCE'
      );
      closeWithAnimation();
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to complete task.');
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
      <View style={styles.overlay}>
        <TouchableOpacity
          style={styles.dismissArea}
          activeOpacity={1}
          onPress={handleBackdropPress}
        />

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
            <View style={{ flex: 1 }}>
              <Text style={[styles.title, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                Complete Task & Bridge
              </Text>
              <Text style={[styles.subtitle, { color: isDark ? '#a3a3a3' : '#64748b' }]} numberOfLines={1}>
                {followup.contextLabel}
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
            {/* Stage Progression Banner (for Opportunities) */}
            {isOpportunity && (
              <View
                style={[
                  styles.progressionBanner,
                  {
                    backgroundColor: isDark ? 'rgba(99, 102, 241, 0.12)' : '#eef2ff',
                    borderColor: isDark ? '#4338ca' : '#c7d2fe',
                  },
                ]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={[styles.bannerSubLabel, { color: '#818cf8' }]}>CURRENT PHASE</Text>
                  <Text style={[styles.bannerMainText, { color: isDark ? '#c7d2fe' : '#3730a3' }]}>
                    {currentStageName}
                  </Text>
                </View>

                <Feather name="arrow-right" size={18} color="#6366f1" style={{ marginHorizontal: 8 }} />

                <View style={{ flex: 1, alignItems: 'flex-end' }}>
                  <Text style={[styles.bannerSubLabel, { color: '#818cf8' }]}>IF ADVANCING NEXT</Text>
                  <Text
                    style={[styles.bannerMainText, { color: isDark ? '#c7d2fe' : '#3730a3' }]}
                    numberOfLines={1}
                  >
                    {nextStageName}
                  </Text>
                </View>
              </View>
            )}

            {/* Communication Mode Chips */}
            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                Mode of Communication
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.modesRow}
              >
                {COMMUNICATION_MODES.map((m) => {
                  const isSel = communicationMode === m.value;
                  return (
                    <TouchableOpacity
                      key={m.value}
                      style={[
                        styles.modeChip,
                        {
                          backgroundColor: isSel
                            ? isDark
                              ? 'rgba(16, 185, 129, 0.18)'
                              : '#ecfdf5'
                            : isDark
                            ? '#1a1a1a'
                            : '#f8fafc',
                          borderColor: isSel
                            ? '#10b981'
                            : isDark
                            ? '#2e2e2e'
                            : '#e2e8f0',
                        },
                      ]}
                      onPress={() => setCommunicationMode(m.value)}
                      activeOpacity={0.7}
                    >
                      <Feather
                        name={m.icon as any}
                        size={13}
                        color={isSel ? '#10b981' : isDark ? '#a3a3a3' : '#64748b'}
                      />
                      <Text
                        style={[
                          styles.modeChipText,
                          {
                            color: isSel ? '#10b981' : isDark ? '#d4d4d4' : '#475569',
                            fontWeight: isSel ? '800' : '600',
                          },
                        ]}
                      >
                        {m.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            {/* Notes / Meeting Summary */}
            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                Meeting / Call Notes <Text style={{ color: '#ef4444' }}>*</Text>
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
                placeholder="What happened during this follow-up? E.g., client agreed on proposal terms..."
                placeholderTextColor={isDark ? '#64748b' : '#94a3b8'}
                multiline
                numberOfLines={4}
                value={notes}
                onChangeText={setNotes}
              />
            </View>
          </ScrollView>

          {/* Action Buttons Footer: Cancel & Complete & Advance */}
          <View style={[styles.footer, { borderTopColor: isDark ? '#262626' : '#f1f5f9' }]}>
            <TouchableOpacity
              style={[
                styles.cancelBtn,
                { backgroundColor: isDark ? '#22222b' : '#f1f5f9' },
              ]}
              onPress={closeWithAnimation}
              disabled={submitting}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.cancelBtnText,
                  { color: isDark ? '#d4d4d8' : '#475569' },
                ]}
              >
                Cancel
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.advanceBtn,
                { backgroundColor: '#059669', opacity: submitting ? 0.6 : 1 },
              ]}
              onPress={handleSubmit}
              disabled={submitting}
              activeOpacity={0.8}
            >
              <Feather name="check-circle" size={15} color="#ffffff" />
              <Text style={styles.advanceBtnText}>
                {submitting ? 'Saving...' : 'Complete & Advance'}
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
    overflow: 'hidden',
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
    gap: 12,
  },
  title: {
    fontSize: 16.5,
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
    gap: 14,
  },
  progressionBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  bannerSubLabel: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  bannerMainText: {
    fontSize: 13,
    fontWeight: '800',
  },
  formGroup: {
    gap: 6,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.1,
  },
  modesRow: {
    gap: 8,
    paddingVertical: 2,
  },
  modeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    gap: 6,
  },
  modeChipText: {
    fontSize: 12,
  },
  textArea: {
    minHeight: 85,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    textAlignVertical: 'top',
  },
  nextActionBox: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    gap: 8,
  },
  nextActionLabel: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  nextDatePickerBtn: {
    height: 40,
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
  },
  nextDateLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  nextDateText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  nextActionHint: {
    fontSize: 10.5,
    fontWeight: '500',
    lineHeight: 14,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  repeatBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
    gap: 6,
  },
  cancelBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  cancelBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  advanceBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 42,
    borderRadius: 10,
    gap: 6,
  },
  advanceBtnText: {
    color: '#ffffff',
    fontSize: 12.5,
    fontWeight: '800',
  },
});

