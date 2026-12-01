// Breadcrumb: bas_mobile/src/components/admin/video/adminVideoService.ts

import { authFetch } from '../../../utils/authFetch';

export type VideoMeetingScope = 'mine' | 'all';
export type MeetingSource = 'APP' | 'ZOOM_SYNC' | string;
export type VideoMeetingStatusFilter =
  | 'ALL'
  | 'TODAY'
  | 'UPCOMING'
  | 'COMPLETED'
  | 'CANCELLED';
export type VideoMeetingSortKey = 'createdAt' | 'scheduledAt' | 'title';

export interface StorageMetrics {
  usedGB: number;
  totalGB: number;
  percentage: number;
}

export interface MeetingParticipant {
  id?: string;
  userId?: string;
  role?: string | null;
  invitedAt?: string;
  name?: string;
  employeeId?: string | null;
  clientId?: string | null;
}

export interface MeetingHost {
  id?: string;
  name?: string;
  employeeId?: string | null;
  clientId?: string | null;
}

export interface MeetingRecordingFile {
  id?: string;
  recording_type?: string;
  file_type?: string;
  file_extension?: string;
  status?: string;
  file_size?: number;
  play_url?: string | null;
  download_url?: string | null;
  recording_start?: string;
  recording_end?: string;
}

export interface MeetingRecordingsPayload {
  meetingId?: string | number;
  meetingUuid?: string | null;
  shareUrl?: string | null;
  password?: string | null;
  downloadAccessToken?: string | null;
  videoDownload?: string | null;
  audioDownload?: string | null;
  transcriptDownload?: string | null;
  chatFileDownload?: string | null;
  recordingCount?: number;
  files?: MeetingRecordingFile[];
}

export interface MeetingAiSummarySection {
  label?: string | null;
  summary?: string | null;
}

export interface MeetingAiSummaryPayload {
  summaryTitle?: string | null;
  summaryOverview?: string | null;
  summaryDetails?: string | null;
  summaryDocUrl?: string | null;
  summarySections?: MeetingAiSummarySection[];
  nextSteps?: any[];
}

export interface MeetingChatMessage {
  id?: string;
  sender?: string;
  message?: string;
  timestamp?: string;
}

export interface MeetingInsightsResponse {
  zoomMeetingId: string;
  pastMeetingUuid?: string | null;
  actualStartTime?: string | null;
  actualEndTime?: string | null;
  actualDurationMinutes?: number | null;
  status?: string;
  recordings?: MeetingRecordingsPayload | null;
  aiSummary?: MeetingAiSummaryPayload | null;
  chatLog?: MeetingChatMessage[];
  actualAttendees?: string[];
}

export interface VideoMeetingRecord {
  id: string;
  title?: string;
  roomName: string;
  scheduledAt?: string | null;
  timezone?: string;
  status: string;
  source?: MeetingSource;
  zoomMeetingId?: string | null;
  zoomPassword?: string | null;
  startUrl?: string | null;
  joinUrl?: string | null;
  createdBy?: string | null;
  participantId?: string | null;
  createdAt?: string;
  updatedAt?: string;
  actualStartTime?: string | null;
  actualEndTime?: string | null;
  actualDurationMinutes?: number | null;
  recordingUrl?: string | null;
  recordingDownloadUrl?: string | null;
  chatLogUrl?: string | null;
  recordingPasscode?: string | null;
  aiSummary?: string | MeetingAiSummaryPayload | null;
  aiNextSteps?: any[] | null;
  host?: MeetingHost | null;
  hostName?: string;
  participants?: MeetingParticipant[];
  actualAttendees?: string[];
  recordings?: MeetingRecordingsPayload | null;
  chatMessages?: MeetingChatMessage[];
  insightsStatus?: 'idle' | 'loading' | 'processing' | 'ready' | 'error';
  insightsLastSyncedAt?: string | null;
  insightsError?: string | null;
  displayName?: string;
}

export interface VideoMeetingStats {
  total: number;
  upcoming: number;
  completed: number;
  live: number;
  cancelled: number;
  synced: number;
  appScheduled: number;
  today: number;
}

export interface VideoParticipantOption {
  id: string;
  notifyId: string;
  name: string;
  subtitle?: string;
  kind: 'EMPLOYEE' | 'CLIENT';
}

export const DEFAULT_TIMEZONE = 'Asia/Kolkata';

export const TIMEZONE_OPTIONS: { label: string; shortLabel: string; value: string }[] = [
  { label: 'India Standard Time (Asia/Kolkata)', shortLabel: 'IST (Kolkata)', value: 'Asia/Kolkata' },
  { label: 'UAE Standard (Asia/Dubai)', shortLabel: 'GST (Dubai)', value: 'Asia/Dubai' },
  { label: 'UK Time (Europe/London)', shortLabel: 'GMT/BST (London)', value: 'Europe/London' },
  { label: 'Singapore (Asia/Singapore)', shortLabel: 'SGT (Singapore)', value: 'Asia/Singapore' },
  { label: 'US Eastern (America/New_York)', shortLabel: 'ET (New York)', value: 'America/New_York' },
  { label: 'US Pacific (America/Los_Angeles)', shortLabel: 'PT (Los Angeles)', value: 'America/Los_Angeles' },
  { label: 'Coordinated Universal Time (UTC)', shortLabel: 'UTC', value: 'UTC' },
];

export const cleanUrl = (apiUrl: string): string => {
  const trimmed = (apiUrl || '').replace(/\/+$/, '');
  return trimmed.endsWith('/api') ? trimmed : `${trimmed}/api`;
};

const parseResponse = async (res: Response, fallbackMsg: string) => {
  if (res.status === 204) return null;
  const text = await res.text();
  let json: any = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }
  if (!res.ok) {
    if (res.status === 403) {
      throw new Error(json?.message || json?.error || 'Permission denied.');
    }
    const detail =
      json?.errors && Array.isArray(json.errors)
        ? json.errors.map((e: any) => e?.message || e).join(', ')
        : null;
    throw new Error(detail || json?.error || json?.message || fallbackMsg);
  }
  return json;
};

const extractArraySafely = (response: any): any[] => {
  if (!response) return [];
  if (Array.isArray(response)) return response;
  if (Array.isArray(response.data)) return response.data;
  if (Array.isArray(response.employees)) return response.employees;
  if (Array.isArray(response.clients)) return response.clients;
  if (response.data && typeof response.data === 'object') {
    if (Array.isArray(response.data.data)) return response.data.data;
    if (Array.isArray(response.data.employees)) return response.data.employees;
    if (Array.isArray(response.data.clients)) return response.data.clients;
    for (const key of Object.keys(response.data)) {
      if (Array.isArray(response.data[key])) return response.data[key];
    }
  }
  return [];
};

const safeParseJson = (data: any): any => {
  if (typeof data === 'string') {
    try {
      const parsed = JSON.parse(data);
      return safeParseJson(parsed);
    } catch {
      return data;
    }
  }
  if (data && typeof data === 'object') {
    if (Array.isArray(data)) return data.map((item) => safeParseJson(item));
    const out: any = {};
    for (const key of Object.keys(data)) {
      out[key] = safeParseJson(data[key]);
    }
    return out;
  }
  return data;
};

export const normalizeAiSummaryPayload = (rawSummary: any): MeetingAiSummaryPayload | null => {
  if (!rawSummary) return null;
  const parsed = safeParseJson(rawSummary);

  if (Array.isArray(parsed)) {
    return {
      summaryTitle: 'Meeting Summary',
      summaryOverview: '',
      summarySections: parsed,
      nextSteps: [],
      summaryDetails: '',
      summaryDocUrl: null,
    };
  }

  if (typeof parsed === 'object' && parsed !== null) {
    let details =
      parsed.summaryDetails ||
      parsed.summary_details ||
      parsed.overview ||
      parsed.summaryOverview ||
      '';

    let sections = Array.isArray(parsed.summarySections)
      ? parsed.summarySections
      : Array.isArray(parsed.summary_details)
        ? parsed.summary_details
        : Array.isArray(parsed.sections)
          ? parsed.sections
          : [];

    if (typeof details === 'string' && details.trim().startsWith('[')) {
      try {
        const parsedDetails = JSON.parse(details);
        if (Array.isArray(parsedDetails)) {
          sections = parsedDetails;
          details = '';
        }
      } catch {}
    }

    let nextStepsData =
      parsed.nextSteps || parsed.next_steps || parsed.actionItems || [];

    if (typeof nextStepsData === 'string' && nextStepsData.trim().startsWith('[')) {
      try {
        const parsedSteps = JSON.parse(nextStepsData);
        if (Array.isArray(parsedSteps)) {
          nextStepsData = parsedSteps;
        }
      } catch {}
    }

    return {
      summaryTitle: parsed.summaryTitle || parsed.summary_title || parsed.title || '',
      summaryOverview:
        parsed.summaryOverview ||
        parsed.summary_overview ||
        (typeof details === 'string' ? details : '') ||
        '',
      summaryDetails: typeof details === 'string' ? details : '',
      summarySections: sections,
      nextSteps: Array.isArray(nextStepsData) ? nextStepsData : [],
      summaryDocUrl: parsed.summaryDocUrl || parsed.summary_doc_url || null,
    };
  }

  return {
    summaryTitle: 'Meeting Summary',
    summaryOverview: String(parsed),
    summaryDetails: String(parsed),
    summarySections: [],
    nextSteps: [],
    summaryDocUrl: null,
  };
};

const normalizeParticipant = (participant: any): MeetingParticipant => ({
  id: participant?.id || participant?.userId || undefined,
  userId: participant?.userId || participant?.id || undefined,
  role: participant?.role ?? null,
  invitedAt: participant?.invitedAt,
  name: participant?.name || 'Unknown Participant',
  employeeId: participant?.employeeId ?? null,
  clientId: participant?.clientId ?? null,
});

const normalizeHost = (
  host: any,
  fallbackCreatedBy?: string | null
): MeetingHost | null => {
  if (!host && !fallbackCreatedBy) return null;
  const hostName =
    typeof host?.name === 'string' && host.name.trim()
      ? host.name.trim()
      : undefined;
  return {
    id: host?.id || fallbackCreatedBy || undefined,
    name: hostName,
    employeeId: host?.employeeId ?? null,
    clientId: host?.clientId ?? null,
  };
};

export const normalizeMeeting = (meeting: any): VideoMeetingRecord => {
  const normalizedHost = normalizeHost(meeting?.host, meeting?.createdBy ?? null);
  const resolvedHostName =
    (typeof normalizedHost?.name === 'string' && normalizedHost.name.trim()) ||
    (typeof meeting?.hostName === 'string' && meeting.hostName.trim()) ||
    (meeting?.source === 'ZOOM_SYNC' ? 'Zoom Dashboard' : 'Admin / Host');

  return {
    ...meeting,
    timezone: meeting?.timezone || DEFAULT_TIMEZONE,
    source: meeting?.source || 'APP',
    createdBy: meeting?.createdBy ?? null,
    aiSummary: normalizeAiSummaryPayload(meeting?.aiSummary),
    aiNextSteps: Array.isArray(meeting?.aiNextSteps) ? meeting.aiNextSteps : [],
    host: normalizedHost,
    hostName: resolvedHostName,
    participants: Array.isArray(meeting?.participants)
      ? meeting.participants.map(normalizeParticipant)
      : [],
    actualAttendees: Array.isArray(meeting?.actualAttendees)
      ? meeting.actualAttendees
      : [],
    recordings: meeting?.recordings ?? null,
    chatMessages: Array.isArray(meeting?.chatMessages) ? meeting.chatMessages : [],
    insightsStatus: meeting?.insightsStatus || 'idle',
    insightsLastSyncedAt: meeting?.insightsLastSyncedAt ?? null,
    insightsError: meeting?.insightsError ?? null,
  };
};

export const mergeMeetingWithInsights = (
  meeting: VideoMeetingRecord,
  insights: MeetingInsightsResponse
): VideoMeetingRecord => {
  const mergedRecordingUrl =
    insights?.recordings?.shareUrl || meeting.recordingUrl || null;
  const mergedRecordingDownloadUrl =
    insights?.recordings?.videoDownload || meeting.recordingDownloadUrl || null;
  const mergedChatLogUrl =
    insights?.recordings?.chatFileDownload ||
    insights?.recordings?.transcriptDownload ||
    meeting.chatLogUrl ||
    null;
  const mergedRecordingPasscode =
    insights?.recordings?.password || meeting.recordingPasscode || null;

  const incomingSummary = normalizeAiSummaryPayload(insights?.aiSummary);
  const existingSummary = normalizeAiSummaryPayload(meeting.aiSummary);

  const mergedAiSummary =
    incomingSummary &&
    (incomingSummary.summaryDetails ||
      incomingSummary.summaryOverview ||
      (incomingSummary.summarySections || []).length > 0 ||
      (incomingSummary.nextSteps || []).length > 0)
      ? incomingSummary
      : existingSummary || null;

  const mergedAiNextSteps =
    Array.isArray(incomingSummary?.nextSteps) &&
    incomingSummary.nextSteps.length > 0
      ? incomingSummary.nextSteps
      : Array.isArray(meeting.aiNextSteps)
        ? meeting.aiNextSteps
        : Array.isArray(existingSummary?.nextSteps)
          ? existingSummary.nextSteps
          : [];

  const hasMaterialInsights =
    Boolean(mergedRecordingUrl) ||
    Boolean(mergedRecordingDownloadUrl) ||
    Boolean(mergedAiSummary?.summaryDetails) ||
    Boolean(mergedAiSummary?.summaryOverview) ||
    Boolean(mergedAiSummary?.summaryDocUrl) ||
    (mergedAiSummary?.summarySections?.length || 0) > 0 ||
    (mergedAiNextSteps?.length || 0) > 0 ||
    Boolean(insights?.actualEndTime) ||
    Boolean(insights?.actualDurationMinutes);

  const existingStatus = String(meeting.status || '').toUpperCase();
  const incomingStatus = String(insights?.status || '').toUpperCase();
  const resolvedStatus =
    existingStatus === 'DONE' ||
    existingStatus === 'COMPLETED' ||
    existingStatus === 'CANCELLED'
      ? existingStatus
      : incomingStatus === 'DONE' || incomingStatus === 'COMPLETED'
        ? incomingStatus
        : meeting.status;

  return normalizeMeeting({
    ...meeting,
    status: resolvedStatus,
    actualStartTime: insights?.actualStartTime || meeting.actualStartTime || null,
    actualEndTime: insights?.actualEndTime || meeting.actualEndTime || null,
    actualDurationMinutes:
      insights?.actualDurationMinutes ?? meeting.actualDurationMinutes ?? null,
    recordingUrl: mergedRecordingUrl,
    recordingDownloadUrl: mergedRecordingDownloadUrl,
    chatLogUrl: mergedChatLogUrl,
    recordingPasscode: mergedRecordingPasscode,
    aiSummary: mergedAiSummary,
    aiNextSteps: mergedAiNextSteps,
    recordings: insights?.recordings || meeting.recordings || null,
    chatMessages: Array.isArray(insights?.chatLog)
      ? insights.chatLog
      : meeting.chatMessages || [],
    actualAttendees: insights?.actualAttendees?.length
      ? insights.actualAttendees
      : meeting.actualAttendees || [],
    insightsStatus: hasMaterialInsights
      ? 'ready'
      : insights?.status === 'PROCESSING'
        ? 'processing'
        : 'ready',
    insightsLastSyncedAt: new Date().toISOString(),
    insightsError: null,
  });
};

// ------------------------------------------------------------------
// Display, Theme & Filter Helpers
// ------------------------------------------------------------------

export const isMeetingPast = (meeting: VideoMeetingRecord): boolean => {
  const s = (meeting.status || '').toUpperCase();
  if (s === 'DONE' || s === 'COMPLETED' || s === 'CANCELLED') return true;
  if (s === 'LIVE') return false;
  if (meeting.actualEndTime) return true;
  if (meeting.scheduledAt) {
    const t = new Date(meeting.scheduledAt).getTime();
    if (!isNaN(t) && t <= Date.now()) return true;
  }
  return false;
};

export const isMeetingToday = (iso?: string | null): boolean => {
  if (!iso) return false;
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return false;
    const now = new Date();
    return (
      d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth() &&
      d.getDate() === now.getDate()
    );
  } catch {
    return false;
  }
};

export const isRejoinAvailable = (meeting: VideoMeetingRecord): boolean => {
  if (!meeting.zoomMeetingId) return false;
  const s = (meeting.status || '').toUpperCase();
  if (s === 'CANCELLED') return false;

  const nowMs = Date.now();
  const oneHourMs = 60 * 60 * 1000;
  const past = isMeetingPast(meeting);

  if (meeting.actualEndTime) {
    return nowMs - new Date(meeting.actualEndTime).getTime() <= oneHourMs;
  }
  if ((s === 'DONE' || s === 'COMPLETED') && meeting.updatedAt) {
    return nowMs - new Date(meeting.updatedAt).getTime() <= oneHourMs;
  }
  if (meeting.scheduledAt && past) {
    return nowMs - new Date(meeting.scheduledAt).getTime() <= 2 * oneHourMs;
  }
  if (meeting.createdAt && past) {
    return nowMs - new Date(meeting.createdAt).getTime() <= 2 * oneHourMs;
  }
  return true;
};

export const getMeetingStatusTheme = (meeting: VideoMeetingRecord) => {
  const s = (meeting.status || '').toUpperCase();
  if (s === 'CANCELLED') {
    return {
      label: 'Cancelled',
      icon: 'x-circle' as const,
      color: '#ef4444',
      bgLight: '#fef2f2',
      bgDark: 'rgba(239, 68, 68, 0.15)',
      borderLight: '#fecaca',
      borderDark: 'rgba(239, 68, 68, 0.35)',
    };
  }
  if (s === 'LIVE') {
    return {
      label: 'Live Now',
      icon: 'radio' as const,
      color: '#10b981',
      bgLight: '#ecfdf5',
      bgDark: 'rgba(16, 185, 129, 0.15)',
      borderLight: '#a7f3d0',
      borderDark: 'rgba(16, 185, 129, 0.35)',
    };
  }
  if (s === 'DONE' || s === 'COMPLETED' || isMeetingPast(meeting)) {
    return {
      label: 'Completed',
      icon: 'check-circle' as const,
      color: '#64748b',
      bgLight: '#f1f5f9',
      bgDark: 'rgba(100, 116, 139, 0.18)',
      borderLight: '#cbd5e1',
      borderDark: 'rgba(100, 116, 139, 0.35)',
    };
  }
  return {
    label: 'Upcoming',
    icon: 'video' as const,
    color: '#3b82f6',
    bgLight: '#eff6ff',
    bgDark: 'rgba(59, 130, 246, 0.15)',
    borderLight: '#bfdbfe',
    borderDark: 'rgba(59, 130, 246, 0.35)',
  };
};

export const getMeetingSourceTheme = (source?: MeetingSource) => {
  if (source === 'ZOOM_SYNC') {
    return {
      label: 'Zoom Sync',
      color: '#d97706',
      darkColor: '#fbbf24',
      bgLight: '#fffbeb',
      bgDark: 'rgba(245, 158, 11, 0.14)',
      borderLight: '#fde68a',
      borderDark: 'rgba(245, 158, 11, 0.32)',
    };
  }
  return {
    label: 'BAS Scheduled',
    color: '#059669',
    darkColor: '#34d399',
    bgLight: '#ecfdf5',
    bgDark: 'rgba(16, 185, 129, 0.14)',
    borderLight: '#a7f3d0',
    borderDark: 'rgba(16, 185, 129, 0.32)',
  };
};

export const getMeetingHostName = (meeting: VideoMeetingRecord): string => {
  if (meeting.host?.name?.trim()) return meeting.host.name.trim();
  if (meeting.hostName?.trim()) return meeting.hostName.trim();
  if (meeting.source === 'ZOOM_SYNC') return 'Zoom Dashboard';
  return 'Admin / Host';
};

export const formatMeetingDateTime = (
  dateValue?: string | null,
  tz: string = DEFAULT_TIMEZONE
): string => {
  if (!dateValue) return 'Instant';
  const d = new Date(dateValue);
  if (isNaN(d.getTime())) return String(dateValue);
  const safeTz = tz || DEFAULT_TIMEZONE;
  try {
    return new Intl.DateTimeFormat('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
      timeZone: safeTz,
    }).format(d);
  } catch {
    try {
      return d.toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      });
    } catch {
      return String(dateValue);
    }
  }
};

export const formatMeetingDateOnly = (
  dateValue?: string | null,
  tz: string = DEFAULT_TIMEZONE
): string => {
  if (!dateValue) return '--';
  const d = new Date(dateValue);
  if (isNaN(d.getTime())) return String(dateValue);
  const safeTz = tz || DEFAULT_TIMEZONE;
  try {
    return new Intl.DateTimeFormat('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      timeZone: safeTz,
    }).format(d);
  } catch {
    try {
      return d.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return String(dateValue);
    }
  }
};

export const formatDuration = (minutes?: number | null): string => {
  if (!minutes || minutes <= 0) return '--';
  if (minutes < 60) return `${minutes} min${minutes === 1 ? '' : 's'}`;
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (!mins) return `${hrs} hr${hrs === 1 ? '' : 's'}`;
  return `${hrs} hr${hrs === 1 ? '' : 's'} ${mins} min${mins === 1 ? '' : 's'}`;
};

export const calculateVideoStats = (
  meetings: VideoMeetingRecord[]
): VideoMeetingStats => {
  let upcoming = 0;
  let completed = 0;
  let live = 0;
  let cancelled = 0;
  let synced = 0;
  let appScheduled = 0;
  let today = 0;

  for (const m of meetings) {
    if (m.source === 'ZOOM_SYNC') synced++;
    else appScheduled++;

    if (isMeetingToday(m.scheduledAt)) today++;

    const s = (m.status || '').toUpperCase();
    if (s === 'CANCELLED') {
      cancelled++;
    } else if (s === 'LIVE') {
      live++;
      upcoming++;
    } else if (isMeetingPast(m)) {
      completed++;
    } else {
      upcoming++;
    }
  }

  return {
    total: meetings.length,
    upcoming,
    completed,
    live,
    cancelled,
    synced,
    appScheduled,
    today,
  };
};

// ------------------------------------------------------------------
// API Client
// ------------------------------------------------------------------

export const adminVideoService = {
  async getMeetings(
    apiUrl: string,
    token: string,
    params?: {
      scope?: VideoMeetingScope;
      status?: string;
      search?: string;
      from?: string;
      to?: string;
      includeCancelled?: boolean;
    }
  ): Promise<VideoMeetingRecord[]> {
    const query = new URLSearchParams();
    if (params?.scope) query.set('scope', params.scope);
    if (params?.status) query.set('status', params.status);
    if (params?.search) query.set('search', params.search);
    if (params?.from) query.set('from', params.from);
    if (params?.to) query.set('to', params.to);
    if (params?.includeCancelled) query.set('includeCancelled', 'true');
    query.set('_t', String(Date.now()));
    const qs = query.toString() ? `?${query.toString()}` : '';

    const res = await authFetch(`${cleanUrl(apiUrl)}/meetings${qs}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        'Cache-Control': 'no-cache',
      },
    });
    const json = await parseResponse(res, 'Failed to fetch video meetings.');
    return extractArraySafely(json).map(normalizeMeeting);
  },

  async getMeetingById(
    apiUrl: string,
    token: string,
    id: string
  ): Promise<VideoMeetingRecord> {
    const res = await authFetch(
      `${cleanUrl(apiUrl)}/meetings/${id}?_t=${Date.now()}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Cache-Control': 'no-cache',
        },
      }
    );
    const json = await parseResponse(res, 'Failed to load meeting details.');
    return normalizeMeeting(json?.data ?? json);
  },

  async startInstantMeeting(
    apiUrl: string,
    token: string
  ): Promise<VideoMeetingRecord> {
    const res = await authFetch(`${cleanUrl(apiUrl)}/meetings/start`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({}),
    });
    const json = await parseResponse(res, 'Could not start instant Zoom call.');
    return normalizeMeeting(json?.data ?? json);
  },

  async scheduleMeeting(
    apiUrl: string,
    token: string,
    payload: {
      title: string;
      scheduledAt: string;
      participantIds: string[];
      sendChatInvite: boolean;
      timezone: string;
    }
  ): Promise<VideoMeetingRecord> {
    const res = await authFetch(`${cleanUrl(apiUrl)}/meetings/schedule`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    const json = await parseResponse(res, 'Could not schedule meeting.');
    return normalizeMeeting(json?.data ?? json);
  },

  async rescheduleMeeting(
    apiUrl: string,
    token: string,
    id: string,
    payload: {
      title: string;
      scheduledAt: string;
      timezone: string;
    }
  ): Promise<VideoMeetingRecord> {
    const res = await authFetch(`${cleanUrl(apiUrl)}/meetings/reschedule/${id}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    const json = await parseResponse(res, 'Failed to reschedule meeting.');
    return normalizeMeeting(json?.data ?? json);
  },

  async editMeeting(
    apiUrl: string,
    token: string,
    id: string,
    payload: {
      title: string;
      scheduledAt: string;
      participantIds: string[];
      timezone?: string;
    }
  ): Promise<VideoMeetingRecord> {
    const res = await authFetch(`${cleanUrl(apiUrl)}/meetings/edit/${id}`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    const json = await parseResponse(res, 'Failed to update meeting.');
    return normalizeMeeting(json?.data ?? json);
  },

  async cancelMeeting(
    apiUrl: string,
    token: string,
    id: string,
    reason: string = ''
  ): Promise<VideoMeetingRecord> {
    const res = await authFetch(`${cleanUrl(apiUrl)}/meetings/cancel/${id}`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ reason }),
    });
    const json = await parseResponse(res, 'Failed to cancel meeting.');
    return normalizeMeeting(json?.data ?? json);
  },

  async deleteMeetingFully(
    apiUrl: string,
    token: string,
    id: string
  ): Promise<void> {
    const res = await authFetch(`${cleanUrl(apiUrl)}/meetings/${id}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });
    await parseResponse(res, 'Failed to delete meeting.');
  },

  async syncZoomPortal(apiUrl: string, token: string): Promise<void> {
    const res = await authFetch(`${cleanUrl(apiUrl)}/meetings/sync`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({}),
    });
    await parseResponse(res, 'Failed to sync Zoom account.');
  },

  async getStorageMetrics(
    apiUrl: string,
    token: string
  ): Promise<StorageMetrics> {
    const res = await authFetch(
      `${cleanUrl(apiUrl)}/meetings/storage-metrics?_t=${Date.now()}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Cache-Control': 'no-cache',
        },
      }
    );
    const json = await parseResponse(res, 'Unable to fetch storage metrics.');
    const data = json?.data ?? json;
    return {
      usedGB: Number(data?.usedGB ?? 0),
      totalGB: Number(data?.totalGB ?? 10),
      percentage: Number(data?.percentage ?? 0),
    };
  },

  async getPastMeetingInsights(
    apiUrl: string,
    token: string,
    zoomMeetingId: string
  ): Promise<MeetingInsightsResponse> {
    const res = await authFetch(
      `${cleanUrl(apiUrl)}/meetings/insights/${zoomMeetingId}?_t=${Date.now()}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Cache-Control': 'no-cache',
        },
      }
    );
    const json = await parseResponse(res, 'Unable to refresh meeting intelligence.');
    const payload = json?.data ?? json;
    return {
      zoomMeetingId: payload?.zoomMeetingId || zoomMeetingId,
      pastMeetingUuid: payload?.pastMeetingUuid ?? null,
      actualStartTime: payload?.actualStartTime ?? null,
      actualEndTime: payload?.actualEndTime ?? null,
      actualDurationMinutes:
        typeof payload?.actualDurationMinutes === 'number'
          ? payload.actualDurationMinutes
          : payload?.actualDurationMinutes != null
            ? Number(payload.actualDurationMinutes)
            : null,
      status: payload?.status,
      recordings: payload?.recordings || null,
      aiSummary: normalizeAiSummaryPayload(payload?.aiSummary),
      chatLog: Array.isArray(payload?.chatLog) ? payload.chatLog : [],
      actualAttendees: Array.isArray(payload?.actualAttendees)
        ? payload.actualAttendees
        : [],
    };
  },

  async deleteCloudRecording(
    apiUrl: string,
    token: string,
    zoomMeetingId: string
  ): Promise<void> {
    const res = await authFetch(
      `${cleanUrl(apiUrl)}/meetings/recordings/${zoomMeetingId}`,
      {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      }
    );
    await parseResponse(res, 'Failed to delete cloud recording.');
  },

  async getParticipantOptions(
    apiUrl: string,
    token: string
  ): Promise<{
    employees: VideoParticipantOption[];
    clients: VideoParticipantOption[];
  }> {
    let rawEmps: any[] = [];
    let rawClients: any[] = [];

    try {
      const empRes = await authFetch(
        `${cleanUrl(apiUrl)}/employees/list?_t=${Date.now()}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Cache-Control': 'no-cache',
          },
        }
      );
      if (empRes.ok) {
        const json = await empRes.json();
        rawEmps = extractArraySafely(json);
      } else {
        const fallbackRes = await authFetch(
          `${cleanUrl(apiUrl)}/employees?limit=500&_t=${Date.now()}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              'Cache-Control': 'no-cache',
            },
          }
        );
        if (fallbackRes.ok) {
          const json = await fallbackRes.json();
          rawEmps = extractArraySafely(json);
        }
      }
    } catch {}

    try {
      const clientRes = await authFetch(
        `${cleanUrl(apiUrl)}/clients?limit=1000&_t=${Date.now()}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Cache-Control': 'no-cache',
          },
        }
      );
      if (clientRes.ok) {
        const json = await clientRes.json();
        rawClients = extractArraySafely(json);
      }
    } catch {}

    const employees: VideoParticipantOption[] = [];
    const seenEmpIds = new Set<string>();
    for (const emp of rawEmps) {
      if (emp.status && String(emp.status).toUpperCase() !== 'ACTIVE') continue;
      const notifyId = String(emp.user?.id || emp.userId || emp.id || '');
      if (!notifyId || seenEmpIds.has(notifyId)) continue;
      seenEmpIds.add(notifyId);
      const name =
        emp.name ||
        `${emp.firstName || ''} ${emp.lastName || ''}`.trim() ||
        emp.username ||
        'Staff Member';
      employees.push({
        id: String(emp.id || notifyId),
        notifyId,
        name,
        subtitle: emp.designation || emp.department?.name || emp.email || undefined,
        kind: 'EMPLOYEE',
      });
    }

    const clients: VideoParticipantOption[] = [];
    const seenClientIds = new Set<string>();
    for (const cli of rawClients) {
      if (
        cli.clientStatus &&
        String(cli.clientStatus).toUpperCase() === 'INACTIVE'
      ) {
        continue;
      }
      const notifyId = String(cli.user?.id || cli.userId || cli.id || '');
      if (!notifyId || seenClientIds.has(notifyId)) continue;
      seenClientIds.add(notifyId);
      const name =
        cli.companyName ||
        `${cli.firstName || ''} ${cli.lastName || ''}`.trim() ||
        cli.name ||
        'Client';
      clients.push({
        id: String(cli.id || notifyId),
        notifyId,
        name,
        subtitle: cli.displayId || cli.phoneNumber || cli.emailId || undefined,
        kind: 'CLIENT',
      });
    }

    employees.sort((a, b) => a.name.localeCompare(b.name));
    clients.sort((a, b) => a.name.localeCompare(b.name));

    return { employees, clients };
  },
};
