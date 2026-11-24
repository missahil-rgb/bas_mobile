// Breadcrumb: bas_mobile/src/components/admin/grievance/AdminGrievanceDetailModal.tsx

import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
  ActivityIndicator,
  Animated,
  Alert,
  TextInput,
  KeyboardAvoidingView,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as DocumentPicker from 'expo-document-picker';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import {
  AdminGrievance,
  adminGrievanceService,
} from './adminGrievanceService';
import { downloadFileToDevice } from '../../../utils/fileDownloadHelper';
import { hapticFeedback } from '../../../utils/haptics';

export interface AdminGrievanceDetailModalProps {
  visible: boolean;
  grievance: AdminGrievance | null;
  onClose: () => void;
  apiUrl: string;
  token: string | null;
  onOpenStatusModal: () => void;
  onGrievanceUpdated: (updated: AdminGrievance) => void;
}

export const AdminGrievanceDetailModal: React.FC<AdminGrievanceDetailModalProps> = ({
  visible,
  grievance,
  onClose,
  apiUrl,
  token,
  onOpenStatusModal,
  onGrievanceUpdated,
}) => {
  const { isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, Platform.OS === 'ios' ? 24 : 16);

  const [downloadingUrl, setDownloadingUrl] = useState<string | null>(null);
  const [details, setDetails] = useState<AdminGrievance | null>(null);
  const [loadingDetails, setLoadingDetails] = useState(false);

  // New comment state
  const [newComment, setNewComment] = useState('');
  const [attachedFile, setAttachedFile] = useState<{
    uri: string;
    name: string;
    type: string;
  } | null>(null);
  const [sendingComment, setSendingComment] = useState(false);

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

  useEffect(() => {
    if (visible && grievance) {
      setDetails(grievance);
      if (apiUrl && token) {
        setLoadingDetails(true);
        adminGrievanceService
          .getGrievanceById(apiUrl, token, grievance.id)
          .then((res) => {
            if (res) {
              setDetails(res);
            }
          })
          .catch((err) => {
            console.warn('Could not fetch grievance details:', err);
          })
          .finally(() => setLoadingDetails(false));
      }
    } else {
      setDetails(null);
      setNewComment('');
      setAttachedFile(null);
    }
  }, [visible, grievance, apiUrl, token]);

  const activeGrievance = details || grievance;
  if (!activeGrievance) return null;

  const statusTheme = adminGrievanceService.getStatusTheme(activeGrievance.status);
  const priorityTheme = adminGrievanceService.getPriorityTheme(activeGrievance.priority);
  const categoryTheme = adminGrievanceService.getCategoryTheme(activeGrievance.category);
  const formattedDate = adminGrievanceService.formatDate(activeGrievance.createdAt);
  const relativeDate = adminGrievanceService.getRelativeTime(activeGrievance.createdAt);
  const ticketRef = activeGrievance.referenceId || `#TK-${activeGrievance.id.slice(0, 6).toUpperCase()}`;

  const employeeName = activeGrievance.employee
    ? `${activeGrievance.employee.firstName || ''} ${activeGrievance.employee.lastName || ''}`.trim()
    : activeGrievance.contactName || 'Staff Member';

  const employeeId = activeGrievance.employee?.employeeId;
  const department = activeGrievance.employee?.department || activeGrievance.employee?.designation;
  const initial = (employeeName || 'S').charAt(0).toUpperCase();

  const handlerName = activeGrievance.handler
    ? activeGrievance.handler.employee
      ? `${activeGrievance.handler.employee.firstName || ''} ${activeGrievance.handler.employee.lastName || ''}`.trim()
      : activeGrievance.handler.firstName
      ? `${activeGrievance.handler.firstName || ''} ${activeGrievance.handler.lastName || ''}`.trim()
      : activeGrievance.handler.username || 'Assigned Officer'
    : 'None (Unassigned)';

  const handleDownloadAttachment = async (url: string, fileName?: string) => {
    if (!apiUrl || !token) return;
    setDownloadingUrl(url);
    try {
      await downloadFileToDevice({
        urlOrPath: url,
        fileName: fileName || 'attachment',
        apiUrl,
        token,
        showSuccessAlert: true,
      });
      hapticFeedback.success();
    } catch (err: any) {
      hapticFeedback.error();
      Alert.alert('Download Error', err?.message || 'Failed to download attachment');
    } finally {
      setDownloadingUrl(null);
    }
  };

  const handlePickCommentFile = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: ['image/*', 'application/pdf'],
        copyToCacheDirectory: true,
      });

      if (!res.canceled && res.assets && res.assets.length > 0) {
        const file = res.assets[0];
        setAttachedFile({
          uri: file.uri,
          name: file.name,
          type: file.mimeType || 'application/octet-stream',
        });
        hapticFeedback.selection();
      }
    } catch (err) {
      console.warn('File pick canceled or failed:', err);
    }
  };

  const handleSendComment = async () => {
    if (!newComment.trim() && !attachedFile) return;
    if (!apiUrl || !token) return;

    setSendingComment(true);
    try {
      const added = await adminGrievanceService.addComment(
        apiUrl,
        token,
        activeGrievance.id,
        newComment.trim() || 'Attachment shared',
        attachedFile
      );

      hapticFeedback.success();
      setNewComment('');
      setAttachedFile(null);

      const updatedComments = [...(details?.comments || []), added];
      const updatedGrievance: AdminGrievance = {
        ...activeGrievance,
        comments: updatedComments,
        commentsCount: updatedComments.length,
      };
      setDetails(updatedGrievance);
      onGrievanceUpdated(updatedGrievance);
    } catch (err: any) {
      hapticFeedback.error();
      Alert.alert('Comment Failed', err?.message || 'Could not post response');
    } finally {
      setSendingComment(false);
    }
  };

  const comments = details?.comments || activeGrievance.comments || [];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={closeWithAnimation}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.backdrop}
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
              backgroundColor: isDark ? '#141414' : '#ffffff',
              paddingBottom: bottomInset,
              transform: [{ translateY }],
            },
          ]}
        >
          {/* Grabber */}
          <View style={styles.grabberWrapper} {...panResponder.panHandlers}>
            <View
              style={[
                styles.grabber,
                { backgroundColor: isDark ? '#404040' : '#cbd5e1' },
              ]}
            />
          </View>

          {/* Modal Header Row matching Referral Dossier */}
          <View
            style={[
              styles.headerRow,
              { borderBottomColor: isDark ? '#262626' : '#e2e8f0' },
            ]}
          >
            <View style={{ flex: 1 }}>
              <Text
                style={[
                  styles.headerTitle,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                Grievance Dossier
              </Text>
              <Text
                style={[
                  styles.headerSub,
                  { color: isDark ? '#8c8c8c' : '#64748b' },
                ]}
              >
                {ticketRef} • Submitted {formattedDate} ({relativeDate})
              </Text>
            </View>

            <TouchableOpacity
              onPress={closeWithAnimation}
              style={[
                styles.closeBtn,
                { backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9' },
              ]}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Feather
                name="x"
                size={18}
                color={isDark ? '#d4d4d4' : '#64748b'}
              />
            </TouchableOpacity>
          </View>

          {/* ScrollBody */}
          <ScrollView
            style={styles.scrollBody}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
            keyboardShouldPersistTaps="handled"
          >
            {/* Submitter Identity Card matching Referral Identity Card */}
            <View
              style={[
                styles.identityCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <View style={styles.identityTop}>
                <View
                  style={[
                    styles.avatarBox,
                    {
                      backgroundColor: isDark
                        ? 'rgba(249, 115, 22, 0.15)'
                        : '#fff7ed',
                      borderColor: isDark
                        ? 'rgba(249, 115, 22, 0.3)'
                        : '#ffedd5',
                    },
                  ]}
                >
                  <Text style={styles.avatarText}>{initial}</Text>
                </View>

                <View style={styles.identityTextCol}>
                  <View style={styles.identityNameRow}>
                    <Text
                      style={[
                        styles.candidateName,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                      numberOfLines={1}
                    >
                      {employeeName}
                    </Text>
                    {Boolean(employeeId) && (
                      <Text style={[styles.empIdBadge, { color: isDark ? '#8c8c8c' : '#64748b' }]}>
                        ({employeeId})
                      </Text>
                    )}
                  </View>

                  {Boolean(department) && (
                    <Text
                      style={[
                        styles.deptSubtitle,
                        { color: isDark ? '#8c8c8c' : '#64748b' },
                      ]}
                    >
                      {department}
                    </Text>
                  )}

                  {Boolean(activeGrievance.contactEmail || activeGrievance.contactPhone) && (
                    <Text
                      style={[
                        styles.contactLine,
                        { color: isDark ? '#737373' : '#94a3b8' },
                      ]}
                    >
                      {[activeGrievance.contactEmail, activeGrievance.contactPhone].filter(Boolean).join(' • ')}
                    </Text>
                  )}
                </View>
              </View>

              {/* Status and Priority Row */}
              <View
                style={[
                  styles.identityBadgesRow,
                  {
                    borderTopColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <View
                  style={[
                    styles.badgePill,
                    {
                      backgroundColor: isDark ? statusTheme.darkBg : statusTheme.bg,
                      borderColor: isDark ? statusTheme.darkBorder : statusTheme.border,
                    },
                  ]}
                >
                  <Feather name={statusTheme.icon as any} size={11} color={statusTheme.color} />
                  <Text style={[styles.badgeText, { color: statusTheme.color }]}>
                    {statusTheme.label}
                  </Text>
                </View>

                <View
                  style={[
                    styles.badgePill,
                    {
                      backgroundColor: priorityTheme.bg,
                      borderColor: priorityTheme.border,
                    },
                  ]}
                >
                  <View style={[styles.priorityDot, { backgroundColor: priorityTheme.dot }]} />
                  <Text style={[styles.badgeText, { color: priorityTheme.color }]}>
                    {priorityTheme.label} Priority
                  </Text>
                </View>

                <View
                  style={[
                    styles.badgePill,
                    {
                      backgroundColor: isDark ? 'rgba(99, 102, 241, 0.15)' : '#eef2ff',
                      borderColor: isDark ? 'rgba(99, 102, 241, 0.3)' : '#c7d2fe',
                    },
                  ]}
                >
                  <Feather name={categoryTheme.icon as any} size={11} color={categoryTheme.color} />
                  <Text style={[styles.badgeText, { color: categoryTheme.color }]}>
                    {categoryTheme.label}
                  </Text>
                </View>
              </View>
            </View>

            {/* Title & Full Description */}
            <Text
              style={[
                styles.sectionHeading,
                { color: isDark ? '#8c8c8c' : '#64748b' },
              ]}
            >
              GRIEVANCE DETAILS & CONTEXT
            </Text>

            <View
              style={[
                styles.contentBox,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <Text
                style={[
                  styles.titleText,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                {activeGrievance.title}
              </Text>

              {Boolean(activeGrievance.subcategory) && (
                <Text
                  style={[
                    styles.subcatText,
                    { color: isDark ? '#a5b4fc' : '#6366f1' },
                  ]}
                >
                  Subcategory: {activeGrievance.cleanSubcategory || activeGrievance.subcategory}
                </Text>
              )}

              <Text
                style={[
                  styles.descText,
                  { color: isDark ? '#d4d4d4' : '#334155' },
                ]}
              >
                {activeGrievance.cleanDescription || activeGrievance.description}
              </Text>
            </View>

            {/* Proof Attachments Section */}
            {activeGrievance.attachments && activeGrievance.attachments.length > 0 && (
              <View style={styles.sectionWrap}>
                <Text
                  style={[
                    styles.sectionHeading,
                    { color: isDark ? '#8c8c8c' : '#64748b' },
                  ]}
                >
                  SUPPORTING PROOFS & ATTACHMENTS ({activeGrievance.attachments.length})
                </Text>

                {activeGrievance.attachments.map((att, idx) => {
                  const isDownloading = downloadingUrl === att.url;
                  return (
                    <TouchableOpacity
                      key={idx}
                      style={[
                        styles.attachmentRow,
                        {
                          backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                          borderColor: isDark ? '#262626' : '#e2e8f0',
                        },
                      ]}
                      onPress={() => handleDownloadAttachment(att.url, att.name)}
                      activeOpacity={0.7}
                    >
                      <View style={styles.attLeft}>
                        <Feather name="file-text" size={14} color={Brand.orange} />
                        <Text
                          style={[
                            styles.attName,
                            { color: isDark ? '#ffffff' : '#0f172a' },
                          ]}
                          numberOfLines={1}
                        >
                          {att.name || `Attachment_${idx + 1}`}
                        </Text>
                      </View>

                      {isDownloading ? (
                        <ActivityIndicator size="small" color={Brand.orange} />
                      ) : (
                        <Feather name="download" size={14} color={Brand.orange} />
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}

            {/* Assigned Resolution Officer Card */}
            <View
              style={[
                styles.handlerCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <View style={styles.handlerLeft}>
                <Feather
                  name="shield"
                  size={15}
                  color={handlerName !== 'None (Unassigned)' ? Brand.orange : isDark ? '#737373' : '#94a3b8'}
                />
                <View>
                  <Text style={[styles.handlerLabel, { color: isDark ? '#8c8c8c' : '#64748b' }]}>
                    ASSIGNED RESOLUTION OFFICER
                  </Text>
                  <Text style={[styles.handlerValue, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                    {handlerName}
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                style={[
                  styles.reassignBtn,
                  { backgroundColor: isDark ? '#262626' : '#e2e8f0' },
                ]}
                onPress={onOpenStatusModal}
                activeOpacity={0.7}
              >
                <Text style={[styles.reassignBtnText, { color: isDark ? '#e5e5e5' : '#334155' }]}>
                  {handlerName !== 'None (Unassigned)' ? 'Reassign' : 'Assign'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Employee Resolution Feedback */}
            {Boolean(activeGrievance.rating || activeGrievance.feedbackComment) && (
              <View
                style={[
                  styles.feedbackCard,
                  {
                    backgroundColor: isDark ? 'rgba(16, 185, 129, 0.1)' : '#f0fdf4',
                    borderColor: isDark ? 'rgba(16, 185, 129, 0.25)' : '#bbf7d0',
                  },
                ]}
              >
                <View style={styles.feedbackTop}>
                  <Text style={[styles.feedbackTitle, { color: '#10b981' }]}>
                    Employee Resolution Feedback
                  </Text>
                  {Boolean(activeGrievance.rating) && (
                    <View style={styles.starsRow}>
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Feather
                          key={star}
                          name="star"
                          size={12}
                          color={star <= (activeGrievance.rating || 0) ? '#f59e0b' : '#cbd5e1'}
                        />
                      ))}
                    </View>
                  )}
                </View>
                {Boolean(activeGrievance.feedbackComment) && (
                  <Text
                    style={[
                      styles.feedbackComment,
                      { color: isDark ? '#d1fae5' : '#166534' },
                    ]}
                  >
                    "{activeGrievance.feedbackComment}"
                  </Text>
                )}
              </View>
            )}

            {/* Conversation / Case Notes Thread */}
            <View style={styles.sectionWrap}>
              <Text
                style={[
                  styles.sectionHeading,
                  { color: isDark ? '#8c8c8c' : '#64748b' },
                ]}
              >
                CASE CONVERSATION & INTERNAL NOTES ({comments.length})
              </Text>

              {loadingDetails && comments.length === 0 ? (
                <View style={styles.loaderWrap}>
                  <ActivityIndicator color={Brand.orange} size="small" />
                  <Text style={[styles.loaderText, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
                    Loading discussion history...
                  </Text>
                </View>
              ) : comments.length === 0 ? (
                <View
                  style={[
                    styles.emptyCommentsBox,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                >
                  <Feather name="message-square" size={20} color={isDark ? '#404040' : '#cbd5e1'} />
                  <Text style={[styles.emptyCommentsText, { color: isDark ? '#737373' : '#94a3b8' }]}>
                    No comments or status notes yet. Start the conversation below.
                  </Text>
                </View>
              ) : (
                <View style={styles.commentsList}>
                  {comments.map((c, i) => {
                    const commenterName = c.commenter
                      ? `${c.commenter.firstName || ''} ${c.commenter.lastName || ''}`.trim() || c.commenter.username || 'User'
                      : 'Staff';

                    const role = (c.commenter?.role || '').toUpperCase();
                    const isAdmin = role === 'ADMIN' || role === 'SUPERADMIN' || role === 'HR';

                    return (
                      <View
                        key={c.id || i}
                        style={[
                          styles.commentBubble,
                          {
                            backgroundColor: isAdmin
                              ? isDark
                                ? 'rgba(249, 115, 22, 0.12)'
                                : '#fff7ed'
                              : isDark
                              ? '#1a1a1a'
                              : '#f1f5f9',
                            borderColor: isAdmin
                              ? isDark
                                ? 'rgba(249, 115, 22, 0.25)'
                                : '#fed7aa'
                              : isDark
                              ? '#262626'
                              : '#e2e8f0',
                          },
                        ]}
                      >
                        <View style={styles.commentHeader}>
                          <View style={styles.commentAuthorRow}>
                            <Text
                              style={[
                                styles.commentAuthor,
                                { color: isDark ? '#ffffff' : '#0f172a' },
                              ]}
                            >
                              {commenterName}
                            </Text>
                            <View
                              style={[
                                styles.roleTag,
                                {
                                  backgroundColor: isAdmin
                                    ? Brand.orange
                                    : isDark
                                    ? '#333333'
                                    : '#cbd5e1',
                                },
                              ]}
                            >
                              <Text style={styles.roleTagText}>
                                {isAdmin ? 'ADMIN / HR' : 'EMPLOYEE'}
                              </Text>
                            </View>
                          </View>

                          <Text
                            style={[
                              styles.commentDate,
                              { color: isDark ? '#737373' : '#94a3b8' },
                            ]}
                          >
                            {adminGrievanceService.getRelativeTime(c.createdAt)}
                          </Text>
                        </View>

                        <Text
                          style={[
                            styles.commentBody,
                            { color: isDark ? '#e5e5e5' : '#334155' },
                          ]}
                        >
                          {c.cleanMessage || c.message}
                        </Text>

                        {c.attachments && c.attachments.length > 0 && (
                          <View style={styles.commentAttachments}>
                            {c.attachments.map((cat, cIdx) => (
                              <TouchableOpacity
                                key={cIdx}
                                style={styles.commentAttPill}
                                onPress={() => handleDownloadAttachment(cat.url, cat.name)}
                              >
                                <Feather name="paperclip" size={11} color="#6366f1" />
                                <Text style={styles.commentAttText} numberOfLines={1}>
                                  {cat.name}
                                </Text>
                              </TouchableOpacity>
                            ))}
                          </View>
                        )}
                      </View>
                    );
                  })}
                </View>
              )}
            </View>
          </ScrollView>

          {/* Comment Composer Input Box */}
          <View
            style={[
              styles.composerWrap,
              {
                borderTopColor: isDark ? '#262626' : '#e2e8f0',
                backgroundColor: isDark ? '#141414' : '#ffffff',
              },
            ]}
          >
            {Boolean(attachedFile) && (
              <View
                style={[
                  styles.attachedPreviewPill,
                  { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
                ]}
              >
                <Feather name="paperclip" size={12} color="#6366f1" />
                <Text
                  style={[
                    styles.attachedPreviewName,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                  numberOfLines={1}
                >
                  {attachedFile?.name}
                </Text>
                <TouchableOpacity
                  onPress={() => setAttachedFile(null)}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Feather name="x" size={12} color={isDark ? '#a3a3a3' : '#64748b'} />
                </TouchableOpacity>
              </View>
            )}

            <View style={styles.inputRow}>
              <TouchableOpacity
                style={[
                  styles.attachBtn,
                  { backgroundColor: isDark ? '#222222' : '#f1f5f9' },
                ]}
                onPress={handlePickCommentFile}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Feather name="paperclip" size={16} color={isDark ? '#a3a3a3' : '#64748b'} />
              </TouchableOpacity>

              <TextInput
                style={[
                  styles.commentInput,
                  {
                    backgroundColor: isDark ? '#1e1e1e' : '#f8fafc',
                    borderColor: isDark ? '#2a2a2a' : '#e2e8f0',
                    color: isDark ? '#ffffff' : '#0f172a',
                  },
                ]}
                placeholder="Reply to employee or add internal note..."
                placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
                value={newComment}
                onChangeText={setNewComment}
                multiline
                numberOfLines={2}
              />

              <TouchableOpacity
                style={[
                  styles.sendBtn,
                  {
                    backgroundColor: Brand.orange,
                    opacity: sendingComment || (!newComment.trim() && !attachedFile) ? 0.5 : 1,
                  },
                ]}
                onPress={handleSendComment}
                disabled={sendingComment || (!newComment.trim() && !attachedFile)}
                activeOpacity={0.8}
              >
                {sendingComment ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Feather name="send" size={15} color="#ffffff" />
                )}
              </TouchableOpacity>
            </View>
          </View>

          {/* Primary Action Button at bottom matching Referral Dossier */}
          <View
            style={[
              styles.footer,
              { borderTopColor: isDark ? '#262626' : '#e2e8f0' },
            ]}
          >
            <TouchableOpacity
              style={[
                styles.primaryActionBtn,
                { backgroundColor: Brand.orange },
              ]}
              onPress={() => {
                hapticFeedback.selection();
                closeWithAnimation();
                onOpenStatusModal();
              }}
              activeOpacity={0.88}
            >
              <Feather
                name="edit-3"
                size={15}
                color="#ffffff"
                style={{ marginRight: 6 }}
              />
              <Text style={styles.primaryActionBtnText}>
                Change Ticket Status
              </Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'flex-end',
  },
  sheet: {
    height: '92%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    overflow: 'hidden',
  },
  grabberWrapper: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 6,
  },
  grabber: {
    width: 40,
    height: 4,
    borderRadius: 2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  headerSub: {
    fontSize: 12,
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollBody: {
    flex: 1,
    paddingHorizontal: 16,
  },
  scrollContent: {
    paddingTop: 12,
    paddingBottom: 16,
  },
  identityCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    marginBottom: 14,
  },
  identityTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarText: {
    fontSize: 18,
    fontWeight: '800',
    color: Brand.orange,
  },
  identityTextCol: {
    flex: 1,
  },
  identityNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  candidateName: {
    fontSize: 15,
    fontWeight: '700',
  },
  empIdBadge: {
    fontSize: 12,
  },
  deptSubtitle: {
    fontSize: 12,
    marginTop: 1,
  },
  contactLine: {
    fontSize: 11,
    marginTop: 2,
  },
  identityBadgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  badgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  priorityDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  sectionHeading: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  contentBox: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 14,
  },
  titleText: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 4,
  },
  subcatText: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 6,
  },
  descText: {
    fontSize: 13,
    lineHeight: 18,
  },
  sectionWrap: {
    marginBottom: 14,
  },
  attachmentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 6,
  },
  attLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  attName: {
    fontSize: 12,
    fontWeight: '500',
    flex: 1,
  },
  handlerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 14,
  },
  handlerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  handlerLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  handlerValue: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 1,
  },
  reassignBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  reassignBtnText: {
    fontSize: 11,
    fontWeight: '600',
  },
  feedbackCard: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 14,
  },
  feedbackTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  feedbackTitle: {
    fontSize: 12,
    fontWeight: '700',
  },
  starsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  feedbackComment: {
    fontSize: 12,
    fontStyle: 'italic',
  },
  loaderWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
  },
  loaderText: {
    fontSize: 12,
  },
  emptyCommentsBox: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
  },
  emptyCommentsText: {
    fontSize: 12,
    textAlign: 'center',
  },
  commentsList: {
    gap: 10,
  },
  commentBubble: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  commentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  commentAuthorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  commentAuthor: {
    fontSize: 12,
    fontWeight: '700',
  },
  roleTag: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  roleTagText: {
    color: '#ffffff',
    fontSize: 9,
    fontWeight: '700',
  },
  commentDate: {
    fontSize: 10,
  },
  commentBody: {
    fontSize: 12,
    lineHeight: 17,
  },
  commentAttachments: {
    marginTop: 6,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  commentAttPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: 'rgba(99, 102, 241, 0.1)',
  },
  commentAttText: {
    fontSize: 11,
    color: '#6366f1',
    maxWidth: 150,
  },
  composerWrap: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 8,
    borderTopWidth: 1,
  },
  attachedPreviewPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    marginBottom: 6,
    alignSelf: 'flex-start',
  },
  attachedPreviewName: {
    fontSize: 11,
    maxWidth: 200,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  attachBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  commentInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 19,
    paddingHorizontal: 14,
    paddingVertical: 8,
    fontSize: 12,
    maxHeight: 70,
  },
  sendBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  primaryActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 46,
    borderRadius: 12,
  },
  primaryActionBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
});
