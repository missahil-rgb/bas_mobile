// Breadcrumb: bas_mobile/src/components/staff/followups/ResetPhaseModal.tsx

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
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { Calendar } from '../../common/Calendar';
import { CrmFollowup } from '../../../services/crmFollowupService';

interface ResetPhaseModalProps {
  visible: boolean;
  followup: CrmFollowup | null;
  onClose: () => void;
  onSubmit: (payload: {
    communicationMode?: string;
    description: string;
    nextDueAt?: string;
  }) => Promise<void>;
}

const COMMUNICATION_MODES = [
  { label: 'Phone Call', value: 'Call', icon: 'phone' },
  { label: 'Email', value: 'Email', icon: 'mail' },
  { label: 'Video Meeting', value: 'Video Meeting', icon: 'video' },
  { label: 'In-Person', value: 'In-Person Meeting', icon: 'users' },
  { label: 'WhatsApp / Text', value: 'Text Message', icon: 'message-circle' },
];

export const ResetPhaseModal: React.FC<ResetPhaseModalProps> = ({
  visible,
  followup,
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

  const [communicationMode, setCommunicationMode] = useState('Call');
  const [notes, setNotes] = useState('');
  const [nextDueDateStr, setNextDueDateStr] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showCalendar, setShowCalendar] = useState(false);

  useEffect(() => {
    if (visible && followup) {
      setCommunicationMode('Call');
      setNotes('');
      setNextDueDateStr('');
      setShowCalendar(false);
    }
  }, [visible, followup]);

  if (!followup) return null;

  const currentStageName =
    followup.outcome ||
    followup.opportunity?.stage?.name ||
    (followup.leadId ? 'Lead Phase' : 'General');

  const handleSubmit = async () => {
    if (!notes.trim()) {
      Alert.alert(
        'Required Field',
        'Please enter Meeting / Call Notes explaining the reason for resetting phase.'
      );
      return;
    }

    setSubmitting(true);
    try {
      let isoNextDue: string | undefined = undefined;
      if (nextDueDateStr) {
        isoNextDue = new Date(`${nextDueDateStr}T11:00:00`).toISOString();
      }

      await onSubmit({
        communicationMode,
        description: notes.trim(),
        nextDueAt: isoNextDue,
      });
      closeWithAnimation();
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to reset phase.');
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
        if (showCalendar) setShowCalendar(false);
        else closeWithAnimation();
      }}
    >
      <View style={styles.overlay}>
        <TouchableOpacity
          style={styles.dismissArea}
          activeOpacity={1}
          onPress={() => {
            if (showCalendar) setShowCalendar(false);
            else handleBackdropPress();
          }}
        />

        <Animated.View
          style={[
            styles.sheet,
            {
              backgroundColor: isDark ? '#141419' : '#ffffff',
              borderColor: isDark ? '#262633' : '#e2e8f0',
              transform: [{ translateY }],
            },
          ]}
          {...panResponder.panHandlers}
        >
          {/* Top Sheet Handle */}
          <View
            style={[
              styles.handle,
              { backgroundColor: isDark ? '#333333' : '#cbd5e1' },
            ]}
          />

          {/* Header Row */}
          <View
            style={[
              styles.headerRow,
              { borderBottomColor: isDark ? '#262633' : '#f1f5f9' },
            ]}
          >
            <View style={{ flex: 1 }}>
              <View style={styles.titleWithIcon}>
                <Feather name="refresh-ccw" size={16} color="#6366f1" />
                <Text
                  style={[
                    styles.title,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  Reset Phase
                </Text>
              </View>
              <Text
                style={[
                  styles.subtitle,
                  { color: isDark ? '#94a3b8' : '#64748b' },
                ]}
                numberOfLines={1}
              >
                {followup.contextLabel}
              </Text>
            </View>
            <TouchableOpacity
              onPress={closeWithAnimation}
              style={[
                styles.closeBtn,
                { backgroundColor: isDark ? '#22222b' : '#f1f5f9' },
              ]}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather
                name="x"
                size={16}
                color={isDark ? '#a1a1aa' : '#64748b'}
              />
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
            {/* Current Phase Banner */}
            <View
              style={[
                styles.phaseBanner,
                {
                  backgroundColor: isDark
                    ? 'rgba(99, 102, 241, 0.12)'
                    : '#eef2ff',
                  borderColor: isDark ? '#4338ca' : '#c7d2fe',
                },
              ]}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.phaseBannerSub}>MAINTAIN CURRENT PHASE</Text>
                <Text
                  style={[
                    styles.phaseBannerMain,
                    { color: isDark ? '#c7d2fe' : '#3730a3' },
                  ]}
                >
                  {currentStageName}
                </Text>
              </View>
              <Feather name="refresh-cw" size={16} color="#6366f1" />
            </View>

            {/* Communication Mode Chips */}
            <View style={styles.formGroup}>
              <Text
                style={[
                  styles.label,
                  { color: isDark ? '#d4d4d4' : '#334155' },
                ]}
              >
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
                              ? 'rgba(99, 102, 241, 0.2)'
                              : '#e0e7ff'
                            : isDark
                            ? '#1a1a20'
                            : '#f8fafc',
                          borderColor: isSel
                            ? '#6366f1'
                            : isDark
                            ? '#2e2e3d'
                            : '#e2e8f0',
                        },
                      ]}
                      onPress={() => setCommunicationMode(m.value)}
                      activeOpacity={0.7}
                    >
                      <Feather
                        name={m.icon as any}
                        size={13}
                        color={isSel ? '#6366f1' : isDark ? '#a3a3a3' : '#64748b'}
                      />
                      <Text
                        style={[
                          styles.modeChipText,
                          {
                            color: isSel ? '#6366f1' : isDark ? '#d4d4d4' : '#475569',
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

            {/* Schedule Next Action (Moved here per user request) */}
            <View
              style={[
                styles.nextActionBox,
                {
                  backgroundColor: isDark ? '#1a1815' : '#fffbeb',
                  borderColor: isDark ? '#3d2e14' : '#fef3c7',
                },
              ]}
            >
              <Text
                style={[
                  styles.nextActionLabel,
                  { color: isDark ? '#fbbf24' : '#b45309' },
                ]}
              >
                Schedule Next Action (Optional Due Date)
              </Text>
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => setShowCalendar(true)}
                style={[
                  styles.nextDatePickerBtn,
                  {
                    backgroundColor: isDark ? '#261f10' : '#ffffff',
                    borderColor: isDark ? '#523e1b' : '#fde68a',
                  },
                ]}
              >
                <View style={styles.nextDateLeft}>
                  <Feather
                    name="calendar"
                    size={14}
                    color="#f59e0b"
                    style={{ marginRight: 6 }}
                  />
                  <Text
                    style={[
                      styles.nextDateText,
                      {
                        color: nextDueDateStr
                          ? isDark
                            ? '#ffffff'
                            : '#0f172a'
                          : '#94a3b8',
                      },
                    ]}
                  >
                    {nextDueDateStr || 'Tap to choose next due date...'}
                  </Text>
                </View>
                {nextDueDateStr ? (
                  <TouchableOpacity
                    onPress={() => setNextDueDateStr('')}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Feather name="x-circle" size={14} color="#94a3b8" />
                  </TouchableOpacity>
                ) : (
                  <Feather name="chevron-down" size={14} color="#94a3b8" />
                )}
              </TouchableOpacity>
              <Text
                style={[
                  styles.nextActionHint,
                  { color: isDark ? '#d97706' : '#92400e' },
                ]}
              >
                If left blank, the next due date automatically follows the pipeline's stage timeline.
              </Text>
            </View>

            {/* Notes / Reason for Reset */}
            <View style={styles.formGroup}>
              <Text
                style={[
                  styles.label,
                  { color: isDark ? '#d4d4d4' : '#334155' },
                ]}
              >
                Meeting / Call Notes <Text style={{ color: '#ef4444' }}>*</Text>
              </Text>
              <TextInput
                style={[
                  styles.textArea,
                  {
                    backgroundColor: isDark ? '#1a1a20' : '#f8fafc',
                    borderColor: isDark ? '#2e2e3d' : '#e2e8f0',
                    color: isDark ? '#ffffff' : '#0f172a',
                  },
                ]}
                placeholder="What happened? Reason for maintaining/repeating this phase..."
                placeholderTextColor={isDark ? '#64748b' : '#94a3b8'}
                multiline
                numberOfLines={4}
                value={notes}
                onChangeText={setNotes}
              />
            </View>
          </ScrollView>

          {/* Footer Action */}
          <View
            style={[
              styles.footer,
              { borderTopColor: isDark ? '#262633' : '#f1f5f9' },
            ]}
          >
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
                styles.resetBtn,
                {
                  backgroundColor: '#6366f1',
                  opacity: submitting ? 0.6 : 1,
                },
              ]}
              onPress={handleSubmit}
              disabled={submitting}
              activeOpacity={0.8}
            >
              <Feather name="refresh-cw" size={14} color="#ffffff" />
              <Text style={styles.resetBtnText}>
                {submitting ? 'Resetting...' : 'Reset Phase'}
              </Text>
            </TouchableOpacity>
          </View>
        </Animated.View>

        {/* Calendar Overlay */}
        {showCalendar && (
          <View style={styles.calendarOverlayBackdrop}>
            <TouchableOpacity
              style={styles.calendarOverlayDismiss}
              activeOpacity={1}
              onPress={() => setShowCalendar(false)}
            />
            <View
              style={[
                styles.calendarModalCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                  borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                },
              ]}
            >
              <Calendar
                selectedDate={
                  nextDueDateStr || new Date().toISOString().split('T')[0]
                }
                onSelectDate={(dt) => {
                  setNextDueDateStr(dt);
                  setShowCalendar(false);
                }}
                onClose={() => setShowCalendar(false)}
                title="Next Action Due Date"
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
  titleWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
    paddingLeft: 24,
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flexShrink: 1,
  },
  bodyContent: {
    paddingHorizontal: 20,
    paddingVertical: 14,
    gap: 12,
  },
  phaseBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  phaseBannerSub: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#818cf8',
    letterSpacing: 0.4,
    marginBottom: 2,
  },
  phaseBannerMain: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  formGroup: {
    gap: 6,
  },
  label: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  modesRow: {
    gap: 8,
    paddingVertical: 2,
  },
  modeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
  },
  modeChipText: {
    fontSize: 12,
  },
  nextActionBox: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 6,
  },
  nextActionLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  nextDatePickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 38,
    borderRadius: 9,
    borderWidth: 1,
    paddingHorizontal: 10,
  },
  nextDateLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  nextDateText: {
    fontSize: 12,
    fontWeight: '600',
  },
  nextActionHint: {
    fontSize: 10,
    lineHeight: 14,
    fontWeight: '500',
  },
  textArea: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 12,
    fontSize: 12.5,
    textAlignVertical: 'top',
    minHeight: 80,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 10,
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  cancelBtn: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 9,
  },
  cancelBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  resetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 9,
  },
  resetBtnText: {
    color: '#ffffff',
    fontSize: 12.5,
    fontWeight: '800',
  },
  calendarOverlayBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999,
  },
  calendarOverlayDismiss: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  calendarModalCard: {
    width: '90%',
    maxWidth: 360,
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
    padding: 8,
    zIndex: 10000,
  },
});
