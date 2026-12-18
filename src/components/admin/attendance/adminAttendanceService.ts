import { Brand, primaryAlpha } from '@/constants/theme';
// Breadcrumb: bas_mobile/src/components/admin/attendance/adminAttendanceService.ts

export type AttendanceStatus =
  | 'PRESENT'
  | 'LATE'
  | 'HALF_DAY'
  | 'ON_LEAVE'
  | 'ABSENT'
  | 'WFH'
  | 'EARLY_LEAVE';

export type AttendanceMode = 'GEO' | 'IP' | 'MANUAL' | 'BIOMETRIC';

export interface AttendanceEmployee {
  id: string;
  name: string;
  firstName?: string;
  lastName?: string;
  employeeId?: string;
  designation?: string;
  department?: string;
  avatar?: string | null;
  status?: string;
}

export interface AttendanceRecord {
  id: string;
  employeeId: string;
  employee: AttendanceEmployee;
  date: string;
  checkInTime: string | null;
  checkOutTime: string | null;
  status: AttendanceStatus;
  ipAddress: string | null;
  attendanceMode: string | null;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  remarks: string | null;
  adminRemarks?: string | null;
  isManualOverride?: boolean;
  updatedByName?: string | null;
}

export interface AdminAttendanceStats {
  total: number;
  present: number;
  late: number;
  halfDay: number;
  onLeave: number;
  absent: number;
  wfh: number;
  presentRate: number;
}

export interface MarkAttendancePayload {
  employeeId: string;
  date: string; // ISO date string (YYYY-MM-DD or UTC ISO)
  checkInTime?: string | null; // ISO timestamp
  checkOutTime?: string | null; // ISO timestamp
  status: AttendanceStatus;
  remarks: string;
  latitude?: number | null;
  longitude?: number | null;
}

export interface EditAttendancePayload {
  status: AttendanceStatus;
  date: string;
  checkInTime: string | null;
  checkOutTime: string | null;
  adminRemarks?: string | null;
}

export type DateRangePreset =
  | 'ALL'
  | 'TODAY'
  | 'YESTERDAY'
  | 'THIS_WEEK'
  | 'THIS_MONTH'
  | 'CUSTOM';

export interface DateRangeState {
  preset: DateRangePreset;
  startDate?: string | null;
  endDate?: string | null;
  label: string;
}

export interface AttendancePolicyData {
  id?: string;
  lateMarkTime: string;
  earlyLeaveTime: string;
  halfDayTime: string;
  defaultAllowedRadius: number;
  defaultFaceThreshold: number;
  faceAuthEnabledByDefault?: boolean;
  locations?: Array<{
    id: string;
    name: string;
    latitude: number;
    longitude: number;
    radius: number;
    address?: string | null;
  }>;
}

export interface PaginatedAttendanceResponse {
  records: AttendanceRecord[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasMore: boolean;
}

export const NON_PUNCH_STATUSES: AttendanceStatus[] = ['ABSENT', 'ON_LEAVE'];

export const adminAttendanceService = {
  /**
   * Fetch attendance records with dynamic filters and pagination
   */
  async getPaginatedAttendanceList(
    apiUrl: string,
    token: string,
    filters?: {
      date?: string;
      employeeId?: string;
      status?: string;
      startDate?: string;
      endDate?: string;
      limit?: number;
      page?: number;
    }
  ): Promise<PaginatedAttendanceResponse> {
    const page = filters?.page || 1;
    const limit = filters?.limit || 20;
    const params = new URLSearchParams();
    params.append('view', 'admin');
    params.append('limit', String(limit));
    params.append('page', String(page));
    if (filters?.date && filters.date.trim()) params.append('date', filters.date.trim());
    if (filters?.startDate && filters.startDate.trim()) params.append('startDate', filters.startDate.trim());
    if (filters?.endDate && filters.endDate.trim()) params.append('endDate', filters.endDate.trim());
    if (filters?.employeeId && filters.employeeId.trim()) params.append('employeeId', filters.employeeId.trim());
    if (filters?.status && filters.status !== 'ALL') {
      params.append('status', filters.status.trim());
    }

    const response = await fetch(`${apiUrl}/attendance?${params.toString()}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.message || err.error || `Server returned ${response.status}`);
    }

    const json = await response.json();
    const rawList = Array.isArray(json)
      ? json
      : Array.isArray(json?.data)
      ? json.data
      : [];

    const total = json?.pagination?.total ?? rawList.length;
    const totalPages = json?.pagination?.totalPages ?? Math.max(1, Math.ceil(total / limit));

    const records: AttendanceRecord[] = rawList.map((item: any) => {
      const emp = item.employee || {};
      const fullName =
        `${emp.firstName || ''} ${emp.lastName || ''}`.trim() ||
        emp.name ||
        'Employee';

      return {
        id: item.id,
        employeeId: item.employeeId || emp.id || '',
        employee: {
          id: item.employeeId || emp.id || '',
          name: fullName,
          firstName: emp.firstName,
          lastName: emp.lastName,
          employeeId: emp.employeeId,
          designation: emp.designation || 'N/A',
          department: emp.department || 'General',
          avatar: emp.profilePicture || null,
          status: emp.status || 'ACTIVE',
        },
        date: item.date,
        checkInTime: item.checkInTime || null,
        checkOutTime: item.checkOutTime || null,
        status: (item.status || 'ABSENT').toUpperCase() as AttendanceStatus,
        ipAddress: item.ipAddress || null,
        attendanceMode: item.markMode || item.attendanceMode || null,
        address: item.locationAddress || item.address || null,
        latitude:
          item.geoLatitude !== undefined && item.geoLatitude !== null
            ? Number(item.geoLatitude)
            : item.latitude !== undefined && item.latitude !== null
            ? Number(item.latitude)
            : null,
        longitude:
          item.geoLongitude !== undefined && item.geoLongitude !== null
            ? Number(item.geoLongitude)
            : item.longitude !== undefined && item.longitude !== null
            ? Number(item.longitude)
            : null,
        remarks: item.remarks || null,
        adminRemarks: item.adminRemarks || null,
        isManualOverride: item.isManualOverride || false,
        updatedByName: item.updatedByName || null,
      };
    });

    return {
      records,
      total,
      page,
      limit,
      totalPages,
      hasMore: page < totalPages && records.length > 0,
    };
  },

  /**
   * Fetch attendance records with dynamic filters
   */
  async getAttendanceList(
    apiUrl: string,
    token: string,
    filters?: {
      date?: string;
      employeeId?: string;
      status?: string;
      limit?: number;
      page?: number;
    }
  ): Promise<AttendanceRecord[]> {
    const params = new URLSearchParams();
    params.append('view', 'admin');
    params.append('limit', String(filters?.limit || 500));
    if (filters?.page) params.append('page', String(filters.page));
    if (filters?.date) params.append('date', filters.date);
    if (filters?.employeeId) params.append('employeeId', filters.employeeId);
    if (filters?.status && filters.status !== 'ALL') {
      params.append('status', filters.status);
    }

    const response = await fetch(`${apiUrl}/attendance?${params.toString()}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to fetch attendance list.');
    }

    const json = await response.json();
    const rawList = Array.isArray(json)
      ? json
      : Array.isArray(json?.data)
      ? json.data
      : [];

    return rawList.map((item: any) => {
      const emp = item.employee || {};
      const fullName =
        `${emp.firstName || ''} ${emp.lastName || ''}`.trim() ||
        emp.name ||
        'Employee';

      return {
        id: item.id,
        employeeId: item.employeeId || emp.id || '',
        employee: {
          id: item.employeeId || emp.id || '',
          name: fullName,
          firstName: emp.firstName,
          lastName: emp.lastName,
          employeeId: emp.employeeId,
          designation: emp.designation || 'N/A',
          department: emp.department || 'General',
          avatar: emp.profilePicture || null,
          status: emp.status || 'ACTIVE',
        },
        date: item.date,
        checkInTime: item.checkInTime || null,
        checkOutTime: item.checkOutTime || null,
        status: (item.status || 'ABSENT').toUpperCase() as AttendanceStatus,
        ipAddress: item.ipAddress || null,
        attendanceMode: item.markMode || item.attendanceMode || null,
        address: item.locationAddress || item.address || null,
        latitude:
          item.geoLatitude !== undefined && item.geoLatitude !== null
            ? Number(item.geoLatitude)
            : item.latitude !== undefined && item.latitude !== null
            ? Number(item.latitude)
            : null,
        longitude:
          item.geoLongitude !== undefined && item.geoLongitude !== null
            ? Number(item.geoLongitude)
            : item.longitude !== undefined && item.longitude !== null
            ? Number(item.longitude)
            : null,
        remarks: item.remarks || null,
        adminRemarks: item.adminRemarks || null,
        isManualOverride: item.isManualOverride || false,
        updatedByName: item.updatedByName || null,
      };
    });
  },

  /**
   * Fetch active employees for manual attendance selection
   */
  async getActiveEmployees(
    apiUrl: string,
    token: string
  ): Promise<AttendanceEmployee[]> {
    const response = await fetch(`${apiUrl}/employees?limit=500`, {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      return [];
    }

    const json = await response.json();
    const list = Array.isArray(json)
      ? json
      : Array.isArray(json?.data)
      ? json.data
      : [];

    return list
      .filter((emp: any) => !emp.status || emp.status === 'ACTIVE')
      .map((emp: any) => ({
        id: emp.id,
        name:
          `${emp.firstName || ''} ${emp.lastName || ''}`.trim() ||
          emp.name ||
          'Employee',
        firstName: emp.firstName,
        lastName: emp.lastName,
        employeeId: emp.employeeId,
        designation: emp.designation || 'N/A',
        department: emp.department || 'General',
        avatar: emp.profilePicture || null,
        status: emp.status || 'ACTIVE',
      }));
  },

  /**
   * Mark attendance manually (POST /attendance)
   */
  async markAttendance(
    apiUrl: string,
    token: string,
    payload: MarkAttendancePayload
  ): Promise<any> {
    const response = await fetch(`${apiUrl}/attendance`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const json = await response.json().catch(() => ({}));

    if (!response.ok) {
      const msg = json.message || json.error || 'Failed to mark attendance.';
      if (
        msg.toLowerCase().includes('already') ||
        msg.toLowerCase().includes('p2002') ||
        msg.toLowerCase().includes('unique')
      ) {
        throw new Error(
          'Attendance for this employee is already recorded for this date.'
        );
      }
      throw new Error(msg);
    }

    return json.data || json;
  },

  /**
   * Edit attendance record (PATCH /attendance/:id)
   */
  async updateAttendance(
    apiUrl: string,
    token: string,
    id: string,
    payload: EditAttendancePayload
  ): Promise<any> {
    const response = await fetch(`${apiUrl}/attendance/${id}`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const json = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(
        json.message || json.error || 'Failed to update attendance.'
      );
    }

    return json.data || json;
  },

  /**
   * Delete attendance record (DELETE /attendance/:id)
   */
  async deleteAttendance(
    apiUrl: string,
    token: string,
    id: string
  ): Promise<void> {
    const response = await fetch(`${apiUrl}/attendance/${id}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const json = await response.json().catch(() => ({}));
      throw new Error(
        json.message || json.error || 'Failed to delete attendance.'
      );
    }
  },

  /**
   * Filter records in memory by DateRangeState
   */
  filterByDateRange(records: AttendanceRecord[], range: DateRangeState): AttendanceRecord[] {
    if (range.preset === 'ALL') return records;

    const now = new Date();
    const todayStr = this.formatDateInput(now);

    if (range.preset === 'TODAY') {
      return records.filter((r) => r.date?.startsWith(todayStr));
    }

    if (range.preset === 'YESTERDAY') {
      const yesterday = new Date(now);
      yesterday.setDate(yesterday.getDate() - 1);
      const yestStr = this.formatDateInput(yesterday);
      return records.filter((r) => r.date?.startsWith(yestStr));
    }

    if (range.preset === 'THIS_WEEK') {
      const startOfWeek = new Date(now);
      const day = startOfWeek.getDay();
      const diff = startOfWeek.getDate() - day + (day === 0 ? -6 : 1);
      startOfWeek.setDate(diff);
      startOfWeek.setHours(0, 0, 0, 0);

      return records.filter((r) => {
        const d = new Date(r.date);
        return d >= startOfWeek && d <= now;
      });
    }

    if (range.preset === 'THIS_MONTH') {
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      return records.filter((r) => {
        const d = new Date(r.date);
        return d >= startOfMonth && d <= now;
      });
    }

    if (range.preset === 'CUSTOM' && range.startDate && range.endDate) {
      const start = new Date(`${range.startDate}T00:00:00.000Z`);
      const end = new Date(`${range.endDate}T23:59:59.999Z`);
      return records.filter((r) => {
        const d = new Date(r.date);
        return d >= start && d <= end;
      });
    }

    return records;
  },

  /**
   * Fetch attendance policy
   */
  async getPolicy(apiUrl: string, token: string): Promise<AttendancePolicyData> {
    try {
      const response = await fetch(`${apiUrl}/attendance/policy`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        return {
          lateMarkTime: '10:15',
          earlyLeaveTime: '17:00',
          halfDayTime: '12:00',
          defaultAllowedRadius: 50,
          defaultFaceThreshold: 0.5,
        };
      }

      const json = await response.json();
      return json.data || json;
    } catch {
      return {
        lateMarkTime: '10:15',
        earlyLeaveTime: '17:00',
        halfDayTime: '12:00',
        defaultAllowedRadius: 50,
        defaultFaceThreshold: 0.5,
      };
    }
  },

  /**
   * Update attendance policy
   */
  async updatePolicy(
    apiUrl: string,
    token: string,
    payload: Partial<AttendancePolicyData>
  ): Promise<any> {
    const response = await fetch(`${apiUrl}/attendance/policy`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(json.message || 'Failed to update attendance policy.');
    }

    return json.data || json;
  },

  /**
   * Calculate stats from record list
   */
  calculateStats(records: AttendanceRecord[]): AdminAttendanceStats {
    let present = 0;
    let late = 0;
    let halfDay = 0;
    let onLeave = 0;
    let absent = 0;
    let wfh = 0;

    for (const record of records) {
      const st = (record.status || '').toUpperCase();
      if (st === 'PRESENT') present++;
      else if (st === 'LATE') late++;
      else if (st === 'HALF_DAY') halfDay++;
      else if (st === 'ON_LEAVE') onLeave++;
      else if (st === 'ABSENT') absent++;
      else if (st === 'WFH') wfh++;
      else if (st === 'EARLY_LEAVE') present++;
    }

    const total = records.length;
    const effectivePresent = present + late + halfDay + wfh;
    const presentRate = total > 0 ? Math.round((effectivePresent / total) * 100) : 0;

    return {
      total,
      present,
      late,
      halfDay,
      onLeave,
      absent,
      wfh,
      presentRate,
    };
  },

  /**
   * Format ISO time to readable format, e.g. "09:30 AM"
   */
  formatTime(isoString: string | null | undefined): string {
    if (!isoString) return '--:--';
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return '--:--';

    return d.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  },

  /**
   * Format ISO date to display format, e.g. "24 Nov 2026"
   */
  formatDate(dateStr: string | Date | null | undefined): string {
    return this.formatDisplayDate(dateStr);
  },

  /**
   * Format ISO date to display format, e.g. "24 Nov 2026"
   */
  formatDisplayDate(dateStr: string | Date | null | undefined): string {
    if (!dateStr) return '';
    const d = typeof dateStr === 'string' ? new Date(dateStr) : dateStr;
    if (Number.isNaN(d.getTime())) return '';

    return d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  },

  /**
   * Format Date to YYYY-MM-DD
   */
  formatDateInput(d: Date): string {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  },

  /**
   * Calculate work hours duration string, e.g. "8h 15m"
   */
  calculateWorkHours(
    checkInTime: string | null | undefined,
    checkOutTime: string | null | undefined
  ): string | null {
    if (!checkInTime || !checkOutTime) return null;

    const inDate = new Date(checkInTime);
    const outDate = new Date(checkOutTime);

    if (Number.isNaN(inDate.getTime()) || Number.isNaN(outDate.getTime())) {
      return null;
    }

    const diffMs = outDate.getTime() - inDate.getTime();
    if (diffMs <= 0) return null;

    const totalMinutes = Math.floor(diffMs / (1000 * 60));
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;

    return `${hours}h ${minutes}m`;
  },

  /**
   * Status theme configuration
   */
  getStatusTheme(status?: string) {
    const st = (status || '').toUpperCase();
    switch (st) {
      case 'PRESENT':
        return {
          bg: '#ecfdf5',
          darkBg: 'rgba(16, 185, 129, 0.15)',
          text: '#059669',
          border: '#a7f3d0',
          darkBorder: 'rgba(16, 185, 129, 0.3)',
          icon: 'check-circle',
          label: 'Present',
        };
      case 'LATE':
        return {
          bg: '#fffbeb',
          darkBg: 'rgba(245, 158, 11, 0.15)',
          text: '#d97706',
          border: '#fde68a',
          darkBorder: 'rgba(245, 158, 11, 0.3)',
          icon: 'clock',
          label: 'Late',
        };
      case 'HALF_DAY':
        return {
          bg: '#eef2ff',
          darkBg: 'rgba(99, 102, 241, 0.15)',
          text: '#4f46e5',
          border: '#c7d2fe',
          darkBorder: 'rgba(99, 102, 241, 0.3)',
          icon: 'pie-chart',
          label: 'Half Day',
        };
      case 'ON_LEAVE':
        return {
          bg: '#fdf4ff',
          darkBg: 'rgba(168, 85, 247, 0.15)',
          text: '#9333ea',
          border: '#f5d0fe',
          darkBorder: 'rgba(168, 85, 247, 0.3)',
          icon: 'calendar',
          label: 'On Leave',
        };
      case 'WFH':
        return {
          bg: '#f0fdfa',
          darkBg: 'rgba(20, 184, 166, 0.15)',
          text: '#0d9488',
          border: '#99f6e4',
          darkBorder: 'rgba(20, 184, 166, 0.3)',
          icon: 'home',
          label: 'WFH',
        };
      case 'EARLY_LEAVE':
        return {
          bg: Brand.orangeBg,
          darkBg: primaryAlpha(0.15),
          text: Brand.darkOrange,
          border: Brand.orangeBorder,
          darkBorder: primaryAlpha(0.3),
          icon: 'log-out',
          label: 'Early Leave',
        };
      case 'ABSENT':
      default:
        return {
          bg: '#fff1f2',
          darkBg: 'rgba(244, 63, 94, 0.15)',
          text: '#e11d48',
          border: '#fecdd3',
          darkBorder: 'rgba(244, 63, 94, 0.3)',
          icon: 'x-circle',
          label: 'Absent',
        };
    }
  },

  /**
   * Mode theme configuration
   */
  getModeTheme(mode?: string | null) {
    const md = (mode || '').toUpperCase();
    switch (md) {
      case 'GEO':
        return { label: 'Geo-Fence', icon: 'map-pin', color: '#10b981' };
      case 'IP':
        return { label: 'Office IP', icon: 'wifi', color: '#3b82f6' };
      case 'MANUAL':
        return { label: 'Manual Admin', icon: 'user-check', color: '#f59e0b' };
      case 'BIOMETRIC':
        return { label: 'Biometric', icon: 'shield', color: '#8b5cf6' };
      default:
        return { label: 'Standard', icon: 'activity', color: '#64748b' };
    }
  },
};
