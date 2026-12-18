// Breadcrumb: bas_mobile/src/components/calendarTab/CreatePersonalEventModal.tsx

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Switch,
  Platform,
  Alert,
  ActivityIndicator,
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { calendarTabService } from './calendarTabService';

interface CreatePersonalEventModalProps {
  visible: boolean;
  onClose: () => void;
  initialDate?: Date;
  apiUrl: string;
  token: string | null;
  onCreated: (createdEvent: any) => void;
}

const EVENT_CATEGORIES = [
  { label: 'Personal', icon: 'user', color: '#8b5cf6', bg: '#f5f3ff' },
  { label: 'Meeting', icon: 'briefcase', color: '#3b82f6', bg: '#eff6ff' },
  { label: 'Reminder', icon: 'bell', color: Brand.orange, bg: Brand.orangeBg },
  { label: 'Task', icon: 'check-circle', color: '#10b981', bg: '#ecfdf5' },
];

const TIME_SLOTS = [
  { label: '09:00 AM', hour: 9, min: 0 },
  { label: '10:00 AM', hour: 10, min: 0 },
  { label: '11:00 AM', hour: 11, min: 0 },
  { label: '01:00 PM', hour: 13, min: 0 },
  { label: '02:30 PM', hour: 14, min: 30 },
  { label: '04:00 PM', hour: 16, min: 0 },
  { label: '05:30 PM', hour: 17, min: 30 },
  { label: '07:00 PM', hour: 19, min: 0 },
];

const DURATION_OPTIONS = [
  { label: '30m', minutes: 30 },
  { label: '1h', minutes: 60 },
  { label: '2h', minutes: 120 },
];

export const CreatePersonalEventModal: React.FC<CreatePersonalEventModalProps> = ({
  visible,
  onClose,
  initialDate,
  apiUrl,
  token,
  onCreated,
}) => {
  const { theme, isDark } = useTheme();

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

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [meetingLink, setMeetingLink] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(EVENT_CATEGORIES[0]);

  // Date selection
  const [eventDate, setEventDate] = useState<Date>(new Date());

  // Time & Duration
  const [isAllDay, setIsAllDay] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState(TIME_SLOTS[1]); // default 10:00 AM
  const [selectedDuration, setSelectedDuration] = useState(DURATION_OPTIONS[1]); // default 1h

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (visible) {
      setTitle('');
      setDescription('');
      setMeetingLink('');
      setSelectedCategory(EVENT_CATEGORIES[0]);
      setIsAllDay(false);
      setSelectedSlot(TIME_SLOTS[1]);
      setSelectedDuration(DURATION_OPTIONS[1]);
      setEventDate(initialDate ? new Date(initialDate) : new Date());
    }
  }, [visible, initialDate]);

  const adjustDateByDays = (deltaDays: number) => {
    const next = new Date(eventDate);
    next.setDate(next.getDate() + deltaDays);
    setEventDate(next);
  };

  const handleSave = async () => {
    if (!title.trim()) {
      Alert.alert('Title Required', 'Please enter a title for the event.');
      return;
    }

    setLoading(true);
    try {
      let start: Date;
      let end: Date;

      if (isAllDay) {
        start = new Date(eventDate);
        start.setHours(0, 0, 0, 0);
        end = new Date(eventDate);
        end.setHours(23, 59, 59, 999);
      } else {
        start = new Date(eventDate);
        start.setHours(selectedSlot.hour, selectedSlot.min, 0, 0);
        end = new Date(start);
        end.setMinutes(start.getMinutes() + selectedDuration.minutes);
      }

      const payload = {
        title: title.trim(),
        description: description.trim() || selectedCategory.label,
        startDate: start.toISOString(),
        endDate: end.toISOString(),
        isAllDay,
        color: selectedCategory.color,
        meetingLink: meetingLink.trim() || undefined,
      };

      const result = await calendarTabService.createPersonalEvent(
        apiUrl,
        token,
        payload
      );

      onCreated(result);
      closeWithAnimation();
    } catch (err: any) {
      Alert.alert('Save Failed', err.message || 'Could not schedule event.');
    } finally {
      setLoading(false);
    }
  };

  const formattedDate = eventDate.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={closeWithAnimation}
    >
      <View style={styles.backdrop}>
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={handleBackdropPress}
        />

        <Animated.View
          style={[
            styles.modalSheet,
            {
              backgroundColor: theme.card,
              borderTopColor: theme.border,
              transform: [{ translateY }],
            },
          ]}
          {...panResponder.panHandlers}
        >
          {/* Drag Handle */}
          <View style={styles.handleContainer}>
            <View style={[styles.dragHandle, { backgroundColor: theme.border }]} />
          </View>

          {/* Header */}
          <View style={styles.modalHeader}>
            <View>
              <Text style={[styles.modalTitle, { color: theme.text }]}>
                New Event
              </Text>
              <Text style={[styles.modalSubtitle, { color: theme.textSecondary }]}>
                Schedule a personal task, meeting or reminder
              </Text>
            </View>

            <TouchableOpacity
              onPress={closeWithAnimation}
              style={[
                styles.closeButton,
                { backgroundColor: theme.headerBg },
              ]}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Feather name="x" size={18} color={theme.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Form Scroll */}
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            scrollEventThrottle={16}
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
          >
            {/* Title Input */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>
                Event Title *
              </Text>
              <TextInput
                style={[
                  styles.textInput,
                  {
                    backgroundColor: theme.headerBg,
                    borderColor: theme.border,
                    color: theme.text,
                  },
                ]}
                placeholder="e.g. Audit review call, GST deadline"
                placeholderTextColor={theme.textMuted}
                value={title}
                onChangeText={setTitle}
                autoCapitalize="sentences"
              />
            </View>

            {/* Category Chips */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>
                Category
              </Text>
              <View style={styles.categoryRow}>
                {EVENT_CATEGORIES.map((cat) => {
                  const isSelected = selectedCategory.label === cat.label;
                  return (
                    <TouchableOpacity
                      key={cat.label}
                      style={[
                        styles.categoryChip,
                        {
                          backgroundColor: isSelected
                            ? isDark
                              ? primaryAlpha(0.18)
                              : Brand.orangeBg
                            : theme.headerBg,
                          borderColor: isSelected
                            ? Brand.orange
                            : theme.border,
                        },
                      ]}
                      activeOpacity={0.7}
                      onPress={() => setSelectedCategory(cat)}
                    >
                      <Feather
                        name={cat.icon as any}
                        size={13}
                        color={isSelected ? Brand.orange : theme.textSecondary}
                      />
                      <Text
                        style={[
                          styles.categoryChipText,
                          {
                            color: isSelected ? Brand.orange : theme.text,
                            fontWeight: isSelected ? '700' : '500',
                          },
                        ]}
                      >
                        {cat.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Date Chooser Bar */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>
                Date
              </Text>
              <View
                style={[
                  styles.dateStepper,
                  {
                    backgroundColor: theme.headerBg,
                    borderColor: theme.border,
                  },
                ]}
              >
                <TouchableOpacity
                  style={styles.stepBtn}
                  activeOpacity={0.7}
                  onPress={() => adjustDateByDays(-1)}
                >
                  <Feather name="chevron-left" size={18} color={theme.text} />
                </TouchableOpacity>

                <View style={styles.dateCenter}>
                  <Feather name="calendar" size={14} color={Brand.orange} />
                  <Text style={[styles.dateCenterText, { color: theme.text }]}>
                    {formattedDate}
                  </Text>
                </View>

                <TouchableOpacity
                  style={styles.stepBtn}
                  activeOpacity={0.7}
                  onPress={() => adjustDateByDays(1)}
                >
                  <Feather name="chevron-right" size={18} color={theme.text} />
                </TouchableOpacity>
              </View>
            </View>

            {/* All Day Toggle */}
            <View
              style={[
                styles.toggleRow,
                {
                  backgroundColor: theme.headerBg,
                  borderColor: theme.border,
                },
              ]}
            >
              <View style={styles.toggleLeft}>
                <Feather name="clock" size={16} color={Brand.orange} />
                <View>
                  <Text style={[styles.toggleTitle, { color: theme.text }]}>
                    All Day Event
                  </Text>
                  <Text style={[styles.toggleSubtitle, { color: theme.textSecondary }]}>
                    Does not have specific hours
                  </Text>
                </View>
              </View>
              <Switch
                value={isAllDay}
                onValueChange={setIsAllDay}
                trackColor={{ false: theme.border, true: Brand.orange }}
                thumbColor="#ffffff"
              />
            </View>

            {/* Time Slot Selection (if not all day) */}
            {!isAllDay && (
              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: theme.textSecondary }]}>
                  Start Time
                </Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.slotsScroll}
                >
                  {TIME_SLOTS.map((slot) => {
                    const isSelected = selectedSlot.label === slot.label;
                    return (
                      <TouchableOpacity
                        key={slot.label}
                        style={[
                          styles.slotChip,
                          {
                            backgroundColor: isSelected
                              ? Brand.orange
                              : theme.headerBg,
                            borderColor: isSelected
                              ? Brand.orange
                              : theme.border,
                          },
                        ]}
                        activeOpacity={0.7}
                        onPress={() => setSelectedSlot(slot)}
                      >
                        <Text
                          style={[
                            styles.slotChipText,
                            {
                              color: isSelected ? '#ffffff' : theme.text,
                              fontWeight: isSelected ? '700' : '500',
                            },
                          ]}
                        >
                          {slot.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>

                {/* Duration */}
                <View style={styles.durationRow}>
                  <Text style={[styles.subLabel, { color: theme.textSecondary }]}>
                    Duration:
                  </Text>
                  {DURATION_OPTIONS.map((dur) => {
                    const isSelected = selectedDuration.label === dur.label;
                    return (
                      <TouchableOpacity
                        key={dur.label}
                        style={[
                          styles.durationChip,
                          {
                            backgroundColor: isSelected
                              ? isDark
                                ? primaryAlpha(0.2)
                                : Brand.orangeBg
                              : theme.headerBg,
                            borderColor: isSelected
                              ? Brand.orange
                              : theme.border,
                          },
                        ]}
                        activeOpacity={0.7}
                        onPress={() => setSelectedDuration(dur)}
                      >
                        <Text
                          style={[
                            styles.durationText,
                            {
                              color: isSelected ? Brand.orange : theme.text,
                              fontWeight: isSelected ? '700' : '500',
                            },
                          ]}
                        >
                          {dur.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            )}

            {/* Meeting Link (Optional) */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>
                Meeting Link (Optional)
              </Text>
              <TextInput
                style={[
                  styles.textInput,
                  {
                    backgroundColor: theme.headerBg,
                    borderColor: theme.border,
                    color: theme.text,
                  },
                ]}
                placeholder="e.g. https://meet.google.com/xyz or Zoom URL"
                placeholderTextColor={theme.textMuted}
                value={meetingLink}
                onChangeText={setMeetingLink}
                autoCapitalize="none"
                keyboardType="url"
              />
            </View>

            {/* Description / Notes */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>
                Description / Notes
              </Text>
              <TextInput
                style={[
                  styles.textArea,
                  {
                    backgroundColor: theme.headerBg,
                    borderColor: theme.border,
                    color: theme.text,
                  },
                ]}
                placeholder="Add any agenda, reminders, or checklist items..."
                placeholderTextColor={theme.textMuted}
                value={description}
                onChangeText={setDescription}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
              />
            </View>

            {/* Save Button */}
            <TouchableOpacity
              style={[
                styles.submitBtn,
                { backgroundColor: Brand.orange },
                loading && { opacity: 0.7 },
              ]}
              activeOpacity={0.8}
              onPress={handleSave}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <>
                  <Feather name="check" size={18} color="#ffffff" />
                  <Text style={styles.submitBtnText}>Schedule Event</Text>
                </>
              )}
            </TouchableOpacity>
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  touchOutside: {
    flex: 1,
  },
  modalSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    maxHeight: '88%',
    paddingBottom: Platform.OS === 'ios' ? 34 : 20,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
      },
      android: {
        elevation: 8,
      },
    }),
  },
  handleContainer: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 6,
  },
  dragHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  modalSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 24,
    gap: 16,
  },
  inputGroup: {
    gap: 6,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  textInput: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
  },
  textArea: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    minHeight: 80,
  },
  categoryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  categoryChipText: {
    fontSize: 12,
  },
  dateStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  stepBtn: {
    width: 34,
    height: 34,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateCenter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dateCenterText: {
    fontSize: 14,
    fontWeight: '700',
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  toggleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  toggleTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  toggleSubtitle: {
    fontSize: 11,
    marginTop: 1,
  },
  slotsScroll: {
    gap: 8,
    paddingVertical: 4,
  },
  slotChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  slotChipText: {
    fontSize: 12,
  },
  durationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  subLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  durationChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  durationText: {
    fontSize: 11,
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 12,
    marginTop: 8,
    ...Platform.select({
      ios: {
        shadowColor: Brand.orange,
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.3,
        shadowRadius: 5,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  submitBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
});

