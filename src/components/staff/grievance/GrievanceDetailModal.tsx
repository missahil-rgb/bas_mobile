// Breadcrumb: bas_mobile/src/components/staff/grievance/GrievanceDetailModal.tsx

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
import {
  Grievance,
  GrievanceComment,
  grievanceService,
} from './grievanceService';
import { buildFileUrl } from '../../../utils/fileHelper';
import { downloadFileToDevice } from '../../../utils/fileDownloadHelper';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';

export interface GrievanceDetailModalProps {
  visible: boolean;
  onClose: () => void;
  grievance: Grievance | null;
  apiUrl: string;
  token: string;
  currentUserId?: string;
  onActionComplete: () => void;
}

export const GrievanceDetailModal: React.FC<GrievanceDetailModalProps> = ({
  visible,
  onClose,
  grievance,
  apiUrl,
  token,
  currentUserId,
  onActionComplete,
}) => {
  const { isDark } = useTheme();
  const scrollViewRef = useRef<any>(null);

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

  // Comments / Discussion State
  const [comments, setComments] = useState<GrievanceComment[]>([]);
  const [commentInput, setCommentInput] = useState('');
  const [sendingComment, setSendingComment] = useState(false);

  // Review / Satisfaction State (When RESOLVED)
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [rating, setRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    if (grievance) {
      setComments(grievance.comments || []);
      setCommentInput('');
      setShowReviewForm(false);
      setRating(grievance.rating || 5);
      setReviewComment(grievance.feedbackComment || '');
    }
  }, [grievance]);

  if (!grievance) return null;

  const statusTheme = grievanceService.getStatusTheme(grievance.status);
  const priorityTheme = grievanceService.getPriorityTheme(grievance.priority);
  const categoryTheme = grievanceService.getCategoryTheme(grievance.category);
  const formattedDate = grievanceService.formatDate(grievance.createdAt);

  const referenceId =
    grievance.referenceId || `#TK-${String(grievance.id).slice(-5).toUpperCase()}`;

  const isResolved = grievance.status === 'RESOLVED';
  const isClosed = grievance.status === 'CLOSED';
  const hasReviewed = Boolean(grievance.rating);

  const handleOpenAttachment = (url: string) => {
    downloadFileToDevice({
      urlOrPath: url,
      apiUrl,
      token,
    });
  };

  const handleSendComment = async () => {
    const msg = commentInput.trim();
    if (!msg || sendingComment) return;

    setSendingComment(true);
    try {
      const res = await grievanceService.addComment(
        apiUrl,
        token,
        grievance.id,
        msg
      );

      const newComment: GrievanceComment = res?.data || {
        id: String(Date.now()),
        message: msg,
        cleanMessage: msg,
        commenterId: currentUserId || '',
        createdAt: new Date().toISOString(),
        commenter: { username: 'You' },
      };

      setComments((prev) => [...prev, newComment]);
      setCommentInput('');
      onActionComplete();

      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 100);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to send comment');
    } finally {
      setSendingComment(false);
    }
  };

  const handleSubmitReview = async () => {
    setSubmittingReview(true);
    try {
      await grievanceService.submitReview(
        apiUrl,
        token,
        grievance.id,
        rating,
        reviewComment.trim() || undefined
      );
      Alert.alert('Thank You', 'Resolution feedback submitted successfully.');
      setShowReviewForm(false);
      onActionComplete();
      onClose();
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to submit review');
    } finally {
      setSubmittingReview(false);
    }
  };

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
              <View style={styles.refPill}>
                <Feather name="shield" size={12} color={Brand.orange} />
                <Text style={styles.refPillText}>{referenceId}</Text>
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
                <Text style={[styles.badgeText, { color: priorityTheme.color }]}>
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
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
          >
            {/* Subject Title */}
            <Text
              style={[
                styles.grievanceTitle,
                { color: isDark ? '#ffffff' : '#0f172a' },
              ]}
            >
              {grievance.title}
            </Text>

            {/* Category & Date Row */}
            <View style={styles.metaRow}>
              <View
                style={[
                  styles.categoryTag,
                  {
                    backgroundColor: isDark
                      ? 'rgba(255, 255, 255, 0.05)'
                      : '#f1f5f9',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <Feather
                  name={categoryTheme.icon as any}
                  size={12}
                  color={categoryTheme.color}
                  style={{ marginRight: 5 }}
                />
                <Text
                  style={[
                    styles.categoryTagText,
                    { color: isDark ? '#e5e5e5' : '#334155' },
                  ]}
                >
                  {categoryTheme.label}
                </Text>
              </View>

              <View style={styles.dateMeta}>
                <Feather
                  name="calendar"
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
                  {formattedDate}
                </Text>
              </View>
            </View>

            {/* Assigned Handler Strip if present */}
            {grievance.handler ? (
              <View
                style={[
                  styles.handlerBanner,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <View style={styles.handlerIconBox}>
                  <Feather name="user-check" size={14} color="#3b82f6" />
                </View>
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text
                    style={[
                      styles.handlerLabel,
                      { color: isDark ? '#737373' : '#94a3b8' },
                    ]}
                  >
                    Assigned HR Handler
                  </Text>
                  <Text
                    style={[
                      styles.handlerName,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    {grievance.handler.employee
                      ? `${grievance.handler.employee.firstName || ''} ${grievance.handler.employee.lastName || ''}`.trim()
                      : grievance.handler.username || 'HR Officer'}
                  </Text>
                </View>
              </View>
            ) : null}

            {/* Detailed Description Card */}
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
                STATEMENT OF CONCERN
              </Text>
              <Text
                style={[
                  styles.descBody,
                  { color: isDark ? '#f5f5f5' : '#1e293b' },
                ]}
              >
                {grievance.cleanDescription ||
                  grievance.description ||
                  'No description provided.'}
              </Text>
            </View>

            {/* Attachments Section */}
            {grievance.attachments && grievance.attachments.length > 0 ? (
              <View style={styles.attachmentsSection}>
                <Text
                  style={[
                    styles.sectionHeaderTitle,
                    { color: isDark ? '#a3a3a3' : '#64748b', marginBottom: 8 },
                  ]}
                >
                  SUPPORTING EVIDENCE ({grievance.attachments.length})
                </Text>
                {grievance.attachments.map((att, idx) => (
                  <TouchableOpacity
                    key={idx}
                    style={[
                      styles.attachmentPill,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9',
                        borderColor: isDark ? '#262626' : '#e2e8f0',
                      },
                    ]}
                    onPress={() => handleOpenAttachment(att.url)}
                    activeOpacity={0.7}
                  >
                    <View style={styles.attachmentLeft}>
                      <Feather name="paperclip" size={13} color={Brand.orange} />
                      <Text
                        style={[
                          styles.attachmentName,
                          { color: isDark ? '#ffffff' : '#0f172a' },
                        ]}
                        numberOfLines={1}
                      >
                        {att.name || 'Attachment'}
                      </Text>
                    </View>
                    <Feather name="download" size={13} color={Brand.orange} />
                  </TouchableOpacity>
                ))}
              </View>
            ) : null}

            {/* Existing Review Rating Summary if reviewed */}
            {hasReviewed ? (
              <View
                style={[
                  styles.reviewSummaryCard,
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
                <View style={styles.reviewSummaryTop}>
                  <View style={styles.ratingStarsRow}>
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Feather
                        key={s}
                        name="star"
                        size={14}
                        color={s <= (grievance.rating || 0) ? '#f59e0b' : '#d1d5db'}
                        style={{ marginRight: 2 }}
                      />
                    ))}
                    <Text style={styles.ratingScoreText}>
                      {grievance.rating}/5 Satisfaction
                    </Text>
                  </View>
                </View>
                {grievance.feedbackComment ? (
                  <Text
                    style={[
                      styles.feedbackCommentText,
                      { color: isDark ? '#fef3c7' : '#92400e' },
                    ]}
                  >
                    "{grievance.feedbackComment}"
                  </Text>
                ) : null}
              </View>
            ) : null}

            {/* Resolution Satisfaction Review Form (When Resolved and not yet reviewed) */}
            {isResolved && !hasReviewed && showReviewForm ? (
              <View
                style={[
                  styles.reviewFormBox,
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
                  Verify Resolution & Rate Redressal
                </Text>
                <Text
                  style={[
                    styles.formSubtitle,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                >
                  Rate how satisfactorily your workplace concern was handled.
                </Text>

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

                <TextInput
                  style={[
                    styles.reviewInput,
                    {
                      backgroundColor: isDark ? '#141414' : '#ffffff',
                      borderColor: isDark ? '#333333' : '#cbd5e1',
                      color: isDark ? '#ffffff' : '#0f172a',
                    },
                  ]}
                  placeholder="Optional review comment or feedback..."
                  placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
                  value={reviewComment}
                  onChangeText={setReviewComment}
                  multiline
                />

                <View style={styles.formBtnRow}>
                  <TouchableOpacity
                    style={[
                      styles.formCancelBtn,
                      { borderColor: isDark ? '#333333' : '#e2e8f0' },
                    ]}
                    onPress={() => setShowReviewForm(false)}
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
                    onPress={handleSubmitReview}
                    disabled={submittingReview}
                  >
                    {submittingReview ? (
                      <ActivityIndicator size="small" color="#ffffff" />
                    ) : (
                      <Text style={styles.formSubmitText}>Submit Rating</Text>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            ) : null}

            {/* Confidential Activity & Discussion Thread */}
            <View style={styles.discussionSection}>
              <View style={styles.discussionHeader}>
                <Feather
                  name="message-square"
                  size={14}
                  color={Brand.orange}
                  style={{ marginRight: 6 }}
                />
                <Text
                  style={[
                    styles.discussionTitle,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  Confidential Discussion Thread
                </Text>
                <View
                  style={[
                    styles.commentBadge,
                    {
                      backgroundColor: isDark
                        ? 'rgba(255, 255, 255, 0.08)'
                        : 'rgba(0, 0, 0, 0.05)',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.commentBadgeText,
                      { color: isDark ? '#a3a3a3' : '#64748b' },
                    ]}
                  >
                    {comments.length}
                  </Text>
                </View>
              </View>

              {/* Comments List */}
              <View style={styles.commentsContainer}>
                {comments.length === 0 ? (
                  <View style={styles.noCommentsBox}>
                    <Text
                      style={[
                        styles.noCommentsText,
                        { color: isDark ? '#737373' : '#94a3b8' },
                      ]}
                    >
                      No follow-up messages yet. Communicate directly with HR below.
                    </Text>
                  </View>
                ) : (
                  comments.map((c) => {
                    const isMyComment =
                      c.commenterId &&
                      currentUserId &&
                      c.commenterId === currentUserId;

                    return (
                      <View
                        key={c.id}
                        style={[
                          styles.commentBubbleWrapper,
                          isMyComment
                            ? styles.myCommentWrapper
                            : styles.otherCommentWrapper,
                        ]}
                      >
                        <View
                          style={[
                            styles.commentBubble,
                            isMyComment
                              ? [
                                  styles.myBubble,
                                  { backgroundColor: Brand.orange },
                                ]
                              : [
                                  styles.otherBubble,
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
                          {!isMyComment && (
                            <Text style={styles.commenterName}>
                              {c.commenter
                                ? `${c.commenter.firstName || ''} ${c.commenter.lastName || ''}`.trim() ||
                                  c.commenter.username ||
                                  'HR Representative'
                                : 'HR Representative'}
                            </Text>
                          )}
                          <Text
                            style={[
                              styles.commentMessageText,
                              {
                                color: isMyComment
                                  ? '#ffffff'
                                  : isDark
                                  ? '#f5f5f5'
                                  : '#0f172a',
                              },
                            ]}
                          >
                            {c.cleanMessage || c.message}
                          </Text>
                          <Text
                            style={[
                              styles.commentTimeText,
                              {
                                color: isMyComment
                                  ? 'rgba(255, 255, 255, 0.7)'
                                  : isDark
                                  ? '#737373'
                                  : '#94a3b8',
                              },
                            ]}
                          >
                            {grievanceService.getRelativeTime(c.createdAt)}
                          </Text>
                        </View>
                      </View>
                    );
                  })
                )}
              </View>

              {/* Comment Input Bar */}
              <View
                style={[
                  styles.commentInputBar,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <TextInput
                  style={[
                    styles.commentInput,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                  placeholder="Provide an update or response to HR..."
                  placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
                  value={commentInput}
                  onChangeText={setCommentInput}
                  returnKeyType="send"
                  onSubmitEditing={handleSendComment}
                  blurOnSubmit={false}
                  onFocus={() => {
                    setTimeout(() => {
                      scrollViewRef.current?.scrollToEnd({ animated: true });
                    }, 150);
                  }}
                />
                <TouchableOpacity
                  style={[
                    styles.sendCommentBtn,
                    {
                      backgroundColor: commentInput.trim()
                        ? Brand.orange
                        : isDark
                        ? '#262626'
                        : '#e2e8f0',
                    },
                  ]}
                  onPress={handleSendComment}
                  disabled={!commentInput.trim() || sendingComment}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  activeOpacity={0.8}
                >
                  {sendingComment ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <Feather
                      name="send"
                      size={14}
                      color={
                        commentInput.trim()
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

            <View style={{ height: 24 }} />
          </ScrollView>

          {/* Sticky Bottom Action Bar */}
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
            {isResolved && !hasReviewed && !showReviewForm ? (
              <TouchableOpacity
                style={[styles.actionBtnSolid, { backgroundColor: '#10b981', width: '100%' }]}
                onPress={() => setShowReviewForm(true)}
                activeOpacity={0.8}
              >
                <Feather name="star" size={17} color="#ffffff" />
                <Text style={styles.actionBtnSolidText}>Rate Resolution</Text>
              </TouchableOpacity>
            ) : (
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
  refPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  refPillText: {
    fontSize: 13,
    fontWeight: '800',
    color: Brand.orange,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 7,
    borderWidth: 1,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollWrapper: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 16,
  },
  grievanceTitle: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.3,
    marginBottom: 8,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  categoryTag: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  categoryTagText: {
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
  handlerBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 14,
  },
  handlerIconBox: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: 'rgba(59, 130, 246, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  handlerLabel: {
    fontSize: 10,
    fontWeight: '600',
  },
  handlerName: {
    fontSize: 12,
    fontWeight: '700',
    marginTop: 1,
  },
  descCard: {
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 14,
  },
  sectionHeaderTitle: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 6,
  },
  descBody: {
    fontSize: 13,
    lineHeight: 18,
  },
  attachmentsSection: {
    marginBottom: 14,
  },
  attachmentPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 11,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 6,
  },
  attachmentLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  attachmentName: {
    fontSize: 12,
    fontWeight: '600',
  },
  reviewSummaryCard: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 14,
  },
  reviewSummaryTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  ratingStarsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ratingScoreText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#f59e0b',
    marginLeft: 6,
  },
  feedbackCommentText: {
    fontSize: 12,
    fontStyle: 'italic',
    marginTop: 6,
  },
  reviewFormBox: {
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 16,
  },
  formTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 2,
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
    marginBottom: 12,
  },
  starSelectBtn: {
    padding: 4,
  },
  reviewInput: {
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
  discussionSection: {
    marginTop: 4,
  },
  discussionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  discussionTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  commentBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 8,
    marginLeft: 6,
  },
  commentBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  commentsContainer: {
    marginBottom: 10,
  },
  noCommentsBox: {
    paddingVertical: 14,
    alignItems: 'center',
  },
  noCommentsText: {
    fontSize: 12,
    textAlign: 'center',
  },
  commentBubbleWrapper: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  myCommentWrapper: {
    justifyContent: 'flex-end',
  },
  otherCommentWrapper: {
    justifyContent: 'flex-start',
  },
  commentBubble: {
    maxWidth: '82%',
    padding: 10,
    borderRadius: 14,
  },
  myBubble: {
    borderBottomRightRadius: 2,
  },
  otherBubble: {
    borderBottomLeftRadius: 2,
    borderWidth: 1,
  },
  commenterName: {
    fontSize: 10,
    fontWeight: '700',
    color: '#3b82f6',
    marginBottom: 2,
  },
  commentMessageText: {
    fontSize: 12,
    lineHeight: 17,
  },
  commentTimeText: {
    fontSize: 9,
    marginTop: 4,
    alignSelf: 'flex-end',
  },
  commentInputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 44,
  },
  commentInput: {
    flex: 1,
    fontSize: 12,
  },
  sendCommentBtn: {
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
    width: '100%',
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

