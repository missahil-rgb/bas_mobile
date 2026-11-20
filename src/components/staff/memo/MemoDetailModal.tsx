// Breadcrumb: bas_mobile/src/components/staff/memo/MemoDetailModal.tsx

import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Platform,
  ActivityIndicator,
  Alert,
  Linking,
  TextInput,
  Animated,
} from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { WorkMemo, memoService } from './memoService';
import { buildFileUrl } from '../../../utils/fileHelper';
import { downloadMemoAttachment } from './memoDownloadHelper';

export interface MemoDetailModalProps {
  visible: boolean;
  memo: WorkMemo | null;
  onClose: () => void;
  onComplete?: (memoId: string, remarks?: string) => Promise<void>;
  canComplete?: boolean;
  apiUrl?: string;
  token?: string;
}

export const MemoDetailModal: React.FC<MemoDetailModalProps> = ({
  visible,
  memo,
  onClose,
  onComplete,
  canComplete = false,
  apiUrl,
  token,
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

  const [completing, setCompleting] = useState(false);
  const [showRemarksInput, setShowRemarksInput] = useState(false);
  const [remarks, setRemarks] = useState('');

  if (!memo) return null;

  const priorityTheme = memoService.getPriorityTheme(memo.priority);
  const statusTheme = memoService.getStatusTheme(memo.status, memo.dueDate);
  const clientName = memoService.formatClientName(memo);
  const formattedDueDate = memoService.formatDate(memo.dueDate);
  const formattedCreatedAt = memoService.formatDate(memo.createdAt);

  const isCompleted = (memo.status || '').toUpperCase() === 'COMPLETED';
  const now = new Date();
  const isOverdue =
    !isCompleted &&
    memo.dueDate &&
    !isNaN(new Date(memo.dueDate).getTime()) &&
    new Date(memo.dueDate) < now;

  const fileNo = memo.fileNo || memo.client?.fileNo || memo.client?.displayId;
  const clientPhone = memo.client?.phoneNumber || memo.client?.contactNumber;
  const clientEmail = memo.client?.emailId;

  const primaryName = memo.primaryInCharge
    ? `${memo.primaryInCharge.firstName || ''} ${
        memo.primaryInCharge.lastName || ''
      }`.trim() || memo.primaryInCharge.name || 'Not Assigned'
    : 'Not Assigned';

  const secondaryName = memo.secondaryInCharge
    ? `${memo.secondaryInCharge.firstName || ''} ${
        memo.secondaryInCharge.lastName || ''
      }`.trim() || memo.secondaryInCharge.name || 'None'
    : 'None';

  const crmName = memo.assignedCrm
    ? `${memo.assignedCrm.firstName || ''} ${
        memo.assignedCrm.lastName || ''
      }`.trim() || memo.assignedCrm.name || 'None'
    : 'None';

  const pcName = memo.assignedPc
    ? `${memo.assignedPc.firstName || ''} ${
        memo.assignedPc.lastName || ''
      }`.trim() || memo.assignedPc.name || 'None'
    : 'None';

  const handlePhonePress = () => {
    if (clientPhone) {
      Linking.openURL(`tel:${clientPhone}`).catch(() => {
        Alert.alert('Cannot Open Phone', `Unable to call ${clientPhone}`);
      });
    }
  };

  const handleEmailPress = () => {
    if (clientEmail) {
      Linking.openURL(`mailto:${clientEmail}`).catch(() => {
        Alert.alert('Cannot Open Email', `Unable to email ${clientEmail}`);
      });
    }
  };

  const handleOpenFile = (path: string) => {
    const fullUrl = buildFileUrl(path, apiUrl);
    if (fullUrl) {
      Linking.openURL(fullUrl).catch(() => {
        Alert.alert('Error', 'Unable to open file attachment.');
      });
    }
  };

  const handleConfirmComplete = async () => {
    if (!onComplete) return;
    setCompleting(true);
    try {
      await onComplete(memo.id, remarks.trim() || undefined);
      setShowRemarksInput(false);
      setRemarks('');
      closeWithAnimation();
    } catch (err: any) {
      Alert.alert('Completion Error', err.message || 'Failed to complete memo.');
    } finally {
      setCompleting(false);
    }
  };

  const tentativeFees = memo.tentativeFees || 0;
  const advance = memo.advance || 0;
  const balance = Math.max(0, tentativeFees - advance);
  const hasFinancials = tentativeFees > 0 || advance > 0;

  return (
    <Modal
      transparent
      visible={visible}
      animationType="none"
      statusBarTranslucent
      onRequestClose={closeWithAnimation}
    >
      <View style={styles.backdrop}>
        {/* Animated Backdrop Dismiss Touchable */}
        <TouchableOpacity
          style={styles.backdropOverlay}
          activeOpacity={1}
          onPress={handleBackdropPress}
        />

        {/* Mobile Bottom Sheet Card */}
        <Animated.View
          style={[
            styles.bottomSheet,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
              transform: [{ translateY }],
            },
          ]}
          {...panResponder.panHandlers}
        >
          {/* Sheet Grabber Handle */}
          <View style={styles.handleContainer}>
            <View
              style={[
                styles.grabberHandle,
                { backgroundColor: isDark ? '#333333' : '#cbd5e1' },
              ]}
            />
          </View>

          {/* Sheet Header */}
          <View style={styles.sheetHeader}>
            <View style={styles.headerTitleRow}>
              <View
                style={[
                  styles.memoNoTag,
                  {
                    backgroundColor: isDark ? '#1e1e1e' : '#f1f5f9',
                    borderColor: isDark ? '#2c2c2c' : '#e2e8f0',
                  },
                ]}
              >
                <Feather
                  name="file-text"
                  size={12}
                  color={Brand.orange}
                  style={{ marginRight: 4 }}
                />
                <Text
                  style={[
                    styles.memoNoText,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  {memo.memoNo || 'MEMO'}
                </Text>
              </View>

              <View style={styles.headerBadges}>
                {memo.priority && (
                  <View
                    style={[
                      styles.priorityPill,
                      {
                        backgroundColor: priorityTheme.bg,
                        borderColor: priorityTheme.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.priorityText,
                        { color: priorityTheme.color },
                      ]}
                    >
                      {priorityTheme.label}
                    </Text>
                  </View>
                )}

                <View
                  style={[
                    styles.statusPill,
                    {
                      backgroundColor: statusTheme.bg,
                      borderColor: statusTheme.border,
                    },
                  ]}
                >
                  <Feather
                    name={statusTheme.icon}
                    size={10}
                    color={statusTheme.color}
                    style={{ marginRight: 3 }}
                  />
                  <Text
                    style={[styles.statusText, { color: statusTheme.color }]}
                  >
                    {statusTheme.label}
                  </Text>
                </View>
              </View>
            </View>

            <TouchableOpacity
              onPress={closeWithAnimation}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              style={[
                styles.closeBtn,
                { backgroundColor: isDark ? '#222222' : '#f1f5f9' },
              ]}
            >
              <Feather
                name="x"
                size={16}
                color={isDark ? '#d4d4d4' : '#64748b'}
              />
            </TouchableOpacity>
          </View>

          {/* Scrollable Body Content */}
          <ScrollView
            style={styles.sheetBody}
            contentContainerStyle={styles.sheetBodyContent}
            showsVerticalScrollIndicator={false}
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
          >
            {/* Client Profile Card */}
            <View
              style={[
                styles.sectionCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <View style={styles.sectionHeaderRow}>
                <View style={styles.sectionTitleWithIcon}>
                  <Feather
                    name="user-check"
                    size={14}
                    color={Brand.orange}
                    style={{ marginRight: 6 }}
                  />
                  <Text
                    style={[
                      styles.sectionHeading,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    Client Details
                  </Text>
                </View>
                {fileNo && (
                  <View
                    style={[
                      styles.fileTag,
                      {
                        backgroundColor: isDark
                          ? 'rgba(249, 115, 22, 0.12)'
                          : '#fff7ed',
                        borderColor: isDark
                          ? 'rgba(249, 115, 22, 0.28)'
                          : '#fed7aa',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.fileTagText,
                        { color: Brand.orange },
                      ]}
                    >
                      FILE #{fileNo}
                    </Text>
                  </View>
                )}
              </View>

              <Text
                style={[
                  styles.clientMainTitle,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                {clientName}
              </Text>

              {memo.client?.contactPersonName ? (
                <Text
                  style={[
                    styles.contactPersonText,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                >
                  Contact Person: {memo.client.contactPersonName}
                </Text>
              ) : null}

              {/* Direct Communication Quick Actions */}
              {(clientPhone || clientEmail) && (
                <View style={styles.commActionsRow}>
                  {clientPhone ? (
                    <TouchableOpacity
                      style={[
                        styles.commBtn,
                        {
                          backgroundColor: isDark
                            ? 'rgba(16, 185, 129, 0.12)'
                            : '#ecfdf5',
                          borderColor: isDark
                            ? 'rgba(16, 185, 129, 0.28)'
                            : '#a7f3d0',
                        },
                      ]}
                      onPress={handlePhonePress}
                      activeOpacity={0.7}
                    >
                      <Feather name="phone" size={12} color="#10b981" />
                      <Text
                        style={[styles.commBtnText, { color: '#10b981' }]}
                        numberOfLines={1}
                      >
                        {clientPhone}
                      </Text>
                    </TouchableOpacity>
                  ) : null}

                  {clientEmail ? (
                    <TouchableOpacity
                      style={[
                        styles.commBtn,
                        {
                          backgroundColor: isDark
                            ? 'rgba(59, 130, 246, 0.12)'
                            : '#eff6ff',
                          borderColor: isDark
                            ? 'rgba(59, 130, 246, 0.28)'
                            : '#bfdbfe',
                        },
                      ]}
                      onPress={handleEmailPress}
                      activeOpacity={0.7}
                    >
                      <Feather name="mail" size={12} color="#3b82f6" />
                      <Text
                        style={[styles.commBtnText, { color: '#3b82f6' }]}
                        numberOfLines={1}
                      >
                        {clientEmail}
                      </Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              )}
            </View>

            {/* Work Specification Card */}
            <View
              style={[
                styles.sectionCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <View style={styles.sectionHeaderRow}>
                <View style={styles.sectionTitleWithIcon}>
                  <Feather
                    name="briefcase"
                    size={14}
                    color="#a855f7"
                    style={{ marginRight: 6 }}
                  />
                  <Text
                    style={[
                      styles.sectionHeading,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    Work Specifications
                  </Text>
                </View>
                {memo.department?.name && (
                  <View
                    style={[
                      styles.deptBadge,
                      {
                        backgroundColor: isDark ? '#262626' : '#e2e8f0',
                        borderColor: isDark ? '#383838' : '#cbd5e1',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.deptBadgeText,
                        { color: isDark ? '#d4d4d4' : '#475569' },
                      ]}
                    >
                      {memo.department.name}
                    </Text>
                  </View>
                )}
              </View>

              {memo.workType ? (
                <View
                  style={[
                    styles.workTypeLargeBadge,
                    {
                      backgroundColor: isDark
                        ? 'rgba(168, 85, 247, 0.12)'
                        : '#faf5ff',
                      borderColor: isDark
                        ? 'rgba(168, 85, 247, 0.28)'
                        : '#e9d5ff',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.workTypeLargeText,
                      { color: isDark ? '#d8b4fe' : '#7e22ce' },
                    ]}
                  >
                    {memo.workType}
                  </Text>
                </View>
              ) : null}

              {memo.description ? (
                <View style={styles.descBlock}>
                  <Text
                    style={[
                      styles.descLabel,
                      { color: isDark ? '#8c8c8c' : '#64748b' },
                    ]}
                  >
                    DESCRIPTION
                  </Text>
                  <Text
                    style={[
                      styles.descContent,
                      { color: isDark ? '#e5e5e5' : '#334155' },
                    ]}
                  >
                    {memo.description}
                  </Text>
                </View>
              ) : null}

              {memo.specialNotes ? (
                <View
                  style={[
                    styles.specialNotesBlock,
                    {
                      backgroundColor: isDark
                        ? 'rgba(245, 158, 11, 0.08)'
                        : '#fffbeb',
                      borderColor: isDark
                        ? 'rgba(245, 158, 11, 0.22)'
                        : '#fef3c7',
                    },
                  ]}
                >
                  <Feather
                    name="info"
                    size={13}
                    color="#f59e0b"
                    style={{ marginTop: 2, marginRight: 6 }}
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.specialNotesLabel}>SPECIAL NOTES</Text>
                    <Text
                      style={[
                        styles.specialNotesText,
                        { color: isDark ? '#fed7aa' : '#92400e' },
                      ]}
                    >
                      {memo.specialNotes}
                    </Text>
                  </View>
                </View>
              ) : null}

              {memo.systemNotes ? (
                <View
                  style={[
                    styles.specialNotesBlock,
                    {
                      backgroundColor: isDark
                        ? 'rgba(239, 68, 68, 0.08)'
                        : '#fef2f2',
                      borderColor: isDark
                        ? 'rgba(239, 68, 68, 0.22)'
                        : '#fee2e2',
                    },
                  ]}
                >
                  <Feather
                    name="alert-circle"
                    size={13}
                    color="#ef4444"
                    style={{ marginTop: 2, marginRight: 6 }}
                  />
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[
                        styles.specialNotesLabel,
                        { color: '#ef4444' },
                      ]}
                    >
                      SYSTEM AUDIT
                    </Text>
                    <Text
                      style={[
                        styles.specialNotesText,
                        { color: isDark ? '#fca5a5' : '#991b1b' },
                      ]}
                    >
                      {memo.systemNotes}
                    </Text>
                  </View>
                </View>
              ) : null}
            </View>

            {/* Assigned Personnel Matrix */}
            <View
              style={[
                styles.sectionCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <View style={styles.sectionHeaderRow}>
                <View style={styles.sectionTitleWithIcon}>
                  <Feather
                    name="users"
                    size={14}
                    color="#3b82f6"
                    style={{ marginRight: 6 }}
                  />
                  <Text
                    style={[
                      styles.sectionHeading,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    Assigned Personnel
                  </Text>
                </View>
              </View>

              <View style={styles.personnelGrid}>
                {/* Primary In Charge */}
                <View
                  style={[
                    styles.personnelCard,
                    {
                      backgroundColor: isDark ? '#222222' : '#ffffff',
                      borderColor: isDark ? '#2f2f2f' : '#e2e8f0',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.personnelRole,
                      { color: isDark ? '#93c5fd' : '#2563eb' },
                    ]}
                  >
                    PRIMARY IN-CHARGE
                  </Text>
                  <Text
                    style={[
                      styles.personnelName,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                    numberOfLines={1}
                  >
                    {primaryName}
                  </Text>
                </View>

                {/* Secondary In Charge */}
                <View
                  style={[
                    styles.personnelCard,
                    {
                      backgroundColor: isDark ? '#222222' : '#ffffff',
                      borderColor: isDark ? '#2f2f2f' : '#e2e8f0',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.personnelRole,
                      { color: isDark ? '#a3a3a3' : '#64748b' },
                    ]}
                  >
                    SECONDARY IN-CHARGE
                  </Text>
                  <Text
                    style={[
                      styles.personnelName,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                    numberOfLines={1}
                  >
                    {secondaryName}
                  </Text>
                </View>

                {/* Assigned CRM */}
                <View
                  style={[
                    styles.personnelCard,
                    {
                      backgroundColor: isDark ? '#222222' : '#ffffff',
                      borderColor: isDark ? '#2f2f2f' : '#e2e8f0',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.personnelRole,
                      { color: isDark ? '#a3a3a3' : '#64748b' },
                    ]}
                  >
                    ASSIGNED CRM
                  </Text>
                  <Text
                    style={[
                      styles.personnelName,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                    numberOfLines={1}
                  >
                    {crmName}
                  </Text>
                </View>

                {/* Assigned PC */}
                <View
                  style={[
                    styles.personnelCard,
                    {
                      backgroundColor: isDark ? '#222222' : '#ffffff',
                      borderColor: isDark ? '#2f2f2f' : '#e2e8f0',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.personnelRole,
                      { color: isDark ? '#a3a3a3' : '#64748b' },
                    ]}
                  >
                    ASSIGNED PC
                  </Text>
                  <Text
                    style={[
                      styles.personnelName,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                    numberOfLines={1}
                  >
                    {pcName}
                  </Text>
                </View>
              </View>
            </View>

            {/* Financial Details (if present) */}
            {hasFinancials && (
              <View
                style={[
                  styles.sectionCard,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <View style={styles.sectionHeaderRow}>
                  <View style={styles.sectionTitleWithIcon}>
                    <Feather
                      name="dollar-sign"
                      size={14}
                      color="#10b981"
                      style={{ marginRight: 6 }}
                    />
                    <Text
                      style={[
                        styles.sectionHeading,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                    >
                      Commercial Summary
                    </Text>
                  </View>
                  {memo.paymentMode && (
                    <Text
                      style={[
                        styles.paymentModeText,
                        { color: isDark ? '#a3a3a3' : '#64748b' },
                      ]}
                    >
                      Mode: {memo.paymentMode}
                    </Text>
                  )}
                </View>

                <View style={styles.financialRow}>
                  <View style={styles.financialCol}>
                    <Text
                      style={[
                        styles.financialLabel,
                        { color: isDark ? '#8c8c8c' : '#64748b' },
                      ]}
                    >
                      TOTAL FEES
                    </Text>
                    <Text
                      style={[
                        styles.financialValue,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                    >
                      ₹{tentativeFees.toLocaleString('en-IN')}
                    </Text>
                  </View>

                  <View style={styles.financialCol}>
                    <Text
                      style={[
                        styles.financialLabel,
                        { color: isDark ? '#8c8c8c' : '#64748b' },
                      ]}
                    >
                      ADVANCE
                    </Text>
                    <Text
                      style={[
                        styles.financialValue,
                        { color: '#10b981' },
                      ]}
                    >
                      ₹{advance.toLocaleString('en-IN')}
                    </Text>
                  </View>

                  <View style={styles.financialCol}>
                    <Text
                      style={[
                        styles.financialLabel,
                        { color: isDark ? '#8c8c8c' : '#64748b' },
                      ]}
                    >
                      BALANCE
                    </Text>
                    <Text
                      style={[
                        styles.financialValue,
                        { color: balance > 0 ? '#ef4444' : '#10b981' },
                      ]}
                    >
                      ₹{balance.toLocaleString('en-IN')}
                    </Text>
                  </View>
                </View>
              </View>
            )}

            {/* Timeline & Milestones */}
            <View
              style={[
                styles.sectionCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <View style={styles.sectionHeaderRow}>
                <View style={styles.sectionTitleWithIcon}>
                  <Feather
                    name="calendar"
                    size={14}
                    color="#f59e0b"
                    style={{ marginRight: 6 }}
                  />
                  <Text
                    style={[
                      styles.sectionHeading,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    Timeline & Deadlines
                  </Text>
                </View>
              </View>

              <View style={styles.timelineRow}>
                <View style={styles.timelineItem}>
                  <Text
                    style={[
                      styles.timelineLabel,
                      { color: isDark ? '#8c8c8c' : '#64748b' },
                    ]}
                  >
                    DISPATCHED DATE
                  </Text>
                  <Text
                    style={[
                      styles.timelineValue,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    {formattedCreatedAt}
                  </Text>
                </View>

                <View style={styles.timelineItem}>
                  <Text
                    style={[
                      styles.timelineLabel,
                      {
                        color: isOverdue
                          ? '#ef4444'
                          : isDark
                          ? '#8c8c8c'
                          : '#64748b',
                      },
                    ]}
                  >
                    DUE DATE {isOverdue ? '(OVERDUE)' : ''}
                  </Text>
                  <Text
                    style={[
                      styles.timelineValue,
                      {
                        color: isOverdue
                          ? '#ef4444'
                          : isDark
                          ? '#ffffff'
                          : '#0f172a',
                        fontWeight: '800',
                      },
                    ]}
                  >
                    {formattedDueDate}
                  </Text>
                </View>
              </View>
            </View>

            {/* Attachments Section */}
            {memo.attachments && memo.attachments.length > 0 && (
              <View
                style={[
                  styles.sectionCard,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <View style={styles.sectionHeaderRow}>
                  <View style={styles.sectionTitleWithIcon}>
                    <Feather
                      name="paperclip"
                      size={14}
                      color={Brand.orange}
                      style={{ marginRight: 6 }}
                    />
                    <Text
                      style={[
                        styles.sectionHeading,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                    >
                      Attached Documents ({memo.attachments.length})
                    </Text>
                  </View>
                </View>

                <View style={styles.attachmentsList}>
                  {memo.attachments.map((file, idx) => {
                    const fileName =
                      file.split('/').pop() || `Attachment_${idx + 1}`;
                    return (
                      <View
                        key={idx}
                        style={[
                          styles.attachmentItem,
                          {
                            backgroundColor: isDark ? '#222222' : '#ffffff',
                            borderColor: isDark ? '#2f2f2f' : '#e2e8f0',
                          },
                        ]}
                      >
                        <TouchableOpacity
                          style={styles.attachmentLeft}
                          onPress={() => handleOpenFile(file)}
                          activeOpacity={0.7}
                        >
                          <Feather
                            name="file"
                            size={14}
                            color={Brand.orange}
                            style={{ marginRight: 8 }}
                          />
                          <Text
                            style={[
                              styles.attachmentFileName,
                              { color: isDark ? '#ffffff' : '#0f172a' },
                            ]}
                            numberOfLines={1}
                          >
                            {fileName}
                          </Text>
                        </TouchableOpacity>

                        <View style={styles.attachmentActionsRow}>
                          <TouchableOpacity
                            style={styles.attachmentDownloadBtn}
                            onPress={() =>
                              downloadMemoAttachment(
                                file,
                                apiUrl,
                                token,
                                fileName
                              )
                            }
                            activeOpacity={0.6}
                            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                            accessibilityLabel="Download Attachment"
                          >
                            <Feather
                              name="download"
                              size={15}
                              color={isDark ? '#ffffff' : '#000000'}
                            />
                          </TouchableOpacity>

                          <TouchableOpacity
                            style={styles.attachmentAction}
                            onPress={() => handleOpenFile(file)}
                            activeOpacity={0.7}
                          >
                            <Text style={styles.openFileText}>Open</Text>
                            <Feather
                              name="external-link"
                              size={12}
                              color={Brand.orange}
                            />
                          </TouchableOpacity>
                        </View>
                      </View>
                    );
                  })}
                </View>
              </View>
            )}

            {/* Complete Memo Form / Action Block */}
            {!isCompleted && canComplete && onComplete && (
              <View
                style={[
                  styles.completionCard,
                  {
                    backgroundColor: isDark
                      ? 'rgba(16, 185, 129, 0.08)'
                      : '#ecfdf5',
                    borderColor: isDark
                      ? 'rgba(16, 185, 129, 0.28)'
                      : '#a7f3d0',
                  },
                ]}
              >
                <View style={styles.completionHeader}>
                  <Feather
                    name="check-circle"
                    size={16}
                    color="#10b981"
                    style={{ marginRight: 6 }}
                  />
                  <Text style={styles.completionHeading}>
                    Work Order Completion
                  </Text>
                </View>

                {showRemarksInput ? (
                  <View style={styles.remarksForm}>
                    <Text
                      style={[
                        styles.remarksLabel,
                        { color: isDark ? '#d1fae5' : '#065f46' },
                      ]}
                    >
                      Completion Remarks / Handover Notes:
                    </Text>
                    <TextInput
                      style={[
                        styles.remarksInput,
                        {
                          backgroundColor: isDark ? '#141414' : '#ffffff',
                          borderColor: isDark ? '#2d4b3b' : '#6ee7b7',
                          color: isDark ? '#ffffff' : '#0f172a',
                        },
                      ]}
                      placeholder="e.g., Filed successfully with confirmation slip attached..."
                      placeholderTextColor={isDark ? '#6ee7b7' : '#9ca3af'}
                      value={remarks}
                      onChangeText={setRemarks}
                      multiline
                      numberOfLines={3}
                    />

                    <View style={styles.remarksActionsRow}>
                      <TouchableOpacity
                        style={[
                          styles.cancelRemarkBtn,
                          {
                            backgroundColor: isDark ? '#222222' : '#f1f5f9',
                          },
                        ]}
                        onPress={() => setShowRemarksInput(false)}
                      >
                        <Text
                          style={[
                            styles.cancelRemarkText,
                            { color: isDark ? '#a3a3a3' : '#64748b' },
                          ]}
                        >
                          Cancel
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.confirmCompleteBtn}
                        onPress={handleConfirmComplete}
                        disabled={completing}
                        activeOpacity={0.8}
                      >
                        {completing ? (
                          <ActivityIndicator size="small" color="#ffffff" />
                        ) : (
                          <>
                            <Feather
                              name="check"
                              size={14}
                              color="#ffffff"
                              style={{ marginRight: 6 }}
                            />
                            <Text style={styles.confirmCompleteBtnText}>
                              Confirm Complete
                            </Text>
                          </>
                        )}
                      </TouchableOpacity>
                    </View>
                  </View>
                ) : (
                  <TouchableOpacity
                    style={styles.openRemarksBtn}
                    onPress={() => setShowRemarksInput(true)}
                    activeOpacity={0.8}
                  >
                    <Feather
                      name="check-square"
                      size={15}
                      color="#ffffff"
                      style={{ marginRight: 6 }}
                    />
                    <Text style={styles.openRemarksBtnText}>
                      Mark This Memo As Completed
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            )}
          </ScrollView>

          {/* Modal Footer */}
          <View
            style={[
              styles.sheetFooter,
              {
                borderTopColor: isDark
                  ? 'rgba(255, 255, 255, 0.08)'
                  : 'rgba(0, 0, 0, 0.06)',
              },
            ]}
          >
            <TouchableOpacity
              style={[
                styles.closeFooterBtn,
                {
                  backgroundColor: isDark ? '#222222' : '#f1f5f9',
                },
              ]}
              onPress={closeWithAnimation}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.closeFooterBtnText,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                Close
              </Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'flex-end',
  },
  backdropOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  bottomSheet: {
    width: '100%',
    maxHeight: '90%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderBottomWidth: 0,
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.15,
        shadowRadius: 12,
      },
      android: {
        elevation: 8,
      },
    }),
  },
  handleContainer: {
    width: '100%',
    alignItems: 'center',
    paddingVertical: 10,
  },
  grabberHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  memoNoTag: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  memoNoText: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  headerBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  priorityPill: {
    paddingHorizontal: 6,
    paddingVertical: 2.5,
    borderRadius: 6,
    borderWidth: 1,
  },
  priorityText: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 6,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetBody: {
    flexGrow: 0,
  },
  sheetBodyContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
    gap: 12,
  },
  sectionCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  sectionTitleWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionHeading: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  fileTag: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  fileTagText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  clientMainTitle: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.3,
    marginBottom: 2,
  },
  contactPersonText: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 6,
  },
  commActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
  },
  commBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    maxWidth: '100%',
  },
  commBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  deptBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
  },
  deptBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  workTypeLargeBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 10,
    alignSelf: 'flex-start',
  },
  workTypeLargeText: {
    fontSize: 13,
    fontWeight: '800',
  },
  descBlock: {
    marginTop: 4,
  },
  descLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
    marginBottom: 4,
  },
  descContent: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500',
  },
  specialNotesBlock: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderRadius: 10,
    borderWidth: 1,
    padding: 10,
    marginTop: 8,
  },
  specialNotesLabel: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginBottom: 2,
    color: '#f59e0b',
  },
  specialNotesText: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
  },
  personnelGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  personnelCard: {
    width: '48.5%',
    borderRadius: 10,
    borderWidth: 1,
    padding: 8,
  },
  personnelRole: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  personnelName: {
    fontSize: 12,
    fontWeight: '700',
  },
  paymentModeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  financialRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  financialCol: {
    flex: 1,
  },
  financialLabel: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  financialValue: {
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: -0.2,
  },
  timelineRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  timelineItem: {
    flex: 1,
  },
  timelineLabel: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  timelineValue: {
    fontSize: 13,
    fontWeight: '700',
  },
  attachmentsList: {
    gap: 6,
    marginTop: 4,
  },
  attachmentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  attachmentLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 8,
  },
  attachmentFileName: {
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  attachmentActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  attachmentDownloadBtn: {
    padding: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  attachmentAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  openFileText: {
    fontSize: 11,
    fontWeight: '700',
    color: Brand.orange,
  },
  completionCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
  },
  completionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  completionHeading: {
    fontSize: 13,
    fontWeight: '800',
    color: '#059669',
  },
  openRemarksBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#10b981',
    borderRadius: 10,
    paddingVertical: 10,
  },
  openRemarksBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#ffffff',
  },
  remarksForm: {
    gap: 8,
  },
  remarksLabel: {
    fontSize: 11,
    fontWeight: '700',
  },
  remarksInput: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 10,
    fontSize: 12.5,
    minHeight: 65,
    textAlignVertical: 'top',
  },
  remarksActionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
  cancelRemarkBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  cancelRemarkText: {
    fontSize: 12,
    fontWeight: '700',
  },
  confirmCompleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#10b981',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  confirmCompleteBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#ffffff',
  },
  sheetFooter: {
    borderTopWidth: 1,
    padding: 14,
  },
  closeFooterBtn: {
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeFooterBtnText: {
    fontSize: 13.5,
    fontWeight: '800',
  },
});

