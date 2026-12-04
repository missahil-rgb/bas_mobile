// Breadcrumb: bas_mobile/src/components/staff/chat/MessageOptionsMenuModal.tsx

import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  TouchableWithoutFeedback,
  Platform,
  ActivityIndicator,
  Animated,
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

  const scaleAnim = useRef(new Animated.Value(0.92)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible && message) {
      setIsConfirmingDelete(false);
      setIsDeleting(false);
      scaleAnim.setValue(0.92);
      opacityAnim.setValue(0);
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 7,
          tension: 110,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 140,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible, message, scaleAnim, opacityAnim]);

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

  const actions = [
    {
      key: 'reply',
      label: 'Reply',
      icon: 'corner-up-left' as const,
      color: theme.text,
      onPress: handleReplyPress,
      visible: true,
    },
    {
      key: 'copy',
      label: 'Copy Text',
      icon: 'copy' as const,
      color: theme.text,
      onPress: handleCopyPress,
      visible: canCopy,
    },
    {
      key: 'edit',
      label: 'Edit Message',
      icon: 'edit-2' as const,
      color: theme.text,
      onPress: handleEditPress,
      visible: canEdit,
    },
    {
      key: 'delete',
      label: 'Delete Message',
      icon: 'trash-2' as const,
      color: '#ef4444',
      onPress: () => setIsConfirmingDelete(true),
      visible: canDelete,
    },
  ].filter((a) => a.visible);

  const dividerColor = isDark ? 'rgba(255,255,255,0.08)' : '#e2e8f0';
  const menuBg = isDark ? '#1c1c1e' : '#ffffff';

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
            <Animated.View
              style={[
                styles.floatingWrapper,
                {
                  opacity: opacityAnim,
                  transform: [{ scale: scaleAnim }],
                },
              ]}
            >
              {isConfirmingDelete ? (
                /* Custom Delete Confirmation View */
                <View
                  style={[
                    styles.confirmCard,
                    {
                      backgroundColor: menuBg,
                      borderColor: dividerColor,
                    },
                  ]}
                >
                  <View style={styles.deleteWarningIconCircle}>
                    <Feather name="trash-2" size={24} color="#ef4444" />
                  </View>
                  <Text
                    style={[styles.deleteConfirmTitle, { color: theme.text }]}
                  >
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
                          borderColor: dividerColor,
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
                /* Highlighted Message Bubble + Floating WhatsApp Context Menu */
                <View
                  style={[
                    styles.contextContainer,
                    isMe ? styles.alignRight : styles.alignLeft,
                  ]}
                >
                  {/* Highlighted Message Bubble Preview */}
                  <View
                    style={[
                      styles.highlightedBubble,
                      isMe
                        ? {
                            backgroundColor: Brand.orange,
                            borderBottomRightRadius: 4,
                          }
                        : {
                            backgroundColor: isDark ? '#262629' : '#ffffff',
                            borderBottomLeftRadius: 4,
                          },
                    ]}
                  >
                    {!isMe && (
                      <Text
                        style={[
                          styles.bubbleSender,
                          { color: Brand.orange },
                        ]}
                      >
                        {senderName}
                      </Text>
                    )}

                    <Text
                      style={[
                        styles.bubbleText,
                        {
                          color: isMe ? '#ffffff' : theme.text,
                        },
                      ]}
                      numberOfLines={4}
                    >
                      {isDeleted
                        ? 'This message was deleted'
                        : message.content ||
                          (message.fileName
                            ? `📎 ${message.fileName}`
                            : 'Attachment')}
                    </Text>

                    <Text
                      style={[
                        styles.bubbleTime,
                        {
                          color: isMe
                            ? 'rgba(255,255,255,0.78)'
                            : theme.textMuted,
                        },
                      ]}
                    >
                      {new Date(message.createdAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </Text>
                  </View>

                  {/* Floating WhatsApp-Style Context Menu */}
                  <View
                    style={[
                      styles.contextMenuCard,
                      {
                        backgroundColor: menuBg,
                        borderColor: dividerColor,
                      },
                    ]}
                  >
                    {actions.map((action, idx) => (
                      <TouchableOpacity
                        key={action.key}
                        style={[
                          styles.menuRow,
                          idx < actions.length - 1 && {
                            borderBottomWidth: StyleSheet.hairlineWidth,
                            borderBottomColor: dividerColor,
                          },
                        ]}
                        onPress={action.onPress}
                        activeOpacity={0.65}
                      >
                        <Text
                          style={[
                            styles.menuRowLabel,
                            { color: action.color },
                          ]}
                        >
                          {action.label}
                        </Text>
                        <Feather
                          name={action.icon}
                          size={17}
                          color={action.color}
                        />
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              )}
            </Animated.View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.68)',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  floatingWrapper: {
    width: '100%',
  },
  contextContainer: {
    gap: 10,
    maxWidth: '100%',
  },
  alignRight: {
    alignItems: 'flex-end',
  },
  alignLeft: {
    alignItems: 'flex-start',
  },
  highlightedBubble: {
    maxWidth: '82%',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.28,
        shadowRadius: 12,
      },
      android: { elevation: 8 },
      web: { boxShadow: '0 8px 24px rgba(0,0,0,0.28)' },
    }),
  },
  bubbleSender: {
    fontSize: 11,
    fontWeight: '800',
    marginBottom: 3,
  },
  bubbleText: {
    fontSize: 14,
    lineHeight: 19,
  },
  bubbleTime: {
    fontSize: 10,
    fontWeight: '600',
    alignSelf: 'flex-end',
    marginTop: 4,
  },
  contextMenuCard: {
    width: 230,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.32,
        shadowRadius: 18,
      },
      android: { elevation: 12 },
      web: { boxShadow: '0 12px 32px rgba(0,0,0,0.32)' },
    }),
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 13,
  },
  menuRowLabel: {
    fontSize: 15,
    fontWeight: '500',
  },
  confirmCard: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 20,
    alignItems: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.35,
        shadowRadius: 20,
      },
      android: { elevation: 12 },
      web: { boxShadow: '0 12px 36px rgba(0,0,0,0.3)' },
    }),
  },
  deleteWarningIconCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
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
    fontSize: 12.5,
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: 10,
    marginBottom: 18,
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
    borderRadius: 14,
    gap: 8,
  },
  deleteConfirmBtnText: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '800',
  },
  deleteCancelBtn: {
    width: '100%',
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteCancelBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
});
