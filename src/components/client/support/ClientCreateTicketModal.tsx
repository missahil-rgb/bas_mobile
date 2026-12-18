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
import * as DocumentPicker from 'expo-document-picker';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { hapticFeedback } from '../../../utils/haptics';
import { clientPortalService, ClientTicketPriority } from '../../../client';
import { ClientBottomSheet } from '../ClientBottomSheet';

export interface ClientCreateTicketModalProps {
  visible: boolean;
  apiUrl: string;
  token?: string | null;
  onClose: () => void;
  onSuccess: () => void;
}

const CATEGORIES: Array<{
  label: string;
  sub: string;
  icon: string;
}> = [
  { label: 'Service Issue', sub: 'Issues with delivered services', icon: 'life-buoy' },
  { label: 'Billing / Invoices', sub: 'Payments, dues, tax queries', icon: 'credit-card' },
  { label: 'Technical Support', sub: 'Bugs, portal access, system errors', icon: 'zap' },
  { label: 'Operations & HR', sub: 'Operational requests or inquiries', icon: 'layers' },
  { label: 'Other / Custom', sub: 'Any other questions or feedback', icon: 'alert-circle' },
];

const PRIORITIES: Array<{
  key: ClientTicketPriority;
  label: string;
  sub: string;
  dot?: string;
}> = [
  { key: 'LOW', label: 'Low', sub: 'General inquiry' },
  { key: 'MEDIUM', label: 'Medium', sub: 'Standard issue' },
  { key: 'HIGH', label: 'High', sub: 'Impacting work' },
  { key: 'URGENT', label: 'Urgent', sub: 'Critical blocker', dot: '#ef4444' },
];

export const ClientCreateTicketModal: React.FC<ClientCreateTicketModalProps> = ({
  visible,
  apiUrl,
  token,
  onClose,
  onSuccess,
}) => {
  const { isDark } = useTheme();
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactDesignation, setContactDesignation] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0].label);
  const [priority, setPriority] = useState<ClientTicketPriority>('MEDIUM');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [file, setFile] = useState<{ uri: string; name: string; mimeType?: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handlePickFile = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        copyToCacheDirectory: true,
        multiple: false,
      });
      if (!res.canceled && res.assets?.[0]) {
        const a = res.assets[0];
        setFile({ uri: a.uri, name: a.name, mimeType: a.mimeType });
      }
    } catch {
      Alert.alert('File Error', 'Could not select attachment.');
    }
  };

  const handleSubmit = async () => {
    if (!contactName.trim() || !contactPhone.trim()) {
      Alert.alert('Missing Contact Info', 'Please enter your name and phone / WhatsApp.');
      return;
    }
    if (!title.trim() || !description.trim()) {
      Alert.alert('Missing Details', 'Please enter both subject and description.');
      return;
    }
    setSubmitting(true);
    try {
      await clientPortalService.createGrievance(
        apiUrl,
        {
          category,
          priority,
          title: title.trim(),
          description: description.trim(),
          contactName: contactName.trim(),
          contactPhone: contactPhone.trim(),
          contactDesignation: contactDesignation.trim() || undefined,
          contactEmail: contactEmail.trim() || undefined,
          file,
        },
        token
      );
      hapticFeedback.success();
      setContactName('');
      setContactPhone('');
      setContactDesignation('');
      setContactEmail('');
      setTitle('');
      setDescription('');
      setFile(null);
      onSuccess();
      onClose();
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to open support ticket.');
    } finally {
      setSubmitting(false);
    }
  };

  const inputBg = isDark ? '#1c1c1e' : '#f8fafc';
  const cardBg = isDark ? '#19191c' : '#f8fafc';
  const borderColor = isDark ? '#2a2a2d' : '#e2e8f0';
  const textColor = isDark ? '#ffffff' : '#0f172a';
  const mutedColor = isDark ? '#a3a3a3' : '#64748b';

  return (
    <ClientBottomSheet
      visible={visible}
      onClose={onClose}
      maxHeight="92%"
      header={
        <View style={[styles.header, { borderBottomColor: borderColor }]}>
          <View style={{ flex: 1, marginRight: 10 }}>
            <Text style={[styles.headerTitle, { color: textColor }]}>
              Open New Support Ticket
            </Text>
            <Text style={[styles.headerSub, { color: mutedColor }]}>
              Let us know what you need help with. We&apos;ll assign an agent shortly.
            </Text>
          </View>
          <TouchableOpacity onPress={onClose} disabled={submitting}>
            <Feather name="x" size={20} color={mutedColor} />
          </TouchableOpacity>
        </View>
      }
    >
      {/* 1. SUBMITTER / CONTACT PERSON */}
      <View style={[styles.contactBox, { backgroundColor: cardBg, borderColor }]}>
        <View style={styles.contactHead}>
          <Feather name="user" size={13} color={Brand.orange} />
          <Text style={[styles.sectionHeader, { color: Brand.orange }]}>
            1. SUBMITTER / CONTACT PERSON
          </Text>
        </View>

        <View style={styles.field}>
          <Text style={[styles.label, { color: textColor }]}>Your Name *</Text>
          <View style={[styles.iconInput, { backgroundColor: inputBg, borderColor }]}>
            <Feather name="user" size={14} color={mutedColor} />
            <TextInput
              style={[styles.innerInput, { color: textColor }]}
              placeholder="e.g. Rohit Sharma"
              placeholderTextColor={mutedColor}
              value={contactName}
              onChangeText={setContactName}
            />
          </View>
        </View>

        <View style={styles.field}>
          <Text style={[styles.label, { color: textColor }]}>Phone / WhatsApp *</Text>
          <View style={[styles.iconInput, { backgroundColor: inputBg, borderColor }]}>
            <Feather name="phone" size={14} color={mutedColor} />
            <TextInput
              style={[styles.innerInput, { color: textColor }]}
              placeholder="e.g. 9876543210 or +91 9876543210"
              placeholderTextColor={mutedColor}
              value={contactPhone}
              onChangeText={setContactPhone}
              keyboardType="phone-pad"
            />
          </View>
        </View>

        <View style={styles.field}>
          <Text style={[styles.label, { color: textColor }]}>
            Department / Role (Optional)
          </Text>
          <View style={[styles.iconInput, { backgroundColor: inputBg, borderColor }]}>
            <Feather name="briefcase" size={14} color={mutedColor} />
            <TextInput
              style={[styles.innerInput, { color: textColor }]}
              placeholder="e.g. Accounts, Operations, GST"
              placeholderTextColor={mutedColor}
              value={contactDesignation}
              onChangeText={setContactDesignation}
            />
          </View>
        </View>

        <View style={styles.field}>
          <Text style={[styles.label, { color: textColor }]}>Direct Email (Optional)</Text>
          <View style={[styles.iconInput, { backgroundColor: inputBg, borderColor }]}>
            <Feather name="mail" size={14} color={mutedColor} />
            <TextInput
              style={[styles.innerInput, { color: textColor }]}
              placeholder="e.g. rohit@company.com"
              placeholderTextColor={mutedColor}
              value={contactEmail}
              onChangeText={setContactEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>
        </View>
      </View>

      {/* 2. ISSUE CATEGORY */}
      <View style={styles.field}>
        <Text style={[styles.sectionLabel, { color: mutedColor }]}>2. ISSUE CATEGORY</Text>
        <View style={styles.cardsGrid}>
          {CATEGORIES.map((c) => {
            const active = category === c.label;
            return (
              <TouchableOpacity
                key={c.label}
                style={[
                  styles.optionCard,
                  {
                    backgroundColor: active
                      ? isDark
                        ? primaryAlpha(0.14)
                        : Brand.orangeBg
                      : inputBg,
                    borderColor: active ? Brand.orange : borderColor,
                  },
                ]}
                onPress={() => {
                  hapticFeedback.selection();
                  setCategory(c.label);
                }}
              >
                <View style={styles.optionTop}>
                  <Feather
                    name={c.icon as any}
                    size={14}
                    color={active ? Brand.orange : textColor}
                  />
                  <Text
                    style={[
                      styles.optionTitle,
                      { color: active ? Brand.orange : textColor },
                    ]}
                    numberOfLines={1}
                  >
                    {c.label}
                  </Text>
                </View>
                <Text style={[styles.optionSub, { color: mutedColor }]} numberOfLines={2}>
                  {c.sub}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* 3. PRIORITY LEVEL */}
      <View style={styles.field}>
        <Text style={[styles.sectionLabel, { color: mutedColor }]}>3. PRIORITY LEVEL</Text>
        <View style={styles.priorityGrid}>
          {PRIORITIES.map((p) => {
            const active = priority === p.key;
            return (
              <TouchableOpacity
                key={p.key}
                style={[
                  styles.priorityCard,
                  {
                    backgroundColor: active
                      ? isDark
                        ? primaryAlpha(0.14)
                        : Brand.orangeBg
                      : inputBg,
                    borderColor: active ? Brand.orange : borderColor,
                  },
                ]}
                onPress={() => {
                  hapticFeedback.selection();
                  setPriority(p.key);
                }}
              >
                <View style={styles.priorityTitleRow}>
                  {p.dot ? <View style={[styles.redDot, { backgroundColor: p.dot }]} /> : null}
                  <Text
                    style={[
                      styles.priorityTitle,
                      { color: active ? Brand.orange : textColor },
                    ]}
                  >
                    {p.label}
                  </Text>
                </View>
                <Text style={[styles.optionSub, { color: mutedColor }]} numberOfLines={1}>
                  {p.sub}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* 4. SUBJECT */}
      <View style={styles.field}>
        <Text style={[styles.sectionLabel, { color: mutedColor }]}>4. SUBJECT *</Text>
        <TextInput
          style={[styles.input, { backgroundColor: inputBg, borderColor, color: textColor }]}
          placeholder="Brief summary of the issue or inquiry"
          placeholderTextColor={mutedColor}
          value={title}
          onChangeText={setTitle}
        />
      </View>

      {/* 5. DESCRIPTION & DETAILS */}
      <View style={styles.field}>
        <Text style={[styles.sectionLabel, { color: mutedColor }]}>
          5. DESCRIPTION &amp; DETAILS *
        </Text>
        <TextInput
          style={[
            styles.input,
            styles.textArea,
            { backgroundColor: inputBg, borderColor, color: textColor },
          ]}
          placeholder="Please describe the issue in detail, including steps to reproduce, relevant invoice numbers, or background context..."
          placeholderTextColor={mutedColor}
          value={description}
          onChangeText={setDescription}
          multiline
        />
      </View>

      {/* 6. ATTACHMENT / SCREENSHOT (OPTIONAL) */}
      <View style={styles.field}>
        <Text style={[styles.sectionLabel, { color: mutedColor }]}>
          6. ATTACHMENT / SCREENSHOT (OPTIONAL)
        </Text>
        <TouchableOpacity
          style={[styles.uploadBtn, { backgroundColor: inputBg, borderColor }]}
          onPress={handlePickFile}
        >
          <Feather name="paperclip" size={18} color={Brand.orange} />
          <Text style={[styles.uploadTitle, { color: textColor }]} numberOfLines={1}>
            {file ? file.name : 'Tap to attach file'}
          </Text>
          <Text style={[styles.uploadSub, { color: mutedColor }]}>
            Supports PNG, JPG, PDF, DOCX, XLSX (up to 10MB)
          </Text>
        </TouchableOpacity>
      </View>

      {/* Footer Actions */}
      <View style={styles.footerRow}>
        <TouchableOpacity
          style={[styles.cancelBtn, { borderColor, backgroundColor: inputBg }]}
          onPress={onClose}
          disabled={submitting}
        >
          <Text style={[styles.cancelText, { color: textColor }]}>Cancel</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.submitBtn, submitting && { opacity: 0.7 }]}
          onPress={handleSubmit}
          disabled={submitting}
        >
          {submitting ? (
            <ActivityIndicator color="#ffffff" size="small" />
          ) : (
            <>
              <Feather name="send" size={15} color="#ffffff" />
              <Text style={styles.submitText}>Submit Ticket</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </ClientBottomSheet>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerTitle: { fontSize: 17, fontWeight: '800' },
  headerSub: { fontSize: 12, marginTop: 2 },
  contactBox: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
    gap: 10,
  },
  contactHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  sectionHeader: { fontSize: 11, fontWeight: '800', letterSpacing: 0.6 },
  sectionLabel: { fontSize: 11, fontWeight: '800', letterSpacing: 0.6 },
  field: { gap: 6 },
  label: { fontSize: 12, fontWeight: '700' },
  iconInput: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
  },
  innerInput: { flex: 1, fontSize: 13.5 },
  cardsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  optionCard: {
    width: '48.5%',
    borderRadius: 12,
    borderWidth: 1,
    padding: 11,
    gap: 4,
  },
  optionTop: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  optionTitle: { fontSize: 12.5, fontWeight: '700', flex: 1 },
  optionSub: { fontSize: 10.5, lineHeight: 14 },
  priorityGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  priorityCard: {
    width: '48.5%',
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    alignItems: 'center',
    gap: 2,
  },
  priorityTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  redDot: { width: 7, height: 7, borderRadius: 3.5 },
  priorityTitle: { fontSize: 13, fontWeight: '700' },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 13.5,
  },
  textArea: { minHeight: 96, textAlignVertical: 'top' },
  uploadBtn: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 14,
    paddingVertical: 18,
    paddingHorizontal: 14,
    alignItems: 'center',
    gap: 4,
  },
  uploadTitle: { fontSize: 13, fontWeight: '700', marginTop: 4 },
  uploadSub: { fontSize: 11, textAlign: 'center' },
  footerRow: { flexDirection: 'row', gap: 10, marginTop: 4 },
  cancelBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  cancelText: { fontSize: 14, fontWeight: '700' },
  submitBtn: {
    flex: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Brand.orange,
    borderRadius: 12,
    paddingVertical: 13,
  },
  submitText: { color: '#ffffff', fontSize: 14, fontWeight: '800' },
});
