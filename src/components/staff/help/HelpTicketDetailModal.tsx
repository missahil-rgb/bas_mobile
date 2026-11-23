// Breadcrumb: bas_mobile/src/components/staff/help/HelpTicketDetailModal.tsx

import React, { useState, useEffect, useRef } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Linking,
  Platform,
  Alert,
  KeyboardAvoidingView,
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { HelpTicket, HelpChatMessage, helpService } from './helpService';
import { buildFileUrl } from '../../../utils/fileHelper';
import { downloadFileToDevice } from '../../../utils/fileDownloadHelper';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';

export interface HelpTicketDetailModalProps {
  visible: boolean;
  onClose: () => void;
  ticket: HelpTicket | null;
  apiUrl: string;
  token: string;
  currentUserId?: string;
  viewMode: 'asked' | 'todo';
  onActionComplete: () => void;
}

export const HelpTicketDetailModal: React.FC<HelpTicketDetailModalProps> = ({
  visible,
  onClose,
  ticket,
  apiUrl,
  token,
  currentUserId,
  viewMode,
  onActionComplete,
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

  // Local Chat Message State
  const scrollViewRef = useRef<any>(null);
  const [messages, setMessages] = useState<HelpChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);

  // Resolver / Requester Action Loading States
  const [actionLoading, setActionLoading] = useState(false);

  // Rejection Reason Dialog State
  const [showRejectInput, setShowRejectInput] = useState(false);
  const [rejectReason, setRejectReason] = useState('');

  // Requester Verification / Feedback Form State
  const [showFeedbackForm, setShowFeedbackForm] = useState(false);
  const [rating, setRating] = useState(5);
  const [feedbackComment, setFeedbackComment] = useState('');
  const [feedbackBadge, setFeedbackBadge] = useState('HELPFUL');

  useEffect(() => {
    if (ticket) {
      setMessages(ticket.chatMessages || []);
      setShowRejectInput(false);
      setRejectReason('');
      setShowFeedbackForm(false);
      setRating(5);
      setFeedbackComment('');
    }
  }, [ticket]);

  if (!ticket) return null;

  const statusTheme = helpService.getStatusTheme(ticket.status);
  const priorityTheme = helpService.getPriorityTheme(ticket.priority);
  const categoryLabel = helpService.getCategoryLabel(ticket.category);
  const categoryIcon = helpService.getCategoryIcon(ticket.category);

  const requesterName = ticket.requester?.employee
    ? `${ticket.requester.employee.firstName || ''} ${ticket.requester.employee.lastName || ''
      }`.trim() || ticket.requester.username || 'Requester'
    : ticket.requester?.username || 'Requester';

  const resolverName = ticket.resolver?.employee
    ? `${ticket.resolver.employee.firstName || ''} ${ticket.resolver.employee.lastName || ''
      }`.trim() || ticket.resolver.username || 'Resolver'
    : ticket.resolver?.username || 'Resolver';

  const isResolver =
    viewMode === 'todo' ||
    Boolean(
      currentUserId &&
      ticket.resolverId &&
      (ticket.resolverId === currentUserId || ticket.resolver?.id === currentUserId)
    );

  const isRequester =
    viewMode === 'asked' ||
    Boolean(
      currentUserId &&
      ticket.requesterId &&
      (ticket.requesterId === currentUserId || ticket.requester?.id === currentUserId)
    );

  // Send message handler
  const handleSendMessage = async () => {
    const textToSend = chatInput.trim();
    if (!textToSend || sendingMsg) return;

    setSendingMsg(true);
    try {
      const res = await helpService.sendMessage(
        apiUrl,
        token,
        ticket.id,
        textToSend
      );

      const newMsg: HelpChatMessage = {
        id: res?.id || String(Date.now()),
        text: res?.text || res?.content || textToSend,
        senderId: currentUserId || res?.senderId || '',
        createdAt: res?.createdAt || new Date().toISOString(),
        sender: res?.sender || { username: 'You' },
      };

      setMessages((prev) => [...prev, newMsg]);
      setChatInput('');
      onActionComplete();

      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 100);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to send message');
    } finally {
      setSendingMsg(false);
    }
  };

  // Resolver: Accept Ticket
  const handleAcceptTicket = async () => {
    setActionLoading(true);
    try {
      await helpService.acceptTicket(apiUrl, token, ticket.id);
      Alert.alert('Success', 'Ticket accepted! Status changed to In Progress.');
      onActionComplete();
      onClose();
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to accept ticket');
    } finally {
      setActionLoading(false);
    }
  };

  // Resolver: Reject Ticket
  const handleRejectTicket = async () => {
    if (!rejectReason.trim()) {
      Alert.alert('Required', 'Please provide a reason for rejecting this ticket.');
      return;
    }
    setActionLoading(true);
    try {
      await helpService.rejectTicket(
        apiUrl,
        token,
        ticket.id,
        rejectReason.trim()
      );
      Alert.alert('Ticket Rejected', 'Ticket status updated to Rejected.');
      setShowRejectInput(false);
      onActionComplete();
      onClose();
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to reject ticket');
    } finally {
      setActionLoading(false);
    }
  };

  // Resolver: Mark Done
  const handleMarkDone = async () => {
    setActionLoading(true);
    try {
      await helpService.markDone(apiUrl, token, ticket.id);
      Alert.alert(
        'Marked as Completed',
        'Ticket has been submitted for requester verification.'
      );
      onActionComplete();
      onClose();
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to complete ticket');
    } finally {
      setActionLoading(false);
    }
  };

  // Requester: Submit Rating & Close
  const handleSubmitFeedback = async () => {
    setActionLoading(true);
    try {
      await helpService.submitFeedback(apiUrl, token, ticket.id, {
        rating,
        badge: feedbackBadge,
        comment: feedbackComment.trim() || undefined,
      });
      Alert.alert('Thank You', 'Feedback submitted! Ticket closed.');
      setShowFeedbackForm(false);
      onActionComplete();
      onClose();
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to submit feedback');
    } finally {
      setActionLoading(false);
    }
  };

  // Download file attachment
  const handleOpenFile = () => {
    if (!ticket.attachmentUrl) return;
    downloadFileToDevice({
      urlOrPath: ticket.attachmentUrl,
      apiUrl,
      token,
    });
  };

  const isPending = (ticket.status || '').toUpperCase() === 'PENDING';
  const isInProgress =
    (ticket.status || '').toUpperCase() === 'IN_PROGRESS' ||
    (ticket.status || '').toUpperCase() === 'ACCEPTED';
  const isVerification =
    (ticket.status || '').toUpperCase() === 'COMPLETED_PENDING_VERIFICATION';
  const isCompleted = (ticket.status || '').toUpperCase() === 'COMPLETED';
  const isRejected = (ticket.status || '').toUpperCase() === 'REJECTED';

  return (
    <Modal
      visible={visible}
      animationType="none"
      transparent
      statusBarTranslucent
      onRequestClose={closeWithAnimation}
    >
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <TouchableOpacity
          style={styles.backdropOverlay}
          activeOpacity={1}
          onPress={handleBackdropPress}
        />

        <Animated.View
          style={[
            styles.sheetContainer,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
              transform: [{ translateY }],
            },
          ]}
          {...panResponder.panHandlers}
        >
          {/* Sheet Handle */}
          <View style={styles.sheetHandleWrapper}>
            <View
              style={[
                styles.sheetHandle,
                { backgroundColor: isDark ? '#333333' : '#cbd5e1' },
              ]}
            />
          </View>

          {/* Header Bar */}
          <View
            style={[
              styles.headerBar,
              {
                borderBottomColor: isDark
                  ? 'rgba(255, 255, 255, 0.08)'
                  : 'rgba(0, 0, 0, 0.06)',
              },
            ]}
          >
            <View style={styles.headerLeft}>
              <View style={styles.ticketIdBadge}>
                <Feather name="tag" size={12} color={Brand.orange} />
                <Text style={styles.ticketIdText}>
                  {ticket.ticketNumber || `#${ticket.id.slice(0, 6)}`}
                </Text>
              </View>

              <View
                style={[
                  styles.badge,
                  {
                    backgroundColor: priorityTheme.bg,
                    borderColor: priorityTheme.border,
                  },
                ]}
              >
                <Text
                  style={[styles.badgeText, { color: priorityTheme.color }]}
                >
                  {priorityTheme.label}
                </Text>
              </View>

              <View
                style={[
                  styles.badge,
                  {
                    backgroundColor: statusTheme.bg,
                    borderColor: statusTheme.border,
                  },
                ]}
              >
                <Feather
                  name={statusTheme.icon as any}
                  size={10}
                  color={statusTheme.color}
                  style={{ marginRight: 3 }}
                />
                <Text style={[styles.badgeText, { color: statusTheme.color }]}>
                  {statusTheme.label}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={closeWithAnimation}
              style={[
                styles.closeBtn,
                { backgroundColor: isDark ? '#222222' : '#f1f5f9' },
              ]}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Feather
                name="x"
                size={16}
                color={isDark ? '#d4d4d4' : '#475569'}
              />
            </TouchableOpacity>
          </View>

          {/* Scrollable Content */}
          <ScrollView
            ref={scrollViewRef}
            style={styles.scrollWrapper}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="interactive"
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
          >
            {/* Title */}
            <Text
              style={[
                styles.detailTitle,
                { color: isDark ? '#ffffff' : '#0f172a' },
              ]}
            >
              {ticket.title}
            </Text>

            {/* Requester & Resolver Information Strip */}
            <View
              style={[
                styles.peopleRow,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              {/* Requester */}
              <View style={styles.personItem}>
                <View
                  style={[
                    styles.personIconBg,
                    {
                      backgroundColor: isDark
                        ? 'rgba(59, 130, 246, 0.15)'
                        : '#eff6ff',
                    },
                  ]}
                >
                  <Feather name="user" size={14} color="#3b82f6" />
                </View>
                <View style={styles.personTextWrapper}>
                  <Text
                    style={[
                      styles.personRoleLabel,
                      { color: isDark ? '#737373' : '#94a3b8' },
                    ]}
                  >
                    Requester
                  </Text>
                  <Text
                    style={[
                      styles.personName,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                    numberOfLines={1}
                  >
                    {requesterName}
                  </Text>
                </View>
              </View>

              <View
                style={[
                  styles.peopleDivider,
                  { backgroundColor: isDark ? '#333333' : '#e2e8f0' },
                ]}
              />

              {/* Resolver */}
              <View style={styles.personItem}>
                <View
                  style={[
                    styles.personIconBg,
                    {
                      backgroundColor: isDark
                        ? 'rgba(249, 115, 22, 0.15)'
                        : '#fff7ed',
                    },
                  ]}
                >
                  <Feather name="user-check" size={14} color={Brand.orange} />
                </View>
                <View style={styles.personTextWrapper}>
                  <Text
                    style={[
                      styles.personRoleLabel,
                      { color: isDark ? '#737373' : '#94a3b8' },
                    ]}
                  >
                    Assigned Resolver
                  </Text>
                  <Text
                    style={[
                      styles.personName,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                    numberOfLines={1}
                  >
                    {resolverName}
                  </Text>
                </View>
              </View>
            </View>

            {/* Category & Timestamps Row */}
            <View style={styles.metaRow}>
              <View
                style={[
                  styles.categoryPill,
                  {
                    backgroundColor: isDark
                      ? 'rgba(255, 255, 255, 0.05)'
                      : '#f1f5f9',
                    borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                  },
                ]}
              >
                <Feather
                  name={categoryIcon as any}
                  size={12}
                  color={Brand.orange}
                  style={{ marginRight: 5 }}
                />
                <Text
                  style={[
                    styles.categoryPillText,
                    { color: isDark ? '#e5e5e5' : '#334155' },
                  ]}
                >
                  {categoryLabel}
                </Text>
              </View>

              <View style={styles.dateMeta}>
                <Feather
                  name="clock"
                  size={12}
                  color={isDark ? '#737373' : '#94a3b8'}
                  style={{ marginRight: 4 }}
                />
                <Text
                  style={[
                    styles.dateMetaText,
                    { color: isDark ? '#737373' : '#94a3b8' },
                  ]}
                >
                  {helpService.formatDate(ticket.createdAt)}
                </Text>
              </View>
            </View>

            {/* Description Card */}
            <View
              style={[
                styles.descCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <Text
                style={[
                  styles.sectionHeaderTitle,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                ISSUE DESCRIPTION
              </Text>
              <Text
                style={[
                  styles.descBody,
                  { color: isDark ? '#f5f5f5' : '#1e293b' },
                ]}
              >
                {ticket.description || 'No description provided.'}
              </Text>
            </View>

            {/* Rejection Alert if rejected */}
            {isRejected && ticket.rejectionReason && (
              <View style={styles.rejectionAlert}>
                <Feather
                  name="alert-octagon"
                  size={16}
                  color="#ef4444"
                  style={{ marginTop: 2 }}
                />
                <View style={{ flex: 1, marginLeft: 8 }}>
                  <Text style={styles.rejectionTitle}>Rejection Reason</Text>
                  <Text style={styles.rejectionText}>
                    {ticket.rejectionReason}
                  </Text>
                </View>
              </View>
            )}

            {/* File Attachment Pill */}
            {ticket.attachmentUrl && (
              <TouchableOpacity
                style={[
                  styles.attachmentCard,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
                onPress={handleOpenFile}
                activeOpacity={0.7}
              >
                <View style={styles.attachmentLeft}>
                  <View style={styles.attachmentIconBox}>
                    <Feather name="paperclip" size={15} color={Brand.orange} />
                  </View>
                  <View style={{ flex: 1, marginLeft: 10 }}>
                    <Text
                      style={[
                        styles.attachmentTitle,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                      numberOfLines={1}
                    >
                      Attachment
                    </Text>
                    <Text
                      style={[
                        styles.attachmentSub,
                        { color: isDark ? '#a3a3a3' : '#64748b' },
                      ]}
                    >
                      Tap to download document
                    </Text>
                  </View>
                </View>
                <Feather
                  name="download"
                  size={15}
                  color={Brand.orange}
                />
              </TouchableOpacity>
            )}

            {/* Completed Feedback Summary if rated */}
            {ticket.rating ? (
              <View
                style={[
                  styles.feedbackSummaryCard,
                  {
                    backgroundColor: isDark
                      ? 'rgba(245, 158, 11, 0.08)'
                      : '#fffbeb',
                    borderColor: isDark
                      ? 'rgba(245, 158, 11, 0.25)'
                      : '#fde68a',
                  },
                ]}
              >
                <View style={styles.feedbackSummaryTop}>
                  <View style={styles.ratingStarsRow}>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Feather
                        key={star}
                        name="star"
                        size={14}
                        color={star <= ticket.rating! ? '#f59e0b' : '#d1d5db'}
                        style={{ marginRight: 2 }}
                      />
                    ))}
                    <Text style={styles.ratingScoreText}>
                      {ticket.rating}/5 Rating
                    </Text>
                  </View>
                  {ticket.feedbackBadge && (
                    <View style={styles.badgePill}>
                      <Text style={styles.badgePillText}>
                        {ticket.feedbackBadge}
                      </Text>
                    </View>
                  )}
                </View>
                {ticket.feedbackComment ? (
                  <Text
                    style={[
                      styles.feedbackCommentText,
                      { color: isDark ? '#fef3c7' : '#92400e' },
                    ]}
                  >
                    "{ticket.feedbackComment}"
                  </Text>
                ) : null}
              </View>
            ) : null}

            {/* Requester Feedback & Verification Form Form */}
            {showFeedbackForm && (
              <View
                style={[
                  styles.feedbackFormBox,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: Brand.orange,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.formTitle,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  Verify Resolution & Rate
                </Text>
                <Text
                  style={[
                    styles.formSubtitle,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                >
                  Confirm that your request has been resolved satisfactorily.
                </Text>

                {/* Star Selector */}
                <View style={styles.starsSelectorRow}>
                  {[1, 2, 3, 4, 5].map((s) => (
                    <TouchableOpacity
                      key={s}
                      onPress={() => setRating(s)}
                      style={styles.starSelectBtn}
                      activeOpacity={0.7}
                    >
                      <Feather
                        name="star"
                        size={28}
                        color={s <= rating ? '#f59e0b' : '#cbd5e1'}
                      />
                    </TouchableOpacity>
                  ))}
                </View>

                {/* Badge selector */}
                <View style={styles.badgeSelectorRow}>
                  {['HELPFUL', 'FAST', 'PROBLEM SOLVER', 'EXCELLENT'].map(
                    (b) => (
                      <TouchableOpacity
                        key={b}
                        onPress={() => setFeedbackBadge(b)}
                        style={[
                          styles.badgeChoice,
                          feedbackBadge === b && {
                            backgroundColor: Brand.orange,
                            borderColor: Brand.orange,
                          },
                          {
                            borderColor: isDark ? '#333333' : '#e2e8f0',
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.badgeChoiceText,
                            feedbackBadge === b
                              ? { color: '#ffffff', fontWeight: '700' }
                              : {
                                color: isDark ? '#a3a3a3' : '#64748b',
                              },
                          ]}
                        >
                          {b}
                        </Text>
                      </TouchableOpacity>
                    )
                  )}
                </View>

                {/* Comment Input */}
                <TextInput
                  style={[
                    styles.feedbackInput,
                    {
                      backgroundColor: isDark ? '#141414' : '#ffffff',
                      borderColor: isDark ? '#333333' : '#cbd5e1',
                      color: isDark ? '#ffffff' : '#0f172a',
                    },
                  ]}
                  placeholder="Optional review comment or praise..."
                  placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
                  value={feedbackComment}
                  onChangeText={setFeedbackComment}
                  multiline
                />

                {/* Submit Feedback Action */}
                <View style={styles.formBtnRow}>
                  <TouchableOpacity
                    style={[
                      styles.formCancelBtn,
                      { borderColor: isDark ? '#333333' : '#e2e8f0' },
                    ]}
                    onPress={() => setShowFeedbackForm(false)}
                  >
                    <Text
                      style={[
                        styles.formCancelText,
                        { color: isDark ? '#a3a3a3' : '#64748b' },
                      ]}
                    >
                      Cancel
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.formSubmitBtn}
                    onPress={handleSubmitFeedback}
                    disabled={actionLoading}
                  >
                    {actionLoading ? (
                      <ActivityIndicator size="small" color="#ffffff" />
                    ) : (
                      <Text style={styles.formSubmitText}>
                        Submit & Close Ticket
                      </Text>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* Rejection Input Dialog */}
            {showRejectInput && (
              <View
                style={[
                  styles.rejectBox,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#fef2f2',
                    borderColor: '#ef4444',
                  },
                ]}
              >
                <Text style={styles.rejectBoxTitle}>Reason for Rejection</Text>
                <TextInput
                  style={[
                    styles.rejectInput,
                    {
                      backgroundColor: isDark ? '#141414' : '#ffffff',
                      borderColor: isDark ? '#333333' : '#fecaca',
                      color: isDark ? '#ffffff' : '#0f172a',
                    },
                  ]}
                  placeholder="Specify why this ticket is being rejected..."
                  placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
                  value={rejectReason}
                  onChangeText={setRejectReason}
                  multiline
                />
                <View style={styles.formBtnRow}>
                  <TouchableOpacity
                    style={[
                      styles.formCancelBtn,
                      { borderColor: isDark ? '#333333' : '#e2e8f0' },
                    ]}
                    onPress={() => setShowRejectInput(false)}
                  >
                    <Text
                      style={[
                        styles.formCancelText,
                        { color: isDark ? '#a3a3a3' : '#64748b' },
                      ]}
                    >
                      Cancel
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.formSubmitBtn,
                      { backgroundColor: '#ef4444' },
                    ]}
                    onPress={handleRejectTicket}
                    disabled={actionLoading}
                  >
                    {actionLoading ? (
                      <ActivityIndicator size="small" color="#ffffff" />
                    ) : (
                      <Text style={styles.formSubmitText}>
                        Confirm Reject
                      </Text>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* Discussion & Chat Section */}
            <View style={styles.chatSection}>
              <View style={styles.chatSectionHeader}>
                <Feather
                  name="message-square"
                  size={14}
                  color={Brand.orange}
                  style={{ marginRight: 6 }}
                />
                <Text
                  style={[
                    styles.chatSectionTitle,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  Activity & Discussion
                </Text>
                <View
                  style={[
                    styles.chatBadge,
                    {
                      backgroundColor: isDark
                        ? 'rgba(255, 255, 255, 0.08)'
                        : 'rgba(0, 0, 0, 0.05)',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.chatBadgeText,
                      { color: isDark ? '#a3a3a3' : '#64748b' },
                    ]}
                  >
                    {messages.length}
                  </Text>
                </View>
              </View>

              {/* Message History */}
              <View style={styles.messagesContainer}>
                {messages.length === 0 ? (
                  <View style={styles.noMessagesBox}>
                    <Text
                      style={[
                        styles.noMessagesText,
                        { color: isDark ? '#737373' : '#94a3b8' },
                      ]}
                    >
                      No comments yet. Start the conversation below.
                    </Text>
                  </View>
                ) : (
                  messages.map((m) => {
                    const isMyMsg =
                      m.senderId && currentUserId && m.senderId === currentUserId;
                    return (
                      <View
                        key={m.id}
                        style={[
                          styles.msgBubbleWrapper,
                          isMyMsg
                            ? styles.msgRightWrapper
                            : styles.msgLeftWrapper,
                        ]}
                      >
                        <View
                          style={[
                            styles.msgBubble,
                            isMyMsg
                              ? [
                                styles.myMsgBubble,
                                { backgroundColor: Brand.orange },
                              ]
                              : [
                                styles.otherMsgBubble,
                                {
                                  backgroundColor: isDark
                                    ? '#222222'
                                    : '#f1f5f9',
                                  borderColor: isDark
                                    ? '#333333'
                                    : '#e2e8f0',
                                },
                              ],
                          ]}
                        >
                          {!isMyMsg && m.sender?.username && (
                            <Text style={styles.msgSenderLabel}>
                              {m.sender.username}
                            </Text>
                          )}
                          <Text
                            style={[
                              styles.msgText,
                              {
                                color: isMyMsg
                                  ? '#ffffff'
                                  : isDark
                                    ? '#f5f5f5'
                                    : '#0f172a',
                              },
                            ]}
                          >
                            {m.text || m.content}
                          </Text>
                          <Text
                            style={[
                              styles.msgTime,
                              {
                                color: isMyMsg
                                  ? 'rgba(255, 255, 255, 0.7)'
                                  : isDark
                                    ? '#737373'
                                    : '#94a3b8',
                              },
                            ]}
                          >
                            {helpService.getRelativeTime(m.createdAt)}
                          </Text>
                        </View>
                      </View>
                    );
                  })
                )}
              </View>

              {/* Message Input Box */}
              <View
                style={[
                  styles.chatInputBar,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <TextInput
                  style={[
                    styles.chatInput,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                  placeholder="Type an update or question..."
                  placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
                  value={chatInput}
                  onChangeText={setChatInput}
                  returnKeyType="send"
                  onSubmitEditing={handleSendMessage}
                  blurOnSubmit={false}
                  onFocus={() => {
                    setTimeout(() => {
                      scrollViewRef.current?.scrollToEnd({ animated: true });
                    }, 150);
                  }}
                />
                <TouchableOpacity
                  style={[
                    styles.sendBtn,
                    {
                      backgroundColor: chatInput.trim()
                        ? Brand.orange
                        : isDark
                          ? '#262626'
                          : '#e2e8f0',
                    },
                  ]}
                  onPress={handleSendMessage}
                  disabled={!chatInput.trim() || sendingMsg}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  activeOpacity={0.8}
                >
                  {sendingMsg ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <Feather
                      name="send"
                      size={14}
                      color={
                        chatInput.trim()
                          ? '#ffffff'
                          : isDark
                            ? '#525252'
                            : '#94a3b8'
                      }
                    />
                  )}
                </TouchableOpacity>
              </View>
            </View>

            <View style={{ height: 20 }} />
          </ScrollView>

          {/* Bottom Sticky Action Bar */}
          <View
            style={[
              styles.bottomActionBar,
              {
                backgroundColor: isDark ? '#141414' : '#ffffff',
                borderTopColor: isDark
                  ? 'rgba(255, 255, 255, 0.08)'
                  : 'rgba(0, 0, 0, 0.06)',
              },
            ]}
          >
            {/* RESOLVER ACTIONS */}
            {isResolver && isPending && (
              <View style={styles.actionBtnRow}>
                <TouchableOpacity
                  style={[
                    styles.actionBtnOutline,
                    { borderColor: '#ef4444', flex: 1 },
                  ]}
                  onPress={() => setShowRejectInput(true)}
                  disabled={actionLoading}
                  activeOpacity={0.7}
                >
                  <Feather name="x-circle" size={16} color="#ef4444" />
                  <Text style={[styles.actionBtnOutlineText, { color: '#ef4444' }]}>
                    Reject
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.actionBtnSolid,
                    { backgroundColor: '#3b82f6', flex: 1 },
                  ]}
                  onPress={handleAcceptTicket}
                  disabled={actionLoading}
                  activeOpacity={0.8}
                >
                  {actionLoading ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <>
                      <Feather name="check" size={16} color="#ffffff" />
                      <Text style={styles.actionBtnSolidText}>Accept Ticket</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            )}

            {isResolver && isInProgress && (
              <TouchableOpacity
                style={[
                  styles.actionBtnSolid,
                  { backgroundColor: '#10b981', width: '100%' },
                ]}
                onPress={handleMarkDone}
                disabled={actionLoading}
                activeOpacity={0.8}
              >
                {actionLoading ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <>
                    <Feather name="check-circle" size={18} color="#ffffff" />
                    <Text style={styles.actionBtnSolidText}>
                      Complete Ticket
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            )}

            {/* REQUESTER ACTIONS */}
            {isRequester && isVerification && !showFeedbackForm && (
              <TouchableOpacity
                style={[
                  styles.actionBtnSolid,
                  { backgroundColor: Brand.orange, width: '100%' },
                ]}
                onPress={() => setShowFeedbackForm(true)}
                disabled={actionLoading}
                activeOpacity={0.8}
              >
                <Feather name="shield" size={18} color="#ffffff" />
                <Text style={styles.actionBtnSolidText}>
                  Verify & Rate Resolution
                </Text>
              </TouchableOpacity>
            )}

            {/* If closed, rejected, or viewing ticket with no actionable pending tasks */}
            {(isCompleted ||
              isRejected ||
              (!isResolver && isPending) ||
              (!isResolver && isInProgress) ||
              (!isRequester && isVerification)) && (
                <TouchableOpacity
                  style={[
                    styles.actionBtnOutline,
                    {
                      borderColor: isDark ? '#333333' : '#e2e8f0',
                      width: '100%',
                    },
                  ]}
                  onPress={closeWithAnimation}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.actionBtnOutlineText,
                      { color: isDark ? '#a3a3a3' : '#64748b' },
                    ]}
                  >
                    Close View
                  </Text>
                </TouchableOpacity>
              )}
          </View>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdropOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
  },
  sheetContainer: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    height: '88%',
    display: 'flex',
    flexDirection: 'column',
  },
  scrollWrapper: {
    flex: 1,
  },
  sheetHandleWrapper: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  sheetHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
    flex: 1,
  },
  ticketIdBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ticketIdText: {
    fontSize: 13,
    fontWeight: '800',
    color: Brand.orange,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  closeBtn: {
    padding: 6,
    borderRadius: 14,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 14,
  },
  detailTitle: {
    fontSize: 18,
    fontWeight: '800',
    lineHeight: 24,
    marginBottom: 12,
  },
  peopleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    marginBottom: 12,
  },
  personItem: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  personIconBg: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  personTextWrapper: {
    marginLeft: 8,
    flex: 1,
  },
  personRoleLabel: {
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  personName: {
    fontSize: 12,
    fontWeight: '700',
  },
  peopleDivider: {
    width: 1,
    height: 28,
    marginHorizontal: 10,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  categoryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  categoryPillText: {
    fontSize: 11,
    fontWeight: '600',
  },
  dateMeta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dateMetaText: {
    fontSize: 11,
    fontWeight: '500',
  },
  descCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    marginBottom: 12,
  },
  sectionHeaderTitle: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 6,
  },
  descBody: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '400',
  },
  rejectionAlert: {
    flexDirection: 'row',
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderColor: 'rgba(239, 68, 68, 0.3)',
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  rejectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#ef4444',
    marginBottom: 2,
  },
  rejectionText: {
    fontSize: 12,
    color: '#ef4444',
  },
  attachmentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    marginBottom: 12,
  },
  attachmentLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  attachmentIconBox: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: 'rgba(249, 115, 22, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  attachmentTitle: {
    fontSize: 12,
    fontWeight: '700',
  },
  attachmentSub: {
    fontSize: 11,
  },
  feedbackSummaryCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    marginBottom: 12,
  },
  feedbackSummaryTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  ratingStarsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ratingScoreText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#f59e0b',
    marginLeft: 6,
  },
  badgePill: {
    backgroundColor: 'rgba(245, 158, 11, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  badgePillText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#f59e0b',
  },
  feedbackCommentText: {
    fontSize: 12,
    fontStyle: 'italic',
  },
  feedbackFormBox: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    marginBottom: 14,
  },
  formTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 4,
  },
  formSubtitle: {
    fontSize: 11,
    marginBottom: 12,
  },
  starsSelectorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 14,
  },
  starSelectBtn: {
    padding: 4,
  },
  badgeSelectorRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 12,
  },
  badgeChoice: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
  },
  badgeChoiceText: {
    fontSize: 11,
  },
  feedbackInput: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 10,
    fontSize: 12,
    minHeight: 60,
    textAlignVertical: 'top',
    marginBottom: 12,
  },
  rejectBox: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    marginBottom: 14,
  },
  rejectBoxTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#ef4444',
    marginBottom: 8,
  },
  rejectInput: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 10,
    fontSize: 12,
    minHeight: 60,
    textAlignVertical: 'top',
    marginBottom: 12,
  },
  formBtnRow: {
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'flex-end',
  },
  formCancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
  },
  formCancelText: {
    fontSize: 12,
    fontWeight: '600',
  },
  formSubmitBtn: {
    backgroundColor: Brand.orange,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 10,
  },
  formSubmitText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  chatSection: {
    marginTop: 8,
  },
  chatSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  chatSectionTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  chatBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 8,
    marginLeft: 6,
  },
  chatBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  messagesContainer: {
    marginBottom: 10,
  },
  noMessagesBox: {
    paddingVertical: 14,
    alignItems: 'center',
  },
  noMessagesText: {
    fontSize: 12,
  },
  msgBubbleWrapper: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  msgRightWrapper: {
    justifyContent: 'flex-end',
  },
  msgLeftWrapper: {
    justifyContent: 'flex-start',
  },
  msgBubble: {
    maxWidth: '82%',
    padding: 10,
    borderRadius: 14,
  },
  myMsgBubble: {
    borderBottomRightRadius: 2,
  },
  otherMsgBubble: {
    borderBottomLeftRadius: 2,
    borderWidth: 1,
  },
  msgSenderLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: Brand.orange,
    marginBottom: 2,
  },
  msgText: {
    fontSize: 12,
    lineHeight: 17,
  },
  msgTime: {
    fontSize: 9,
    marginTop: 4,
    alignSelf: 'flex-end',
  },
  chatInputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 44,
  },
  chatInput: {
    flex: 1,
    fontSize: 12,
  },
  sendBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  bottomActionBar: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: Platform.OS === 'ios' ? 28 : 20,
    borderTopWidth: 1,
    width: '100%',
  },
  actionBtnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    width: '100%',
  },
  actionBtnOutline: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
  },
  actionBtnOutlineText: {
    fontSize: 14,
    fontWeight: '700',
  },
  actionBtnSolid: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    gap: 8,
  },
  actionBtnSolidText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
});
