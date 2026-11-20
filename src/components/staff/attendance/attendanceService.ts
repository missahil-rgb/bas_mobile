// Breadcrumb: bas_mobile/src/components/staff/attendance/attendanceService.ts

export type AttendanceMode = 'IP_BASED' | 'GEO_FENCE' | 'FIELD_LOCATION';

export type AttendanceStatus =
  | 'PRESENT'
  | 'LATE'
  | 'HALF_DAY'
  | 'ABSENT'
  | 'ON_DUTY'
  | 'COMPLETED'
  | 'UNKNOWN';

export interface AttendanceRecord {
  id: string;
  date: string;
  checkInTime?: string | null;
  checkOutTime?: string | null;
  status: string;
  remarks?: string;
  markMode?: AttendanceMode | null;
  ipAddress?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  accuracy?: number | null;
  address?: string | null;
  employee?: {
    id: string;
    firstName: string;
    lastName?: string;
    designation?: string;
  };
}

export interface AttendancePolicy {
  lateMarkTime?: string;
  earlyLeaveTime?: string;
  halfDayTime?: string;
  defaultAllowedRadius?: number;
}

export interface PayrollPolicy {
  standardStartTime?: string;
  standardEndTime?: string;
  lateGracePeriodMin?: number;
  startTime?: string;
  endTime?: string;
  overtimeThresholdHours?: number;
}

export interface OfficeLocationInfo {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  radius: number;
}

export interface EmployeeAttendanceConfig {
  attendanceRequired: boolean;
  allowedModes: AttendanceMode[];
  defaultMode: AttendanceMode;
  useEmployeeShift: boolean;
  shiftStartTime?: string | null;
  shiftEndTime?: string | null;
  lateGraceMinutes?: number | null;
  halfDayTime?: string | null;
  earlyLeaveTime?: string | null;
  overtimeThresholdHours?: number | null;
  assignedOfficeLocation?: OfficeLocationInfo | null;
}

export interface AttendanceStatsSummary {
  totalRecords: number;
  presentCount: number;
  lateCount: number;
  halfDayCount: number;
  absentCount: number;
  totalWorkingMinutes: number;
  avgDailyMinutes: number;
  daysWithWork?: number;
  onTimeRate: number; // percentage (0 - 100)
}

export interface ClockActionPayload {
  markMode: AttendanceMode;
  clientIp?: string;
  latitude?: number;
  longitude?: number;
  accuracy?: number | null;
  address?: string;
  deviceInfo?: string;
  remarks?: string;
}

const authHeaders = (token: string) => ({
  Authorization: `Bearer ${token}`,
  'Content-Type': 'application/json',
});

export const formatLocalDateKey = (dateValue: Date | string): string => {
  const d = new Date(dateValue);
  if (isNaN(d.getTime())) return '';
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const formatTimeDisplay = (isoStr?: string | null): string => {
  if (!isoStr) return '--:--';
  const d = new Date(isoStr);
  if (isNaN(d.getTime())) return '--:--';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

export const calculateMinutesDuration = (
  startIso?: string | null,
  endIso?: string | null,
  recordDate?: string | Date | null
): number => {
  if (!startIso) return 0;
  const start = new Date(startIso).getTime();
  if (isNaN(start)) return 0;

  let end: number;
  if (endIso) {
    end = new Date(endIso).getTime();
  } else {
    // Only use Date.now() if the attendance record is for TODAY!
    const todayKey = formatLocalDateKey(new Date());
    const itemDateKey = recordDate
      ? formatLocalDateKey(recordDate)
      : formatLocalDateKey(startIso);

    if (itemDateKey === todayKey) {
      end = Date.now();
    } else {
      // Past day without checkout: do not compute runaway hours into Date.now()
      return 0;
    }
  }

  if (isNaN(end) || end < start) return 0;
  // Cap at 18 hours max for a single shift to prevent corrupted timestamp calculation
  const mins = Math.floor((end - start) / (1000 * 60));
  return Math.min(mins, 18 * 60);
};

export const formatMinutesToHours = (totalMinutes: number): string => {
  if (totalMinutes <= 0) return '0h 0m';
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return `${hours}h ${mins}m`;
};

export const attendanceService = {
  async fetchHistory(
    apiUrl: string,
    token: string,
    employeeId?: string
  ): Promise<AttendanceRecord[]> {
    const query = employeeId
      ? `?employeeId=${encodeURIComponent(employeeId)}&limit=1000`
      : '?limit=1000';

    const res = await fetch(`${apiUrl}/attendance${query}`, {
      headers: authHeaders(token),
    });

    if (!res.ok) {
      throw new Error('Failed to load attendance history.');
    }

    const payload = await res.json();
    const rawList = Array.isArray(payload)
      ? payload
      : Array.isArray(payload.data)
        ? payload.data
        : [];

    return rawList
      .map((item: any) => ({
        id: String(item.id || ''),
        date: String(item.date || ''),
        checkInTime: item.checkInTime || null,
        checkOutTime: item.checkOutTime || null,
        status: String(item.status || 'UNKNOWN').toUpperCase(),
        remarks: item.remarks || '',
        markMode: (item.markMode as AttendanceMode) || null,
        ipAddress: item.ipAddress || null,
        latitude:
          item.geoLatitude !== undefined ? Number(item.geoLatitude) : null,
        longitude:
          item.geoLongitude !== undefined ? Number(item.geoLongitude) : null,
        accuracy:
          item.geoAccuracy !== undefined ? Number(item.geoAccuracy) : null,
        address: item.locationAddress || null,
        employee: item.employee
          ? {
            id: item.employee.id,
            firstName: item.employee.firstName || '',
            lastName: item.employee.lastName || '',
            designation: item.employee.designation,
          }
          : undefined,
      }))
      .filter((r: AttendanceRecord) => r.id && r.date)
      .sort(
        (a: AttendanceRecord, b: AttendanceRecord) =>
          new Date(b.date).getTime() - new Date(a.date).getTime()
      );
  },

  async fetchEmployeeConfig(
    apiUrl: string,
    token: string,
    employeeId: string
  ): Promise<EmployeeAttendanceConfig> {
    try {
      const res = await fetch(
        `${apiUrl}/attendance/config/employees/${employeeId}`,
        {
          headers: authHeaders(token),
        }
      );

      if (!res.ok) {
        throw new Error('Config not found');
      }

      const json = await res.json();
      const raw = json.data || json;

      const allowedModes: AttendanceMode[] = [];
      if (raw.allowIpBased) allowedModes.push('IP_BASED');
      if (raw.allowGeoFence) allowedModes.push('GEO_FENCE');
      if (raw.allowFieldLocation) allowedModes.push('FIELD_LOCATION');

      const defaultMode: AttendanceMode =
        raw.defaultMode && allowedModes.includes(raw.defaultMode)
          ? raw.defaultMode
          : allowedModes[0] || 'IP_BASED';

      return {
        attendanceRequired:
          typeof raw.isAttendanceRequired === 'boolean'
            ? raw.isAttendanceRequired
            : typeof raw.attendanceRequired === 'boolean'
              ? raw.attendanceRequired
              : true,
        allowedModes:
          allowedModes.length > 0
            ? allowedModes
            : ['IP_BASED', 'GEO_FENCE', 'FIELD_LOCATION'],
        defaultMode,
        useEmployeeShift: raw.useEmployeeShift === true,
        shiftStartTime: raw.shiftStartTime || null,
        shiftEndTime: raw.shiftEndTime || null,
        lateGraceMinutes: raw.lateGraceMinutes ?? null,
        halfDayTime: raw.halfDayTime || null,
        earlyLeaveTime: raw.earlyLeaveTime || null,
        overtimeThresholdHours: raw.overtimeThresholdHours ?? null,
        assignedOfficeLocation: raw.assignedOfficeLocation
          ? {
            id: String(raw.assignedOfficeLocation.id || ''),
            name: String(raw.assignedOfficeLocation.name || 'Office Location'),
            latitude: Number(raw.assignedOfficeLocation.latitude || 0),
            longitude: Number(raw.assignedOfficeLocation.longitude || 0),
            radius: Number(raw.assignedOfficeLocation.radius || 50),
          }
          : null,
      };
    } catch {
      return {
        attendanceRequired: true,
        allowedModes: ['IP_BASED', 'GEO_FENCE', 'FIELD_LOCATION'],
        defaultMode: 'IP_BASED',
        useEmployeeShift: false,
        shiftStartTime: null,
        shiftEndTime: null,
        lateGraceMinutes: null,
        halfDayTime: null,
        earlyLeaveTime: null,
        overtimeThresholdHours: null,
        assignedOfficeLocation: null,
      };
    }
  },

  async fetchPayrollPolicy(
    apiUrl: string,
    token: string
  ): Promise<PayrollPolicy | null> {
    try {
      const res = await fetch(`${apiUrl}/payroll/policy`, {
        headers: authHeaders(token),
      });
      if (!res.ok) return null;
      const json = await res.json();
      return json.data || json || null;
    } catch {
      return null;
    }
  },

  async clockIn(
    apiUrl: string,
    token: string,
    payload: ClockActionPayload
  ): Promise<any> {
    const headers: Record<string, string> = {
      ...authHeaders(token),
    };
    if (payload.clientIp && payload.clientIp !== 'Offline' && payload.clientIp !== 'Detecting...') {
      headers['x-client-ip'] = payload.clientIp;
    }

    const res = await fetch(`${apiUrl}/attendance`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        checkInTime: new Date().toISOString(),
        status: 'PRESENT',
        ...payload,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.message || data?.error || 'Clock-in failed.');
    }
    return data;
  },

  async clockOut(
    apiUrl: string,
    token: string,
    attendanceId: string,
    payload: ClockActionPayload
  ): Promise<any> {
    const headers: Record<string, string> = {
      ...authHeaders(token),
    };
    if (payload.clientIp && payload.clientIp !== 'Offline' && payload.clientIp !== 'Detecting...') {
      headers['x-client-ip'] = payload.clientIp;
    }

    const res = await fetch(`${apiUrl}/attendance/${attendanceId}/checkout`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({
        checkOutTime: new Date().toISOString(),
        ...payload,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.message || data?.error || 'Clock-out failed.');
    }
    return data;
  },

  async fetchPublicIp(apiUrl?: string): Promise<string> {
    const fetchWithTimeout = async (url: string, timeoutMs = 3000): Promise<string> => {
      let timer: any;
      const timeoutPromise = new Promise<string>((resolve) => {
        timer = setTimeout(() => resolve(''), timeoutMs);
      });

      const networkPromise = (async (): Promise<string> => {
        try {
          const res = await fetch(url);
          if (!res.ok) return '';
          const data = await res.json();
          return (data?.ip || data?.data?.ip || '').trim();
        } catch {
          return '';
        }
      })();

      try {
        return await Promise.race([networkPromise, timeoutPromise]);
      } catch {
        return '';
      } finally {
        clearTimeout(timer);
      }
    };

    // 1. Try api.ipify.org
    let ip = await fetchWithTimeout('https://api.ipify.org?format=json', 3000);
    if (ip) return ip;

    // 2. Try backend /attendance/my-ip if apiUrl is available
    if (apiUrl) {
      const cleanUrl = apiUrl.endsWith('/') ? apiUrl.slice(0, -1) : apiUrl;
      ip = await fetchWithTimeout(`${cleanUrl}/attendance/my-ip`, 3000);
      if (ip) return ip;
    }

    // 3. Fallback to api64.ipify.org
    ip = await fetchWithTimeout('https://api64.ipify.org?format=json', 3000);
    if (ip) return ip;

    // 4. Fallback to ipapi.co
    ip = await fetchWithTimeout('https://ipapi.co/json/', 3000);
    return ip || '';
  },

  calculateStats(
    records: AttendanceRecord[],
    currentYearMonth?: { year: number; month: number }
  ): AttendanceStatsSummary {
    let filtered = records;
    if (currentYearMonth) {
      filtered = records.filter((r) => {
        const d = new Date(r.date);
        return (
          d.getFullYear() === currentYearMonth.year &&
          d.getMonth() === currentYearMonth.month
        );
      });
    }

    let presentCount = 0;
    let lateCount = 0;
    let halfDayCount = 0;
    let absentCount = 0;
    let totalWorkingMinutes = 0;
    let daysWithWork = 0;

    for (const item of filtered) {
      const st = (item.status || '').toUpperCase();
      if (
        st === 'PRESENT' ||
        st === 'COMPLETED' ||
        st === 'ON_DUTY' ||
        st === 'WFH' ||
        st === 'EARLY_LEAVE'
      ) {
        presentCount++;
      } else if (st === 'LATE') {
        lateCount++;
        presentCount++;
      } else if (st === 'HALF_DAY') {
        halfDayCount++;
      } else if (st === 'ABSENT') {
        absentCount++;
      }

      if (item.checkInTime) {
        const mins = calculateMinutesDuration(
          item.checkInTime,
          item.checkOutTime,
          item.date
        );
        if (mins > 0) {
          totalWorkingMinutes += mins;
          daysWithWork++;
        }
      }
    }

    // Determine the divisor for average daily working hours:
    // 1. Use count of days that actually had working minutes (daysWithWork)
    // 2. Fallback to total attended days (presentCount + halfDayCount)
    const divisor =
      daysWithWork > 0
        ? daysWithWork
        : presentCount + halfDayCount > 0
          ? presentCount + halfDayCount
          : 1;

    const avgDailyMinutes =
      daysWithWork > 0 || presentCount + halfDayCount > 0
        ? Math.round(totalWorkingMinutes / divisor)
        : 0;

    const onTimeRate =
      presentCount > 0
        ? Math.round(((presentCount - lateCount) / presentCount) * 100)
        : 100;

    return {
      totalRecords: filtered.length,
      presentCount,
      lateCount,
      halfDayCount,
      absentCount,
      totalWorkingMinutes,
      avgDailyMinutes,
      daysWithWork,
      onTimeRate: Math.max(0, Math.min(100, onTimeRate)),
    };
  },
};

