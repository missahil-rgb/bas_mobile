// Breadcrumb: bas_mobile/src/staff/chat/MessageOptionsMenuModal.tsx

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  TouchableWithoutFeedback,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Brand } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import { Message } from '../../../services/chatService';

interface MessageOptionsMenuModalProps {
  visible: boolean;
  message: Message | null;
  currentUserId?: string;
  onClose: () => void;
  onReply: (message: Message) => void;
  onCopy: (text: string) => void;
  onEdit: (message: Message) => void;
  onDelete: (messageId: string) => Promise<void>;
}

export const MessageOptionsMenuModal: React.FC<
  MessageOptionsMenuModalProps
> = ({
  visible,
  message,
  currentUserId,
  onClose,
  onReply,
  onCopy,
  onEdit,
  onDelete,
}) => {
  const { theme, isDark } = useTheme();
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  if (!visible || !message) return null;

  const isMe = message.senderId === currentUserId;
  const isDeleted = !!message.deletedAt;
  const canEdit = isMe && !isDeleted && !!message.content && !message.filePath;
  const canDelete = isMe && !isDeleted;
  const canCopy = !isDeleted && !!message.content;

  const senderName = isMe
    ? 'You'
    : message.sender?.employee?.firstName
    ? `${message.sender.employee.firstName} ${
        message.sender.employee.lastName || ''
      }`.trim()
    : message.sender?.username || 'Sender';

  const handleClose = () => {
    setIsConfirmingDelete(false);
    setIsDeleting(false);
    onClose();
  };

  const handleReplyPress = () => {
    handleClose();
    onReply(message);
  };

  const handleCopyPress = () => {
    handleClose();
    if (message.content) {
      onCopy(message.content);
    }
  };

  const handleEditPress = () => {
    handleClose();
    onEdit(message);
  };

  const handleConfirmDelete = async () => {
    setIsDeleting(true);
    try {
      await onDelete(message.id);
      handleClose();
    } catch (e) {
      console.warn('Failed to delete message:', e);
      setIsDeleting(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleClose}
    >
      <TouchableWithoutFeedback onPress={handleClose}>
        <View style={styles.backdrop}>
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
              {isConfirmingDelete ? (
                /* Custom Delete Confirmation View (Non-default UI) */
                <View style={styles.deleteConfirmContainer}>
                  <View style={styles.deleteWarningIconCircle}>
                    <Feather name="trash-2" size={26} color="#ef4444" />
                  </View>
                  <Text style={[styles.deleteConfirmTitle, { color: theme.text }]}>
                    Delete Message?
                  </Text>
                  <Text
                    style={[
                      styles.deleteConfirmSubtitle,
                      { color: theme.textSecondary },
                    ]}
                  >
                    This will delete this message for everyone in this
                    conversation. This action cannot be undone.
                  </Text>

                  <View style={styles.deleteActionsCol}>
                    <TouchableOpacity
                      style={styles.deleteConfirmBtn}
                      onPress={handleConfirmDelete}
                      disabled={isDeleting}
                      activeOpacity={0.8}
                    >
                      {isDeleting ? (
                        <ActivityIndicator size="small" color="#ffffff" />
                      ) : (
                        <>
                          <Feather name="trash-2" size={15} color="#ffffff" />
                          <Text style={styles.deleteConfirmBtnText}>
                            Delete for everyone
                          </Text>
                        </>
                      )}
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[
                        styles.deleteCancelBtn,
                        {
                          backgroundColor: isDark
                            ? 'rgba(255,255,255,0.06)'
                            : '#f1f5f9',
                          borderColor: isDark
                            ? 'rgba(255,255,255,0.08)'
                            : '#e2e8f0',
                        },
                      ]}
                      onPress={() => setIsConfirmingDelete(false)}
                      activeOpacity={0.7}
                    >
                      <Text
                        style={[
                          styles.deleteCancelBtnText,
                          { color: theme.textSecondary },
                        ]}
                      >
                        Cancel
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ) : (
                /* Custom Options Menu View */
                <>
                  {/* Selected Message Preview Header */}
                  <View
                    style={[
                      styles.messagePreviewBox,
                      {
                        backgroundColor: isDark
                          ? 'rgba(255,255,255,0.04)'
                          : '#f8fafc',
                        borderLeftColor: isMe ? Brand.orange : '#94a3b8',
                      },
                    ]}
                  >
                    <View style={styles.previewHeaderRow}>
                      <Text
                        style={[
                          styles.previewSenderName,
                          { color: isMe ? Brand.orange : theme.text },
                        ]}
                      >
                        {senderName}
                      </Text>
                      <Text style={[styles.previewTime, { color: theme.textMuted }]}>
                        {new Date(message.createdAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </Text>
                    </View>
                    <Text
                      style={[
                        styles.previewContent,
                        { color: isDark ? '#cbd5e1' : '#334155' },
                      ]}
                      numberOfLines={2}
                    >
                      {isDeleted
                        ? 'This message was deleted'
                        : message.content ||
                          (message.fileName ? `📎 ${message.fileName}` : 'Attachment')}
                    </Text>
                  </View>

                  {/* Actions List */}
                  <View style={styles.actionsList}>
                    {/* 1. Reply Option */}
                    <TouchableOpacity
                      style={[
                        styles.actionRow,
                        {
                          borderBottomColor: isDark
                            ? 'rgba(255,255,255,0.06)'
                            : '#f1f5f9',
                        },
                      ]}
                      onPress={handleReplyPress}
                      activeOpacity={0.7}
                    >
                      <View
                        style={[
                          styles.actionIconBox,
                          { backgroundColor: 'rgba(249,115,22,0.15)' },
                        ]}
                      >
                        <Feather
                          name="corner-up-left"
                          size={18}
                          color={Brand.orange}
                        />
                      </View>
                      <View style={styles.actionTextBox}>
                        <Text style={[styles.actionTitle, { color: theme.text }]}>
                          Reply
                        </Text>
                        <Text
                          style={[
                            styles.actionSubtitle,
                            { color: theme.textMuted },
                          ]}
                        >
                          Quote and respond to this message
                        </Text>
                      </View>
                      <Feather
                        name="chevron-right"
                        size={16}
                        color={theme.textMuted}
                      />
                    </TouchableOpacity>

                    {/* 2. Copy Option */}
                    {canCopy && (
                      <TouchableOpacity
                        style={[
                          styles.actionRow,
                          {
                            borderBottomColor: isDark
                              ? 'rgba(255,255,255,0.06)'
                              : '#f1f5f9',
                          },
                        ]}
                        onPress={handleCopyPress}
                        activeOpacity={0.7}
                      >
                        <View
                          style={[
                            styles.actionIconBox,
                            { backgroundColor: 'rgba(2,132,199,0.15)' },
                          ]}
                        >
                          <Feather name="copy" size={17} color="#0284c7" />
                        </View>
                        <View style={styles.actionTextBox}>
                          <Text style={[styles.actionTitle, { color: theme.text }]}>
                            Copy Text
                          </Text>
                          <Text
                            style={[
                              styles.actionSubtitle,
                              { color: theme.textMuted },
                            ]}
                          >
                            Copy text to device clipboard
                          </Text>
                        </View>
                        <Feather
                          name="chevron-right"
                          size={16}
                          color={theme.textMuted}
                        />
                      </TouchableOpacity>
                    )}

                    {/* 3. Edit Option (Own messages only) */}
                    {canEdit && (
                      <TouchableOpacity
                        style={[
                          styles.actionRow,
                          {
                            borderBottomColor: isDark
                              ? 'rgba(255,255,255,0.06)'
                              : '#f1f5f9',
                          },
                        ]}
                        onPress={handleEditPress}
                        activeOpacity={0.7}
                      >
                        <View
                          style={[
                            styles.actionIconBox,
                            { backgroundColor: 'rgba(245,158,11,0.15)' },
                          ]}
                        >
                          <Feather name="edit-2" size={17} color="#f59e0b" />
                        </View>
                        <View style={styles.actionTextBox}>
                          <Text style={[styles.actionTitle, { color: theme.text }]}>
                            Edit Message
                          </Text>
                          <Text
                            style={[
                              styles.actionSubtitle,
                              { color: theme.textMuted },
                            ]}
                          >
                            Modify your sent message text
                          </Text>
                        </View>
                        <Feather
                          name="chevron-right"
                          size={16}
                          color={theme.textMuted}
                        />
                      </TouchableOpacity>
                    )}

                    {/* 4. Delete Option (Own messages only) */}
                    {canDelete && (
                      <TouchableOpacity
                        style={styles.actionRow}
                        onPress={() => setIsConfirmingDelete(true)}
                        activeOpacity={0.7}
                      >
                        <View
                          style={[
                            styles.actionIconBox,
                            { backgroundColor: 'rgba(239,68,68,0.15)' },
                          ]}
                        >
                          <Feather name="trash-2" size={17} color="#ef4444" />
                        </View>
                        <View style={styles.actionTextBox}>
                          <Text style={[styles.actionTitle, { color: '#ef4444' }]}>
                            Delete Message
                          </Text>
                          <Text
                            style={[
                              styles.actionSubtitle,
                              { color: theme.textMuted },
                            ]}
                          >
                            Remove this message for everyone
                          </Text>
                        </View>
                        <Feather
                          name="chevron-right"
                          size={16}
                          color={theme.textMuted}
                        />
                      </TouchableOpacity>
                    )}
                  </View>

                  {/* Cancel Button */}
                  <TouchableOpacity
                    style={[
                      styles.closeModalBtn,
                      {
                        backgroundColor: isDark
                          ? 'rgba(255,255,255,0.05)'
                          : '#f1f5f9',
                        borderColor: isDark
                          ? 'rgba(255,255,255,0.08)'
                          : '#e2e8f0',
                      },
                    ]}
                    onPress={handleClose}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.closeModalBtnText,
                        { color: theme.textSecondary },
                      ]}
                    >
                      Cancel
                    </Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'flex-end',
    paddingHorizontal: 16,
    paddingBottom: Platform.OS === 'ios' ? 36 : 20,
  },
  modalCard: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 18,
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
        boxShadow: '0 12px 36px rgba(0,0,0,0.3)',
      },
    }),
  },
  messagePreviewBox: {
    padding: 12,
    borderRadius: 14,
    borderLeftWidth: 3.5,
    marginBottom: 14,
  },
  previewHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  previewSenderName: {
    fontSize: 12,
    fontWeight: '800',
  },
  previewTime: {
    fontSize: 10,
    fontWeight: '500',
  },
  previewContent: {
    fontSize: 12,
    lineHeight: 16,
  },
  actionsList: {
    marginBottom: 10,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'transparent',
    gap: 12,
  },
  actionIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionTextBox: {
    flex: 1,
  },
  actionTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 2,
  },
  actionSubtitle: {
    fontSize: 11,
  },
  closeModalBtn: {
    width: '100%',
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  closeModalBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  deleteConfirmContainer: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  deleteWarningIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(239,68,68,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  deleteConfirmTitle: {
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 6,
  },
  deleteConfirmSubtitle: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: 12,
    marginBottom: 20,
  },
  deleteActionsCol: {
    width: '100%',
    gap: 10,
  },
  deleteConfirmBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ef4444',
    paddingVertical: 13,
    borderRadius: 16,
    gap: 8,
  },
  deleteConfirmBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
  },
  deleteCancelBtn: {
    width: '100%',
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteCancelBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
});

