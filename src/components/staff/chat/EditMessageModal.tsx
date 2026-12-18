// Breadcrumb: bas_mobile/src/staff/chat/EditMessageModal.tsx

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  TextInput,
  TouchableWithoutFeedback,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Brand } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import { Message } from '../../../services/chatService';

interface EditMessageModalProps {
  visible: boolean;
  message: Message | null;
  onClose: () => void;
  onSave: (messageId: string, newContent: string) => Promise<void>;
}

export const EditMessageModal: React.FC<EditMessageModalProps> = ({
  visible,
  message,
  onClose,
  onSave,
}) => {
  const { theme, isDark } = useTheme();
  const [content, setContent] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (message) {
      setContent(message.content || '');
    }
  }, [message]);

  if (!visible || !message) return null;

  const handleSave = async () => {
    const trimmed = content.trim();
    if (!trimmed || isSaving) return;

    setIsSaving(true);
    try {
      await onSave(message.id, trimmed);
      setIsSaving(false);
      onClose();
    } catch (e) {
      console.warn('Failed to save edited message:', e);
      setIsSaving(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.backdrop}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={styles.keyboardAvoid}
          >
            <TouchableWithoutFeedback>
              <View
                style={[
                  styles.modalCard,
                  {
                    backgroundColor: isDark ? '#141416' : '#ffffff',
                    borderColor: isDark ? 'rgba(255,255,255,0.1)' : '#e2e8f0',
                  },
                ]}
              >
                {/* Header */}
                <View style={styles.headerRow}>
                  <View style={styles.headerLeft}>
                    <View
                      style={[
                        styles.iconCircle,
                        { backgroundColor: 'rgba(245,158,11,0.15)' },
                      ]}
                    >
                      <Feather name="edit-2" size={16} color="#f59e0b" />
                    </View>
                    <Text style={[styles.headerTitle, { color: theme.text }]}>
                      Edit Message
                    </Text>
                  </View>

                  <TouchableOpacity
                    style={styles.closeBtn}
                    onPress={onClose}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    <Feather
                      name="x"
                      size={18}
                      color={isDark ? '#94a3b8' : '#64748b'}
                    />
                  </TouchableOpacity>
                </View>

                {/* Text Area Input */}
                <TextInput
                  style={[
                    styles.textArea,
                    {
                      backgroundColor: isDark ? '#1a1a1c' : '#f8fafc',
                      color: theme.text,
                      borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#cbd5e1',
                    },
                  ]}
                  value={content}
                  onChangeText={setContent}
                  placeholder="Edit your message..."
                  placeholderTextColor={theme.textMuted}
                  multiline
                  autoFocus
                  textAlignVertical="top"
                />

                {/* Buttons Row */}
                <View style={styles.buttonsRow}>
                  <TouchableOpacity
                    style={[
                      styles.cancelBtn,
                      {
                        backgroundColor: isDark
                          ? 'rgba(255,255,255,0.06)'
                          : '#f1f5f9',
                        borderColor: isDark
                          ? 'rgba(255,255,255,0.08)'
                          : '#e2e8f0',
                      },
                    ]}
                    onPress={onClose}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[styles.cancelBtnText, { color: theme.textSecondary }]}
                    >
                      Cancel
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.saveBtn,
                      {
                        backgroundColor:
                          content.trim() && content.trim() !== message.content
                            ? Brand.orange
                            : isDark
                              ? '#262626'
                              : '#cbd5e1',
                      },
                    ]}
                    disabled={
                      !content.trim() ||
                      content.trim() === message.content ||
                      isSaving
                    }
                    onPress={handleSave}
                    activeOpacity={0.8}
                  >
                    {isSaving ? (
                      <ActivityIndicator size="small" color="#ffffff" />
                    ) : (
                      <>
                        <Feather name="check" size={15} color="#ffffff" />
                        <Text style={styles.saveBtnText}>Save Changes</Text>
                      </>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </KeyboardAvoidingView>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  keyboardAvoid: {
    width: '100%',
    alignItems: 'center',
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    borderRadius: 22,
    borderWidth: 1,
    padding: 20,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.35,
        shadowRadius: 20,
      },
      android: {
        elevation: 12,
      },
      web: {
        boxShadow: '0 12px 36px rgba(0,0,0,0.35)',
      },
    }),
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  closeBtn: {
    padding: 6,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textArea: {
    minHeight: 110,
    maxHeight: 200,
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 16,
  },
  buttonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 10,
  },
  cancelBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 14,
    gap: 6,
  },
  saveBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
  },
});

