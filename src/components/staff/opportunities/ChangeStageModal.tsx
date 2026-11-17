// Breadcrumb: bas_mobile/src/components/staff/opportunities/ChangeStageModal.tsx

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
import {
  CrmOpportunity,
  CrmStage,
  FALLBACK_PIPELINE_STAGES,
} from '../../../services/crmOpportunityService';

interface ChangeStageModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (id: string, stageId: string, timelineRemark?: string) => Promise<void>;
  opportunity: CrmOpportunity | null;
  stages: CrmStage[];
}

export const ChangeStageModal: React.FC<ChangeStageModalProps> = ({
  visible,
  onClose,
  onSubmit,
  opportunity,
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

  const effectiveStages = stages.length > 0 ? stages : FALLBACK_PIPELINE_STAGES;

  const [selectedStageId, setSelectedStageId] = useState('');
  const [timelineRemark, setTimelineRemark] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (visible && opportunity) {
      setSelectedStageId(opportunity.stageId || effectiveStages[0]?.id || '');
      setTimelineRemark('');
    }
  }, [visible, opportunity, effectiveStages]);

  if (!opportunity) return null;

  const handleUpdate = async () => {
    if (!selectedStageId) {
      Alert.alert('Validation Error', 'Please select a pipeline stage.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(opportunity.id, selectedStageId, timelineRemark.trim() || undefined);
      closeWithAnimation();
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to change stage.');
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
                Move Deal Stage
              </Text>
              <Text
                style={[styles.subtitle, { color: isDark ? '#a3a3a3' : '#64748b' }]}
                numberOfLines={1}
              >
                {opportunity.title}
              </Text>
            </View>
            <TouchableOpacity
              onPress={closeWithAnimation}
              style={[styles.closeBtn, { backgroundColor: isDark ? '#1e1e1e' : '#f1f5f9' }]}
            >
              <Feather name="x" size={16} color={isDark ? '#d4d4d4' : '#64748b'} />
            </TouchableOpacity>
          </View>

          {/* Scrollable Stage Options */}
          <ScrollView
            showsVerticalScrollIndicator={false}
            style={styles.body}
            contentContainerStyle={styles.bodyContent}
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
          >
            <Text style={[styles.sectionLabel, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
              SELECT NEW STAGE
            </Text>

            <View style={styles.stageList}>
              {effectiveStages.map((stage, idx) => {
                const isSelected = selectedStageId === stage.id;
                const isCurrent = opportunity.stageId === stage.id;

                return (
                  <TouchableOpacity
                    key={stage.id}
                    style={[
                      styles.stageRow,
                      {
                        backgroundColor: isSelected
                          ? isDark
                            ? 'rgba(99, 102, 241, 0.15)'
                            : '#eef2ff'
                          : isDark
                          ? '#181818'
                          : '#f8fafc',
                        borderColor: isSelected
                          ? '#6366f1'
                          : isDark
                          ? '#262626'
                          : '#e2e8f0',
                      },
                    ]}
                    onPress={() => setSelectedStageId(stage.id)}
                    activeOpacity={0.7}
                  >
                    <View style={styles.stageNumBadge}>
                      <Text
                        style={[
                          styles.stageNumText,
                          { color: isSelected ? '#6366f1' : isDark ? '#737373' : '#94a3b8' },
                        ]}
                      >
                        {idx + 1}
                      </Text>
                    </View>

                    <View style={{ flex: 1 }}>
                      <Text
                        style={[
                          styles.stageName,
                          {
                            color: isSelected
                              ? '#6366f1'
                              : isDark
                              ? '#ffffff'
                              : '#0f172a',
                            fontWeight: isSelected ? '800' : '600',
                          },
                        ]}
                      >
                        {stage.name}
                      </Text>
                      {isCurrent ? (
                        <Text style={[styles.currentTag, { color: Brand.orange }]}>
                          Current Active Stage
                        </Text>
                      ) : null}
                    </View>

                    {isSelected && (
                      <Feather name="check-circle" size={18} color="#6366f1" />
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Timeline Remark */}
            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                Stage Transition Note (Optional)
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
                placeholder="e.g. Sent revised scope of work & quotation"
                placeholderTextColor={isDark ? '#64748b' : '#94a3b8'}
                value={timelineRemark}
                onChangeText={setTimelineRemark}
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
              style={[styles.submitBtn, { backgroundColor: '#6366f1' }]}
              onPress={handleUpdate}
              disabled={submitting}
              activeOpacity={0.8}
            >
              {submitting ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Text style={styles.submitBtnText}>Update Stage</Text>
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
  sectionLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  stageList: {
    gap: 8,
  },
  stageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    gap: 12,
  },
  stageNumBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stageNumText: {
    fontSize: 11,
    fontWeight: '800',
  },
  stageName: {
    fontSize: 13,
  },
  currentTag: {
    fontSize: 10,
    fontWeight: '700',
    marginTop: 2,
  },
  formGroup: {
    gap: 5,
    marginTop: 6,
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

