// Breadcrumb: bas_mobile/src/components/admin/help/AdminHelpDetailModal.tsx

import React, { useState, useEffect, useRef, ComponentRef } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Alert,
  Platform,
  KeyboardAvoidingView,
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { useKeyboardOffset } from '../../../hooks/useKeyboardOffset';
import { downloadFileToDevice } from '../../../utils/fileDownloadHelper';
import { FileAttachment } from '../../../utils/uploadHelper';
import { hapticFeedback } from '../../../utils/haptics';
import { Calendar } from '../../common/Calendar';
import {
  AdminHelpRequest,
  FEEDBACK_BADGES,
  HelpChatMessage,
  HelpTemplateField,
  adminHelpService,
  formatCategoryLabel,
  formatDateTime,
  formatShortDate,
  formatUserName,
  getPriorityTheme,
  getStatusTheme,
} from './adminHelpService';

export interface AdminHelpDetailModalProps {
  visible: boolean;
  ticket: AdminHelpRequest | null;
  onClose: () => void;
  apiUrl: string;
  token: string;
  currentUserId?: string;
  onRefresh: () => void;
}

type DetailTab = 'overview' | 'chat';

const BADGE_CHOICES: { id: string; label: string; icon: string }[] = [
  { id: 'NONE', label: 'No Badge', icon: '✨' },
  { id: 'SPEEDY', label: 'Speedy', icon: '⚡' },
  { id: 'LIFESAVER', label: 'Lifesaver', icon: '🛟' },
  { id: 'MENTOR', label: 'Mentor', icon: '🧠' },
  { id: 'TEAM_PLAYER', label: 'Team Player', icon: '🤝' },
  { id: 'GENIUS', label: 'Genius', icon: '💡' },
];

export const AdminHelpDetailModal: React.FC<AdminHelpDetailModalProps> = ({
  visible,
  ticket,
  onClose,
  apiUrl,
  token,
  currentUserId,
  onRefresh,
}) => {
  const { isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, Platform.OS === 'ios' ? 20 : 14);

  const [activeTab, setActiveTab] = useState<DetailTab>('overview');
  const [localMessages, setLocalMessages] = useState<HelpChatMessage[]>([]);
  const [messageText, setMessageText] = useState('');
  const [sending, setSending] = useState(false);

  // Resolver quick action states
  const [showRejectBox, setShowRejectBox] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [downloadingPath, setDownloadingPath] = useState<string | null>(null);

  // Dynamic form submission states (when resolver marks IN_PROGRESS slip Done)
  const [dynamicAnswers, setDynamicAnswers] = useState<Record<string, any>>({});
  const [fileUploads, setFileUploads] = useState<Record<string, FileAttachment>>(
    {}
  );
  const [activeDateFieldId, setActiveDateFieldId] = useState<string | null>(
    null
  );

  // Requester verification & feedback states
  const [showFeedbackForm, setShowFeedbackForm] = useState(false);
  const [rating, setRating] = useState(5);
  const [feedbackBadge, setFeedbackBadge] = useState('SPEEDY');
  const [feedbackComment, setFeedbackComment] = useState('');

  const chatScrollRef = useRef<ComponentRef<typeof ScrollView> | null>(null);
  const wasVisibleRef = useRef(false);
  const prevTicketIdRef = useRef<string | null>(null);

  const {
    translateY,
    panResponder,
    closeWithAnimation,
    handleBackdropPress,
    handleScroll,
    handleScrollEndDrag,
  } = useBottomSheetDismiss({ visible, onClose });

  const {
    androidPaddingBottom,
    scrollViewRef,
    handleContainerLayout,
    registerFieldY,
    handleFieldFocus,
  } = useKeyboardOffset(visible);

  // Reset UI tabs & drafts ONLY when opening the modal or switching to a different ticket
  useEffect(() => {
    const ticketId = ticket?.id || null;
    const justOpened = visible && !wasVisibleRef.current;
    const ticketChanged = visible && ticketId !== prevTicketIdRef.current;

    if (justOpened || ticketChanged) {
      setActiveTab('overview');
      setShowRejectBox(false);
      setRejectReason('');
      setMessageText('');
      setDynamicAnswers(ticket?.dynamicAnswers || {});
      setFileUploads({});
      setActiveDateFieldId(null);
      setShowFeedbackForm(false);
      setRating(5);
      setFeedbackBadge('SPEEDY');
      setFeedbackComment('');
    }

    wasVisibleRef.current = visible;
    prevTicketIdRef.current = ticketId;
  }, [visible, ticket?.id]);

  // Keep chat stream synced on refresh/socket updates without resetting tab or typed input
  useEffect(() => {
    if (visible && ticket) {
      setLocalMessages(ticket.chatMessages || []);
    }
  }, [visible, ticket?.chatMessages]);

  useEffect(() => {
    if (activeTab === 'chat' && chatScrollRef.current) {
      const t = setTimeout(() => {
        chatScrollRef.current?.scrollToEnd({ animated: true });
      }, 120);
      return () => clearTimeout(t);
    }
  }, [activeTab, localMessages.length]);

  if (!ticket) return null;

  const statusTheme = getStatusTheme(ticket.status, isDark);
  const priorityTheme = getPriorityTheme(ticket.priority, isDark);
  const rejectionText =
    ticket.rejectionReason || ticket.rejectReason || ticket.remark || '';
  const resolutionTime =
    ticket.resolvedAt || ticket.completedAt || ticket.updatedAt;

  const normalizedStatus = (ticket.status || '').toUpperCase();
  const isChatOpen = normalizedStatus === 'IN_PROGRESS';
  const showChatTab =
    isChatOpen ||
    normalizedStatus === 'COMPLETED_PENDING_VERIFICATION' ||
    normalizedStatus === 'COMPLETED' ||
    normalizedStatus === 'RESOLVED' ||
    localMessages.length > 0;

  const isAssignedResolver =
    !!currentUserId &&
    !!ticket.resolverId &&
    String(currentUserId) === String(ticket.resolverId);

  const isRequester =
    !!currentUserId &&
    !!ticket.requesterId &&
    String(currentUserId) === String(ticket.requesterId);

  const canFillDynamicProofs =
    isAssignedResolver && normalizedStatus === 'IN_PROGRESS';

  const handleOpenAttachment = async (rawPath?: string | null) => {
    if (!rawPath) return;
    setDownloadingPath(rawPath);
    try {
      await downloadFileToDevice({
        urlOrPath: rawPath,
        apiUrl,
        token,
      });
    } finally {
      setDownloadingPath(null);
    }
  };

  const resolveSenderName = (msg: HelpChatMessage): string => {
    if (
      ticket.requesterId &&
      String(msg.senderId) === String(ticket.requesterId)
    ) {
      return formatUserName(ticket.requester);
    }
    if (
      ticket.resolverId &&
      String(msg.senderId) === String(ticket.resolverId)
    ) {
      return formatUserName(ticket.resolver);
    }
    return formatUserName(msg.sender);
  };

  const handleSendChat = async () => {
    const trimmed = messageText.trim();
    if (!trimmed || sending || !isChatOpen) return;

    hapticFeedback.selection();
    setSending(true);
    setMessageText('');

    const optimistic: HelpChatMessage = {
      id: `temp-${Date.now()}`,
      content: trimmed,
      text: trimmed,
      senderId: currentUserId || 'admin',
      createdAt: new Date().toISOString(),
      sender: { username: 'You' },
    };
    setLocalMessages((prev) => [...prev, optimistic]);

    try {
      await adminHelpService.sendMessage(apiUrl, token, ticket.id, trimmed);
      onRefresh();
    } catch (err: any) {
      setLocalMessages((prev) => prev.filter((m) => m.id !== optimistic.id));
      setMessageText(trimmed);
      Alert.alert('Message Failed', err?.message || 'Unable to send message.');
    } finally {
      setSending(false);
    }
  };

  const handleAccept = async () => {
    setActionLoading(true);
    try {
      await adminHelpService.acceptRequest(apiUrl, token, ticket.id);
      hapticFeedback.success();
      Alert.alert('Accepted', 'Help Slip accepted and moved to In Progress.');
      onRefresh();
      closeWithAnimation();
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to accept help slip.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!rejectReason.trim()) {
      Alert.alert('Reason Required', 'Please enter a reason for rejection.');
      return;
    }
    setActionLoading(true);
    try {
      await adminHelpService.rejectRequest(
        apiUrl,
        token,
        ticket.id,
        rejectReason
      );
      hapticFeedback.success();
      Alert.alert('Rejected', 'Help Slip has been rejected.');
      onRefresh();
      closeWithAnimation();
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to reject help slip.');
    } finally {
      setActionLoading(false);
    }
  };

  const handlePickProofFile = (fieldId: string) => {
    hapticFeedback.selection();
    Alert.alert('Attach Proof', 'Choose proof source:', [
      {
        text: 'Photo Library',
        onPress: async () => {
          try {
            const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
            if (!perm.granted) {
              Alert.alert(
                'Permission Needed',
                'Please allow photo library access.'
              );
              return;
            }
            const res = await ImagePicker.launchImageLibraryAsync({
              mediaTypes: ['images'],
              quality: 0.85,
            });
            if (!res.canceled && res.assets && res.assets.length > 0) {
              const asset = res.assets[0];
              setFileUploads((prev) => ({
                ...prev,
                [fieldId]: {
                  uri: asset.uri,
                  name: asset.fileName || `proof_${Date.now()}.jpg`,
                  type: asset.mimeType || 'image/jpeg',
                  size: asset.fileSize,
                },
              }));
            }
          } catch (err: any) {
            Alert.alert('Error', err?.message || 'Unable to select image.');
          }
        },
      },
      {
        text: 'Browse Document',
        onPress: async () => {
          try {
            const res = await DocumentPicker.getDocumentAsync({
              type: ['*/*'],
              copyToCacheDirectory: true,
            });
            if (!res.canceled && res.assets && res.assets.length > 0) {
              const asset = res.assets[0];
              setFileUploads((prev) => ({
                ...prev,
                [fieldId]: {
                  uri: asset.uri,
                  name: asset.name || 'proof',
                  type: asset.mimeType || 'application/octet-stream',
                  size: asset.size,
                },
              }));
            }
          } catch (err: any) {
            Alert.alert('Error', err?.message || 'Unable to pick file.');
          }
        },
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const handleMarkDone = async () => {
    const fields = Array.isArray(ticket.dynamicFields)
      ? ticket.dynamicFields
      : [];

    for (const field of fields) {
      if (field.required) {
        const val = dynamicAnswers[field.id];
        const file = fileUploads[field.id];
        let valid = true;

        if (field.type === 'FILE') {
          if (!file && !val) valid = false;
        } else if (field.type === 'CHECKLIST' || field.type === 'QA') {
          if (
            !val ||
            (Array.isArray(val) && val.length === 0) ||
            (Array.isArray(val) && val.every((v) => !String(v).trim()))
          ) {
            valid = false;
          }
        } else if (!val || String(val).trim() === '') {
          valid = false;
        }

        if (!valid) {
          Alert.alert(
            'Required Field Missing',
            `Please complete "${field.label || 'Field'}" before marking as done.`
          );
          return;
        }
      }
    }

    setActionLoading(true);
    try {
      await adminHelpService.markDone(
        apiUrl,
        token,
        ticket.id,
        dynamicAnswers,
        fileUploads
      );
      hapticFeedback.success();
      Alert.alert(
        'Marked as Done',
        'Help Slip has been submitted for requester verification.'
      );
      onRefresh();
      closeWithAnimation();
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to mark help slip as done.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleSubmitFeedback = async () => {
    setActionLoading(true);
    try {
      await adminHelpService.submitFeedback(apiUrl, token, ticket.id, {
        rating,
        badge: feedbackBadge,
        comment: feedbackComment,
      });
      hapticFeedback.success();
      Alert.alert('Verified & Closed', 'Feedback submitted successfully!');
      onRefresh();
      closeWithAnimation();
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to submit feedback.');
    } finally {
      setActionLoading(false);
    }
  };

  const renderDynamicInputField = (field: HelpTemplateField) => {
    const val = dynamicAnswers[field.id];

    if (field.type === 'FILE') {
      const picked = fileUploads[field.id];
      return (
        <View style={{ gap: 8 }}>
          {picked ? (
            <View
              style={[
                styles.pickedProofCard,
                {
                  backgroundColor: isDark ? '#141414' : '#ffffff',
                  borderColor: Brand.orange,
                },
              ]}
            >
              <Feather name="paperclip" size={14} color={Brand.orange} />
              <Text
                style={[
                  styles.answerText,
                  { flex: 1, color: isDark ? '#f5f5f5' : '#0f172a' },
                ]}
                numberOfLines={1}
              >
                {picked.name}
              </Text>
              <TouchableOpacity
                onPress={() =>
                  setFileUploads((prev) => {
                    const next = { ...prev };
                    delete next[field.id];
                    return next;
                  })
                }
              >
                <Feather name="x" size={15} color="#f43f5e" />
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              style={[
                styles.attachmentBtn,
                {
                  backgroundColor: isDark
                    ? primaryAlpha(0.14)
                    : Brand.orangeBg,
                  borderColor: Brand.orange,
                },
              ]}
              onPress={() => handlePickProofFile(field.id)}
            >
              <Feather name="upload" size={13} color={Brand.orange} />
              <Text style={[styles.attachmentBtnText, { color: Brand.orange }]}>
                Upload Proof File
              </Text>
            </TouchableOpacity>
          )}
        </View>
      );
    }

    if (field.type === 'BOOLEAN' || field.type === 'DROPDOWN') {
      const opts =
        field.type === 'BOOLEAN'
          ? ['Yes', 'No']
          : String(field.options || '')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
      return (
        <View style={styles.checklistWrap}>
          {opts.map((opt) => {
            const active = String(val || '') === opt;
            return (
              <TouchableOpacity
                key={opt}
                style={[
                  styles.choiceChip,
                  {
                    backgroundColor: active
                      ? Brand.orange
                      : isDark
                        ? '#141414'
                        : '#ffffff',
                    borderColor: active
                      ? Brand.orange
                      : isDark
                        ? '#333333'
                        : '#cbd5e1',
                  },
                ]}
                onPress={() => {
                  hapticFeedback.selection();
                  setDynamicAnswers((prev) => ({ ...prev, [field.id]: opt }));
                }}
              >
                <Text
                  style={[
                    styles.choiceChipText,
                    {
                      color: active
                        ? '#ffffff'
                        : isDark
                          ? '#d4d4d4'
                          : '#334155',
                    },
                  ]}
                >
                  {opt}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      );
    }

    if (field.type === 'CHECKLIST') {
      const opts = String(field.options || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const selected: string[] = Array.isArray(val)
        ? val
        : typeof val === 'string' && val.trim()
          ? val.split(',').map((s) => s.trim())
          : [];

      return (
        <View style={styles.checklistWrap}>
          {opts.map((opt) => {
            const active = selected.includes(opt);
            return (
              <TouchableOpacity
                key={opt}
                style={[
                  styles.choiceChip,
                  {
                    backgroundColor: active
                      ? isDark
                        ? 'rgba(16, 185, 129, 0.16)'
                        : '#ecfdf5'
                      : isDark
                        ? '#141414'
                        : '#ffffff',
                    borderColor: active
                      ? '#10b981'
                      : isDark
                        ? '#333333'
                        : '#cbd5e1',
                  },
                ]}
                onPress={() => {
                  hapticFeedback.selection();
                  const next = active
                    ? selected.filter((item) => item !== opt)
                    : [...selected, opt];
                  setDynamicAnswers((prev) => ({ ...prev, [field.id]: next }));
                }}
              >
                <Feather
                  name={active ? 'check-square' : 'square'}
                  size={12}
                  color={active ? '#10b981' : isDark ? '#737373' : '#94a3b8'}
                />
                <Text
                  style={[
                    styles.choiceChipText,
                    {
                      color: active
                        ? isDark
                          ? '#34d399'
                          : '#047857'
                        : isDark
                          ? '#d4d4d4'
                          : '#334155',
                    },
                  ]}
                >
                  {opt}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      );
    }

    if (field.type === 'QA') {
      const count = field.maxAnswers || 1;
      const arr: string[] = Array.isArray(val)
        ? [...val]
        : Array(count).fill('');
      return (
        <View style={{ gap: 8 }}>
          {Array.from({ length: count }).map((_, idx) => (
            <TextInput
              key={idx}
              style={[
                styles.proofInput,
                {
                  backgroundColor: isDark ? '#141414' : '#ffffff',
                  borderColor: isDark ? '#333333' : '#cbd5e1',
                  color: isDark ? '#ffffff' : '#0f172a',
                },
              ]}
              placeholder={`Answer ${idx + 1}...`}
              placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
              value={arr[idx] || ''}
              onChangeText={(txt) => {
                const updated = [...arr];
                while (updated.length < count) updated.push('');
                updated[idx] = txt;
                setDynamicAnswers((prev) => ({ ...prev, [field.id]: updated }));
              }}
            />
          ))}
        </View>
      );
    }

    if (field.type === 'DATE') {
      const currentDateVal = typeof val === 'string' ? val.split('T')[0] : '';
      const isExpanded = activeDateFieldId === field.id;
      return (
        <View style={{ gap: 8 }}>
          <TouchableOpacity
            style={[
              styles.proofInput,
              styles.dateTriggerRow,
              {
                backgroundColor: isDark ? '#141414' : '#ffffff',
                borderColor: currentDateVal
                  ? Brand.orange
                  : isDark
                    ? '#333333'
                    : '#cbd5e1',
              },
            ]}
            onPress={() =>
              setActiveDateFieldId(isExpanded ? null : field.id)
            }
          >
            <Feather
              name="calendar"
              size={14}
              color={currentDateVal ? Brand.orange : '#94a3b8'}
            />
            <Text
              style={{
                fontSize: 12,
                fontWeight: '600',
                color: currentDateVal
                  ? isDark
                    ? '#ffffff'
                    : '#0f172a'
                  : '#94a3b8',
              }}
            >
              {currentDateVal ? formatShortDate(currentDateVal) : 'Select date...'}
            </Text>
          </TouchableOpacity>
          {isExpanded && (
            <Calendar
              selectedDate={currentDateVal || new Date().toISOString().slice(0, 10)}
              onSelectDate={(dateStr) => {
                setDynamicAnswers((prev) => ({
                  ...prev,
                  [field.id]: new Date(`${dateStr}T12:00:00`).toISOString(),
                }));
                setActiveDateFieldId(null);
              }}
            />
          )}
        </View>
      );
    }

    return (
      <TextInput
        style={[
          styles.proofInput,
          {
            backgroundColor: isDark ? '#141414' : '#ffffff',
            borderColor: isDark ? '#333333' : '#cbd5e1',
            color: isDark ? '#ffffff' : '#0f172a',
          },
        ]}
        placeholder={
          field.type === 'NUMBER' ? 'Enter number...' : 'Enter answer...'
        }
        placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
        keyboardType={field.type === 'NUMBER' ? 'numeric' : 'default'}
        value={val !== undefined && val !== null ? String(val) : ''}
        onChangeText={(txt) =>
          setDynamicAnswers((prev) => ({ ...prev, [field.id]: txt }))
        }
      />
    );
  };

  const renderDynamicAnswerValue = (field: HelpTemplateField) => {
    const val = ticket.dynamicAnswers ? ticket.dynamicAnswers[field.id] : null;

    if (field.type === 'FILE' && val) {
      const pathStr = String(val);
      const isDownloading = downloadingPath === pathStr;
      return (
        <TouchableOpacity
          style={[
            styles.attachmentBtn,
            {
              backgroundColor: isDark
                ? 'rgba(99, 102, 241, 0.14)'
                : '#eef2ff',
              borderColor: isDark
                ? 'rgba(99, 102, 241, 0.35)'
                : '#c7d2fe',
            },
          ]}
          onPress={() => handleOpenAttachment(pathStr)}
          disabled={isDownloading}
        >
          {isDownloading ? (
            <ActivityIndicator size="small" color="#6366f1" />
          ) : (
            <Feather name="eye" size={13} color="#6366f1" />
          )}
          <Text style={[styles.attachmentBtnText, { color: '#6366f1' }]}>
            {isDownloading ? 'Opening Proof...' : 'View Attached Proof'}
          </Text>
        </TouchableOpacity>
      );
    }

    if (field.type === 'QA' && val) {
      let qaList: string[] = [];
      if (Array.isArray(val)) {
        qaList = val.map(String);
      } else if (typeof val === 'string' && val.trim().startsWith('[')) {
        try {
          const parsed = JSON.parse(val);
          qaList = Array.isArray(parsed) ? parsed.map(String) : [val];
        } catch {
          qaList = [val];
        }
      } else if (val) {
        qaList = [String(val)];
      }

      if (qaList.length > 0) {
        return (
          <View style={styles.qaList}>
            {qaList.map((ans: string, idx: number) => (
              <View
                key={idx}
                style={[
                  styles.answerBox,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.qaIndex,
                    { color: isDark ? '#737373' : '#94a3b8' },
                  ]}
                >
                  Ans {idx + 1}:
                </Text>
                <Text
                  style={[
                    styles.answerText,
                    { color: isDark ? '#e5e5e5' : '#1e293b' },
                  ]}
                >
                  {ans || 'No answer'}
                </Text>
              </View>
            ))}
          </View>
        );
      }
    }

    if (field.type === 'CHECKLIST' && val) {
      let selected: string[] = [];
      if (Array.isArray(val)) {
        selected = val.map(String);
      } else if (typeof val === 'string' && val.trim().startsWith('[')) {
        try {
          const parsed = JSON.parse(val);
          selected = Array.isArray(parsed) ? parsed.map(String) : [val];
        } catch {
          selected = [val];
        }
      } else {
        selected = String(val)
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
      }
      return (
        <View style={styles.checklistWrap}>
          {selected.length > 0 ? (
            selected.map((opt, idx) => (
              <View
                key={idx}
                style={[
                  styles.checkChip,
                  {
                    backgroundColor: isDark
                      ? 'rgba(16, 185, 129, 0.14)'
                      : '#ecfdf5',
                    borderColor: isDark
                      ? 'rgba(16, 185, 129, 0.35)'
                      : '#a7f3d0',
                  },
                ]}
              >
                <Feather name="check" size={11} color="#10b981" />
                <Text
                  style={[
                    styles.checkChipText,
                    { color: isDark ? '#34d399' : '#047857' },
                  ]}
                >
                  {opt}
                </Text>
              </View>
            ))
          ) : (
            <Text
              style={[
                styles.emptyAnswer,
                { color: isDark ? '#737373' : '#94a3b8' },
              ]}
            >
              No options selected
            </Text>
          )}
        </View>
      );
    }

    if (field.type === 'DATE' && val) {
      return (
        <Text
          style={[
            styles.answerText,
            { color: isDark ? '#e5e5e5' : '#1e293b' },
          ]}
        >
          {formatDateTime(val)}
        </Text>
      );
    }

    if (
      field.type === 'BOOLEAN' &&
      val !== null &&
      val !== undefined &&
      val !== ''
    ) {
      const truthy =
        val === true ||
        String(val).toLowerCase() === 'true' ||
        String(val).toLowerCase() === 'yes';
      return (
        <Text
          style={[
            styles.answerText,
            { color: truthy ? '#10b981' : '#f43f5e' },
          ]}
        >
          {truthy ? 'Yes' : 'No'}
        </Text>
      );
    }

    if (val === null || val === undefined || val === '') {
      return (
        <Text
          style={[
            styles.emptyAnswer,
            { color: isDark ? '#737373' : '#94a3b8' },
          ]}
        >
          No answer provided yet.
        </Text>
      );
    }

    return (
      <Text
        style={[
          styles.answerText,
          { color: isDark ? '#e5e5e5' : '#1e293b' },
        ]}
      >
        {String(val)}
      </Text>
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={closeWithAnimation}
    >
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        onLayout={handleContainerLayout}
      >
        <TouchableOpacity
          style={styles.backdrop}
          activeOpacity={1}
          onPress={handleBackdropPress}
        />

        <Animated.View
          style={[
            styles.sheet,
            activeTab === 'chat' && { height: '86%' },
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
              transform: [{ translateY }],
            },
          ]}
        >
          <View style={styles.handleWrap} {...panResponder.panHandlers}>
            <View
              style={[
                styles.handleBar,
                { backgroundColor: isDark ? '#404040' : '#cbd5e1' },
              ]}
            />
          </View>

          {/* Header */}
          <View
            style={[
              styles.header,
              { borderBottomColor: isDark ? '#262626' : '#e2e8f0' },
            ]}
          >
            <View style={styles.headerLeft}>
              <View style={styles.headerBadges}>
                <View
                  style={[
                    styles.ticketPill,
                    {
                      backgroundColor: isDark
                        ? 'rgba(99, 102, 241, 0.16)'
                        : '#eef2ff',
                      borderColor: isDark
                        ? 'rgba(99, 102, 241, 0.35)'
                        : '#c7d2fe',
                    },
                  ]}
                >
                  <Text style={styles.ticketPillText}>
                    {ticket.ticketNumber || 'SLIP'}
                  </Text>
                </View>

                <View
                  style={[
                    styles.statusPill,
                    {
                      backgroundColor: statusTheme.bg,
                      borderColor: statusTheme.border,
                    },
                  ]}
                >
                  <View
                    style={[styles.dot, { backgroundColor: statusTheme.dot }]}
                  />
                  <Text
                    style={[styles.statusText, { color: statusTheme.text }]}
                  >
                    {statusTheme.label}
                  </Text>
                </View>
              </View>

              <Text
                style={[
                  styles.title,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
                numberOfLines={2}
              >
                {ticket.title}
              </Text>
            </View>

            <TouchableOpacity
              style={[
                styles.closeBtn,
                { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
              ]}
              onPress={closeWithAnimation}
            >
              <Feather
                name="x"
                size={18}
                color={isDark ? '#d4d4d4' : '#475569'}
              />
            </TouchableOpacity>
          </View>

          {/* Overview / Live Chat Segment Tabs */}
          {showChatTab && (
            <View
              style={[
                styles.tabBar,
                { borderBottomColor: isDark ? '#262626' : '#e2e8f0' },
              ]}
            >
              <TouchableOpacity
                style={[
                  styles.tabBtn,
                  activeTab === 'overview' && {
                    backgroundColor: isDark
                      ? primaryAlpha(0.14)
                      : Brand.orangeBg,
                    borderColor: Brand.orange,
                  },
                ]}
                onPress={() => {
                  hapticFeedback.selection();
                  setActiveTab('overview');
                }}
              >
                <Feather
                  name="file-text"
                  size={13}
                  color={
                    activeTab === 'overview'
                      ? Brand.orange
                      : isDark
                        ? '#a3a3a3'
                        : '#64748b'
                  }
                />
                <Text
                  style={[
                    styles.tabText,
                    {
                      color:
                        activeTab === 'overview'
                          ? Brand.orange
                          : isDark
                            ? '#a3a3a3'
                            : '#64748b',
                    },
                  ]}
                >
                  Ticket Details
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.tabBtn,
                  activeTab === 'chat' && {
                    backgroundColor: isDark
                      ? 'rgba(99, 102, 241, 0.14)'
                      : '#eef2ff',
                    borderColor: '#6366f1',
                  },
                ]}
                onPress={() => {
                  hapticFeedback.selection();
                  setActiveTab('chat');
                }}
              >
                <Feather
                  name="message-square"
                  size={13}
                  color={
                    activeTab === 'chat'
                      ? '#6366f1'
                      : isDark
                        ? '#a3a3a3'
                        : '#64748b'
                  }
                />
                <Text
                  style={[
                    styles.tabText,
                    {
                      color:
                        activeTab === 'chat'
                          ? '#6366f1'
                          : isDark
                            ? '#a3a3a3'
                            : '#64748b',
                    },
                  ]}
                >
                  Live Chat ({localMessages.length})
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {activeTab === 'overview' ? (
            <ScrollView
              ref={scrollViewRef}
              onScroll={handleScroll}
              onScrollEndDrag={handleScrollEndDrag}
              scrollEventThrottle={16}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={[
                styles.scrollBody,
                { paddingBottom: bottomInset + androidPaddingBottom + 16 },
              ]}
            >
              {/* Meta Info Card */}
              <View
                style={[
                  styles.metaGridCard,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <View style={styles.metaRow}>
                  <View style={styles.metaCell}>
                    <Text
                      style={[
                        styles.metaLabel,
                        { color: isDark ? '#737373' : '#94a3b8' },
                      ]}
                    >
                      REQUESTER
                    </Text>
                    <Text
                      style={[
                        styles.metaValue,
                        { color: isDark ? '#f5f5f5' : '#0f172a' },
                      ]}
                    >
                      {formatUserName(ticket.requester)}
                    </Text>
                  </View>

                  <View style={styles.metaCell}>
                    <Text
                      style={[
                        styles.metaLabel,
                        { color: isDark ? '#737373' : '#94a3b8' },
                      ]}
                    >
                      RESOLVER
                    </Text>
                    <Text
                      style={[
                        styles.metaValue,
                        { color: isDark ? '#f5f5f5' : '#0f172a' },
                      ]}
                    >
                      {formatUserName(ticket.resolver)}
                    </Text>
                  </View>
                </View>

                <View style={styles.metaRow}>
                  <View style={styles.metaCell}>
                    <Text
                      style={[
                        styles.metaLabel,
                        { color: isDark ? '#737373' : '#94a3b8' },
                      ]}
                    >
                      CATEGORY
                    </Text>
                    <Text
                      style={[
                        styles.metaValue,
                        { color: isDark ? '#f5f5f5' : '#0f172a' },
                      ]}
                    >
                      {formatCategoryLabel(ticket.category)}
                    </Text>
                  </View>

                  <View style={styles.metaCell}>
                    <Text
                      style={[
                        styles.metaLabel,
                        { color: isDark ? '#737373' : '#94a3b8' },
                      ]}
                    >
                      PRIORITY
                    </Text>
                    <Text
                      style={[styles.metaValue, { color: priorityTheme.text }]}
                    >
                      {priorityTheme.label}
                    </Text>
                  </View>
                </View>

                <View
                  style={[
                    styles.metaRow,
                    styles.metaDivider,
                    { borderTopColor: isDark ? '#262626' : '#e2e8f0' },
                  ]}
                >
                  <View style={styles.metaCell}>
                    <Text
                      style={[
                        styles.metaLabel,
                        { color: isDark ? '#737373' : '#94a3b8' },
                      ]}
                    >
                      CREATED ON
                    </Text>
                    <Text
                      style={[
                        styles.metaValue,
                        { color: isDark ? '#d4d4d4' : '#334155' },
                      ]}
                    >
                      {formatDateTime(ticket.createdAt)}
                    </Text>
                  </View>

                  <View style={styles.metaCell}>
                    <Text
                      style={[
                        styles.metaLabel,
                        { color: isDark ? '#737373' : '#94a3b8' },
                      ]}
                    >
                      DUE DATE
                    </Text>
                    <Text
                      style={[
                        styles.metaValue,
                        {
                          color: ticket.dueDate
                            ? Brand.orange
                            : isDark
                              ? '#737373'
                              : '#94a3b8',
                        },
                      ]}
                    >
                      {ticket.dueDate ? formatDateTime(ticket.dueDate) : '-'}
                    </Text>
                  </View>
                </View>

                {!!ticket.acceptedAt && (
                  <View
                    style={[
                      styles.metaDivider,
                      { borderTopColor: isDark ? '#262626' : '#e2e8f0' },
                    ]}
                  >
                    <Text
                      style={[
                        styles.metaLabel,
                        { color: isDark ? '#737373' : '#94a3b8' },
                      ]}
                    >
                      ACCEPTED ON
                    </Text>
                    <Text
                      style={[
                        styles.metaValue,
                        { color: isDark ? '#60a5fa' : '#2563eb' },
                      ]}
                    >
                      {formatDateTime(ticket.acceptedAt)}
                    </Text>
                  </View>
                )}

                {(normalizedStatus === 'COMPLETED' ||
                  normalizedStatus === 'RESOLVED' ||
                  normalizedStatus === 'REJECTED') &&
                  !!resolutionTime && (
                    <View
                      style={[
                        styles.metaDivider,
                        { borderTopColor: isDark ? '#262626' : '#e2e8f0' },
                      ]}
                    >
                      <Text
                        style={[
                          styles.metaLabel,
                          { color: isDark ? '#737373' : '#94a3b8' },
                        ]}
                      >
                        {normalizedStatus === 'REJECTED'
                          ? 'REJECTED ON'
                          : 'COMPLETED ON'}
                      </Text>
                      <Text
                        style={[
                          styles.metaValue,
                          {
                            color:
                              normalizedStatus === 'REJECTED'
                                ? '#f43f5e'
                                : '#10b981',
                          },
                        ]}
                      >
                        {formatDateTime(resolutionTime)}
                      </Text>
                    </View>
                  )}
              </View>

              {/* Description + Attachment */}
              <View
                style={[
                  styles.sectionBox,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.sectionLabel,
                    { color: isDark ? '#737373' : '#94a3b8' },
                  ]}
                >
                  DESCRIPTION
                </Text>
                <Text
                  style={[
                    styles.descText,
                    { color: isDark ? '#e5e5e5' : '#334155' },
                  ]}
                >
                  {ticket.description || 'No description provided.'}
                </Text>

                {!!ticket.attachmentUrl && (
                  <TouchableOpacity
                    style={[
                      styles.attachmentBtn,
                      {
                        marginTop: 10,
                        backgroundColor: isDark
                          ? 'rgba(99, 102, 241, 0.14)'
                          : '#eef2ff',
                        borderColor: isDark
                          ? 'rgba(99, 102, 241, 0.35)'
                          : '#c7d2fe',
                      },
                    ]}
                    onPress={() => handleOpenAttachment(ticket.attachmentUrl)}
                    disabled={downloadingPath === ticket.attachmentUrl}
                  >
                    {downloadingPath === ticket.attachmentUrl ? (
                      <ActivityIndicator size="small" color="#6366f1" />
                    ) : (
                      <Feather name="paperclip" size={13} color="#6366f1" />
                    )}
                    <Text style={[styles.attachmentBtnText, { color: '#6366f1' }]}>
                      {downloadingPath === ticket.attachmentUrl
                        ? 'Opening Document...'
                        : 'View Attached Document'}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>

              {/* Dynamic Form Fields: Interactive Proof Entry if Resolver & IN_PROGRESS, otherwise Read-Only */}
              {Array.isArray(ticket.dynamicFields) &&
                ticket.dynamicFields.length > 0 && (
                  <View style={styles.dynamicSection}>
                    <Text
                      style={[
                        styles.sectionHeading,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                    >
                      {canFillDynamicProofs
                        ? 'Provide Required Proof & Responses'
                        : 'Requested Proofs & Form Responses'}
                    </Text>

                    {ticket.dynamicFields.map((field) => (
                      <View
                        key={field.id}
                        style={[
                          styles.dynamicFieldCard,
                          {
                            backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                            borderColor: isDark ? '#262626' : '#e2e8f0',
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.dynamicLabel,
                            { color: isDark ? '#d4d4d4' : '#334155' },
                          ]}
                        >
                          {field.label || 'Field'}{' '}
                          {field.required ? (
                            <Text style={{ color: '#f43f5e' }}>*</Text>
                          ) : null}
                        </Text>
                        {canFillDynamicProofs
                          ? renderDynamicInputField(field)
                          : renderDynamicAnswerValue(field)}
                      </View>
                    ))}
                  </View>
                )}

              {/* Rejection Reason Alert */}
              {!!rejectionText && (
                <View
                  style={[
                    styles.rejectAlert,
                    {
                      backgroundColor: isDark
                        ? 'rgba(244, 63, 94, 0.12)'
                        : '#fff1f2',
                      borderColor: isDark
                        ? 'rgba(244, 63, 94, 0.35)'
                        : '#fecdd3',
                    },
                  ]}
                >
                  <View style={styles.rejectHeader}>
                    <Feather name="x-circle" size={14} color="#f43f5e" />
                    <Text style={styles.rejectTitle}>REJECTION REASON</Text>
                  </View>
                  <Text
                    style={[
                      styles.rejectBody,
                      { color: isDark ? '#fda4af' : '#9f1239' },
                    ]}
                  >
                    {rejectionText}
                  </Text>
                </View>
              )}

              {/* Resolution Feedback & Badge */}
              {!!ticket.rating && (
                <View
                  style={[
                    styles.feedbackCard,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                >
                  <View style={styles.feedbackTop}>
                    <Text style={styles.feedbackLabel}>USER FEEDBACK</Text>
                    {!!ticket.feedbackBadge &&
                      ticket.feedbackBadge !== 'NONE' && (
                        <View
                          style={[
                            styles.badgePill,
                            {
                              backgroundColor: isDark
                                ? 'rgba(99, 102, 241, 0.14)'
                                : '#eef2ff',
                              borderColor: isDark
                                ? 'rgba(99, 102, 241, 0.35)'
                                : '#c7d2fe',
                            },
                          ]}
                        >
                          <Text style={styles.badgeText}>
                            {FEEDBACK_BADGES[ticket.feedbackBadge]?.icon || '🌟'}{' '}
                            {FEEDBACK_BADGES[ticket.feedbackBadge]?.label ||
                              ticket.feedbackBadge.replace(/_/g, ' ')}
                          </Text>
                        </View>
                      )}
                  </View>

                  <View style={styles.starsRow}>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Feather
                        key={star}
                        name="star"
                        size={16}
                        color={
                          star <= (ticket.rating || 0)
                            ? '#f59e0b'
                            : isDark
                              ? '#404040'
                              : '#cbd5e1'
                        }
                      />
                    ))}
                    <Text
                      style={[
                        styles.ratingScore,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                    >
                      ({ticket.rating}/5)
                    </Text>
                  </View>

                  {!!ticket.feedbackComment && (
                    <Text
                      style={[
                        styles.feedbackQuote,
                        { color: isDark ? '#a3a3a3' : '#475569' },
                      ]}
                    >
                      "{ticket.feedbackComment}"
                    </Text>
                  )}
                </View>
              )}

              {/* Resolver Actions: PENDING -> Accept / Reject */}
              {isAssignedResolver && normalizedStatus === 'PENDING' && (
                <View style={styles.resolverActionsBox}>
                  {showRejectBox ? (
                    <View
                      style={[
                        styles.rejectInputCard,
                        {
                          backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                          borderColor: isDark ? '#262626' : '#e2e8f0',
                        },
                      ]}
                      onLayout={(e) =>
                        registerFieldY('rejectReason', e.nativeEvent.layout.y)
                      }
                    >
                      <Text
                        style={[
                          styles.sectionLabel,
                          { color: isDark ? '#a3a3a3' : '#64748b' },
                        ]}
                      >
                        REJECTION REASON
                      </Text>
                      <TextInput
                        style={[
                          styles.rejectInput,
                          {
                            backgroundColor: isDark ? '#141414' : '#ffffff',
                            borderColor: isDark ? '#333333' : '#cbd5e1',
                            color: isDark ? '#ffffff' : '#0f172a',
                          },
                        ]}
                        placeholder="Explain why you cannot take this slip..."
                        placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                        value={rejectReason}
                        onChangeText={setRejectReason}
                        onFocus={() => handleFieldFocus('rejectReason')}
                        multiline
                      />
                      <View style={styles.actionRow}>
                        <TouchableOpacity
                          style={[
                            styles.secondaryActionBtn,
                            {
                              borderColor: isDark ? '#333333' : '#cbd5e1',
                            },
                          ]}
                          onPress={() => setShowRejectBox(false)}
                          disabled={actionLoading}
                        >
                          <Text
                            style={[
                              styles.secondaryActionText,
                              { color: isDark ? '#d4d4d4' : '#475569' },
                            ]}
                          >
                            Cancel
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[
                            styles.primaryActionBtn,
                            { backgroundColor: '#ef4444' },
                          ]}
                          onPress={handleReject}
                          disabled={actionLoading}
                        >
                          {actionLoading ? (
                            <ActivityIndicator size="small" color="#ffffff" />
                          ) : (
                            <Text style={styles.primaryActionText}>
                              Confirm Reject
                            </Text>
                          )}
                        </TouchableOpacity>
                      </View>
                    </View>
                  ) : (
                    <View style={styles.actionRow}>
                      <TouchableOpacity
                        style={[
                          styles.secondaryActionBtn,
                          { borderColor: '#f43f5e' },
                        ]}
                        onPress={() => setShowRejectBox(true)}
                        disabled={actionLoading}
                      >
                        <Feather name="x" size={14} color="#f43f5e" />
                        <Text
                          style={[
                            styles.secondaryActionText,
                            { color: '#f43f5e' },
                          ]}
                        >
                          Reject Slip
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[
                          styles.primaryActionBtn,
                          { backgroundColor: '#10b981' },
                        ]}
                        onPress={handleAccept}
                        disabled={actionLoading}
                      >
                        {actionLoading ? (
                          <ActivityIndicator size="small" color="#ffffff" />
                        ) : (
                          <>
                            <Feather name="check" size={14} color="#ffffff" />
                            <Text style={styles.primaryActionText}>
                              Accept Slip
                            </Text>
                          </>
                        )}
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              )}

              {/* Resolver Action: IN_PROGRESS -> Mark as Done */}
              {canFillDynamicProofs && (
                <View style={styles.resolverActionsBox}>
                  <TouchableOpacity
                    style={[
                      styles.primaryActionBtn,
                      { backgroundColor: '#10b981' },
                    ]}
                    onPress={handleMarkDone}
                    disabled={actionLoading}
                  >
                    {actionLoading ? (
                      <ActivityIndicator size="small" color="#ffffff" />
                    ) : (
                      <>
                        <Feather name="check-circle" size={15} color="#ffffff" />
                        <Text style={styles.primaryActionText}>
                          Mark as Done
                        </Text>
                      </>
                    )}
                  </TouchableOpacity>
                </View>
              )}

              {/* Requester Action: COMPLETED_PENDING_VERIFICATION -> Verify & Rate */}
              {isRequester &&
                normalizedStatus === 'COMPLETED_PENDING_VERIFICATION' && (
                  <View style={styles.resolverActionsBox}>
                    {showFeedbackForm ? (
                      <View
                        style={[
                          styles.rejectInputCard,
                          {
                            backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                            borderColor: Brand.orange,
                          },
                        ]}
                        onLayout={(e) =>
                          registerFieldY(
                            'feedbackComment',
                            e.nativeEvent.layout.y
                          )
                        }
                      >
                        <Text style={styles.feedbackLabel}>
                          VERIFY RESOLUTION & RATE
                        </Text>
                        <View style={styles.ratingSelectRow}>
                          {[1, 2, 3, 4, 5].map((star) => (
                            <TouchableOpacity
                              key={star}
                              onPress={() => {
                                hapticFeedback.selection();
                                setRating(star);
                              }}
                              style={{ padding: 4 }}
                            >
                              <Feather
                                name="star"
                                size={24}
                                color={
                                  star <= rating
                                    ? '#f59e0b'
                                    : isDark
                                      ? '#404040'
                                      : '#cbd5e1'
                                }
                              />
                            </TouchableOpacity>
                          ))}
                        </View>

                        <View style={styles.checklistWrap}>
                          {BADGE_CHOICES.map((b) => {
                            const active = feedbackBadge === b.id;
                            return (
                              <TouchableOpacity
                                key={b.id}
                                style={[
                                  styles.choiceChip,
                                  {
                                    backgroundColor: active
                                      ? Brand.orange
                                      : isDark
                                        ? '#141414'
                                        : '#ffffff',
                                    borderColor: active
                                      ? Brand.orange
                                      : isDark
                                        ? '#333333'
                                        : '#cbd5e1',
                                  },
                                ]}
                                onPress={() => {
                                  hapticFeedback.selection();
                                  setFeedbackBadge(b.id);
                                }}
                              >
                                <Text
                                  style={[
                                    styles.choiceChipText,
                                    {
                                      color: active
                                        ? '#ffffff'
                                        : isDark
                                          ? '#d4d4d4'
                                          : '#334155',
                                    },
                                  ]}
                                >
                                  {b.icon} {b.label}
                                </Text>
                              </TouchableOpacity>
                            );
                          })}
                        </View>

                        <TextInput
                          style={[
                            styles.rejectInput,
                            {
                              backgroundColor: isDark ? '#141414' : '#ffffff',
                              borderColor: isDark ? '#333333' : '#cbd5e1',
                              color: isDark ? '#ffffff' : '#0f172a',
                            },
                          ]}
                          placeholder="Optional review comment..."
                          placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                          value={feedbackComment}
                          onChangeText={setFeedbackComment}
                          onFocus={() => handleFieldFocus('feedbackComment')}
                          multiline
                        />

                        <View style={styles.actionRow}>
                          <TouchableOpacity
                            style={[
                              styles.secondaryActionBtn,
                              { borderColor: isDark ? '#333333' : '#cbd5e1' },
                            ]}
                            onPress={() => setShowFeedbackForm(false)}
                            disabled={actionLoading}
                          >
                            <Text
                              style={[
                                styles.secondaryActionText,
                                { color: isDark ? '#d4d4d4' : '#475569' },
                              ]}
                            >
                              Cancel
                            </Text>
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={[
                              styles.primaryActionBtn,
                              { backgroundColor: Brand.orange },
                            ]}
                            onPress={handleSubmitFeedback}
                            disabled={actionLoading}
                          >
                            {actionLoading ? (
                              <ActivityIndicator size="small" color="#ffffff" />
                            ) : (
                              <Text style={styles.primaryActionText}>
                                Verify & Close
                              </Text>
                            )}
                          </TouchableOpacity>
                        </View>
                      </View>
                    ) : (
                      <TouchableOpacity
                        style={[
                          styles.primaryActionBtn,
                          { backgroundColor: Brand.orange },
                        ]}
                        onPress={() => {
                          hapticFeedback.selection();
                          setShowFeedbackForm(true);
                        }}
                      >
                        <Feather name="star" size={15} color="#ffffff" />
                        <Text style={styles.primaryActionText}>
                          Verify & Rate Resolution
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                )}
            </ScrollView>
          ) : (
            <View style={styles.chatContainer}>
              <View style={styles.chatTopBar}>
                <Text
                  style={[
                    styles.chatStatusNote,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                >
                  {isChatOpen
                    ? 'Discussion active while slip is In Progress'
                    : 'Discussion thread is read-only'}
                </Text>
                <TouchableOpacity
                  style={[
                    styles.syncBtn,
                    { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
                  ]}
                  onPress={() => {
                    hapticFeedback.selection();
                    onRefresh();
                  }}
                >
                  <Feather
                    name="refresh-cw"
                    size={12}
                    color={isDark ? '#d4d4d4' : '#475569'}
                  />
                  <Text
                    style={[
                      styles.syncText,
                      { color: isDark ? '#d4d4d4' : '#475569' },
                    ]}
                  >
                    Sync
                  </Text>
                </TouchableOpacity>
              </View>

              <ScrollView
                ref={chatScrollRef}
                style={styles.chatMessagesScroll}
                contentContainerStyle={styles.chatMessagesContent}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
              >
                {localMessages.length === 0 ? (
                  <View style={styles.emptyChat}>
                    <Feather
                      name="message-circle"
                      size={26}
                      color={isDark ? '#525252' : '#cbd5e1'}
                    />
                    <Text
                      style={[
                        styles.emptyChatText,
                        { color: isDark ? '#737373' : '#94a3b8' },
                      ]}
                    >
                      No discussion messages yet.
                    </Text>
                  </View>
                ) : (
                  localMessages.map((msg) => {
                    const isMine =
                      !!currentUserId &&
                      String(msg.senderId) === String(currentUserId);
                    const senderName = resolveSenderName(msg);
                    return (
                      <View
                        key={msg.id}
                        style={[
                          styles.bubbleWrap,
                          isMine ? styles.bubbleMine : styles.bubbleTheirs,
                        ]}
                      >
                        <View
                          style={[
                            styles.bubble,
                            isMine
                              ? { backgroundColor: Brand.orange }
                              : {
                                backgroundColor: isDark
                                  ? '#262626'
                                  : '#f1f5f9',
                              },
                          ]}
                        >
                          {!isMine && (
                            <Text
                              style={[
                                styles.bubbleSender,
                                { color: isDark ? '#a3a3a3' : '#64748b' },
                              ]}
                            >
                              {senderName}
                            </Text>
                          )}
                          <Text
                            style={[
                              styles.bubbleText,
                              {
                                color: isMine
                                  ? '#ffffff'
                                  : isDark
                                    ? '#f5f5f5'
                                    : '#0f172a',
                              },
                            ]}
                          >
                            {msg.content || msg.text || ''}
                          </Text>
                          <Text
                            style={[
                              styles.bubbleTime,
                              {
                                color: isMine
                                  ? 'rgba(255,255,255,0.78)'
                                  : isDark
                                    ? '#737373'
                                    : '#94a3b8',
                              },
                            ]}
                          >
                            {new Date(msg.createdAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </Text>
                        </View>
                      </View>
                    );
                  })
                )}
              </ScrollView>

              {isChatOpen ? (
                <View
                  style={[
                    styles.chatComposer,
                    {
                      borderTopColor: isDark ? '#262626' : '#e2e8f0',
                      paddingBottom: Math.max(androidPaddingBottom, bottomInset),
                    },
                  ]}
                >
                  <TextInput
                    style={[
                      styles.chatInput,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                        borderColor: isDark ? '#2e2e2e' : '#cbd5e1',
                        color: isDark ? '#ffffff' : '#0f172a',
                      },
                    ]}
                    placeholder="Write a message on this slip..."
                    placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                    value={messageText}
                    onChangeText={setMessageText}
                    onFocus={() => {
                      setTimeout(() => {
                        chatScrollRef.current?.scrollToEnd({ animated: true });
                      }, 150);
                    }}
                    multiline
                  />
                  <TouchableOpacity
                    style={[
                      styles.sendBtn,
                      {
                        backgroundColor: messageText.trim()
                          ? Brand.orange
                          : isDark
                            ? '#262626'
                            : '#e2e8f0',
                      },
                    ]}
                    onPress={handleSendChat}
                    disabled={!messageText.trim() || sending}
                  >
                    {sending ? (
                      <ActivityIndicator size="small" color="#ffffff" />
                    ) : (
                      <Feather
                        name="send"
                        size={16}
                        color={
                          messageText.trim()
                            ? '#ffffff'
                            : isDark
                              ? '#737373'
                              : '#94a3b8'
                        }
                      />
                    )}
                  </TouchableOpacity>
                </View>
              ) : (
                <View
                  style={[
                    styles.chatLockedBanner,
                    {
                      borderTopColor: isDark ? '#262626' : '#e2e8f0',
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      paddingBottom: bottomInset + 6,
                    },
                  ]}
                >
                  <Feather
                    name="lock"
                    size={13}
                    color={isDark ? '#737373' : '#64748b'}
                  />
                  <Text
                    style={[
                      styles.chatLockedText,
                      { color: isDark ? '#a3a3a3' : '#64748b' },
                    ]}
                  >
                    Messaging is only enabled while status is In Progress.
                  </Text>
                </View>
              )}
            </View>
          )}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  sheet: {
    maxHeight: '90%',
    flexShrink: 1,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderBottomWidth: 0,
    overflow: 'hidden',
  },
  handleWrap: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 6,
  },
  handleBar: {
    width: 42,
    height: 4,
    borderRadius: 2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flex: 1,
    gap: 6,
  },
  headerBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  ticketPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 7,
    borderWidth: 1,
  },
  ticketPillText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#6366f1',
    letterSpacing: 0.4,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    lineHeight: 22,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBar: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  tabText: {
    fontSize: 12,
    fontWeight: '700',
  },
  scrollBody: {
    padding: 18,
    gap: 14,
  },
  metaGridCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 12,
  },
  metaRow: {
    flexDirection: 'row',
    gap: 12,
  },
  metaDivider: {
    borderTopWidth: 1,
    paddingTop: 10,
  },
  metaCell: {
    flex: 1,
    gap: 3,
  },
  metaLabel: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  metaValue: {
    fontSize: 13,
    fontWeight: '700',
  },
  sectionBox: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 6,
  },
  sectionLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  descText: {
    fontSize: 13,
    fontWeight: '500',
    lineHeight: 19,
  },
  attachmentBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  attachmentBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  pickedProofCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  dynamicSection: {
    gap: 10,
  },
  sectionHeading: {
    fontSize: 14,
    fontWeight: '800',
  },
  dynamicFieldCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    gap: 8,
  },
  dynamicLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  proofInput: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 11,
    paddingVertical: 9,
    fontSize: 12.5,
    fontWeight: '600',
  },
  dateTriggerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  choiceChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9,
    borderWidth: 1,
  },
  choiceChipText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  qaList: {
    gap: 6,
  },
  answerBox: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 10,
    gap: 3,
  },
  qaIndex: {
    fontSize: 10,
    fontWeight: '800',
  },
  answerText: {
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 17,
  },
  emptyAnswer: {
    fontSize: 12,
    fontStyle: 'italic',
  },
  checklistWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  checkChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  checkChipText: {
    fontSize: 11,
    fontWeight: '700',
  },
  rejectAlert: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 6,
  },
  rejectHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  rejectTitle: {
    fontSize: 10,
    fontWeight: '800',
    color: '#f43f5e',
    letterSpacing: 0.6,
  },
  rejectBody: {
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 18,
  },
  feedbackCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 8,
  },
  feedbackTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  feedbackLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#6366f1',
    letterSpacing: 0.6,
  },
  badgePill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#6366f1',
  },
  starsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ratingSelectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ratingScore: {
    fontSize: 12,
    fontWeight: '800',
    marginLeft: 6,
  },
  feedbackQuote: {
    fontSize: 12,
    fontStyle: 'italic',
    lineHeight: 18,
  },
  resolverActionsBox: {
    marginTop: 4,
  },
  rejectInputCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    gap: 10,
  },
  rejectInput: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 72,
    textAlignVertical: 'top',
    fontSize: 13,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  secondaryActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
  },
  secondaryActionText: {
    fontSize: 13,
    fontWeight: '700',
  },
  primaryActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 44,
    borderRadius: 12,
  },
  primaryActionText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#ffffff',
  },
  chatContainer: {
    flex: 1,
    minHeight: 340,
  },
  chatTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 8,
  },
  chatStatusNote: {
    fontSize: 11,
    fontWeight: '600',
  },
  syncBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  syncText: {
    fontSize: 11,
    fontWeight: '700',
  },
  chatMessagesScroll: {
    flex: 1,
  },
  chatMessagesContent: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
  },
  emptyChat: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
    gap: 8,
  },
  emptyChatText: {
    fontSize: 12,
    fontWeight: '600',
  },
  bubbleWrap: {
    flexDirection: 'row',
  },
  bubbleMine: {
    justifyContent: 'flex-end',
  },
  bubbleTheirs: {
    justifyContent: 'flex-start',
  },
  bubble: {
    maxWidth: '80%',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 3,
  },
  bubbleSender: {
    fontSize: 10,
    fontWeight: '800',
  },
  bubbleText: {
    fontSize: 13,
    fontWeight: '500',
    lineHeight: 18,
  },
  bubbleTime: {
    fontSize: 9,
    fontWeight: '600',
    alignSelf: 'flex-end',
  },
  chatComposer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  chatInput: {
    flex: 1,
    minHeight: 42,
    maxHeight: 96,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chatLockedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderTopWidth: 1,
  },
  chatLockedText: {
    fontSize: 12,
    fontWeight: '600',
  },
});
