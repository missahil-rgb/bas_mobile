import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { Brand } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import {
  fmsService,
  FmsWorkflowTemplate,
  FmsHeaderField,
  SimpleOption,
  parseJsonSafely,
  formatDateLocal,
} from '../../../services/fmsService';

interface FmsStartWorkflowModalProps {
  isOpen: boolean;
  apiUrl: string;
  token: string | null;
  onClose: () => void;
  onSuccess: () => void;
}

export const FmsStartWorkflowModal: React.FC<FmsStartWorkflowModalProps> = ({
  isOpen,
  apiUrl,
  token,
  onClose,
  onSuccess,
}) => {
  const { theme, isDark } = useTheme();

  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [templates, setTemplates] = useState<FmsWorkflowTemplate[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<FmsWorkflowTemplate | null>(null);
  const [headerFormData, setHeaderFormData] = useState<Record<string, any>>({});

  // Dynamic lists for header select fields
  const [employeesList, setEmployeesList] = useState<SimpleOption[]>([]);
  const [clientsList, setClientsList] = useState<SimpleOption[]>([]);

  // Selection modal state
  const [activePicker, setActivePicker] = useState<{
    key: string;
    label: string;
    options: SimpleOption[];
    selected: string;
  } | null>(null);
  const [pickerSearch, setPickerSearch] = useState('');

  useEffect(() => {
    if (isOpen && token && apiUrl) {
      loadInitialData();
    } else {
      setSelectedTemplate(null);
      setHeaderFormData({});
      setError(null);
    }
  }, [isOpen]);

  const loadInitialData = async () => {
    if (!token || !apiUrl) return;
    setLoading(true);
    setError(null);

    try {
      const [tpls, emps, cls] = await Promise.all([
        fmsService.getAllTemplates(apiUrl, token),
        fmsService.listActiveEmployees(apiUrl, token),
        fmsService.listClients(apiUrl, token),
      ]);
      setTemplates(tpls);
      setEmployeesList(emps);
      setClientsList(cls);

      if (tpls.length > 0) {
        setSelectedTemplate(tpls[0]);
      }
    } catch (err: any) {
      console.error('Failed to load workflow start options:', err);
      setError(err?.message || 'Unable to load workflow templates.');
    } finally {
      setLoading(false);
    }
  };

  const getParsedHeaderSchema = (): FmsHeaderField[] => {
    if (!selectedTemplate) return [];
    let schema = selectedTemplate.headerSchema;
    if (typeof schema === 'string') {
      schema = parseJsonSafely(schema, []);
    }
    return Array.isArray(schema) ? schema : [];
  };

  const handleInputChange = (key: string, val: any) => {
    setHeaderFormData((prev) => ({ ...prev, [key]: val }));
  };

  const handleStartWorkflow = async () => {
    if (!selectedTemplate || !token || !apiUrl) return;

    // Validate required header fields
    const schema = getParsedHeaderSchema();
    for (const f of schema) {
      if (f.required) {
        const val = headerFormData[f.key];
        if (val === undefined || val === null || val === '') {
          setError(`Field "${f.label}" is required.`);
          return;
        }
      }
    }

    setSubmitting(true);
    setError(null);

    try {
      await fmsService.startWorkflow(apiUrl, token, selectedTemplate.id, headerFormData);
      Alert.alert('Workflow Initiated', 'New workflow instance successfully started!', [
        {
          text: 'OK',
          onPress: () => {
            onSuccess();
            onClose();
          },
        },
      ]);
    } catch (err: any) {
      console.error('Failed to start workflow:', err);
      setError(err?.message || 'Failed to start workflow instance.');
    } finally {
      setSubmitting(false);
    }
  };

  const renderHeaderField = (field: FmsHeaderField) => {
    const value = headerFormData[field.key];
    const fieldType = (field.type || 'TEXT').toUpperCase();

    if (fieldType === 'EMPLOYEE_SELECT') {
      const emp = employeesList.find((e) => e.value === String(value));
      return (
        <TouchableOpacity
          style={[
            styles.inputBox,
            styles.pickerBtn,
            {
              backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
              borderColor: isDark ? '#333333' : '#cbd5e1',
            },
          ]}
          onPress={() => {
            setActivePicker({
              key: field.key,
              label: field.label,
              options: employeesList,
              selected: String(value || ''),
            });
            setPickerSearch('');
          }}
        >
          <Text style={[styles.pickerText, { color: value ? theme.text : theme.textMuted }]}>
            {emp?.label || `Select ${field.label}...`}
          </Text>
          <Feather name="chevron-down" size={16} color={theme.textMuted} />
        </TouchableOpacity>
      );
    }

    if (fieldType === 'CLIENT_SELECT') {
      const cl = clientsList.find((c) => c.value === String(value));
      return (
        <TouchableOpacity
          style={[
            styles.inputBox,
            styles.pickerBtn,
            {
              backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
              borderColor: isDark ? '#333333' : '#cbd5e1',
            },
          ]}
          onPress={() => {
            setActivePicker({
              key: field.key,
              label: field.label,
              options: clientsList,
              selected: String(value || ''),
            });
            setPickerSearch('');
          }}
        >
          <Text style={[styles.pickerText, { color: value ? theme.text : theme.textMuted }]}>
            {cl?.label || `Select ${field.label}...`}
          </Text>
          <Feather name="chevron-down" size={16} color={theme.textMuted} />
        </TouchableOpacity>
      );
    }

    if (fieldType === 'DROPDOWN' && Array.isArray(field.options)) {
      const opts: SimpleOption[] = field.options.map((o) => ({ label: o, value: o }));
      return (
        <TouchableOpacity
          style={[
            styles.inputBox,
            styles.pickerBtn,
            {
              backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
              borderColor: isDark ? '#333333' : '#cbd5e1',
            },
          ]}
          onPress={() => {
            setActivePicker({
              key: field.key,
              label: field.label,
              options: opts,
              selected: String(value || ''),
            });
            setPickerSearch('');
          }}
        >
          <Text style={[styles.pickerText, { color: value ? theme.text : theme.textMuted }]}>
            {value || `Select ${field.label}...`}
          </Text>
          <Feather name="chevron-down" size={16} color={theme.textMuted} />
        </TouchableOpacity>
      );
    }

    if (fieldType === 'DATE') {
      return (
        <TextInput
          value={value !== undefined && value !== null ? String(value) : ''}
          onChangeText={(txt) => handleInputChange(field.key, txt)}
          placeholder="YYYY-MM-DD"
          placeholderTextColor={theme.textMuted}
          style={[
            styles.inputBox,
            {
              backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
              borderColor: isDark ? '#333333' : '#cbd5e1',
              color: theme.text,
            },
          ]}
        />
      );
    }

    if (fieldType === 'NUMBER') {
      return (
        <TextInput
          value={value !== undefined && value !== null ? String(value) : ''}
          onChangeText={(txt) => handleInputChange(field.key, txt)}
          placeholder="0"
          placeholderTextColor={theme.textMuted}
          keyboardType="numeric"
          style={[
            styles.inputBox,
            {
              backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
              borderColor: isDark ? '#333333' : '#cbd5e1',
              color: theme.text,
            },
          ]}
        />
      );
    }

    return (
      <TextInput
        value={value !== undefined && value !== null ? String(value) : ''}
        onChangeText={(txt) => handleInputChange(field.key, txt)}
        placeholder={`Enter ${field.label}...`}
        placeholderTextColor={theme.textMuted}
        style={[
          styles.inputBox,
          {
            backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
            borderColor: isDark ? '#333333' : '#cbd5e1',
            color: theme.text,
          },
        ]}
      />
    );
  };

  if (!isOpen) return null;

  const headerSchema = getParsedHeaderSchema();

  return (
    <Modal visible={isOpen} animationType="slide" transparent={false} onRequestClose={onClose}>
      <SafeAreaView
        style={[styles.modalSafeArea, { backgroundColor: isDark ? '#000000' : '#ffffff' }]}
        edges={['top', 'bottom']}
      >
        {/* Header */}
        <View
          style={[
            styles.headerBar,
            {
              backgroundColor: isDark ? '#121212' : '#ffffff',
              borderBottomColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
        >
          <View>
            <Text style={[styles.modalTitle, { color: theme.text }]}>Make Entry in FMS</Text>
            <Text style={[styles.modalSub, { color: theme.textMuted }]}>
              Initiate a workflow process
            </Text>
          </View>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <Feather name="x" size={20} color={theme.text} />
          </TouchableOpacity>
        </View>

        {loading ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color={Brand.orange} />
            <Text style={[styles.loadingText, { color: theme.textMuted }]}>
              Loading available workflows...
            </Text>
          </View>
        ) : (
          <ScrollView
            style={styles.scrollBody}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
          >
            {error && (
              <View style={styles.errorBox}>
                <Feather name="alert-circle" size={16} color="#ef4444" />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}

            {/* Workflow Template Selector */}
            <View style={styles.sectionBox}>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>
                Select Workflow <Text style={{ color: '#ef4444' }}>*</Text>
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16, paddingHorizontal: 16 }}>
                <View style={styles.templateChipsRow}>
                  {templates.map((tpl) => {
                    const isSelected = selectedTemplate?.id === tpl.id;
                    return (
                      <TouchableOpacity
                        key={tpl.id}
                        style={[
                          styles.templateChip,
                          {
                            backgroundColor: isSelected
                              ? Brand.orange
                              : isDark
                              ? '#1a1a1a'
                              : '#ffffff',
                            borderColor: isSelected
                              ? Brand.orange
                              : isDark
                              ? '#333333'
                              : '#cbd5e1',
                          },
                        ]}
                        onPress={() => {
                          setSelectedTemplate(tpl);
                          setHeaderFormData({});
                        }}
                        activeOpacity={0.7}
                      >
                        <Feather
                          name="layers"
                          size={13}
                          color={isSelected ? '#ffffff' : Brand.orange}
                        />
                        <Text
                          style={[
                            styles.templateChipText,
                            { color: isSelected ? '#ffffff' : theme.text },
                          ]}
                        >
                          {tpl.name}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </ScrollView>
            </View>

            {/* Dynamic Header Schema Fields */}
            {selectedTemplate && (
              <View style={styles.fieldsContainer}>
                <Text style={[styles.sectionTitle, { color: theme.text }]}>
                  Instance Header Information
                </Text>

                {headerSchema.map((field) => (
                  <View key={field.key} style={styles.fieldItem}>
                    <Text style={[styles.fieldLabel, { color: theme.text }]}>
                      {field.label}
                      {field.required && <Text style={{ color: '#ef4444' }}> *</Text>}
                    </Text>
                    {renderHeaderField(field)}
                  </View>
                ))}

                {headerSchema.length === 0 && (
                  <Text style={[styles.noFieldsText, { color: theme.textMuted }]}>
                    No header configuration fields required for this workflow.
                  </Text>
                )}
              </View>
            )}
          </ScrollView>
        )}

        {/* Bottom Start Button */}
        <View
          style={[
            styles.bottomBar,
            {
              backgroundColor: isDark ? '#121212' : '#ffffff',
              borderTopColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
        >
          <TouchableOpacity
            style={[styles.startBtn, { backgroundColor: Brand.orange }]}
            onPress={handleStartWorkflow}
            disabled={submitting || loading || !selectedTemplate}
          >
            {submitting ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <Feather name="play" size={16} color="#ffffff" />
            )}
            <Text style={styles.startBtnText}>Start Workflow</Text>
          </TouchableOpacity>
        </View>

        {/* Dynamic Selector Modal */}
        {activePicker && (
          <Modal visible={Boolean(activePicker)} transparent animationType="fade">
            <View style={styles.pickerOverlay}>
              <View
                style={[
                  styles.pickerSheet,
                  { backgroundColor: isDark ? '#1a1a1a' : '#ffffff' },
                ]}
              >
                <View style={styles.pickerSheetHeader}>
                  <Text style={[styles.pickerSheetTitle, { color: theme.text }]}>
                    Select {activePicker.label}
                  </Text>
                  <TouchableOpacity onPress={() => setActivePicker(null)}>
                    <Feather name="x" size={20} color={theme.text} />
                  </TouchableOpacity>
                </View>

                <View
                  style={[
                    styles.pickerSearchBox,
                    {
                      backgroundColor: isDark ? '#262626' : '#f1f5f9',
                      borderColor: isDark ? '#333333' : '#e2e8f0',
                    },
                  ]}
                >
                  <Feather name="search" size={15} color={theme.textMuted} />
                  <TextInput
                    value={pickerSearch}
                    onChangeText={setPickerSearch}
                    placeholder="Search options..."
                    placeholderTextColor={theme.textMuted}
                    style={[styles.pickerSearchInput, { color: theme.text }]}
                  />
                </View>

                <ScrollView style={{ maxHeight: 300 }}>
                  {activePicker.options
                    .filter((opt) =>
                      opt.label.toLowerCase().includes(pickerSearch.toLowerCase())
                    )
                    .map((opt) => (
                      <TouchableOpacity
                        key={opt.value}
                        style={styles.pickerOptionRow}
                        onPress={() => {
                          handleInputChange(activePicker.key, opt.value);
                          setActivePicker(null);
                        }}
                      >
                        <Text style={[styles.pickerOptionText, { color: theme.text }]}>
                          {opt.label}
                        </Text>
                      </TouchableOpacity>
                    ))}
                </ScrollView>
              </View>
            </View>
          </Modal>
        )}
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalSafeArea: {
    flex: 1,
  },
  headerBar: {
    height: 60,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  modalSub: {
    fontSize: 11,
    fontWeight: '500',
  },
  closeBtn: {
    padding: 6,
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    gap: 10,
  },
  loadingText: {
    fontSize: 13,
    fontWeight: '600',
  },
  scrollBody: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 30,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
    borderRadius: 10,
    padding: 10,
    marginBottom: 16,
  },
  errorText: {
    color: '#ef4444',
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  sectionBox: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 10,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  templateChipsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  templateChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
  },
  templateChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  fieldsContainer: {
    gap: 14,
  },
  fieldItem: {
    gap: 6,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  inputBox: {
    height: 46,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    fontSize: 14,
  },
  pickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pickerText: {
    fontSize: 13,
    fontWeight: '500',
  },
  noFieldsText: {
    fontSize: 13,
    fontStyle: 'italic',
    paddingVertical: 10,
  },
  bottomBar: {
    height: 65,
    borderTopWidth: 1,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  startBtn: {
    height: 44,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  startBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  pickerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  pickerSheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 16,
    paddingBottom: 30,
  },
  pickerSheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  pickerSheetTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  pickerSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 40,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 10,
    marginBottom: 10,
  },
  pickerSearchInput: {
    flex: 1,
    fontSize: 13,
  },
  pickerOptionRow: {
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderBottomWidth: 0.5,
    borderBottomColor: '#33333320',
  },
  pickerOptionText: {
    fontSize: 13,
  },
});

