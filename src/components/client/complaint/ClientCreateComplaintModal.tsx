import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { hapticFeedback } from '../../../utils/haptics';
import { clientPortalService, ClientComplaintOptions } from '../../../client';

export interface ClientCreateComplaintModalProps {
  visible: boolean;
  apiUrl: string | null;
  token: string | null;
  onClose: () => void;
  onCreated: () => void;
}

type PickerKind = 'dept' | 'emp' | null;

export const ClientCreateComplaintModal: React.FC<ClientCreateComplaintModalProps> = ({
  visible,
  apiUrl,
  token,
  onClose,
  onCreated,
}) => {
  const { isDark } = useTheme();
  const [description, setDescription] = useState('');
  const [targetDeptId, setTargetDeptId] = useState('');
  const [targetEmpId, setTargetEmpId] = useState('');
  const [options, setOptions] = useState<ClientComplaintOptions>({
    departments: [],
    employees: [],
  });
  const [loadingOptions, setLoadingOptions] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [pickerKind, setPickerKind] = useState<PickerKind>(null);
  const [pickerSearch, setPickerSearch] = useState('');

  useEffect(() => {
    if (!visible) return;
    setDescription('');
    setTargetDeptId('');
    setTargetEmpId('');
    setPickerKind(null);
    setPickerSearch('');
    if (!apiUrl) return;
    setLoadingOptions(true);
    clientPortalService
      .getComplaintOptions(apiUrl, token)
      .then(setOptions)
      .finally(() => setLoadingOptions(false));
  }, [visible, apiUrl, token]);

  const selectedDept = useMemo(
    () => options.departments.find((d) => d.id === targetDeptId),
    [options.departments, targetDeptId]
  );
  const selectedEmp = useMemo(
    () => options.employees.find((e) => e.id === targetEmpId),
    [options.employees, targetEmpId]
  );

  const pickerItems = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    const list = pickerKind === 'dept' ? options.departments : options.employees;
    if (!q) return list;
    return list.filter((item) => item.name.toLowerCase().includes(q));
  }, [pickerKind, pickerSearch, options]);

  const handleSubmit = async () => {
    if (!description.trim()) {
      Alert.alert('Description Required', 'Please enter your complaint or issue details.');
      return;
    }
    if (!apiUrl) return;
    setSubmitting(true);
    try {
      await clientPortalService.createComplaint(
        apiUrl,
        {
          description: description.trim(),
          targetDeptId: targetDeptId || undefined,
          targetEmpId: targetEmpId || undefined,
        },
        token
      );
      hapticFeedback.success();
      onCreated();
      onClose();
    } catch (e: any) {
      Alert.alert('Submission Failed', e?.message || 'Unable to submit complaint.');
    } finally {
      setSubmitting(false);
    }
  };

  const bg = isDark ? '#141414' : '#ffffff';
  const cardAlt = isDark ? '#1a1a1a' : '#f8fafc';
  const border = isDark ? '#262626' : '#e2e8f0';
  const text = isDark ? '#ffffff' : '#0f172a';
  const sub = isDark ? '#94a3b8' : '#64748b';
  const muted = isDark ? '#666666' : '#94a3b8';

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={[styles.sheet, { backgroundColor: bg, borderColor: border }]}>
          <View style={[styles.header, { borderBottomColor: border }]}>
            <View>
              <Text style={[styles.title, { color: text }]}>New Ticket</Text>
              <Text style={[styles.subtitle, { color: sub }]}>
                RAISE A COMPLAINT OR HELP REQUEST
              </Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={[styles.closeBtn, { borderColor: border }]}
            >
              <Feather name="x" size={16} color={sub} />
            </TouchableOpacity>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.body}
          >
            <View style={styles.field}>
              <Text style={[styles.label, { color: text }]}>
                Description <Text style={{ color: '#ef4444' }}>*</Text>
              </Text>
              <TextInput
                multiline
                numberOfLines={4}
                textAlignVertical="top"
                placeholder="Describe your issue or complaint in detail..."
                placeholderTextColor={muted}
                value={description}
                onChangeText={setDescription}
                style={[
                  styles.textarea,
                  {
                    color: text,
                    borderColor: border,
                    backgroundColor: cardAlt,
                  },
                ]}
              />
            </View>

            {loadingOptions ? (
              <ActivityIndicator color={Brand.orange} style={{ marginVertical: 8 }} />
            ) : (
              <>
                {options.departments.length > 0 && (
                  <View style={styles.field}>
                    <Text style={[styles.label, { color: text }]}>
                      Department <Text style={{ color: sub }}>(Optional)</Text>
                    </Text>
                    <TouchableOpacity
                      activeOpacity={0.75}
                      onPress={() => {
                        hapticFeedback.selection();
                        setPickerSearch('');
                        setPickerKind('dept');
                      }}
                      style={[
                        styles.pickerTrigger,
                        {
                          backgroundColor: cardAlt,
                          borderColor: targetDeptId ? Brand.orange : border,
                        },
                      ]}
                    >
                      <View style={styles.pickerTriggerLeft}>
                        <Feather
                          name="briefcase"
                          size={15}
                          color={targetDeptId ? Brand.orange : sub}
                        />
                        <Text
                          style={[
                            styles.pickerTriggerText,
                            { color: selectedDept ? text : muted },
                          ]}
                          numberOfLines={1}
                        >
                          {selectedDept ? selectedDept.name : 'Select department...'}
                        </Text>
                      </View>
                      <Feather name="chevron-right" size={16} color={sub} />
                    </TouchableOpacity>
                  </View>
                )}

                {options.employees.length > 0 && (
                  <View style={styles.field}>
                    <Text style={[styles.label, { color: text }]}>
                      Employee <Text style={{ color: sub }}>(Optional)</Text>
                    </Text>
                    <TouchableOpacity
                      activeOpacity={0.75}
                      onPress={() => {
                        hapticFeedback.selection();
                        setPickerSearch('');
                        setPickerKind('emp');
                      }}
                      style={[
                        styles.pickerTrigger,
                        {
                          backgroundColor: cardAlt,
                          borderColor: targetEmpId ? Brand.orange : border,
                        },
                      ]}
                    >
                      <View style={styles.pickerTriggerLeft}>
                        <Feather
                          name="user"
                          size={15}
                          color={targetEmpId ? Brand.orange : sub}
                        />
                        <Text
                          style={[
                            styles.pickerTriggerText,
                            { color: selectedEmp ? text : muted },
                          ]}
                          numberOfLines={1}
                        >
                          {selectedEmp ? selectedEmp.name : 'Select employee...'}
                        </Text>
                      </View>
                      <Feather name="chevron-right" size={16} color={sub} />
                    </TouchableOpacity>
                  </View>
                )}
              </>
            )}
          </ScrollView>

          <View style={[styles.footer, { borderTopColor: border }]}>
            <TouchableOpacity
              onPress={onClose}
              style={[styles.cancelBtn, { borderColor: border }]}
            >
              <Text style={[styles.cancelText, { color: text }]}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleSubmit}
              disabled={submitting}
              style={[styles.submitBtn, submitting && { opacity: 0.7 }]}
            >
              {submitting ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <>
                  <Feather name="send" size={14} color="#ffffff" />
                  <Text style={styles.submitText}>Submit Ticket</Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          {/* In-modal Searchable Picker Overlay (matching AdminDelegationFormModal) */}
          {pickerKind ? (
            <View style={[styles.pickerOverlay, { backgroundColor: bg }]}>
              <View style={[styles.pickerHeader, { borderBottomColor: border }]}>
                <TouchableOpacity
                  onPress={() => setPickerKind(null)}
                  style={[styles.pickerBackBtn, { backgroundColor: cardAlt }]}
                >
                  <Feather name="arrow-left" size={17} color={text} />
                </TouchableOpacity>
                <Text style={[styles.pickerTitle, { color: text }]}>
                  {pickerKind === 'dept' ? 'Select Department' : 'Select Employee'}
                </Text>
              </View>

              <View style={styles.pickerSearchWrap}>
                <View
                  style={[
                    styles.pickerSearchBox,
                    { backgroundColor: cardAlt, borderColor: border },
                  ]}
                >
                  <Feather name="search" size={15} color={sub} />
                  <TextInput
                    value={pickerSearch}
                    onChangeText={setPickerSearch}
                    placeholder={
                      pickerKind === 'dept'
                        ? 'Search department...'
                        : 'Search employee...'
                    }
                    placeholderTextColor={muted}
                    style={[styles.pickerSearchInput, { color: text }]}
                  />
                  {pickerSearch ? (
                    <TouchableOpacity onPress={() => setPickerSearch('')}>
                      <Feather name="x" size={15} color={sub} />
                    </TouchableOpacity>
                  ) : null}
                </View>
              </View>

              <FlatList
                data={pickerItems}
                keyExtractor={(item) => `${pickerKind}-${item.id}`}
                keyboardShouldPersistTaps="handled"
                renderItem={({ item }) => {
                  const isSelected =
                    pickerKind === 'dept'
                      ? targetDeptId === item.id
                      : targetEmpId === item.id;
                  return (
                    <TouchableOpacity
                      activeOpacity={0.75}
                      onPress={() => {
                        hapticFeedback.selection();
                        if (pickerKind === 'dept') {
                          setTargetDeptId(isSelected ? '' : item.id);
                        } else {
                          setTargetEmpId(isSelected ? '' : item.id);
                        }
                        setPickerKind(null);
                      }}
                      style={[
                        styles.pickerOptionRow,
                        {
                          borderBottomColor: border,
                          backgroundColor: isSelected ? primaryAlpha(0.1) : 'transparent',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.pickerOptionText,
                          { color: isSelected ? Brand.orange : text },
                        ]}
                      >
                        {item.name}
                      </Text>
                      {isSelected && (
                        <Feather name="check" size={16} color={Brand.orange} />
                      )}
                    </TouchableOpacity>
                  );
                }}
              />
            </View>
          ) : null}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    maxHeight: '85%',
    minHeight: 420,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 18,
    borderBottomWidth: 1,
  },
  title: { fontSize: 17, fontWeight: '800' },
  subtitle: { fontSize: 10, fontWeight: '700', letterSpacing: 0.5, marginTop: 2 },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { padding: 18, gap: 16 },
  field: { gap: 8 },
  label: { fontSize: 13, fontWeight: '700' },
  textarea: {
    minHeight: 110,
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    fontSize: 14,
    lineHeight: 20,
  },
  pickerTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
  },
  pickerTriggerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  pickerTriggerText: {
    fontSize: 13.5,
    fontWeight: '600',
    flex: 1,
  },
  footer: {
    flexDirection: 'row',
    gap: 10,
    padding: 16,
    borderTopWidth: 1,
  },
  cancelBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelText: { fontSize: 13.5, fontWeight: '700' },
  submitBtn: {
    flex: 2,
    height: 44,
    borderRadius: 12,
    backgroundColor: Brand.orange,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  submitText: { color: '#ffffff', fontSize: 13.5, fontWeight: '800' },
  pickerOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 20,
  },
  pickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderBottomWidth: 1,
  },
  pickerBackBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  pickerSearchWrap: {
    padding: 14,
  },
  pickerSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
  },
  pickerSearchInput: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '500',
    paddingVertical: 0,
  },
  pickerOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  pickerOptionText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
