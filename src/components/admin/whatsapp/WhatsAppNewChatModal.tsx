// Breadcrumb: bas_mobile/src/components/admin/whatsapp/WhatsAppNewChatModal.tsx

import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { hapticFeedback } from '../../../utils/haptics';
import { whatsappChatService } from './whatsappService';
import {
  WA_COLORS,
  WhatsAppConversationItem,
  WhatsAppMessageItem,
  WhatsAppNotificationTemplate,
} from './whatsappTypes';

export interface WhatsAppNewChatModalProps {
  visible: boolean;
  apiUrl: string;
  token: string | null;
  templates: WhatsAppNotificationTemplate[];
  canManageTemplates: boolean;
  initialPhone?: string;
  initialType?: 'TEMPLATE' | 'TEXT';
  onClose: () => void;
  onConversationStarted: (result: {
    conversation: WhatsAppConversationItem;
    message: WhatsAppMessageItem;
  }) => void;
  onTemplatesReloaded: () => void;
}

function extractTemplateVariables(tpl?: WhatsAppNotificationTemplate | null): string[] {
  if (!tpl) return [];
  const matches = tpl.body.match(/\{\{([\w]+)\}\}/g) || [];
  const unique = Array.from(new Set(matches.map((m) => m.replace(/\{|\}/g, ''))));
  if (unique.length > 0) return unique;
  const varMatches = tpl.body.match(/\{\d+\}/g) || [];
  return Array.from(new Set(varMatches.map((m) => m.replace(/\{|\}/g, ''))));
}

export const WhatsAppNewChatModal: React.FC<WhatsAppNewChatModalProps> = ({
  visible,
  apiUrl,
  token,
  templates,
  canManageTemplates,
  initialPhone = '',
  initialType = 'TEMPLATE',
  onClose,
  onConversationStarted,
  onTemplatesReloaded,
}) => {
  const { theme, isDark } = useTheme();
  const [modalTab, setModalTab] = useState<'SEND' | 'CREATE_TEMPLATE'>('SEND');
  const [phone, setPhone] = useState('');
  const [sendType, setSendType] = useState<'TEMPLATE' | 'TEXT'>('TEMPLATE');
  const [selectedTemplateName, setSelectedTemplateName] = useState('');
  const [templateParams, setTemplateParams] = useState<Record<string, string>>({});
  const [textMessage, setTextMessage] = useState('');
  const [starting, setStarting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Create template form
  const [newTplName, setNewTplName] = useState('');
  const [newTplCategory, setNewTplCategory] = useState<'UTILITY' | 'MARKETING'>('UTILITY');
  const [newTplBody, setNewTplBody] = useState('');
  const [creatingTpl, setCreatingTpl] = useState(false);

  const {
    translateY,
    panResponder,
    closeWithAnimation,
    handleBackdropPress,
    handleScroll,
    handleScrollEndDrag,
  } = useBottomSheetDismiss({ visible, onClose });

  useEffect(() => {
    if (!visible) return;
    setModalTab('SEND');
    setPhone(initialPhone || '');
    setSendType(initialType || 'TEMPLATE');
    setTemplateParams({});
    setTextMessage('');
    setErrorMsg(null);
    if (!selectedTemplateName && templates.length > 0) {
      setSelectedTemplateName(templates[0].waTemplateName);
    }
  }, [visible, initialPhone, initialType]);

  useEffect(() => {
    if (templates.length > 0 && !selectedTemplateName) {
      setSelectedTemplateName(templates[0].waTemplateName);
    }
  }, [templates]);

  const currentTemplate = useMemo(
    () => templates.find((t) => t.waTemplateName === selectedTemplateName) || null,
    [templates, selectedTemplateName]
  );

  const tplVars = useMemo(() => extractTemplateVariables(currentTemplate), [currentTemplate]);

  const renderedPreview = useMemo(() => {
    if (!currentTemplate) return '';
    let preview = currentTemplate.body;
    tplVars.forEach((v) => {
      const val = templateParams[v] || `[${v}]`;
      preview = preview.replace(new RegExp(`\\{\\{${v}\\}\\}`, 'g'), val);
    });
    return preview;
  }, [currentTemplate, tplVars, templateParams]);

  const handleStartChat = async () => {
    if (!phone.trim()) {
      setErrorMsg('Please enter a recipient WhatsApp phone number.');
      return;
    }
    if (sendType === 'TEXT' && !textMessage.trim()) {
      setErrorMsg('Please enter a message to send.');
      return;
    }
    if (sendType === 'TEMPLATE' && !selectedTemplateName) {
      setErrorMsg('Please select an approved Meta template.');
      return;
    }

    try {
      setStarting(true);
      setErrorMsg(null);
      const paramValues = tplVars.map((k) => templateParams[k] || '');
      const result = await whatsappChatService.startNewConversation(apiUrl, token, {
        phone: phone.trim(),
        ...(sendType === 'TEMPLATE'
          ? {
              templateName: selectedTemplateName,
              templateLanguage: currentTemplate?.waTemplateLanguage || 'en',
              templateParams: paramValues,
            }
          : { text: textMessage.trim() }),
      });

      hapticFeedback.success();
      onConversationStarted(result);
      closeWithAnimation();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to initiate conversation.');
    } finally {
      setStarting(false);
    }
  };

  const handleCreateTemplate = async () => {
    const cleanName = newTplName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, '_');
    if (!cleanName || !newTplBody.trim()) {
      setErrorMsg('Template name and body are required.');
      return;
    }
    try {
      setCreatingTpl(true);
      setErrorMsg(null);
      await whatsappChatService.createTemplate(apiUrl, token, {
        waTemplateName: cleanName,
        category: newTplCategory,
        body: newTplBody.trim(),
      });
      hapticFeedback.success();
      setNewTplName('');
      setNewTplBody('');
      onTemplatesReloaded();
      setSelectedTemplateName(cleanName);
      setModalTab('SEND');
      if (Platform.OS !== 'web') {
        Alert.alert('Template Submitted', `Template "${cleanName}" created and submitted to Meta.`);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to create Meta template.');
    } finally {
      setCreatingTpl(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={closeWithAnimation}>
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={handleBackdropPress}
        />

        <Animated.View
          style={[
            styles.sheet,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
              transform: [{ translateY }],
            },
          ]}
        >
          {/* Header */}
          <View
            {...panResponder.panHandlers}
            style={[styles.header, { backgroundColor: WA_COLORS.emeraldDark }]}
          >
            <View style={styles.grabber} />
            <View style={styles.headerRow}>
              <View style={styles.headerLeft}>
                <View style={styles.headerIcon}>
                  <Feather name="send" size={16} color="#ffffff" />
                </View>
                <View>
                  <Text style={styles.headerTitle}>New WhatsApp Message</Text>
                  <Text style={styles.headerSub}>Official Meta Cloud API</Text>
                </View>
              </View>
              <TouchableOpacity onPress={closeWithAnimation} style={styles.closeBtn}>
                <Feather name="x" size={18} color="#ffffff" />
              </TouchableOpacity>
            </View>

            {/* Sub-tabs */}
            {canManageTemplates && (
              <View style={styles.tabRow}>
                <TouchableOpacity
                  onPress={() => setModalTab('SEND')}
                  style={[
                    styles.tabBtn,
                    modalTab === 'SEND' && { backgroundColor: '#ffffff' },
                  ]}
                >
                  <Text
                    style={[
                      styles.tabText,
                      { color: modalTab === 'SEND' ? WA_COLORS.emeraldDark : '#d1fae5' },
                    ]}
                  >
                    Send Message
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => setModalTab('CREATE_TEMPLATE')}
                  style={[
                    styles.tabBtn,
                    modalTab === 'CREATE_TEMPLATE' && { backgroundColor: '#ffffff' },
                  ]}
                >
                  <Text
                    style={[
                      styles.tabText,
                      {
                        color:
                          modalTab === 'CREATE_TEMPLATE' ? WA_COLORS.emeraldDark : '#d1fae5',
                      },
                    ]}
                  >
                    + Create Meta Template
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

          <ScrollView
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
          >
            {errorMsg && (
              <View
                style={[
                  styles.errorBox,
                  {
                    backgroundColor: isDark ? 'rgba(239,68,68,0.14)' : '#fef2f2',
                    borderColor: isDark ? 'rgba(239,68,68,0.35)' : '#fecaca',
                  },
                ]}
              >
                <Feather name="alert-circle" size={15} color="#ef4444" />
                <Text style={[styles.errorText, { color: isDark ? '#fca5a5' : '#b91c1c' }]}>
                  {errorMsg}
                </Text>
              </View>
            )}

            {modalTab === 'SEND' ? (
              <>
                <View style={styles.fieldGroup}>
                  <Text style={[styles.label, { color: theme.textSecondary }]}>
                    RECIPIENT WHATSAPP NUMBER *
                  </Text>
                  <TextInput
                    style={[
                      styles.input,
                      {
                        backgroundColor: theme.inputBg,
                        borderColor: theme.border,
                        color: theme.text,
                      },
                    ]}
                    placeholder="e.g. 919876543210 or 9876543210"
                    placeholderTextColor={theme.textMuted}
                    keyboardType="phone-pad"
                    value={phone}
                    onChangeText={setPhone}
                  />
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={[styles.label, { color: theme.textSecondary }]}>MESSAGE TYPE</Text>
                  <View style={styles.segmentRow}>
                    <TouchableOpacity
                      onPress={() => setSendType('TEMPLATE')}
                      style={[
                        styles.segmentBtn,
                        {
                          borderColor:
                            sendType === 'TEMPLATE' ? WA_COLORS.emerald : theme.border,
                          backgroundColor:
                            sendType === 'TEMPLATE'
                              ? isDark
                                ? 'rgba(5,150,105,0.2)'
                                : '#ecfdf5'
                              : theme.inputBg,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.segmentText,
                          {
                            color:
                              sendType === 'TEMPLATE' ? WA_COLORS.emerald : theme.textSecondary,
                          },
                        ]}
                      >
                        Approved Template
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => setSendType('TEXT')}
                      style={[
                        styles.segmentBtn,
                        {
                          borderColor: sendType === 'TEXT' ? WA_COLORS.emerald : theme.border,
                          backgroundColor:
                            sendType === 'TEXT'
                              ? isDark
                                ? 'rgba(5,150,105,0.2)'
                                : '#ecfdf5'
                              : theme.inputBg,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.segmentText,
                          { color: sendType === 'TEXT' ? WA_COLORS.emerald : theme.textSecondary },
                        ]}
                      >
                        Freeform Text
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {sendType === 'TEMPLATE' ? (
                  <>
                    <View style={styles.fieldGroup}>
                      <Text style={[styles.label, { color: theme.textSecondary }]}>
                        SELECT TEMPLATE ({templates.length})
                      </Text>
                      {templates.length === 0 ? (
                        <Text style={[styles.helperText, { color: theme.textMuted }]}>
                          No synced Meta templates available. Create one or switch to Freeform Text.
                        </Text>
                      ) : (
                        <ScrollView
                          horizontal
                          showsHorizontalScrollIndicator={false}
                          contentContainerStyle={styles.tplChipList}
                        >
                          {templates.map((t) => {
                            const active = t.waTemplateName === selectedTemplateName;
                            return (
                              <TouchableOpacity
                                key={t.id}
                                onPress={() => {
                                  setSelectedTemplateName(t.waTemplateName);
                                  setTemplateParams({});
                                }}
                                style={[
                                  styles.tplChip,
                                  {
                                    backgroundColor: active ? WA_COLORS.emerald : theme.inputBg,
                                    borderColor: active ? WA_COLORS.emerald : theme.border,
                                  },
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.tplChipText,
                                    { color: active ? '#ffffff' : theme.text },
                                  ]}
                                >
                                  {t.name || t.waTemplateName}
                                </Text>
                              </TouchableOpacity>
                            );
                          })}
                        </ScrollView>
                      )}
                    </View>

                    {tplVars.length > 0 && (
                      <View style={styles.fieldGroup}>
                        <Text style={[styles.label, { color: theme.textSecondary }]}>
                          TEMPLATE PARAMETERS
                        </Text>
                        {tplVars.map((v) => (
                          <View key={v} style={styles.paramRow}>
                            <Text style={[styles.paramLabel, { color: theme.textSecondary }]}>
                              {`{{${v}}}`}
                            </Text>
                            <TextInput
                              style={[
                                styles.paramInput,
                                {
                                  backgroundColor: theme.inputBg,
                                  borderColor: theme.border,
                                  color: theme.text,
                                },
                              ]}
                              placeholder={`Enter ${v}...`}
                              placeholderTextColor={theme.textMuted}
                              value={templateParams[v] || ''}
                              onChangeText={(val) =>
                                setTemplateParams((prev) => ({ ...prev, [v]: val }))
                              }
                            />
                          </View>
                        ))}
                      </View>
                    )}

                    {currentTemplate && (
                      <View
                        style={[
                          styles.previewBox,
                          {
                            backgroundColor: isDark
                              ? WA_COLORS.outgoingBubbleDark
                              : WA_COLORS.outgoingBubbleLight,
                            borderColor: isDark ? 'rgba(16,185,129,0.35)' : '#a7f3d0',
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.previewLabel,
                            { color: isDark ? '#a7f3d0' : '#065f46' },
                          ]}
                        >
                          LIVE MESSAGE PREVIEW
                        </Text>
                        <Text style={[styles.previewText, { color: isDark ? '#ffffff' : '#111827' }]}>
                          {renderedPreview}
                        </Text>
                      </View>
                    )}
                  </>
                ) : (
                  <View style={styles.fieldGroup}>
                    <Text style={[styles.label, { color: theme.textSecondary }]}>
                      MESSAGE TEXT *
                    </Text>
                    <TextInput
                      style={[
                        styles.textArea,
                        {
                          backgroundColor: theme.inputBg,
                          borderColor: theme.border,
                          color: theme.text,
                        },
                      ]}
                      placeholder="Type initial message (only works if 24h Meta session is open)..."
                      placeholderTextColor={theme.textMuted}
                      multiline
                      value={textMessage}
                      onChangeText={setTextMessage}
                    />
                  </View>
                )}

                <TouchableOpacity
                  onPress={handleStartChat}
                  disabled={starting}
                  style={[
                    styles.submitBtn,
                    { backgroundColor: WA_COLORS.emerald, opacity: starting ? 0.6 : 1 },
                  ]}
                >
                  {starting ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <>
                      <Feather name="send" size={15} color="#ffffff" />
                      <Text style={styles.submitBtnText}>Send WhatsApp Message</Text>
                    </>
                  )}
                </TouchableOpacity>
              </>
            ) : (
              <>
                <View style={styles.fieldGroup}>
                  <Text style={[styles.label, { color: theme.textSecondary }]}>
                    TEMPLATE NAME (LOWERCASE SLUG) *
                  </Text>
                  <TextInput
                    style={[
                      styles.input,
                      {
                        backgroundColor: theme.inputBg,
                        borderColor: theme.border,
                        color: theme.text,
                      },
                    ]}
                    placeholder="e.g. gst_filing_reminder"
                    placeholderTextColor={theme.textMuted}
                    autoCapitalize="none"
                    value={newTplName}
                    onChangeText={setNewTplName}
                  />
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={[styles.label, { color: theme.textSecondary }]}>CATEGORY</Text>
                  <View style={styles.segmentRow}>
                    {(['UTILITY', 'MARKETING'] as const).map((cat) => (
                      <TouchableOpacity
                        key={cat}
                        onPress={() => setNewTplCategory(cat)}
                        style={[
                          styles.segmentBtn,
                          {
                            borderColor:
                              newTplCategory === cat ? WA_COLORS.emerald : theme.border,
                            backgroundColor:
                              newTplCategory === cat
                                ? isDark
                                  ? 'rgba(5,150,105,0.2)'
                                  : '#ecfdf5'
                                : theme.inputBg,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.segmentText,
                            {
                              color:
                                newTplCategory === cat ? WA_COLORS.emerald : theme.textSecondary,
                            },
                          ]}
                        >
                          {cat}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={[styles.label, { color: theme.textSecondary }]}>
                    TEMPLATE BODY (USE {'{{1}}'} FOR VARIABLES) *
                  </Text>
                  <TextInput
                    style={[
                      styles.textArea,
                      {
                        backgroundColor: theme.inputBg,
                        borderColor: theme.border,
                        color: theme.text,
                      },
                    ]}
                    placeholder="Hello {{1}}, your GST return status for {{2}} has been updated."
                    placeholderTextColor={theme.textMuted}
                    multiline
                    value={newTplBody}
                    onChangeText={setNewTplBody}
                  />
                </View>

                <TouchableOpacity
                  onPress={handleCreateTemplate}
                  disabled={creatingTpl}
                  style={[
                    styles.submitBtn,
                    { backgroundColor: WA_COLORS.emerald, opacity: creatingTpl ? 0.6 : 1 },
                  ]}
                >
                  {creatingTpl ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <>
                      <Feather name="plus-circle" size={15} color="#ffffff" />
                      <Text style={styles.submitBtnText}>Submit Template to Meta</Text>
                    </>
                  )}
                </TouchableOpacity>
              </>
            )}
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '90%',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  header: {
    paddingTop: 8,
    paddingBottom: 12,
    paddingHorizontal: 16,
  },
  grabber: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.45)',
    alignSelf: 'center',
    marginBottom: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
  headerSub: {
    color: '#d1fae5',
    fontSize: 11,
  },
  closeBtn: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  tabRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
    backgroundColor: 'rgba(0,0,0,0.18)',
    padding: 4,
    borderRadius: 10,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 8,
    alignItems: 'center',
  },
  tabText: {
    fontSize: 12,
    fontWeight: '700',
  },
  content: {
    padding: 16,
    paddingBottom: Platform.OS === 'ios' ? 36 : 24,
    gap: 14,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '500',
  },
  fieldGroup: {
    gap: 6,
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  input: {
    height: 42,
    borderRadius: 11,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 13.5,
  },
  textArea: {
    minHeight: 96,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13.5,
    textAlignVertical: 'top',
  },
  segmentRow: {
    flexDirection: 'row',
    gap: 8,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1.2,
    alignItems: 'center',
  },
  segmentText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  tplChipList: {
    gap: 8,
    paddingVertical: 2,
  },
  tplChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  tplChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  helperText: {
    fontSize: 12,
  },
  paramRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  paramLabel: {
    width: 78,
    fontSize: 12,
    fontWeight: '700',
  },
  paramInput: {
    flex: 1,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 10,
    fontSize: 12.5,
  },
  previewBox: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 4,
  },
  previewLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  previewText: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  submitBtn: {
    height: 44,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
  },
  submitBtnText: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '700',
  },
});
