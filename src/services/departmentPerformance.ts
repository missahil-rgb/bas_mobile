import { authFetch } from '../utils/authFetch';

export type Report = 'workflow' | 'memo';
export type Period = 'month' | 'week' | 'all';
export interface DepartmentResult {
  id: string;
  name: string;
  total: number;
  completed: number;
  pending: number;
  overdue?: number;
  percent: number;
}

function count(value: unknown): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0)
    throw new Error('Invalid department count');
  return value;
}

export function departmentResults(records: unknown, report: Report): DepartmentResult[] {
  if (!Array.isArray(records)) throw new Error('Missing department report');
  const workflow = report === 'workflow';
  return records
    .map((row) => {
      const total = workflow
        ? count(row.totalTasks) - count(row.cancelledTasks)
        : count(row.totalMemos) - count(row.cancelledMemos);
      const completed = count(workflow ? row.completedTasks : row.completedMemos);
      const pending = workflow
        ? count(row.pendingTasks)
        : count(row.pendingMemos) + count(row.inProgressMemos);
      const overdue = workflow ? count(row.overdueTasks) : undefined;
      if (total < completed + pending || (overdue ?? 0) > pending)
        throw new Error('Inconsistent department counts');
      return {
        id: row.departmentId ?? 'unassigned',
        name: row.departmentName || 'No department assigned',
        total,
        completed,
        pending,
        overdue,
        percent: total ? Math.floor((completed * 100) / total) : 0,
      };
    })
    .filter(
      (row) =>
        row.id !== 'unassigned' &&
        row.id !== 'UNASSIGNED_DEPARTMENT' &&
        !/^(unassigned|no department)/i.test(row.name.trim()),
    )
    .sort(
      (a, b) =>
        (b.overdue ?? 0) - (a.overdue ?? 0) ||
        b.pending - a.pending ||
        b.total - a.total ||
        a.percent - b.percent ||
        a.name.localeCompare(b.name),
    );
}

export async function fetchDepartmentPerformance(
  apiUrl: string,
  token: string,
  report: Report,
  period: Period,
  asOf: string,
  signal: AbortSignal,
) {
  const root = apiUrl.replace(/\/+$/, '').replace(/\/api$/, '') + '/api';
  const path =
    report === 'workflow'
      ? '/dashboard/work-status/department-report'
      : '/analytical-dashboards/departments';
  const day = new Date(Date.parse(asOf) + 330 * 60000);
  const to = day.toISOString().slice(0, 10);
  if (period === 'week') day.setUTCDate(day.getUTCDate() - 6);
  else day.setUTCDate(1);
  const query = period === 'all' ? '' : '?fromDate=' + day.toISOString().slice(0, 10) + '&toDate=' + to;
  const [response, deptResponse] = await Promise.all([
    authFetch(root + path + query, {
      headers: { Authorization: 'Bearer ' + token },
      signal,
    }),
    authFetch(root + '/departments?limit=1000', {
      headers: { Authorization: 'Bearer ' + token },
      signal,
    })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null),
  ]);
  if (!response.ok)
    throw new Error(
      response.status === 403
        ? 'You don’t have access to this report.'
        : 'Couldn’t load department performance.',
    );
  const body = await response.json();
  const results = departmentResults(body.data, report);

  if (deptResponse) {
    const rawDepts: any[] = Array.isArray(deptResponse)
      ? deptResponse
      : deptResponse?.data?.data || deptResponse?.data || [];
    const seenIds = new Set(results.map((r) => r.id));
    const seenNames = new Set(results.map((r) => r.name.trim().toLowerCase()));

    for (const dept of rawDepts) {
      if (dept?.isActive === false || String(dept?.status || '').toUpperCase() === 'INACTIVE') {
        continue;
      }
      const id = String(dept?.id || '');
      const name = String(dept?.name || '').trim();
      if (!id || !name) continue;
      if (seenIds.has(id) || seenNames.has(name.toLowerCase())) continue;

      results.push({
        id,
        name,
        total: 0,
        completed: 0,
        pending: 0,
        overdue: report === 'workflow' ? 0 : undefined,
        percent: 0,
      });
    }

    results.sort(
      (a, b) =>
        (b.overdue ?? 0) - (a.overdue ?? 0) ||
        b.pending - a.pending ||
        b.total - a.total ||
        a.percent - b.percent ||
        a.name.localeCompare(b.name),
    );
  }

  return results;
}
