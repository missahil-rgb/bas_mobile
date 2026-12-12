import type { AdminHome, InboxKind } from './adminHome';

export type InboxFilter = InboxKind | 'All';

// Summary API reports individual queues. Compatibility mode reports module names.
const queues = new Set([
  'Leave',
  'Claims',
  'Assets',
  'Complaints',
  'Grievances',
  'Help',
  'Memos',
  'Appointments inbox',
  'Leave requests',
  'Expense claims',
  'Approved claims awaiting payout',
  'Asset requests',
  'Asset returns',
  'Reported asset issues',
  'Appointment requests',
  'Open complaints',
  'Unresolved grievances',
  'Support requests',
  'Critical support',
  'Memos awaiting transfer',
  'Support resolutions',
  'Submitted delegations',
  'Client submissions',
  'Checklist submissions',
  'Sales follow-ups',
  'Overdue CRM follow-ups',
  'Payroll awaiting payment confirmation',
  'Unassigned tasks',
  'Submitted tasks',
  'Hiring requisitions',
  'Job offers',
  'Blocked or quarantined batches',
]);

export function homeCounts(data: AdminHome) {
  const counts: Record<InboxFilter, number> = { All: 0, Review: 0, Issues: 0, Verify: 0 };
  for (const group of data.groups) {
    counts[group.kind] += group.count;
    counts.All += group.count;
  }
  const missing = data.unavailable.filter((name) => queues.has(name));
  const loaded =
    data.groups.length > 0 || data.sections.some((name) => queues.has(name) && !missing.includes(name));
  // Count records, not distinct client engagements. A memo can own several workflow steps.
  const work = data.work.reduce(
    (sum, w) => ({
      done: sum.done + w.done,
      due: sum.due + w.due,
      overdue: sum.overdue + w.overdue,
    }),
    { done: 0, due: 0, overdue: 0 },
  );
  return { counts, missing, loaded, work };
}
