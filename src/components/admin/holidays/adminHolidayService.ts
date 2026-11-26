// Breadcrumb: bas_mobile/src/components/admin/holidays/adminHolidayService.ts

import { authFetch } from '../../../utils/authFetch';

export type HolidayType = 'HOLIDAY' | 'WEEKEND' | 'OPTIONAL';

export interface HolidayItem {
  id: string;
  name: string;
  date: string;
  isMandatory: boolean;
  type?: HolidayType;
  createdAt?: string;
  updatedAt?: string;
}

export interface NextHolidaySummary {
  id: string;
  name: string;
  date: string;
  daysLeft: number;
  isMandatory: boolean;
}

export interface HolidayStats {
  totalNonWeekend: number;
  mandatoryCount: number;
  optionalCount: number;
  weekendCount: number;
}

export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export const WEEKDAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

export const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function cleanUrl(apiUrl: string): string {
  const trimmed = (apiUrl || '').trim().replace(/\/+$/, '');
  if (!trimmed) return trimmed;
  return trimmed.endsWith('/api') ? trimmed : `${trimmed}/api`;
}

const authHeaders = (token: string) => ({
  Authorization: `Bearer ${token}`,
  'Content-Type': 'application/json',
});

async function parseJsonOrThrow(res: Response, fallbackMsg: string) {
  const json = await res.json().catch(() => null);
  if (!res.ok) {
    const msg =
      json?.message ||
      json?.error ||
      `${fallbackMsg} (HTTP ${res.status})`;
    const err = new Error(res.status === 403 ? `[403] ${msg}` : msg);
    (err as any).status = res.status;
    throw err;
  }
  return json;
}

export const adminHolidayService = {
  toLocalYMD: (d: Date): string => {
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  },

  parseDateSafe: (dateStr: string): Date => {
    const d = new Date(dateStr);
    if (!isNaN(d.getTime())) return d;
    return new Date();
  },

  getYearOptions: (): number[] => {
    const cur = new Date().getFullYear();
    return Array.from({ length: 8 }, (_, i) => cur - 2 + i);
  },

  // ── GET /api/holidays?year=... ──
  getHolidays: async (
    apiUrl: string,
    token: string,
    year?: number
  ): Promise<HolidayItem[]> => {
    const params = new URLSearchParams();
    if (year) params.set('year', String(year));
    params.set('_t', String(Date.now()));
    const res = await authFetch(
      `${cleanUrl(apiUrl)}/holidays?${params.toString()}`,
      { headers: authHeaders(token) }
    );
    const json = await parseJsonOrThrow(res, 'Failed to fetch holidays');
    const list = json?.data?.data ?? json?.data ?? json;
    return Array.isArray(list) ? list : [];
  },

  // ── POST /api/holidays ──
  createHoliday: async (
    apiUrl: string,
    token: string,
    payload: {
      name: string;
      date: string;
      isMandatory: boolean;
      type: HolidayType;
    }
  ): Promise<HolidayItem> => {
    const trimmedName = payload.name.trim();
    if (!trimmedName) {
      throw new Error('Holiday name is required.');
    }

    const res = await authFetch(`${cleanUrl(apiUrl)}/holidays`, {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify({
        name: trimmedName,
        date: payload.date,
        isMandatory: payload.isMandatory,
        type: payload.type,
      }),
    });
    const json = await parseJsonOrThrow(res, 'Failed to create holiday');
    return (json?.data ?? json) as HolidayItem;
  },

  // ── PUT /api/holidays/:id ──
  updateHoliday: async (
    apiUrl: string,
    token: string,
    id: string,
    payload: {
      name: string;
      date: string;
      isMandatory: boolean;
      type: HolidayType;
    }
  ): Promise<HolidayItem> => {
    const trimmedName = payload.name.trim();
    if (!trimmedName) {
      throw new Error('Holiday name is required.');
    }

    const res = await authFetch(`${cleanUrl(apiUrl)}/holidays/${id}`, {
      method: 'PUT',
      headers: authHeaders(token),
      body: JSON.stringify({
        name: trimmedName,
        date: payload.date,
        isMandatory: payload.isMandatory,
        type: payload.type,
      }),
    });
    const json = await parseJsonOrThrow(res, 'Failed to update holiday');
    return (json?.data ?? json) as HolidayItem;
  },

  // ── DELETE /api/holidays/:id ──
  deleteHoliday: async (
    apiUrl: string,
    token: string,
    id: string
  ): Promise<void> => {
    const res = await authFetch(`${cleanUrl(apiUrl)}/holidays/${id}`, {
      method: 'DELETE',
      headers: authHeaders(token),
    });
    await parseJsonOrThrow(res, 'Failed to delete holiday');
  },

  // ── POST /api/holidays/bulk-weekends ──
  generateWeekends: async (
    apiUrl: string,
    token: string,
    days: number[],
    year?: number,
    range?: { startDate: string; endDate: string }
  ): Promise<HolidayItem[]> => {
    const body: Record<string, any> = { days };
    if (range) {
      body.startDate = new Date(`${range.startDate}T00:00:00.000Z`).toISOString();
      body.endDate = new Date(`${range.endDate}T23:59:59.999Z`).toISOString();
    } else if (year) {
      body.year = year;
    }

    const res = await authFetch(`${cleanUrl(apiUrl)}/holidays/bulk-weekends`, {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify(body),
    });
    const json = await parseJsonOrThrow(res, 'Failed to update weekends');
    const data = json?.data ?? json;
    return Array.isArray(data) ? data : [];
  },

  // Infer weekly off weekdays (>40 WEEKEND entries on that weekday, matching web)
  detectWeekendDays: (holidays: HolidayItem[]): number[] => {
    const dayCounts: Record<number, number> = {};
    holidays.forEach((h) => {
      if (h.type === 'WEEKEND') {
        const day = new Date(h.date).getDay();
        dayCounts[day] = (dayCounts[day] || 0) + 1;
      }
    });

    const detected: number[] = [];
    Object.keys(dayCounts).forEach((dayStr) => {
      const day = parseInt(dayStr, 10);
      if (dayCounts[day] > 40) detected.push(day);
    });
    return detected.sort((a, b) => a - b);
  },

  getNextHoliday: (holidays: HolidayItem[]): NextHolidaySummary | null => {
    const now = new Date();
    const todayMidnight = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate()
    );

    const upcoming = holidays
      .filter((h) => {
        if (h.type === 'WEEKEND') return false;
        const hd = new Date(h.date);
        const hdLocal = new Date(hd.getFullYear(), hd.getMonth(), hd.getDate());
        return hdLocal >= todayMidnight;
      })
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    if (upcoming.length === 0) return null;
    const next = upcoming[0];
    const nextD = new Date(next.date);
    const nextMidnight = new Date(
      nextD.getFullYear(),
      nextD.getMonth(),
      nextD.getDate()
    );
    const diffDays = Math.round(
      (nextMidnight.getTime() - todayMidnight.getTime()) / (1000 * 60 * 60 * 24)
    );

    return {
      id: next.id,
      name: next.name,
      date: next.date,
      daysLeft: Math.max(0, diffDays),
      isMandatory: next.isMandatory,
    };
  },

  calculateStats: (holidays: HolidayItem[]): HolidayStats => {
    let mandatoryCount = 0;
    let optionalCount = 0;
    let weekendCount = 0;

    for (const h of holidays) {
      if (h.type === 'WEEKEND') {
        weekendCount++;
      } else if (h.isMandatory) {
        mandatoryCount++;
      } else {
        optionalCount++;
      }
    }

    return {
      totalNonWeekend: mandatoryCount + optionalCount,
      mandatoryCount,
      optionalCount,
      weekendCount,
    };
  },
};

