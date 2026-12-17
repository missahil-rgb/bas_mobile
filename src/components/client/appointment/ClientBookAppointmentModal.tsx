import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { hapticFeedback } from '../../../utils/haptics';
import { clientPortalService } from '../../../client';
import { ClientBottomSheet } from '../ClientBottomSheet';

export interface ClientBookAppointmentModalProps {
  visible: boolean;
  apiUrl: string;
  onClose: () => void;
  onSuccess: () => void;
}

const pad2 = (n: number) => String(n).padStart(2, '0');

const defaultDateStr = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return `${pad2(d.getDate())}-${pad2(d.getMonth() + 1)}-${d.getFullYear()}`;
};

const parseDdMmYyyyTime = (dmy: string, hhmm: string): Date | null => {
  const dateParts = dmy.trim().split('-').map(Number);
  const timeParts = hhmm.trim().split(':').map(Number);
  if (dateParts.length !== 3 || timeParts.length !== 2) return null;
  const [day, month, year] = dateParts;
  const [hour, minute] = timeParts;
  if (!day || !month || !year || year < 1900) return null;
  const dt = new Date(year, month - 1, day, hour, minute, 0, 0);
  if (
    Number.isNaN(dt.getTime()) ||
    dt.getDate() !== day ||
    dt.getMonth() !== month - 1 ||
    dt.getFullYear() !== year
  ) {
    return null;
  }
  return dt;
};

export const ClientBookAppointmentModal: React.FC<ClientBookAppointmentModalProps> = ({
  visible,
  apiUrl,
  onClose,
  onSuccess,
}) => {
  const { isDark } = useTheme();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dateStr, setDateStr] = useState(defaultDateStr);
  const [startTimeStr, setStartTimeStr] = useState('10:30');
  const [endTimeStr, setEndTimeStr] = useState('11:00');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!title.trim()) {
      Alert.alert('Missing Title', 'Please enter an appointment title.');
      return;
    }
    const start = parseDdMmYyyyTime(dateStr, startTimeStr);
    const end = parseDdMmYyyyTime(dateStr, endTimeStr);
    if (!start || !end) {
      Alert.alert('Invalid Date/Time', 'Use DD-MM-YYYY for date and HH:MM for time.');
      return;
    }
    if (end <= start) {
      Alert.alert('Invalid Time Range', 'End time must be after start time.');
      return;
    }

    setSubmitting(true);
    try {
      await clientPortalService.createAppointmentRequest(apiUrl, {
        title: title.trim(),
        description: description.trim() || undefined,
        notes: notes.trim() || undefined,
        preferredStart: start.toISOString(),
        preferredEnd: end.toISOString(),
      });
      hapticFeedback.success();
      setTitle('');
      setDescription('');
      setNotes('');
      onSuccess();
      onClose();
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to book appointment.');
    } finally {
      setSubmitting(false);
    }
  };

  const inputBg = isDark ? '#1c1c1e' : '#f8fafc';
  const borderColor = isDark ? '#2a2a2d' : '#e2e8f0';
  const textColor = isDark ? '#ffffff' : '#0f172a';
  const mutedColor = isDark ? '#a3a3a3' : '#64748b';

  return (
    <ClientBottomSheet
      visible={visible}
      onClose={onClose}
      maxHeight="88%"
      header={
        <View style={[styles.header, { borderBottomColor: borderColor }]}>
          <Text style={[styles.headerTitle, { color: textColor }]}>
            Book an Appointment
          </Text>
          <TouchableOpacity onPress={onClose} disabled={submitting}>
            <Feather name="x" size={20} color={mutedColor} />
          </TouchableOpacity>
        </View>
      }
    >
      <View style={styles.field}>
        <Text style={[styles.label, { color: textColor }]}>Title *</Text>
        <TextInput
          style={[styles.input, { backgroundColor: inputBg, borderColor, color: textColor }]}
          placeholder="e.g., GST Compliance Review"
          placeholderTextColor={mutedColor}
          value={title}
          onChangeText={setTitle}
        />
      </View>

      <View style={styles.field}>
        <Text style={[styles.label, { color: textColor }]}>
          Preferred Date (DD-MM-YYYY) *
        </Text>
        <TextInput
          style={[styles.input, { backgroundColor: inputBg, borderColor, color: textColor }]}
          placeholder="18-12-2026"
          placeholderTextColor={mutedColor}
          value={dateStr}
          onChangeText={setDateStr}
        />
      </View>

      <View style={styles.row}>
        <View style={[styles.field, { flex: 1 }]}>
          <Text style={[styles.label, { color: textColor }]}>Start (HH:MM) *</Text>
          <TextInput
            style={[styles.input, { backgroundColor: inputBg, borderColor, color: textColor }]}
            placeholder="10:30"
            placeholderTextColor={mutedColor}
            value={startTimeStr}
            onChangeText={setStartTimeStr}
          />
        </View>
        <View style={[styles.field, { flex: 1 }]}>
          <Text style={[styles.label, { color: textColor }]}>End (HH:MM) *</Text>
          <TextInput
            style={[styles.input, { backgroundColor: inputBg, borderColor, color: textColor }]}
            placeholder="11:00"
            placeholderTextColor={mutedColor}
            value={endTimeStr}
            onChangeText={setEndTimeStr}
          />
        </View>
      </View>

      <View style={styles.field}>
        <Text style={[styles.label, { color: textColor }]}>Description</Text>
        <TextInput
          style={[
            styles.input,
            styles.textArea,
            { backgroundColor: inputBg, borderColor, color: textColor },
          ]}
          placeholder="Agenda or topics to discuss..."
          placeholderTextColor={mutedColor}
          value={description}
          onChangeText={setDescription}
          multiline
        />
      </View>

      <View style={styles.field}>
        <Text style={[styles.label, { color: textColor }]}>Additional Notes</Text>
        <TextInput
          style={[styles.input, { backgroundColor: inputBg, borderColor, color: textColor }]}
          placeholder="Any special preferences..."
          placeholderTextColor={mutedColor}
          value={notes}
          onChangeText={setNotes}
        />
      </View>

      <TouchableOpacity
        style={[styles.submitBtn, submitting && { opacity: 0.7 }]}
        onPress={handleSubmit}
        disabled={submitting}
        activeOpacity={0.85}
      >
        {submitting ? (
          <ActivityIndicator color="#ffffff" size="small" />
        ) : (
          <>
            <Feather name="send" size={15} color="#ffffff" />
            <Text style={styles.submitText}>Submit Request</Text>
          </>
        )}
      </TouchableOpacity>
    </ClientBottomSheet>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerTitle: { fontSize: 17, fontWeight: '800' },
  field: { gap: 6 },
  row: { flexDirection: 'row', gap: 10 },
  label: { fontSize: 12.5, fontWeight: '700' },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14,
  },
  textArea: { minHeight: 78, textAlignVertical: 'top' },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Brand.orange,
    borderRadius: 14,
    paddingVertical: 14,
    marginTop: 4,
  },
  submitText: { color: '#ffffff', fontSize: 15, fontWeight: '800' },
});
