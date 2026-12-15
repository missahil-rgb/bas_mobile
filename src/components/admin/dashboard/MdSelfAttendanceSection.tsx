// Breadcrumb: bas_mobile/src/components/admin/dashboard/MdSelfAttendanceSection.tsx

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useTheme } from '../../../hooks/useTheme';
import { AppState, AppStateStatus, Platform, Pressable, Text, View } from 'react-native';
import { StaffShiftWidget } from '../../staff/home/StaffShiftWidget';
import { attendanceService } from '../../staff/attendance/attendanceService';
import { useAuth } from '../../../context/AuthContext';
import { authFetch } from '../../../utils/authFetch';
import { getCurrentLocation } from '../../../utils/locationHelper';
import { hapticFeedback } from '../../../utils/haptics';
import { toLocalYmd } from './adminDashboardService';

interface MdSelfAttendanceSectionProps {
  refreshSignal?: number;
  onAttendanceChanged?: () => void;
}

const getApiRoot = (apiUrl: string): string => {
  const trimmed = apiUrl.replace(/\/+$/, '');
  return trimmed.endsWith('/api') ? trimmed : `${trimmed}/api`;
};

export const MdSelfAttendanceSection: React.FC<MdSelfAttendanceSectionProps> = ({
  refreshSignal = 0,
  onAttendanceChanged,
}) => {
  const { user, token, apiUrl, hasCapability, isAdministrator } = useAuth();

  const { theme } = useTheme();
  const [expanded, setExpanded] = useState(false);
  const [isRequired, setIsRequired] = useState(false);
  const [allowedModes, setAllowedModes] = useState<string[]>(['IP_BASED', 'GEO_FENCE']);
  const [selectedMarkMode, setSelectedMarkMode] = useState<string>('IP_BASED');
  const [todaysAttendance, setTodaysAttendance] = useState<any>(null);
  const [ipAddress, setIpAddress] = useState('Detecting...');
  const [actionLoading, setActionLoading] = useState(false);
  const [attendanceError, setAttendanceError] = useState<string | null>(null);
  const [showCheckoutConfirm, setShowCheckoutConfirm] = useState(false);

  const employeeId: string | undefined =
    (user as any)?.employee?.id || (user as any)?.employeeId || undefined;

  const canMarkAttendance = useMemo(() => {
    if (!employeeId) return false;
    if (isAdministrator) return true;
    if (!user?.capabilities || user.capabilities.length === 0) return true;
    return hasCapability ? hasCapability('mark_attendance') : true;
  }, [employeeId, isAdministrator, user?.capabilities, hasCapability]);

  const apiRoot = useMemo(() => (apiUrl ? getApiRoot(apiUrl) : ''), [apiUrl]);

  const refreshIpAddress = useCallback(async () => {
    if (!apiRoot) return;
    try {
      const fresh = await attendanceService.fetchPublicIp(apiRoot);
      if (fresh) {
        setIpAddress(fresh);
      } else {
        setIpAddress((prev) => (prev === 'Detecting...' ? 'Offline' : prev));
      }
    } catch {
      setIpAddress((prev) => (prev === 'Detecting...' ? 'Offline' : prev));
    }
  }, [apiRoot]);

  const loadSelfAttendance = useCallback(async () => {
    if (!apiRoot || !token || !employeeId || !canMarkAttendance) {
      setIsRequired(false);
      return;
    }

    try {
      // 1. Check employee-specific attendance configuration
      const cfgRes = await authFetch(`${apiRoot}/attendance/config/employees/${employeeId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!cfgRes.ok) {
        setIsRequired(false);
        return;
      }

      const cfgJson = await cfgRes.json();
      const rawCfg = cfgJson?.data || cfgJson;

      if (!rawCfg) {
        setIsRequired(false);
        return;
      }

      const requiredFlag =
        typeof rawCfg.isAttendanceRequired === 'boolean'
          ? rawCfg.isAttendanceRequired
          : typeof rawCfg.attendanceRequired === 'boolean'
            ? rawCfg.attendanceRequired
            : false;

      const activeFlag = rawCfg.isActive !== false;

      if (!requiredFlag || !activeFlag) {
        setIsRequired(false);
        return;
      }

      const modes: string[] = [];
      if (rawCfg.allowIpBased) modes.push('IP_BASED');
      if (rawCfg.allowGeoFence) modes.push('GEO_FENCE');
      if (rawCfg.allowFieldLocation) modes.push('FIELD_LOCATION');

      const resolvedModes = modes.length > 0 ? modes : ['IP_BASED', 'GEO_FENCE'];
      setAllowedModes(resolvedModes);

      setSelectedMarkMode((prev) => {
        if (prev && resolvedModes.includes(prev)) return prev;
        if (rawCfg.defaultMode && resolvedModes.includes(rawCfg.defaultMode)) {
          return rawCfg.defaultMode;
        }
        return resolvedModes[0] || 'NOT_SELECTED';
      });

      setIsRequired(true);

      // 2. Fetch today's attendance record for this employee
      const todayKey = toLocalYmd(new Date());
      const attRes = await authFetch(
        `${apiRoot}/attendance?employeeId=${encodeURIComponent(employeeId)}&date=${todayKey}&limit=10`,
        { headers: { Authorization: `Bearer ${token}` } },
      );

      if (attRes.ok) {
        const attJson = await attRes.json();
        const list = Array.isArray(attJson) ? attJson : Array.isArray(attJson?.data) ? attJson.data : [];

        const todayMatch = list.find((r: any) => {
          if (r.employeeId && String(r.employeeId) !== String(employeeId)) {
            return false;
          }
          if (!r.date) return false;
          const recordKey = String(r.date).includes('T') ? toLocalYmd(new Date(r.date)) : String(r.date);
          return recordKey === todayKey;
        });

        setTodaysAttendance(todayMatch || null);
      }
    } catch {
      setIsRequired(false);
    }
  }, [apiRoot, token, employeeId, canMarkAttendance]);

  useEffect(() => {
    loadSelfAttendance();
    refreshIpAddress();
  }, [loadSelfAttendance, refreshIpAddress, refreshSignal]);

  // Refresh IP & attendance when returning to foreground
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state: AppStateStatus) => {
      if (state === 'active') {
        refreshIpAddress();
        loadSelfAttendance();
      }
    });
    return () => sub.remove();
  }, [refreshIpAddress, loadSelfAttendance]);

  // Periodic IP refresh while visible & required
  useEffect(() => {
    if (!isRequired) return;
    const ms = selectedMarkMode === 'IP_BASED' ? 10000 : 30000;
    const id = setInterval(() => {
      refreshIpAddress();
    }, ms);
    return () => clearInterval(id);
  }, [isRequired, selectedMarkMode, refreshIpAddress]);

  const hasCheckedIn = !!todaysAttendance?.checkInTime;
  const hasCheckedOut = !!todaysAttendance?.checkOutTime;
  const isAttendanceClosedForToday = hasCheckedIn && hasCheckedOut;
  const isCheckoutPending = hasCheckedIn && !hasCheckedOut;

  const requiresFaceVerification = useMemo(() => {
    if (!selectedMarkMode || selectedMarkMode === 'NOT_SELECTED') return false;
    const norm = String(selectedMarkMode).toUpperCase();
    return norm.includes('FACE') || norm === 'FACE_RECOGNITION' || norm === 'FACE_VERIFICATION';
  }, [selectedMarkMode]);

  const executeClockAction = async () => {
    if (actionLoading || !token || !apiRoot) return;
    setShowCheckoutConfirm(false);

    if (isAttendanceClosedForToday) {
      hapticFeedback.error();
      setAttendanceError('Attendance already completed for today.');
      return;
    }

    if (!selectedMarkMode || selectedMarkMode === 'NOT_SELECTED') {
      hapticFeedback.error();
      setAttendanceError('Please select a valid attendance mode first.');
      return;
    }

    if (requiresFaceVerification) {
      hapticFeedback.error();
      setAttendanceError('Face verification is required. Please use web attendance.');
      return;
    }

    const isOut = isCheckoutPending;
    if (isOut) {
      hapticFeedback.punchOut();
    } else {
      hapticFeedback.punchIn();
    }

    setActionLoading(true);
    setAttendanceError(null);

    let activeIp = '';
    if (selectedMarkMode === 'IP_BASED') {
      try {
        const fresh = await attendanceService.fetchPublicIp(apiRoot);
        if (fresh) {
          activeIp = fresh;
          setIpAddress(fresh);
        }
      } catch {}

      if (!activeIp) {
        try {
          await new Promise((resolve) => setTimeout(resolve, 350));
          const retry = await attendanceService.fetchPublicIp(apiRoot);
          if (retry) {
            activeIp = retry;
            setIpAddress(retry);
          }
        } catch {}
      }
    } else {
      activeIp = ipAddress && ipAddress !== 'Detecting...' && ipAddress !== 'Offline' ? ipAddress : '';
    }

    const url = isOut ? `${apiRoot}/attendance/${todaysAttendance.id}/checkout` : `${apiRoot}/attendance`;

    try {
      let locationPayload: Record<string, any> = {};
      if (selectedMarkMode === 'GEO_FENCE' || selectedMarkMode === 'FIELD_LOCATION') {
        const loc = await getCurrentLocation();
        locationPayload = {
          latitude: Number(loc.latitude),
          longitude: Number(loc.longitude),
          accuracy: loc.accuracy !== null ? Number(loc.accuracy) : null,
          address: loc.address?.trim() || '',
        };
        if (Number.isNaN(locationPayload.latitude) || Number.isNaN(locationPayload.longitude)) {
          throw new Error('Latitude and longitude are required.');
        }
      }

      const requestBody = isOut
        ? {
            checkOutTime: new Date().toISOString(),
            markMode: selectedMarkMode,
            clientIp: activeIp || undefined,
            deviceInfo: Platform.OS === 'ios' ? 'iOS BAS App' : 'Android BAS App',
            ...locationPayload,
          }
        : {
            checkInTime: new Date().toISOString(),
            markMode: selectedMarkMode,
            clientIp: activeIp || undefined,
            deviceInfo: Platform.OS === 'ios' ? 'iOS BAS App' : 'Android BAS App',
            status: 'PRESENT',
            ...locationPayload,
          };

      const res = await authFetch(url, {
        method: isOut ? 'PATCH' : 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      const resData = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(resData?.error || resData?.message || 'Attendance update failed.');
      }

      hapticFeedback.success();
      await loadSelfAttendance();
      onAttendanceChanged?.();
    } catch (err: any) {
      hapticFeedback.error();
      setAttendanceError(err?.message || 'Attendance update failed.');
    } finally {
      setActionLoading(false);
    }
  };

  const triggerClockAction = () => {
    if (actionLoading) return;
    if (isCheckoutPending) {
      hapticFeedback.punchOut();
      setShowCheckoutConfirm(true);
    } else {
      executeClockAction();
    }
  };

  // Only render when this specific user/employee has attendance required
  if (!isRequired) return null;

  const userName =
    user?.name ||
    `${user?.firstName || ''} ${user?.lastName || ''}`.trim() ||
    (user as any)?.employee?.name ||
    `${(user as any)?.employee?.firstName || ''} ${(user as any)?.employee?.lastName || ''}`.trim() ||
    user?.username ||
    'Administrator';

  const currentDateDisplay = new Date().toLocaleDateString('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        onPress={() => setExpanded((value) => !value)}
        style={{
          minHeight: 44,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
          paddingHorizontal: 12,
          borderRadius: 12,
          backgroundColor: theme.card,
        }}
      >
        <Text style={{ flex: 1, fontSize: 13, color: theme.text }}>
          {hasCheckedOut ? 'Checked out' : hasCheckedIn ? 'Checked in' : 'Attendance not marked'}
          {hasCheckedIn
            ? ' · ' +
              new Date(todaysAttendance.checkOutTime || todaysAttendance.checkInTime).toLocaleTimeString(
                'en-IN',
                { hour: '2-digit', minute: '2-digit' },
              )
            : ''}
        </Text>
        <Text style={{ fontWeight: '600', fontSize: 13, color: theme.primary }}>
          {expanded ? 'Hide' : hasCheckedOut ? 'Details' : isCheckoutPending ? 'Check out ›' : 'Check in ›'}
        </Text>
      </Pressable>
      {expanded && (
        <View style={{ marginTop: 12 }}>
          <StaffShiftWidget
            userName={userName}
            ipAddress={ipAddress}
            onRefreshIp={refreshIpAddress}
            currentDateDisplay={currentDateDisplay}
            selectedMarkMode={selectedMarkMode}
            allowedModes={allowedModes}
            onSelectMode={(mode) => setSelectedMarkMode(mode)}
            todaysAttendance={todaysAttendance}
            actionLoading={actionLoading}
            attendanceError={attendanceError}
            onClockAction={triggerClockAction}
            showCheckoutConfirm={showCheckoutConfirm}
            onCancelCheckout={() => setShowCheckoutConfirm(false)}
            onConfirmCheckout={executeClockAction}
          />
        </View>
      )}
    </>
  );
};
