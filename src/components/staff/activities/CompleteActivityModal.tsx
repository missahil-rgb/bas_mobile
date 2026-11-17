// Breadcrumb: bas_mobile/src/components/staff/activities/CompleteActivityModal.tsx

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
  FlatList,
  Alert,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import {
  CrmActivity,
  ActivityConfigItem,
} from '../../../services/crmActivityService';

interface CompleteActivityModalProps {
  visible: boolean;
  activity: CrmActivity | null;
  outcomes: ActivityConfigItem[];
  onClose: () => void;
  onSubmit: (data: { outcomeId?: string; remarks?: string }) => Promise<void>;
}

export const CompleteActivityModal: React.FC<CompleteActivityModalProps> = ({
  visible,
  activity,
  outcomes,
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

  const [outcomeId, setOutcomeId] = useState('');
  const [remarks, setRemarks] = useState('');
  const [showOutcomePicker, setShowOutcomePicker] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (visible) {
      setOutcomeId(activity?.outcomeId || '');
      setRemarks('');
      setShowOutcomePicker(false);
      setSubmitting(false);
    }
  }, [visible, activity]);

  if (!activity) return null;

  const selectedOutcome = outcomes.find((o) => o.id === outcomeId);

  const handleSubmit = async () => {
    try {
      setSubmitting(true);
      const combinedRemarks = remarks.trim()
        ? activity.remarks
          ? `${activity.remarks}\n[Completed Notes]: ${remarks.trim()}`
          : remarks.trim()
        : activity.remarks;

      await onSubmit({
        outcomeId: outcomeId || undefined,
        remarks: combinedRemarks,
      });
      closeWithAnimation();
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to complete activity');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="none"
      transparent
      onRequestClose={() => {
        if (showOutcomePicker) setShowOutcomePicker(false);
        else closeWithAnimation();
      }}
    >
      <View style={styles.overlay}>
        <TouchableOpacity
          style={styles.dismissArea}
          activeOpacity={1}
          onPress={() => {
            if (showOutcomePicker) setShowOutcomePicker(false);
            else handleBackdropPress();
          }}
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
              <View style={styles.headerIconTitle}>
                <Feather
                  name="check-circle"
                  size={16}
                  color="#10b981"
                  style={{ marginRight: 6 }}
                />
                <Text
                  style={[
                    styles.titleText,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  Complete Activity
                </Text>
              </View>
              <Text style={styles.subtitleText}>
                {activity.activityTypeName || 'Activity'} • {activity.resolvedEntityName || 'Record'}
              </Text>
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

          {/* Form Body */}
          <ScrollView
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
          >
            {/* Outcome Selector */}
            {outcomes.length > 0 && (
              <View style={styles.formGroup}>
                <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                  Activity Outcome <Text style={{ color: '#94a3b8' }}>(Optional)</Text>
                </Text>
                <TouchableOpacity
                  style={[
                    styles.dropdownSelect,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                    },
                  ]}
                  onPress={() => setShowOutcomePicker(true)}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.dropdownSelectText,
                      {
                        color: selectedOutcome
                          ? isDark
                            ? '#ffffff'
                            : '#0f172a'
                          : isDark
                          ? '#64748b'
                          : '#94a3b8',
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {selectedOutcome ? selectedOutcome.name : 'Select Outcome...'}
                  </Text>
                  <Feather name="chevron-down" size={14} color={isDark ? '#737373' : '#94a3b8'} />
                </TouchableOpacity>
              </View>
            )}

            {/* Additional Remarks */}
            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                Completion Remarks & Notes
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
                placeholder="Log conclusion, next steps, or customer feedback..."
                placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                value={remarks}
                onChangeText={setRemarks}
                multiline
                numberOfLines={3}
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
              disabled={submitting}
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
              style={[styles.submitBtn, { backgroundColor: '#059669' }]}
              onPress={handleSubmit}
              disabled={submitting}
              activeOpacity={0.8}
            >
              <Feather name="check" size={15} color="#ffffff" />
              <Text style={styles.submitBtnText}>
                {submitting ? 'Saving...' : 'Mark Completed'}
              </Text>
            </TouchableOpacity>
          </View>
        </Animated.View>

        {/* --- Outcome Picker --- */}
        {showOutcomePicker && (
          <View style={styles.pickerOverlay}>
            <TouchableOpacity
              style={styles.pickerDismissArea}
              activeOpacity={1}
              onPress={() => setShowOutcomePicker(false)}
            />
            <View
              style={[
                styles.pickerCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                  borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                },
              ]}
            >
              <View style={styles.pickerHeader}>
                <Text
                  style={[
                    styles.pickerTitle,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  Choose Outcome
                </Text>
                <TouchableOpacity onPress={() => setShowOutcomePicker(false)}>
                  <Feather name="x" size={18} color={isDark ? '#a3a3a3' : '#64748b'} />
                </TouchableOpacity>
              </View>

              <FlatList
                data={[{ id: '', name: '-- Clear Outcome --' }, ...outcomes]}
                keyExtractor={(item) => item.id || 'none'}
                style={{ maxHeight: 260 }}
                renderItem={({ item }) => {
                  const isSelected = item.id === outcomeId;
                  return (
                    <TouchableOpacity
                      style={[
                        styles.pickerItem,
                        isSelected && {
                          backgroundColor: isDark
                            ? 'rgba(16, 185, 129, 0.15)'
                            : '#ecfdf5',
                        },
                      ]}
                      onPress={() => {
                        setOutcomeId(item.id);
                        setShowOutcomePicker(false);
                      }}
                    >
                      <Text
                        style={[
                          styles.pickerItemTitle,
                          {
                            color: isSelected
                              ? '#059669'
                              : isDark
                              ? '#ffffff'
                              : '#0f172a',
                          },
                        ]}
                      >
                        {item.name}
                      </Text>
                      {isSelected && (
                        <Feather name="check" size={16} color="#059669" />
                      )}
                    </TouchableOpacity>
                  );
                }}
              />
            </View>
          </View>
        )}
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
  headerIconTitle: {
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
    maxHeight: 400,
  },
  scrollContent: {
    padding: 20,
    gap: 14,
  },
  formGroup: {
    gap: 6,
  },
  label: {
    fontSize: 11.5,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  dropdownSelect: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
  },
  dropdownSelectText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  textArea: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 12,
    fontSize: 12.5,
    lineHeight: 18,
    minHeight: 80,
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
  },
  submitBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },

  /* Pickers */
  pickerOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
    zIndex: 999,
  },
  pickerDismissArea: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  pickerCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 8,
  },
  pickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  pickerTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  pickerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 8,
  },
  pickerItemTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
});

