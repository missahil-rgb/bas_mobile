import { authFetch } from '../utils/authFetch';
import type { AdminHome, InboxKind } from './adminHome';

type Row = {
  id?: string;
  dueAt?: string;
  assignedEmployeeName?: string;
  lead?: { companyName?: string; name?: string };
  opportunity?: { title?: string };
  status?: string;
  createdAt?: string;
  employeeId?: string;
  employee?: { id?: string };
  amount?: number | string;
  priority?: string;
  isCancelled?: boolean;
  payoutStatus?: string;
  start?: string;
  end?: string;
  title?: string;
  allDay?: boolean;
  isAllDay?: boolean;
};
type Payload = {
  success?: boolean;
  data?: Row[] | Payload;
  items?: Row[];
  total?: number;
  pagination?: { total: number };
  tasks?: { total: number; completed: number; cancelled: number; overdue: number };
  stats?: { total: number; done: number; cancelled: number; overdue: number; notTransferred: number };
};
function rows(body: Payload): Row[] {
  const list = Array.isArray(body) ? body : (body.data ?? body.items);
  if (!Array.isArray(list)) throw new Error('Unexpected list');
  return list;
}
function summary(body: Payload) {
  return body.data && !Array.isArray(body.data) ? body.data : body;
}
const DAY = 86400000;
const officeDate = (ms: number) => new Date(ms + 330 * 60000).toISOString().slice(0, 10);

// Older BAS deployments expose individual module endpoints only. Keep their
// native all-time denominators separate from the new due-today dashboard.
export async function loadHomeModules(
  base: string,
  token: string,
  signal: AbortSignal,
  can: (cap: string) => boolean,
  now = Date.now(),
): Promise<AdminHome> {
  const today = officeDate(now);
  const start = Date.parse(today + 'T00:00:00+05:30');
  const end = start + DAY - 1;
  const home: AdminHome = {
    source: 'modules',
    asOf: new Date(now).toISOString(),
    groups: [],
    work: [],
    agenda: [],
    sections: [],
    unavailable: [],
  };
  const jobs: (() => Promise<void>)[] = [];
  let expired = false;
  function read(cap: string, label: string, path: string, apply: (body: Payload) => void) {
    if (!can(cap)) return;
    jobs.push(async () => {
      if (signal.aborted || expired) return;
      try {
        const response = await authFetch(base + path, {
          headers: { Authorization: 'Bearer ' + token },
          signal,
        });
        if (response.status === 401) {
          expired = true;
          return;
        }
        if (response.status === 403) return;
        if (!response.ok) throw new Error('Module unavailable');
        const body: Payload = await response.json();
        if (body.success === false) throw new Error('Module unavailable');
        apply(body);
        home.sections.push(label);
      } catch {
        home.unavailable.push(label);
      }
    });
  }
  function group(
    label: string,
    route: string,
    kind: InboxKind,
    items: Row[],
    count = items.length,
    urgent = false,
  ) {
    if (count <= 0) return;
    const since = items
      .map((r) => r.createdAt)
      .filter((s): s is string => !!s)
      .sort()[0];
    home.groups.push({
      label,
      route,
      kind,
      count,
      urgent,
      since: count === items.length ? since : undefined,
    });
  }
  // The report filters by UTC dates. Split into office days after fetching.
  const until = start + 7 * DAY;
  read(
    'view_crm_reports',
    'Sales follow-ups',
    '/crm/reports/pending-followups?to=' + new Date(until - 1).toISOString().slice(0, 10),
    (body) => {
      const pending = rows(body).filter((r) => r.status === 'PENDING');
      const items: NonNullable<AdminHome['followUps']>['items'] = [];
      const overdue: Row[] = [];
      let todayCount = 0;
      for (const row of pending) {
        const due = Date.parse(row.dueAt ?? '');
        if (!row.dueAt || !row.id || !Number.isFinite(due)) throw new Error('Invalid follow-up record');
        if (due < now) {
          overdue.push(row);
          continue;
        }
        if (due >= until) continue;
        if (due <= end) todayCount++;
        items.push({
          id: row.id,
          dueAt: row.dueAt,
          owner: row.assignedEmployeeName?.trim() || 'Owner unavailable',
          target: row.opportunity?.title || row.lead?.companyName || row.lead?.name || 'Sales follow-up',
        });
      }
      items.sort((a, b) => Date.parse(a.dueAt) - Date.parse(b.dueAt) || a.id.localeCompare(b.id));
      home.followUps = { today: todayCount, later: items.length - todayCount, items: items.slice(0, 3) };
      group('Overdue CRM follow-ups', 'web:CRM → Follow-ups', 'Issues', overdue, overdue.length, true);
    },
  );
  read('list_attendance', 'Attendance', '/attendance?date=' + today + '&limit=250', (body) => {
    const list = rows(body);
    if ((body.pagination?.total ?? 0) > list.length) throw new Error('Incomplete attendance');
    const staff = new Map<string, string>();
    for (const r of list) {
      const id = r.employeeId ?? r.employee?.id;
      if (!id || !r.status) throw new Error('Unknown attendance record');
      if (!staff.has(id)) staff.set(id, r.status);
    }
    const count = (...states: string[]) =>
      Array.from(staff.values()).filter((s) => states.includes(s)).length;
    home.workforce = {
      present: count('PRESENT', 'LATE', 'EARLY_LEAVE', 'WFH', 'HALF_DAY'),
      leave: count('ON_LEAVE'),
      absent: count('ABSENT'),
      late: count('LATE'),
      half: count('HALF_DAY'),
    };
  });
  read('list_leave_requests', 'Leave', '/leave-requests?status=PENDING', (body) =>
    group(
      'Leave requests',
      'leaves?status=PENDING',
      'Review',
      rows(body).filter((r) => r.status === 'PENDING' && !r.isCancelled),
    ),
  );
  read('list_reimbursements', 'Claims', '/reimbursements', (body) => {
    const claims = rows(body);
    group(
      'Expense claims',
      'reimbursements?status=PENDING',
      'Review',
      claims.filter((r) => r.status === 'PENDING'),
    );
    group(
      'Approved claims awaiting payout',
      'reimbursements?status=APPROVED',
      'Issues',
      claims.filter((r) => r.status === 'APPROVED' && r.payoutStatus === 'NOT_PAID'),
    );
  });
  read(
    'view_all_appointment_requests',
    'Appointments inbox',
    '/appointment-requests/all?status=PENDING',
    (body) =>
      group(
        'Appointment requests',
        'appointments?inbox=requests',
        'Review',
        rows(body).filter((r) => r.status === 'PENDING'),
      ),
  );
  read('list_asset_request', 'Assets', '/assets/requests/list?status=PENDING', (body) =>
    group(
      'Asset requests',
      'assets?status=PENDING',
      'Review',
      rows(body).filter((r) => r.status === 'PENDING'),
    ),
  );
  read('list_complaints', 'Complaints', '/complaints?status=OPEN', (body) => {
    const open = rows(body).filter((r) => r.status === 'OPEN');
    group(
      'Open complaints',
      'complaints?status=OPEN',
      'Issues',
      open,
      body.pagination?.total ?? open.length,
    );
  });
  read('list_grievances', 'Grievances', '/grievances', (body) =>
    group(
      'Unresolved grievances',
      'grievances',
      'Issues',
      rows(body).filter((r) => r.status === 'OPEN' || r.status === 'IN_PROGRESS'),
    ),
  );
  read('get_all_help_request', 'Help', '/help/admin/all', (body) => {
    const list = rows(body);
    group(
      'Support requests',
      'help',
      'Issues',
      list.filter((r) => r.status === 'PENDING' && r.priority !== 'CRITICAL'),
    );
    group(
      'Critical support',
      'help',
      'Issues',
      list.filter(
        (r) => r.priority === 'CRITICAL' && ['PENDING', 'ACCEPTED', 'IN_PROGRESS'].includes(r.status ?? ''),
      ),
      undefined,
      true,
    );
    group(
      'Support resolutions',
      'help',
      'Verify',
      list.filter((r) => r.status === 'COMPLETED_PENDING_VERIFICATION'),
    );
  });
  read('view_work_status_dashboard_summary', 'Workflows', '/dashboard/work-status/summary', (body) => {
    const tasks = summary(body).tasks;
    if (!tasks || ![tasks.total, tasks.completed, tasks.cancelled, tasks.overdue].every(Number.isFinite))
      throw new Error('Missing workflow totals');
    home.work.push({
      route: 'workflows',
      label: 'Workflow steps',
      due: tasks.total - tasks.cancelled,
      done: tasks.completed,
      overdue: tasks.overdue,
    });
  });
  read('list_memos', 'Memos', '/memos?page=1&limit=1', (body) => {
    const m = body.stats ?? summary(body).stats;
    if (!m || ![m.total, m.cancelled, m.done, m.overdue].every(Number.isFinite))
      throw new Error('Missing memo totals');
    home.work.push({
      route: 'memos',
      label: 'Work memos',
      due: m.total - m.cancelled,
      done: m.done,
      overdue: m.overdue,
    });
    if (m.notTransferred)
      group('Memos awaiting transfer', 'memos?queue=transfer', 'Issues', [], m.notTransferred);
  });
  read(
    'view_calendar',
    'Calendar',
    '/calendar?' +
      new URLSearchParams({ start: new Date(start).toISOString(), end: new Date(end).toISOString() }),
    (body) => {
      for (const r of rows(body)) {
        if (!r.start || !r.title || !(Date.parse(r.start) <= end)) continue;
        const allDay = !!(r.isAllDay || r.allDay);
        if (!allDay && Date.parse(r.end ?? r.start) < now) continue;
        home.agenda.push({ title: r.title, start: r.start, route: 'calendar', allDay });
      }
      home.agenda.sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
    },
  );
  const month = today.slice(0, 7);
  const first = Math.min(start - 6 * DAY, Date.parse(month + '-01T00:00:00+05:30'));
  read(
    'list_payments',
    'Collections',
    '/payments?' +
      new URLSearchParams({
        startDate: new Date(first).toISOString(),
        endDate: new Date(end).toISOString(),
      }),
    (body) => {
      const sums = new Map<string, number>();
      let monthly = 0;
      for (const payment of rows(body)) {
        if (payment.status !== 'COMPLETED') continue;
        const cents = Math.round(Number(payment.amount) * 100);
        if (!Number.isFinite(cents) || !payment.createdAt) throw new Error('Incomplete payment');
        const key = officeDate(Date.parse(payment.createdAt));
        if (key.startsWith(month) && key <= today) monthly += cents;
        sums.set(key, (sums.get(key) ?? 0) + cents);
      }
      const daily = Array.from(
        { length: 7 },
        (_, i) => (sums.get(officeDate(start - (6 - i) * DAY)) ?? 0) / 100,
      );
      home.finance = { today: daily[6], month: monthly / 100, daily };
    },
  );
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      while (jobs.length) await jobs.shift()?.();
    }),
  );
  if (signal.aborted) throw new Error('Dashboard request cancelled.');
  if (expired) throw new Error('Session expired. Please sign in again.');
  if (!home.sections.length && home.unavailable.length)
    throw new Error('Unable to load dashboard modules. Check your server connection and retry.');
  home.groups.sort(
    (a, b) =>
      Number(b.urgent) - Number(a.urgent) ||
      (a.since ?? '~').localeCompare(b.since ?? '~') ||
      a.label.localeCompare(b.label),
  );
  home.work.sort((a, b) => b.overdue - a.overdue || a.label.localeCompare(b.label));
  return home;
}
