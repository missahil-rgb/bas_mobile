// Breadcrumb: bas_mobile/src/components/admin/video/AdminVideoDetailModal.tsx

import React, { useState, useEffect, useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  Platform,
  ActivityIndicator,
  Animated,
  PanResponder,
  Share,
  Linking,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { hapticFeedback } from '../../../utils/haptics';
import { copyTextToClipboard } from '../../../utils/clipboardHelper';
import {
  VideoMeetingRecord,
  adminVideoService,
  mergeMeetingWithInsights,
  formatMeetingDateTime,
  formatDuration,
  getMeetingHostName,
  getMeetingSourceTheme,
  getMeetingStatusTheme,
  isMeetingPast,
} from './adminVideoService';

export interface AdminVideoDetailModalProps {
  visible: boolean;
  meeting: VideoMeetingRecord | null;
  onClose: () => void;
  apiUrl: string;
  token: string;
  canEdit?: boolean;
  canDelete?: boolean;
  participantNameMap?: Record<string, string>;
  onReschedule: (meeting: VideoMeetingRecord) => void;
  onDeleted: (id: string) => void;
  onUpdated?: (meeting: VideoMeetingRecord) => void;
}

export const AdminVideoDetailModal: React.FC<AdminVideoDetailModalProps> = ({
  visible,
  meeting,
  onClose,
  apiUrl,
  token,
  canEdit = false,
  canDelete = false,
  participantNameMap = {},
  onReschedule,
  onDeleted,
  onUpdated,
}) => {
  const { isDark } = useTheme();
  const [detailed, setDetailed] = useState<VideoMeetingRecord | null>(meeting);
  const [refreshingInsights, setRefreshingInsights] = useState(false);
  const [insightsError, setInsightsError] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [deletingRecording, setDeletingRecording] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const {
    translateY,
    panResponder,
    closeWithAnimation,
    handleBackdropPress,
    handleScroll,
    handleScrollEndDrag,
  } = useBottomSheetDismiss({ visible, onClose });

  const headerPanResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onStartShouldSetPanResponderCapture: () => false,
        onMoveShouldSetPanResponder: (_, g) =>
          g.dy > 8 && Math.abs(g.dy) > Math.abs(g.dx),
        onMoveShouldSetPanResponderCapture: () => false,
        onPanResponderMove: (_, g) => {
          if (g.dy > 0) translateY.setValue(g.dy);
        },
        onPanResponderRelease: (_, g) => {
          if (g.dy > 45 || g.vy > 0.3) {
            closeWithAnimation();
          } else {
            Animated.spring(translateY, {
              toValue: 0,
              bounciness: 3,
              speed: 16,
              useNativeDriver: true,
            }).start();
          }
        },
      }),
    [translateY, closeWithAnimation]
  );

  useEffect(() => {
    setDetailed(meeting);
    setInsightsError('');
    if (!visible || !meeting?.id || !apiUrl || !token) return;

    let active = true;
    adminVideoService
      .getMeetingById(apiUrl, token, meeting.id)
      .then((fresh) => {
        if (!active || !fresh) return;
        setDetailed(fresh);

        const past = isMeetingPast(fresh);
        if (fresh.zoomMeetingId && past) {
          setRefreshingInsights(true);
          adminVideoService
            .getPastMeetingInsights(apiUrl, token, fresh.zoomMeetingId)
            .then((insights) => {
              if (!active) return;
              const merged = mergeMeetingWithInsights(fresh, insights);
              setDetailed(merged);
              onUpdated?.(merged);
            })
            .catch((err: any) => {
              if (!active) return;
              setInsightsError(err?.message || '');
            })
            .finally(() => {
              if (active) setRefreshingInsights(false);
            });
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [visible, meeting?.id, apiUrl, token]);

  const current = detailed || meeting;

  const invitedNames = useMemo(() => {
    if (!current) return [];
    const seen = new Set<string>();
    const list: string[] = [];

    for (const p of current.participants || []) {
      const pid = String(p.userId || p.id || '');
      if (pid) {
        if (seen.has(pid)) continue;
        seen.add(pid);
      }
      const resolved =
        (pid && participantNameMap[pid]) ||
        (p.employeeId && participantNameMap[String(p.employeeId)]) ||
        (p.clientId && participantNameMap[String(p.clientId)]) ||
        (p.name && p.name !== 'Unknown Participant' ? p.name.trim() : '');
      if (resolved) list.push(resolved);
    }

    if (current.participantId) {
      const legacyId = String(current.participantId);
      if (!seen.has(legacyId)) {
        seen.add(legacyId);
        const mapped = participantNameMap[legacyId];
        if (mapped) list.push(mapped);
      }
    }

    return list;
  }, [current, participantNameMap]);

  if (!current) return null;

  const statusTheme = getMeetingStatusTheme(current);
  const sourceTheme = getMeetingSourceTheme(current.source);
  const past = isMeetingPast(current);
  const isCancelled = (current.status || '').toUpperCase() === 'CANCELLED';
  const showJoin =
    Boolean(current.startUrl || current.joinUrl) && !past && !isCancelled;

  const aiObj =
    typeof current.aiSummary === 'object' && current.aiSummary !== null
      ? current.aiSummary
      : null;
  const aiSections = Array.isArray(aiObj?.summarySections)
    ? aiObj.summarySections
    : [];
  const aiOverview = aiObj?.summaryOverview || '';
  const aiDetailsText =
    aiObj?.summaryDetails ||
    (typeof current.aiSummary === 'string' ? current.aiSummary : '');
  const aiNextSteps = Array.isArray(aiObj?.nextSteps) && aiObj.nextSteps.length > 0
    ? aiObj.nextSteps
    : Array.isArray(current.aiNextSteps)
      ? current.aiNextSteps
      : [];

  const hasAiSummary =
    Boolean(aiOverview) ||
    Boolean(aiDetailsText) ||
    aiSections.length > 0 ||
    aiNextSteps.length > 0;

  const hasRecording = Boolean(
    current.recordingUrl ||
      current.recordingDownloadUrl ||
      current.recordings?.shareUrl ||
      current.recordings?.videoDownload
  );
  const hasTranscript = Boolean(
    current.recordings?.transcriptDownload || current.chatLogUrl
  );
  const hasAudio = Boolean(current.recordings?.audioDownload);

  const handleCopy = async (key: string, val?: string | null) => {
    if (!val) return;
    hapticFeedback.selection();
    const ok = await copyTextToClipboard(val);
    if (ok) {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    }
  };

  const handleShare = async () => {
    hapticFeedback.selection();
    const msg = [
      `Video Meeting: ${current.title || 'Instant Consultation'}`,
      `Scheduled: ${formatMeetingDateTime(current.scheduledAt, current.timezone)} (${current.timezone || 'Asia/Kolkata'})`,
      `Host: ${getMeetingHostName(current)}`,
      current.zoomMeetingId ? `Zoom ID: ${current.zoomMeetingId}` : '',
      current.zoomPassword ? `Passcode: ${current.zoomPassword}` : '',
      current.joinUrl ? `Join Link: ${current.joinUrl}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    try {
      await Share.share({
        title: current.title || 'Video Meeting Invite',
        message: msg,
      });
    } catch {}
  };

  const handleRefreshInsights = async () => {
    if (!current.zoomMeetingId) return;
    hapticFeedback.selection();
    setRefreshingInsights(true);
    setInsightsError('');
    try {
      const insights = await adminVideoService.getPastMeetingInsights(
        apiUrl,
        token,
        current.zoomMeetingId
      );
      const merged = mergeMeetingWithInsights(current, insights);
      setDetailed(merged);
      onUpdated?.(merged);
    } catch (err: any) {
      setInsightsError(err?.message || 'Unable to refresh insights right now.');
    } finally {
      setRefreshingInsights(false);
    }
  };

  const handleOpenLink = async (url?: string | null, label = 'link') => {
    if (!url) {
      Alert.alert('Unavailable', `No ${label} available.`);
      return;
    }
    hapticFeedback.selection();
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert('Error', `Could not open ${label}.`);
    }
  };

  const handleDeleteMeeting = () => {
    hapticFeedback.selection();
    Alert.alert(
      'Delete / Cancel Meeting',
      current.source === 'ZOOM_SYNC'
        ? 'Deleting this record removes it permanently from the Zoom Portal. Proceed?'
        : 'Cancel and remove this scheduled meeting from BAS and Zoom?',
      [
        { text: 'Keep', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setDeleting(true);
            try {
              await adminVideoService.deleteMeetingFully(apiUrl, token, current.id);
              hapticFeedback.success();
              onDeleted(current.id);
              closeWithAnimation();
            } catch (err: any) {
              hapticFeedback.error();
              Alert.alert('Failed', err?.message || 'Unable to delete meeting.');
            } finally {
              setDeleting(false);
            }
          },
        },
      ]
    );
  };

  const handleDeleteRecording = () => {
    if (!current.zoomMeetingId) return;
    hapticFeedback.selection();
    Alert.alert(
      'Delete Cloud Recording',
      `Permanently delete the Zoom cloud recording for "${current.title || 'this meeting'}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setDeletingRecording(true);
            try {
              await adminVideoService.deleteCloudRecording(
                apiUrl,
                token,
                current.zoomMeetingId!
              );
              hapticFeedback.success();
              const cleared: VideoMeetingRecord = {
                ...current,
                recordingUrl: null,
                recordingDownloadUrl: null,
                chatLogUrl: null,
                recordingPasscode: null,
                recordings: current.recordings
                  ? {
                      ...current.recordings,
                      shareUrl: null,
                      videoDownload: null,
                      audioDownload: null,
                      transcriptDownload: null,
                      chatFileDownload: null,
                      recordingCount: 0,
                    }
                  : null,
              };
              setDetailed(cleared);
              onUpdated?.(cleared);
            } catch (err: any) {
              hapticFeedback.error();
              Alert.alert('Error', err?.message || 'Could not delete recording.');
            } finally {
              setDeletingRecording(false);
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
      animationType="none"
      onRequestClose={closeWithAnimation}
      statusBarTranslucent
    >
      <View style={styles.modalOverlay}>
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={handleBackdropPress}
        />

        <Animated.View
          style={[
            styles.sheetContainer,
            {
              transform: [{ translateY }],
              backgroundColor: isDark ? '#141414' : '#ffffff',
            },
          ]}
          {...panResponder.panHandlers}
        >
          {/* Drag Handle */}
          <View style={styles.handleWrapper} {...headerPanResponder.panHandlers}>
            <View
              style={[
                styles.dragHandle,
                { backgroundColor: isDark ? '#333333' : '#cbd5e1' },
              ]}
            />
          </View>

          {/* Header */}
          <View
            style={[
              styles.headerRow,
              { borderBottomColor: isDark ? '#262626' : '#e2e8f0' },
            ]}
          >
            <View style={{ flex: 1 }}>
              <View style={styles.headerTagRow}>
                <View
                  style={[
                    styles.badgePill,
                    {
                      backgroundColor: isDark
                        ? statusTheme.bgDark
                        : statusTheme.bgLight,
                      borderColor: isDark
                        ? statusTheme.borderDark
                        : statusTheme.borderLight,
                    },
                  ]}
                >
                  <Text
                    style={[styles.badgeText, { color: statusTheme.color }]}
                  >
                    {statusTheme.label.toUpperCase()}
                  </Text>
                </View>

                <View
                  style={[
                    styles.badgePill,
                    {
                      backgroundColor: isDark
                        ? sourceTheme.bgDark
                        : sourceTheme.bgLight,
                      borderColor: isDark
                        ? sourceTheme.borderDark
                        : sourceTheme.borderLight,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.badgeText,
                      { color: isDark ? sourceTheme.darkColor : sourceTheme.color },
                    ]}
                  >
                    {sourceTheme.label.toUpperCase()}
                  </Text>
                </View>
              </View>

              <Text
                style={[
                  styles.headerTitle,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
                numberOfLines={2}
              >
                {current.title || 'Instant Consultation'}
              </Text>
            </View>

            <View style={styles.headerRightActions}>
              <TouchableOpacity
                style={[
                  styles.iconBtn,
                  {
                    backgroundColor: isDark ? '#1f1f1f' : '#f1f5f9',
                    borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                  },
                ]}
                onPress={handleShare}
                activeOpacity={0.7}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                accessibilityLabel="Share meeting details"
              >
                <Feather
                  name="share-2"
                  size={15}
                  color={isDark ? '#d4d4d4' : '#475569'}
                />
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.iconBtn,
                  {
                    backgroundColor: isDark ? '#1f1f1f' : '#f1f5f9',
                    borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                  },
                ]}
                onPress={closeWithAnimation}
                activeOpacity={0.7}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                accessibilityLabel="Close meeting details"
              >
                <Feather
                  name="x"
                  size={16}
                  color={isDark ? '#d4d4d4' : '#475569'}
                />
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView
            style={styles.scrollBody}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
          >
            {/* Primary Call Actions */}
            {(showJoin || (current.zoomMeetingId && past)) && (
              <View style={styles.topActionStrip}>
                {showJoin && (
                  <TouchableOpacity
                    style={[styles.primaryCallBtn, { backgroundColor: Brand.orange }]}
                    onPress={() =>
                      handleOpenLink(current.startUrl || current.joinUrl, 'meeting link')
                    }
                  >
                    <Feather name="video" size={14} color="#ffffff" />
                    <Text style={styles.primaryCallBtnText}>Join Room</Text>
                  </TouchableOpacity>
                )}

              {current.zoomMeetingId && past ? (
                <TouchableOpacity
                  style={[
                    styles.secondaryActionPill,
                    {
                      backgroundColor: isDark ? '#1f1f1f' : '#f8fafc',
                      borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                    },
                  ]}
                  onPress={handleRefreshInsights}
                  disabled={refreshingInsights}
                >
                  {refreshingInsights ? (
                    <ActivityIndicator size={13} color={Brand.orange} />
                  ) : (
                    <Feather name="refresh-cw" size={13} color={Brand.orange} />
                  )}
                  <Text
                    style={[
                      styles.secondaryActionPillText,
                      { color: isDark ? '#e5e5e5' : '#334155' },
                    ]}
                  >
                    {refreshingInsights ? 'Syncing...' : 'Refresh Insights'}
                  </Text>
                </TouchableOpacity>
              ) : null}
              </View>
            )}

            {/* Session Details Card */}
            <View
              style={[
                styles.sectionCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <Text style={styles.sectionHeader}>SESSION DETAILS</Text>

              <View style={styles.detailRow}>
                <Text style={[styles.detailLabel, { color: isDark ? '#8c8c8c' : '#64748b' }]}>
                  Scheduled Time
                </Text>
                <Text style={[styles.detailValue, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                  {formatMeetingDateTime(current.scheduledAt, current.timezone)} ({current.timezone || 'Asia/Kolkata'})
                </Text>
              </View>

              <View style={styles.detailRow}>
                <Text style={[styles.detailLabel, { color: isDark ? '#8c8c8c' : '#64748b' }]}>
                  Host
                </Text>
                <Text style={[styles.detailValue, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                  {getMeetingHostName(current)}
                </Text>
              </View>

              <View style={styles.detailRow}>
                <Text style={[styles.detailLabel, { color: isDark ? '#8c8c8c' : '#64748b' }]}>
                  Zoom Meeting ID
                </Text>
                <TouchableOpacity
                  style={styles.copyInline}
                  onPress={() => handleCopy('zoomId', current.zoomMeetingId)}
                >
                  <Text style={[styles.detailValue, { color: Brand.orange }]}>
                    {current.zoomMeetingId || 'N/A'}
                  </Text>
                  {Boolean(current.zoomMeetingId) && (
                    <Feather
                      name={copiedKey === 'zoomId' ? 'check' : 'copy'}
                      size={12}
                      color={copiedKey === 'zoomId' ? '#10b981' : Brand.orange}
                    />
                  )}
                </TouchableOpacity>
              </View>

              {current.zoomPassword ? (
                <View style={styles.detailRow}>
                  <Text style={[styles.detailLabel, { color: isDark ? '#8c8c8c' : '#64748b' }]}>
                    Passcode
                  </Text>
                  <TouchableOpacity
                    style={styles.copyInline}
                    onPress={() => handleCopy('pass', current.zoomPassword)}
                  >
                    <Text style={[styles.detailValue, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                      {current.zoomPassword}
                    </Text>
                    <Feather
                      name={copiedKey === 'pass' ? 'check' : 'copy'}
                      size={12}
                      color={copiedKey === 'pass' ? '#10b981' : '#64748b'}
                    />
                  </TouchableOpacity>
                </View>
              ) : null}

              {current.actualStartTime ? (
                <View style={styles.detailRow}>
                  <Text style={[styles.detailLabel, { color: isDark ? '#8c8c8c' : '#64748b' }]}>
                    Actual Start / Duration
                  </Text>
                  <Text style={[styles.detailValue, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                    {formatMeetingDateTime(current.actualStartTime, current.timezone)} •{' '}
                    {formatDuration(current.actualDurationMinutes)}
                  </Text>
                </View>
              ) : null}

              {/* Copy Links Row */}
              {Boolean(current.joinUrl || current.startUrl) && (
                <View style={styles.linksRow}>
                  {Boolean(current.joinUrl) && (
                    <TouchableOpacity
                      style={[
                        styles.linkCopyBtn,
                        {
                          backgroundColor: isDark ? '#141414' : '#ffffff',
                          borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                        },
                      ]}
                      onPress={() => handleCopy('join', current.joinUrl)}
                    >
                      <Feather
                        name={copiedKey === 'join' ? 'check' : 'link'}
                        size={12}
                        color={copiedKey === 'join' ? '#10b981' : '#6366f1'}
                      />
                      <Text
                        style={[
                          styles.linkCopyText,
                          { color: copiedKey === 'join' ? '#10b981' : '#6366f1' },
                        ]}
                      >
                        {copiedKey === 'join' ? 'Copied Join URL' : 'Copy Join URL'}
                      </Text>
                    </TouchableOpacity>
                  )}
                  {Boolean(current.startUrl) && (
                    <TouchableOpacity
                      style={[
                        styles.linkCopyBtn,
                        {
                          backgroundColor: isDark ? '#141414' : '#ffffff',
                          borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                        },
                      ]}
                      onPress={() => handleCopy('start', current.startUrl)}
                    >
                      <Feather
                        name={copiedKey === 'start' ? 'check' : 'key'}
                        size={12}
                        color={copiedKey === 'start' ? '#10b981' : Brand.orange}
                      />
                      <Text
                        style={[
                          styles.linkCopyText,
                          { color: copiedKey === 'start' ? '#10b981' : Brand.orange },
                        ]}
                      >
                        {copiedKey === 'start' ? 'Copied Host URL' : 'Copy Host URL'}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              )}
            </View>

            {/* Participants Card */}
            <View
              style={[
                styles.sectionCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <Text style={styles.sectionHeader}>PARTICIPANTS & ATTENDEES</Text>

              {Array.isArray(current.actualAttendees) &&
              current.actualAttendees.length > 0 ? (
                <View style={{ marginBottom: 10 }}>
                  <Text
                    style={[
                      styles.subLabel,
                      { color: isDark ? '#a3a3a3' : '#64748b' },
                    ]}
                  >
                    Actual Attendees (Zoom)
                  </Text>
                  <View style={styles.chipsWrap}>
                    {current.actualAttendees.map((name, idx) => (
                      <View
                        key={`att-${idx}`}
                        style={[
                          styles.chipPill,
                          {
                            backgroundColor: isDark
                              ? 'rgba(16, 185, 129, 0.14)'
                              : '#ecfdf5',
                            borderColor: isDark
                              ? 'rgba(16, 185, 129, 0.3)'
                              : '#a7f3d0',
                          },
                        ]}
                      >
                        <Feather name="check" size={10} color="#10b981" />
                        <Text style={[styles.chipPillText, { color: '#10b981' }]}>
                          {name}
                        </Text>
                      </View>
                    ))}
                  </View>
                </View>
              ) : null}

              <Text
                style={[
                  styles.subLabel,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                Invited Participants
              </Text>
              {invitedNames.length > 0 ? (
                <View style={styles.chipsWrap}>
                  {invitedNames.map((name, idx) => (
                    <View
                      key={`inv-${idx}-${name}`}
                      style={[
                        styles.chipPill,
                        {
                          backgroundColor: isDark
                            ? 'rgba(99, 102, 241, 0.14)'
                            : '#eef2ff',
                          borderColor: isDark
                            ? 'rgba(99, 102, 241, 0.3)'
                            : '#c7d2fe',
                        },
                      ]}
                    >
                      <Text style={[styles.chipPillText, { color: '#6366f1' }]}>
                        {name}
                      </Text>
                    </View>
                  ))}
                </View>
              ) : (
                <Text
                  style={[
                    styles.mutedNote,
                    { color: isDark ? '#737373' : '#94a3b8' },
                  ]}
                >
                  Open invite link or synced externally.
                </Text>
              )}
            </View>

            {/* AI Meeting Intelligence */}
            <View
              style={[
                styles.sectionCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <View style={styles.cardTitleRow}>
                <Feather name="cpu" size={13} color="#8b5cf6" />
                <Text style={[styles.sectionHeader, { marginBottom: 0, color: '#8b5cf6' }]}>
                  AI MEETING INTELLIGENCE
                </Text>
              </View>

              {insightsError ? (
                <Text style={styles.errorBanner}>{insightsError}</Text>
              ) : null}

              {refreshingInsights ? (
                <View style={styles.centerBox}>
                  <ActivityIndicator size="small" color="#8b5cf6" />
                  <Text
                    style={[
                      styles.mutedNote,
                      { color: isDark ? '#a3a3a3' : '#64748b', marginTop: 6 },
                    ]}
                  >
                    Checking Zoom AI summary & recordings...
                  </Text>
                </View>
              ) : hasAiSummary ? (
                <View style={{ gap: 10, marginTop: 8 }}>
                  {aiOverview ? (
                    <View
                      style={[
                        styles.aiBox,
                        {
                          backgroundColor: isDark
                            ? 'rgba(139, 92, 246, 0.1)'
                            : '#f5f3ff',
                          borderColor: isDark
                            ? 'rgba(139, 92, 246, 0.25)'
                            : '#ddd6fe',
                        },
                      ]}
                    >
                      <Text style={styles.aiSubHeading}>Quick Recap</Text>
                      <Text
                        style={[
                          styles.aiBodyText,
                          { color: isDark ? '#e5e5e5' : '#334155' },
                        ]}
                      >
                        {aiOverview}
                      </Text>
                    </View>
                  ) : null}

                  {aiSections.length > 0 ? (
                    aiSections.map((sec, idx) => (
                      <View
                        key={`sec-${idx}`}
                        style={[
                          styles.aiSectionCard,
                          {
                            backgroundColor: isDark ? '#141414' : '#ffffff',
                            borderColor: isDark ? '#262626' : '#e2e8f0',
                          },
                        ]}
                      >
                        {sec.label ? (
                          <Text
                            style={[
                              styles.aiSecTitle,
                              { color: isDark ? '#ffffff' : '#0f172a' },
                            ]}
                          >
                            {sec.label}
                          </Text>
                        ) : null}
                        <Text
                          style={[
                            styles.aiBodyText,
                            { color: isDark ? '#d4d4d4' : '#475569' },
                          ]}
                        >
                          {sec.summary || ''}
                        </Text>
                      </View>
                    ))
                  ) : aiDetailsText ? (
                    <Text
                      style={[
                        styles.aiBodyText,
                        { color: isDark ? '#d4d4d4' : '#475569' },
                      ]}
                    >
                      {aiDetailsText.replace(/[#*]/g, '')}
                    </Text>
                  ) : null}

                  {aiNextSteps.length > 0 && (
                    <View style={{ marginTop: 4, gap: 6 }}>
                      <Text style={styles.aiSubHeading}>Action Items</Text>
                      {aiNextSteps.map((step, i) => (
                        <View
                          key={`step-${i}`}
                          style={[
                            styles.stepRow,
                            {
                              backgroundColor: isDark ? '#141414' : '#ffffff',
                              borderColor: isDark ? '#262626' : '#e2e8f0',
                            },
                          ]}
                        >
                          <View style={styles.stepNum}>
                            <Text style={styles.stepNumText}>{i + 1}</Text>
                          </View>
                          <Text
                            style={[
                              styles.stepText,
                              { color: isDark ? '#e5e5e5' : '#334155' },
                            ]}
                          >
                            {typeof step === 'string'
                              ? step
                              : step?.summary || JSON.stringify(step)}
                          </Text>
                        </View>
                      ))}
                    </View>
                  )}
                </View>
              ) : (
                <Text
                  style={[
                    styles.mutedNote,
                    { color: isDark ? '#737373' : '#94a3b8', marginTop: 8 },
                  ]}
                >
                  {!past
                    ? "Meeting hasn't taken place yet. AI summary and recordings appear after completion."
                    : 'No AI summary available yet (AI Companion may not have been active).'}
                </Text>
              )}
            </View>

            {/* Cloud Recording Card */}
            {(hasRecording || hasTranscript || hasAudio) && (
              <View
                style={[
                  styles.sectionCard,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#0f172a',
                    borderColor: isDark ? '#262626' : '#1e293b',
                  },
                ]}
              >
                <Text style={[styles.sectionHeader, { color: '#94a3b8' }]}>
                  CLOUD RECORDING & ASSETS
                </Text>

                <View style={{ gap: 8 }}>
                  {(current.recordingUrl || current.recordings?.shareUrl) && (
                    <TouchableOpacity
                      style={[
                        styles.recordingBtn,
                        { backgroundColor: '#2563eb' },
                      ]}
                      onPress={() =>
                        handleOpenLink(
                          current.recordingUrl || current.recordings?.shareUrl,
                          'recording'
                        )
                      }
                    >
                      <Feather name="play-circle" size={14} color="#ffffff" />
                      <Text style={styles.recordingBtnText}>
                        Watch Recording
                      </Text>
                    </TouchableOpacity>
                  )}

                  {(current.recordingDownloadUrl ||
                    current.recordings?.videoDownload) && (
                    <TouchableOpacity
                      style={[
                        styles.recordingBtn,
                        { backgroundColor: 'rgba(255,255,255,0.12)' },
                      ]}
                      onPress={() =>
                        handleOpenLink(
                          current.recordingDownloadUrl ||
                            current.recordings?.videoDownload,
                          'MP4 recording'
                        )
                      }
                    >
                      <Feather name="download" size={14} color="#ffffff" />
                      <Text style={styles.recordingBtnText}>Download MP4</Text>
                    </TouchableOpacity>
                  )}

                  {hasAudio && (
                    <TouchableOpacity
                      style={[
                        styles.recordingBtn,
                        { backgroundColor: 'rgba(255,255,255,0.12)' },
                      ]}
                      onPress={() =>
                        handleOpenLink(
                          current.recordings?.audioDownload,
                          'audio recording'
                        )
                      }
                    >
                      <Feather name="headphones" size={14} color="#ffffff" />
                      <Text style={styles.recordingBtnText}>Download Audio</Text>
                    </TouchableOpacity>
                  )}

                  {hasTranscript && (
                    <TouchableOpacity
                      style={[
                        styles.recordingBtn,
                        { backgroundColor: 'rgba(255,255,255,0.12)' },
                      ]}
                      onPress={() =>
                        handleOpenLink(
                          current.recordings?.transcriptDownload ||
                            current.chatLogUrl,
                          'transcript'
                        )
                      }
                    >
                      <Feather name="file-text" size={14} color="#ffffff" />
                      <Text style={styles.recordingBtnText}>Open Transcript</Text>
                    </TouchableOpacity>
                  )}

                  {current.recordingPasscode ? (
                    <Text style={styles.recPasscode}>
                      Passcode: {current.recordingPasscode}
                    </Text>
                  ) : null}

                  <TouchableOpacity
                    style={[
                      styles.recordingBtn,
                      {
                        backgroundColor: 'rgba(239, 68, 68, 0.18)',
                        marginTop: 4,
                      },
                    ]}
                    onPress={handleDeleteRecording}
                    disabled={deletingRecording}
                  >
                    {deletingRecording ? (
                      <ActivityIndicator size={13} color="#fca5a5" />
                    ) : (
                      <Feather name="trash-2" size={14} color="#fca5a5" />
                    )}
                    <Text style={[styles.recordingBtnText, { color: '#fca5a5' }]}>
                      {deletingRecording
                        ? 'Deleting Recording...'
                        : 'Delete Cloud Recording'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* Edit / Delete Actions for upcoming meetings */}
            {!past && !isCancelled && (canEdit || canDelete) ? (
              <View style={styles.manageFooter}>
                {canEdit && (
                  <TouchableOpacity
                    style={[
                      styles.manageBtn,
                      {
                        backgroundColor: isDark
                          ? 'rgba(249, 115, 22, 0.14)'
                          : '#fff7ed',
                        borderColor: isDark
                          ? 'rgba(249, 115, 22, 0.35)'
                          : '#fed7aa',
                      },
                    ]}
                    onPress={() => {
                      closeWithAnimation();
                      setTimeout(() => onReschedule(current), 220);
                    }}
                  >
                    <Feather name="edit-2" size={14} color={Brand.orange} />
                    <Text style={[styles.manageBtnText, { color: Brand.orange }]}>
                      Reschedule Call
                    </Text>
                  </TouchableOpacity>
                )}

                {canDelete && (
                  <TouchableOpacity
                    style={[
                      styles.manageBtn,
                      {
                        backgroundColor: isDark
                          ? 'rgba(239, 68, 68, 0.14)'
                          : '#fef2f2',
                        borderColor: isDark
                          ? 'rgba(239, 68, 68, 0.35)'
                          : '#fecaca',
                      },
                    ]}
                    onPress={handleDeleteMeeting}
                    disabled={deleting}
                  >
                    {deleting ? (
                      <ActivityIndicator size={14} color="#ef4444" />
                    ) : (
                      <Feather name="trash-2" size={14} color="#ef4444" />
                    )}
                    <Text style={[styles.manageBtnText, { color: '#ef4444' }]}>
                      {deleting ? 'Deleting...' : 'Delete Meeting'}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            ) : null}

            <View style={{ height: 32 }} />
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
    paddingBottom: Platform.OS === 'ios' ? 24 : 14,
  },
  handleWrapper: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  dragHandle: {
    width: 38,
    height: 4.5,
    borderRadius: 3,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
    gap: 10,
  },
  headerTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  badgePill: {
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 6,
    borderWidth: 1,
  },
  badgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  headerRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollBody: {
    flexShrink: 1,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 14,
    gap: 12,
  },
  topActionStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  primaryCallBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: 12,
  },
  primaryCallBtnText: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '800',
  },
  secondaryActionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 10.5,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  secondaryActionPillText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  sectionCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
  },
  sectionHeader: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.6,
    color: '#64748b',
    marginBottom: 10,
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  detailRow: {
    marginBottom: 9,
  },
  detailLabel: {
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 2,
  },
  detailValue: {
    fontSize: 13,
    fontWeight: '700',
  },
  copyInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  linksRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 6,
  },
  linkCopyBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 8,
    borderRadius: 9,
    borderWidth: 1,
  },
  linkCopyText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  subLabel: {
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 6,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  chipPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 7,
    borderWidth: 1,
  },
  chipPillText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  mutedNote: {
    fontSize: 12,
    lineHeight: 17,
  },
  errorBanner: {
    fontSize: 11.5,
    color: '#ef4444',
    fontWeight: '600',
    marginTop: 4,
  },
  centerBox: {
    alignItems: 'center',
    paddingVertical: 14,
  },
  aiBox: {
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  aiSubHeading: {
    fontSize: 10.5,
    fontWeight: '800',
    textTransform: 'uppercase',
    color: '#8b5cf6',
    marginBottom: 4,
  },
  aiSectionCard: {
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  aiSecTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    marginBottom: 3,
  },
  aiBodyText: {
    fontSize: 12,
    lineHeight: 18,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 9,
    borderRadius: 10,
    borderWidth: 1,
  },
  stepNum: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: 'rgba(99, 102, 241, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#6366f1',
  },
  stepText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
  },
  recordingBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 10,
    borderRadius: 10,
  },
  recordingBtnText: {
    color: '#ffffff',
    fontSize: 12.5,
    fontWeight: '700',
  },
  recPasscode: {
    color: '#cbd5e1',
    fontSize: 11.5,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 2,
  },
  manageFooter: {
    flexDirection: 'row',
    gap: 10,
  },
  manageBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
  },
  manageBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
});
