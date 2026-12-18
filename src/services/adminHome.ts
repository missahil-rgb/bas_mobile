import { loadHomeModules } from './adminHomeModules';
import { Alert } from 'react-native';
import type { useRouter } from 'expo-router';
import { authFetch } from '../utils/authFetch';

export type InboxKind = 'Review' | 'Issues' | 'Verify';
export interface DepartmentPerformanceRow {
  departmentId: string | null;
  departmentName: string;
  completed: number;
  pending: number;
  overdue: number;
  total: number;
  completionRate: number;
}
export interface AdminHome {
  source?: 'modules';
  asOf: string;
  sections: string[];
  unavailable: string[];
  groups: {
    kind: InboxKind;
    urgent: boolean;
    label: string;
    route: string;
    count: number;
    since?: string;
  }[];
  work: { label: string; route: string; due: number; done: number; overdue: number }[];
  followUps?: {
    today: number;
    later: number;
    items: { id: string; dueAt: string; target: string; owner: string }[];
  };

  workforce?: { present: number; absent: number; leave: number; late: number; half: number };
  finance?: { today: number; month: number; daily: number[] };
  departments?: DepartmentPerformanceRow[];
  agenda: { title: string; start: string; route: string; allDay?: boolean }[];
}

export async function fetchAdminHome(
  apiUrl: string,
  token: string,
  signal: AbortSignal,
  can: (capability: string) => boolean,
): Promise<AdminHome> {
  const root = apiUrl.replace(/\/+$/, '').replace(/\/api$/, '');
  const now = new Date();
  const officeNow = new Date(now.getTime() + 330 * 60000);
  const todayStr = officeNow.toISOString().slice(0, 10);
  const monthStartStr = todayStr.slice(0, 8) + '01';

  const deptPromise = can('view_work_status_department_report')
    ? authFetch(
        `${root}/api/dashboard/work-status/department-report?fromDate=${monthStartStr}&toDate=${todayStr}`,
        { headers: { Authorization: 'Bearer ' + token }, signal },
      )
        .then(async (r) => {
          if (!r.ok) return undefined;
          const json = await r.json();
          const list = Array.isArray(json?.data) ? json.data : [];
          return list
            .filter((d: any) => (Number(d.totalTasks) || 0) - (Number(d.cancelledTasks) || 0) > 0)
            .map((d: any): DepartmentPerformanceRow => {
              const completed = Number(d.completedTasks) || 0;
              const pending = Number(d.pendingTasks) || 0;
              const overdue = Number(d.overdueTasks) || 0;
              const active = Math.max(0, (Number(d.totalTasks) || 0) - (Number(d.cancelledTasks) || 0));
              const completionRate = active > 0 ? Math.round((completed / active) * 100) : 0;
              return {
                departmentId: d.departmentId ?? null,
                departmentName: String(d.departmentName || 'Department'),
                completed,
                pending,
                overdue,
                total: active,
                completionRate,
              };
            });
        })
        .catch(() => undefined)
    : Promise.resolve(undefined);

  const [res, departments] = await Promise.all([
    authFetch(root + '/api/admin-dashboard/summary', {
      headers: { Authorization: 'Bearer ' + token },
      signal,
    }),
    deptPromise,
  ]);
  // Only fall back for missing routes. Authentication failures are authoritative.
  if (res.status === 404 || res.status === 405) {
    const fallback = await loadHomeModules(root + '/api', token, signal, can);
    return departments ? { ...fallback, departments } : fallback;
  }
  if (res.status === 401) throw new Error('Session expired. Please sign in again.');
  if (res.status === 403) throw new Error('Your role does not have dashboard access.');
  if (!res.ok) throw new Error('Dashboard unavailable. Check the server connection and retry.');
  const data: AdminHome = await res.json();
  if (
    !data.asOf ||
    ![data.work, data.groups, data.agenda, data.sections, data.unavailable].every(Array.isArray)
  )
    throw new Error('Unexpected dashboard response. Please retry.');
  return departments && !data.departments ? { ...data, departments } : data;
}
export function openHomeItem(router: ReturnType<typeof useRouter>, path: string) {
  if (path.startsWith('web:')) {
    Alert.alert('Continue in BAS web', 'Open the Admin portal and select ' + path.slice(4) + '.');
    return;
  }
  router.push(('/admin/' + path) as never);
}
