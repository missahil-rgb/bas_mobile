// Breadcrumb: bas_mobile/src/components/admin/clientDelegation/AdminClientTaskDetailModal.tsx

import React, { useMemo, useState } from 'react';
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
  Linking,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import {
  ConsumerDelegation,
  ConsumerSheet,
  UploadedFileMeta,
  consumerDelegationService,
} from '../../../services/consumerDelegationService';
import { hapticFeedback } from '../../../utils/haptics';
import { downloadFileToDevice } from '../../../utils/fileDownloadHelper';
import { buildFileUrl } from '../../../utils/fileHelper';
import {
  formatDateShort,
  formatDateTimeShort,
  getAssignorDisplayName,
  getClientDisplayName,
  getClientTaskStatusTheme,
  getPriorityColor,
  isClientTaskOverdue,
  resolveSheetForTask,
} from './adminClientDelegationHelpers';

interface AdminClientTaskDetailModalProps {
  visible: boolean;
  task: ConsumerDelegation | null;
  sheets: ConsumerSheet[];
  apiUrl: string;
  token: string;
  canVerify: boolean;
  canDelete: boolean;
  onClose: () => void;
  onVerified: () => void;
  onDelete: (taskId: string) => Promise<void>;
}

const isFileString = (val: unknown): val is string =>
  typeof val === 'string' &&
  (val.startsWith('/uploads/') ||
    val.startsWith('uploads/') ||
    val.startsWith('http://') ||
    val.startsWith('https://') ||
    /\.(pdf|png|jpg|jpeg|webp|doc|docx|xls|xlsx|csv)$/i.test(val));

export const AdminClientTaskDetailModal: React.FC<
  AdminClientTaskDetailModalProps
> = ({
  visible,
  task,
  sheets,
  apiUrl,
  token,
  canVerify,
  canDelete,
  onClose,
  onVerified,
  onDelete,
}) => {
  const { theme, isDark } = useTheme();
  const [feedback, setFeedback] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [downloadingKey, setDownloadingKey] = useState<string | null>(null);

  const resolvedSheet = useMemo(
    () => (task ? resolveSheetForTask(task, sheets) : undefined),
    [task, sheets]
  );

  const customFieldRows = useMemo(() => {
    if (!task?.customData || typeof task.customData !== 'object') return [];
    const fieldLabelMap = new Map<string, string>();
    (resolvedSheet?.fields || []).forEach((f) => {
      if (f.key) fieldLabelMap.set(f.key, f.name);
    });

    return Object.entries(task.customData)
      .filter(([k]) => k !== 'uploadedFile')
      .map(([key, value]) => ({
        key,
        label: fieldLabelMap.get(key) || key.replace(/_/g, ' ').toUpperCase(),
        value,
      }));
  }, [task?.customData, resolvedSheet]);

  if (!task || !visible) return null;

  const overdue = isClientTaskOverdue(task);
  const statusTheme = getClientTaskStatusTheme(task.status, overdue, isDark);
  const prioColor = getPriorityColor(task.priority);
  const isSubmitted = String(task.status || '').toUpperCase() === 'SUBMITTED';
  const uploadedFile: UploadedFileMeta | undefined =
    task.customData?.uploadedFile?.path
      ? task.customData.uploadedFile
      : undefined;

  const clientName = getClientDisplayName(task.assignee);
  const assignorName = getAssignorDisplayName(task.assignor);

  const handleOpenAttachment = async (
    key: string,
    pathOrUrl: string,
    fileName?: string
  ) => {
    setDownloadingKey(key);
    hapticFeedback.selection();
    try {
      await downloadFileToDevice({
        urlOrPath: pathOrUrl,
        fileName,
        apiUrl,
        token,
      });
    } catch (err: any) {
      const url = buildFileUrl(pathOrUrl, apiUrl);
      if (url) {
        Linking.openURL(url).catch(() =>
          Alert.alert('File Error', err?.message || 'Unable to open file.')
        );
      } else {
        Alert.alert('File Error', err?.message || 'Unable to download file.');
      }
    } finally {
      setDownloadingKey(null);
    }
  };

  const handleVerify = async (approved: boolean) => {
    if (!approved && !feedback.trim()) {
      Alert.alert(
        'Feedback Required',
        'Please provide a reason when returning this task to the client.'
      );
      return;
    }

    setSubmitting(true);
    hapticFeedback.medium();
    try {
      await consumerDelegationService.verifyDelegation(
        apiUrl,
        token,
        task.id,
        approved,
        feedback.trim() || undefined
      );
      hapticFeedback.success();
      Alert.alert(
        approved ? 'Approved!' : 'Returned!',
        approved
          ? 'Task approved and marked COMPLETED.'
          : 'Task returned to the client.'
      );
      setFeedback('');
      onVerified();
      onClose();
    } catch (err: any) {
      hapticFeedback.error();
      Alert.alert(
        'Action Failed',
        err?.message || 'Could not verify submission.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const confirmDelete = () => {
    hapticFeedback.medium();
    Alert.alert(
      'Delete Task?',
      `This action cannot be undone. Are you sure you want to permanently delete "${task.title}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setDeleting(true);
            try {
              await onDelete(task.id);
              onClose();
            } finally {
              setDeleting(false);
            }
          },
        },
      ]
    );
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={() => {
        if (!submitting && !deleting) onClose();
      }}
      statusBarTranslucent
    >
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={() => {
            if (!submitting && !deleting) onClose();
          }}
        >
          <View style={styles.backdropBg} />
        </TouchableOpacity>

        <View
          style={[
            styles.sheet,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
        >
          <View style={styles.handleWrapper}>
            <View
              style={[
                styles.handle,
                { backgroundColor: isDark ? '#333333' : '#cbd5e1' },
              ]}
            />
          </View>

          <View
            style={[
              styles.header,
              { borderBottomColor: isDark ? '#262626' : '#e2e8f0' },
            ]}
          >
            <View style={styles.headerLeft}>
              <View
                style={[
                  styles.headerIconBox,
                  {
                    backgroundColor: isSubmitted
                      ? primaryAlpha(0.14)
                      : 'rgba(59,130,246,0.14)',
                  },
                ]}
              >
                <Feather
                  name={isSubmitted ? 'check-square' : 'eye'}
                  size={18}
                  color={isSubmitted ? Brand.orange : '#2563eb'}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  style={[styles.headerTitle, { color: theme.text }]}
                  numberOfLines={1}
                >
                  {isSubmitted ? 'Verify Submission' : 'Task Details'}
                </Text>
              </View>
            </View>

            <View style={styles.headerActions}>
              {canDelete ? (
                <TouchableOpacity
                  onPress={confirmDelete}
                  disabled={submitting || deleting}
                  style={[
                    styles.headerIconBtn,
                    { backgroundColor: isDark ? '#1c1c1c' : '#fef2f2' },
                  ]}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  {deleting ? (
                    <ActivityIndicator size="small" color="#ef4444" />
                  ) : (
                    <Feather name="trash-2" size={16} color="#ef4444" />
                  )}
                </TouchableOpacity>
              ) : null}

              <TouchableOpacity
                onPress={onClose}
                disabled={submitting || deleting}
                style={[
                  styles.headerIconBtn,
                  { backgroundColor: isDark ? '#222222' : '#f1f5f9' },
                ]}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Feather
                  name="x"
                  size={18}
                  color={isDark ? '#d4d4d4' : '#475569'}
                />
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView
            style={styles.scrollArea}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* Title + Badges */}
            <View
              style={[
                styles.titleBanner,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <View style={styles.badgesRow}>
                <View
                  style={[
                    styles.tagBadge,
                    {
                      backgroundColor: statusTheme.bg,
                      borderColor: statusTheme.border,
                    },
                  ]}
                >
                  <Text
                    style={[styles.tagBadgeText, { color: statusTheme.color }]}
                  >
                    {statusTheme.label}
                  </Text>
                </View>

                <View
                  style={[
                    styles.tagBadge,
                    {
                      backgroundColor: isDark ? '#222222' : '#ffffff',
                      borderColor: isDark ? '#333333' : '#e2e8f0',
                    },
                  ]}
                >
                  <View
                    style={[styles.prioDot, { backgroundColor: prioColor }]}
                  />
                  <Text style={[styles.tagBadgeText, { color: prioColor }]}>
                    {task.priority} Priority
                  </Text>
                </View>
              </View>

              <Text style={[styles.taskTitle, { color: theme.text }]}>
                {task.title}
              </Text>
              {task.description ? (
                <Text
                  style={[styles.descText, { color: theme.textSecondary }]}
                >
                  {task.description}
                </Text>
              ) : (
                <Text style={[styles.noDesc, { color: theme.textMuted }]}>
                  No description provided.
                </Text>
              )}
            </View>

            {/* Metadata Grid matching VerifyTaskModal */}
            <View style={styles.infoGrid}>
              <View
                style={[
                  styles.infoCell,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <Text style={[styles.infoLabel, { color: theme.textMuted }]}>
                  TEMPLATE
                </Text>
                <Text
                  style={[styles.infoVal, { color: theme.text }]}
                  numberOfLines={1}
                >
                  {resolvedSheet?.name || 'Custom Task (No Template)'}
                </Text>
              </View>

              <View
                style={[
                  styles.infoCell,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <Text style={[styles.infoLabel, { color: theme.textMuted }]}>
                  ASSIGNED TO CLIENT
                </Text>
                <Text
                  style={[styles.infoVal, { color: Brand.orange }]}
                  numberOfLines={1}
                >
                  {clientName}
                </Text>
              </View>

              <View
                style={[
                  styles.infoCell,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <Text style={[styles.infoLabel, { color: theme.textMuted }]}>
                  CREATED BY
                </Text>
                <Text
                  style={[styles.infoVal, { color: theme.text }]}
                  numberOfLines={1}
                >
                  {assignorName}
                </Text>
              </View>

              <View
                style={[
                  styles.infoCell,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <Text style={[styles.infoLabel, { color: theme.textMuted }]}>
                  DUE DATE
                </Text>
                <Text
                  style={[
                    styles.infoVal,
                    { color: overdue ? '#ef4444' : theme.text },
                  ]}
                >
                  {formatDateShort(task.dueDate)}
                </Text>
              </View>
            </View>

            <Text style={[styles.createdMeta, { color: theme.textMuted }]}>
              Created At: {formatDateTimeShort(task.createdAt)}
            </Text>

            {/* Submitted Form Data */}
            {customFieldRows.length > 0 && (
              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: theme.textMuted }]}>
                  SUBMITTED FORM DATA
                </Text>
                <View
                  style={[
                    styles.dataBox,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                >
                  {customFieldRows.map((row, idx) => {
                    const filePath =
                      row.value &&
                      typeof row.value === 'object' &&
                      (row.value as any).path
                        ? String((row.value as any).path)
                        : isFileString(row.value)
                          ? row.value
                          : null;

                    return (
                      <View
                        key={row.key}
                        style={[
                          styles.dataRow,
                          idx < customFieldRows.length - 1 && {
                            borderBottomWidth: StyleSheet.hairlineWidth,
                            borderBottomColor: isDark ? '#262626' : '#e2e8f0',
                          },
                        ]}
                      >
                        <Text
                          style={[styles.dataKey, { color: theme.textMuted }]}
                        >
                          {row.label}
                        </Text>

                        {filePath ? (
                          <TouchableOpacity
                            style={styles.inlineFileBtn}
                            onPress={() =>
                              handleOpenAttachment(
                                row.key,
                                filePath,
                                (row.value as any)?.filename
                              )
                            }
                            disabled={downloadingKey === row.key}
                          >
                            {downloadingKey === row.key ? (
                              <ActivityIndicator
                                size="small"
                                color={Brand.orange}
                              />
                            ) : (
                              <>
                                <Feather
                                  name="download"
                                  size={13}
                                  color={Brand.orange}
                                />
                                <Text style={styles.inlineFileBtnText}>
                                  {(row.value as any)?.filename ||
                                    'Download Attachment'}
                                </Text>
                              </>
                            )}
                          </TouchableOpacity>
                        ) : (
                          <Text style={[styles.dataVal, { color: theme.text }]}>
                            {typeof row.value === 'boolean'
                              ? row.value
                                ? 'Yes'
                                : 'No'
                              : row.value !== undefined &&
                                  row.value !== null &&
                                  row.value !== ''
                                ? String(row.value)
                                : 'Not provided'}
                          </Text>
                        )}
                      </View>
                    );
                  })}
                </View>
              </View>
            )}

            {/* Attached File */}
            {uploadedFile ? (
              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: theme.textMuted }]}>
                  ATTACHED FILE
                </Text>
                <TouchableOpacity
                  style={[
                    styles.attachmentCard,
                    {
                      backgroundColor: isDark
                        ? 'rgba(59,130,246,0.12)'
                        : '#eff6ff',
                      borderColor: isDark
                        ? 'rgba(59,130,246,0.35)'
                        : '#bfdbfe',
                    },
                  ]}
                  onPress={() =>
                    handleOpenAttachment(
                      'uploadedFile',
                      uploadedFile.path,
                      uploadedFile.filename
                    )
                  }
                  disabled={downloadingKey === 'uploadedFile'}
                  activeOpacity={0.8}
                >
                  <View style={styles.attachmentIcon}>
                    <Feather name="paperclip" size={16} color="#2563eb" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[
                        styles.attachmentName,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                      numberOfLines={1}
                    >
                      {uploadedFile.filename || 'Attached File'}
                    </Text>
                    <Text style={styles.attachmentHint}>Download File</Text>
                  </View>
                  {downloadingKey === 'uploadedFile' ? (
                    <ActivityIndicator size="small" color="#2563eb" />
                  ) : (
                    <Feather name="download" size={16} color="#2563eb" />
                  )}
                </TouchableOpacity>
              </View>
            ) : null}

            {/* Feedback & Verify Decision (only when SUBMITTED) */}
            {isSubmitted && canVerify ? (
              <View
                style={[
                  styles.verifyBox,
                  {
                    backgroundColor: isDark
                      ? primaryAlpha(0.08)
                      : Brand.orangeBg,
                    borderColor: isDark
                      ? primaryAlpha(0.28)
                      : '#fed7aa',
                  },
                ]}
              >
                <Text style={[styles.verifyBoxTitle, { color: theme.text }]}>
                  Feedback
                </Text>
                <Text
                  style={[styles.verifyBoxSub, { color: theme.textSecondary }]}
                >
                  Required if returning task
                </Text>

                <TextInput
                  style={[
                    styles.feedbackInput,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                      color: theme.text,
                      borderColor: isDark ? '#2e2e2e' : '#fed7aa',
                    },
                  ]}
                  placeholder="Provide feedback or reasons for returning the task to the client..."
                  placeholderTextColor={theme.textMuted}
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                  value={feedback}
                  onChangeText={setFeedback}
                />

                <View style={styles.decisionRow}>
                  <TouchableOpacity
                    style={[
                      styles.returnBtn,
                      {
                        backgroundColor: isDark ? '#1f1212' : '#fef2f2',
                        opacity: submitting ? 0.6 : 1,
                      },
                    ]}
                    disabled={submitting}
                    onPress={() => handleVerify(false)}
                  >
                    {submitting ? (
                      <ActivityIndicator size="small" color="#dc2626" />
                    ) : (
                      <>
                        <Feather name="rotate-ccw" size={14} color="#dc2626" />
                        <Text style={styles.returnBtnText}>Return</Text>
                      </>
                    )}
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.approveBtn,
                      { opacity: submitting ? 0.6 : 1 },
                    ]}
                    disabled={submitting}
                    onPress={() => handleVerify(true)}
                  >
                    {submitting ? (
                      <ActivityIndicator size="small" color="#ffffff" />
                    ) : (
                      <>
                        <Feather
                          name="check-circle"
                          size={14}
                          color="#ffffff"
                        />
                        <Text style={styles.approveBtnText}>
                          Approve & Complete
                        </Text>
                      </>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            ) : null}
          </ScrollView>

          {(!isSubmitted || !canVerify) && (
            <View
              style={[
                styles.footerBar,
                { borderTopColor: isDark ? '#262626' : '#e2e8f0' },
              ]}
            >
              <TouchableOpacity
                style={[
                  styles.closeFooterBtn,
                  { backgroundColor: isDark ? '#222222' : '#f1f5f9' },
                ]}
                onPress={onClose}
              >
                <Text
                  style={[
                    styles.closeFooterBtnText,
                    { color: isDark ? '#e5e5e5' : '#334155' },
                  ]}
                >
                  Close
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdropBg: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    maxHeight: '92%',
    minHeight: '58%',
    overflow: 'hidden',
  },
  handleWrapper: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginRight: 10,
  },
  headerIconBox: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerIconBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    padding: 18,
    paddingBottom: 32,
  },
  titleBanner: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    marginBottom: 14,
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  tagBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderRadius: 7,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  tagBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  prioDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  taskTitle: {
    fontSize: 17,
    fontWeight: '800',
    lineHeight: 23,
    marginBottom: 6,
  },
  descText: {
    fontSize: 13,
    lineHeight: 19,
  },
  noDesc: {
    fontSize: 12.5,
    fontStyle: 'italic',
  },
  infoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 10,
  },
  infoCell: {
    width: '48.2%',
    borderRadius: 12,
    borderWidth: 1,
    padding: 11,
  },
  infoLabel: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.4,
    marginBottom: 3,
  },
  infoVal: {
    fontSize: 13,
    fontWeight: '700',
  },
  createdMeta: {
    fontSize: 11,
    fontWeight: '500',
    marginBottom: 16,
  },
  section: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  attachmentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
  },
  attachmentIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: 'rgba(37,99,235,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  attachmentName: {
    fontSize: 13,
    fontWeight: '700',
  },
  attachmentHint: {
    fontSize: 11,
    color: '#2563eb',
    fontWeight: '600',
    marginTop: 2,
  },
  dataBox: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
  },
  dataRow: {
    paddingVertical: 10,
  },
  dataKey: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.3,
    marginBottom: 3,
  },
  dataVal: {
    fontSize: 13,
    fontWeight: '600',
  },
  inlineFileBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  inlineFileBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Brand.orange,
  },
  verifyBox: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    marginTop: 4,
  },
  verifyBoxTitle: {
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 2,
  },
  verifyBoxSub: {
    fontSize: 11.5,
    marginBottom: 10,
  },
  feedbackInput: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    minHeight: 76,
    marginBottom: 12,
  },
  decisionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  returnBtn: {
    flex: 1,
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(220,38,38,0.35)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  returnBtnText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#dc2626',
  },
  approveBtn: {
    flex: 1.4,
    height: 42,
    borderRadius: 10,
    backgroundColor: '#10b981',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  approveBtnText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#ffffff',
  },
  footerBar: {
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderTopWidth: 1,
  },
  closeFooterBtn: {
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeFooterBtnText: {
    fontSize: 13.5,
    fontWeight: '800',
  },
});
