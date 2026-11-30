export interface AdminMenuItem {
  id: string;
  label: string;
  subtitle: string;
  icon: string;
  to?: string;
  badge?: string;
  capability?: string;
}

export interface AdminMenuCategory {
  category: string;
  icon: string;
  items: AdminMenuItem[];
}

export const ADMIN_MENU_STRUCTURE: AdminMenuCategory[] = [
  {
    category: 'Overview',
    icon: 'activity',
    items: [
      { id: 'dashboard', label: 'Dashboard', subtitle: 'Executive business overview & stats', icon: 'grid', to: '/admin' },
      { id: 'calendar', label: 'Calendar', subtitle: 'Meetings, hearings & deadlines', icon: 'calendar', to: '/admin/calendar' },
      { id: 'analytics', label: 'Analytics', subtitle: 'Organizational KPI & productivity charts', icon: 'bar-chart-2', to: '/admin/analytics' },
    ],
  },
  {
    category: 'Management',
    icon: 'layers',
    items: [
      { id: 'users', label: 'Users Management', subtitle: 'System login accounts & credentials', icon: 'users', to: '/admin/users' },
      { id: 'employees', label: 'Employee Directory', subtitle: 'Staff profiles, designations & records', icon: 'briefcase', to: '/admin/employees', badge: 'Active' },
      { id: 'departments', label: 'Departments', subtitle: 'GST, Audit, Accounts, IT & HR units', icon: 'layers', to: '/admin/departments' },
      { id: 'clients', label: 'Client Portfolio', subtitle: 'Corporate accounts & active GSTINs', icon: 'globe', to: '/admin/clients' },
      { id: 'gst-mgmt', label: 'GST Management', subtitle: 'GSTR returns, ledgers & ITC verification', icon: 'file-text', to: '/admin/gst' },
      { id: 'memos', label: 'Work Memos', subtitle: 'Official notices, circulars & announcements', icon: 'file-text', to: '/admin/memos' },
      { id: 'visitors', label: 'Visitor Log', subtitle: 'Office guest check-in & meeting records', icon: 'user-check', to: '/admin/visitors' },
      { id: 'appointments', label: 'Appointments', subtitle: 'Client consultations & conference schedules', icon: 'clock', to: '/admin/appointments' },
      { id: 'video-meets', label: 'Video Meetings', subtitle: 'Virtual conference rooms & client huddles', icon: 'video', to: '/admin/video' },
      { id: 'whatsapp', label: 'WhatsApp Inbox', subtitle: 'Automated client messaging & broadcast', icon: 'message-circle', to: '/admin/whatsapp' },
      { id: 'office-docs', label: 'Office Docs', subtitle: 'Standard templates, policies & NDAs', icon: 'folder', to: '/admin/office-docs' },
      { id: 'parcels', label: 'Parcel / Dispatch', subtitle: 'Courier, physical challan & file tracking', icon: 'package', to: '/admin/parcels' },
      { id: 'challans', label: 'Tax Challans', subtitle: 'Verified GST & Advance Tax bank proofs', icon: 'file', to: '/admin/challans' },
      { id: 'payments', label: 'Client Payments', subtitle: 'Invoices, receipts & bank confirmations', icon: 'dollar-sign', to: '/admin/payments' },
      { id: 'complaints', label: 'Client Complaints', subtitle: 'Service grievances & escalations', icon: 'alert-triangle', to: '/admin/complaints' },
      { id: 'help', label: 'Help Slip', subtitle: 'Internal IT & hardware service tickets', icon: 'help-circle', to: '/admin/help' },
      { id: 'penalties', label: 'Penalties', subtitle: 'Punctuality policy deductions & waivers', icon: 'alert-circle', to: '/admin/penalties' },
    ],
  },
  {
    category: 'HR',
    icon: 'user-check',
    items: [
      { id: 'referrals', label: 'Referrals', subtitle: 'Candidate & client referral rewards', icon: 'user-plus', to: '/admin/referrals' },
      { id: 'reimbursements', label: 'Reimbursements', subtitle: 'Staff travel, meal & expense bills', icon: 'dollar-sign', to: '/admin/reimbursements', badge: 'Review' },
      { id: 'grievance', label: 'Grievances', subtitle: 'Confidential staff workplace submissions', icon: 'message-square', to: '/admin/grievances' },
      { id: 'payroll', label: 'Payroll', subtitle: 'Salary calculation, TDS & monthly slips', icon: 'credit-card', to: '/admin/payroll' },
      { id: 'leaves', label: 'Leave Management', subtitle: 'Pending leave requests & balances', icon: 'calendar', to: '/admin/leaves', badge: 'Review' },
      { id: 'attendance', label: 'Attendance', subtitle: 'Punctuality monitor, punch logs & bio sync', icon: 'clock', to: '/admin/attendance' },
      { id: 'assets', label: 'Asset Register', subtitle: 'Allocated laptops, SIM cards & hardware', icon: 'box', to: '/admin/assets' },
    ],
  },
  {
    category: 'Operations',
    icon: 'layout',
    items: [
      { id: 'workflows', label: 'FMS Workflows', subtitle: 'Flow Management System process steps', icon: 'git-commit', to: '/admin/workflows', badge: 'Core' },
      { id: 'checklists', label: 'Checklists', subtitle: 'Daily recurring operational checklists', icon: 'check-square', to: '/admin/checklists' },
      { id: 'delegation', label: 'Task Delegation', subtitle: 'Inter-department task assignments', icon: 'share-2', to: '/admin/delegation' },
      { id: 'consumer-delegation', label: 'Client Delegation', subtitle: 'Client specific delegation sheets', icon: 'external-link', to: '/admin/client-delegation' },
    ],
  },
  {
    category: 'CRM & Sales',
    icon: 'target',
    items: [
      { id: 'crm-leads', label: 'Leads', subtitle: 'Inbound sales inquiries & potential clients', icon: 'target', to: '/admin/crm', badge: 'Live' },
      { id: 'crm-accounts', label: 'Accounts', subtitle: 'Enterprise business client accounts', icon: 'briefcase', to: '/admin/crm' },
      { id: 'crm-contacts', label: 'Contacts', subtitle: 'Client stakeholders & decision makers', icon: 'users', to: '/admin/crm' },
      { id: 'crm-opps', label: 'Opportunities', subtitle: 'Sales pipeline stages & deal values', icon: 'activity', to: '/admin/crm' },
      { id: 'crm-followups', label: 'Follow-ups', subtitle: 'Scheduled sales calls & demos', icon: 'clock', to: '/admin/crm' },
      { id: 'crm-activities', label: 'Activity Log', subtitle: 'Call logs, notes & meeting minutes', icon: 'file-text', to: '/admin/crm' },
      { id: 'crm-proposals', label: 'Proposal Requests', subtitle: 'Custom client quotation approvals', icon: 'layers', to: '/admin/crm' },
      { id: 'crm-analytics', label: 'Global Analytics', subtitle: 'Sales conversion & revenue metrics', icon: 'bar-chart-2', to: '/admin/crm' },
      { id: 'crm-settings', label: 'CRM Settings', subtitle: 'Pipeline stages, sources & fields', icon: 'settings', to: '/admin/crm' },
    ],
  },
  {
    category: 'IMS (Inventory)',
    icon: 'box',
    items: [
      { id: 'ims-dash', label: 'Inventory Dashboard', subtitle: 'Stock value, inventory turnover & alerts', icon: 'box', to: '/admin/inventory' },
      { id: 'ims-feasibility', label: 'Order Feasibility', subtitle: 'Production capacity & raw material check', icon: 'check-circle', to: '/admin/inventory' },
      { id: 'ims-ledger', label: 'Stock Ledger', subtitle: 'Item movement, opening & closing stocks', icon: 'list', to: '/admin/inventory' },
      { id: 'ims-batches', label: 'Batch Tracking', subtitle: 'Lot numbers, expiry dates & warranties', icon: 'layers', to: '/admin/inventory' },
      { id: 'ims-orders', label: 'Sales Orders', subtitle: 'Confirmed client purchase orders', icon: 'shopping-cart', to: '/admin/inventory' },
      { id: 'ims-delivery', label: 'Delivery Notes', subtitle: 'Dispatch challans & transporter receipts', icon: 'truck', to: '/admin/inventory' },
      { id: 'ims-invoices', label: 'Sales Invoices', subtitle: 'GST e-invoices & bill of supply', icon: 'file-text', to: '/admin/inventory' },
      { id: 'ims-rfp', label: 'RFP / Quotations', subtitle: 'Vendor requests for pricing & tenders', icon: 'file-plus', to: '/admin/inventory' },
      { id: 'ims-po', label: 'Purchase Orders', subtitle: 'Procurement orders issued to suppliers', icon: 'shopping-bag', to: '/admin/inventory' },
      { id: 'ims-grn', label: 'Goods Receipt (GRN)', subtitle: 'Warehouse physical material intake', icon: 'download', to: '/admin/inventory' },
      { id: 'ims-replenish', label: 'Smart Replenish', subtitle: 'Automated reorder point notifications', icon: 'alert-circle', to: '/admin/inventory' },
      { id: 'ims-production', label: 'Production', subtitle: 'Manufacturing batches & work orders', icon: 'tool', to: '/admin/inventory' },
      { id: 'ims-setup', label: 'Master Setup', subtitle: 'SKUs, HSN codes, categories & units', icon: 'sliders', to: '/admin/inventory' },
    ],
  },
  {
    category: 'System',
    icon: 'cpu',
    items: [
      { id: 'roles', label: 'Roles & Permissions', subtitle: 'RBAC capability tags & module access', icon: 'shield', to: '/admin/roles', badge: 'Security' },
      { id: 'ip-mgmt', label: 'Attendance Controls', subtitle: 'Allowed IP ranges & office Wi-Fi rules', icon: 'wifi', to: '/admin/attendance-controls' },
      { id: 'notifications', label: 'Notifications', subtitle: 'Trigger rules, SMS & email templates', icon: 'bell', to: '/admin/notifications' },
      { id: 'tally-sync', label: 'Tally Connections', subtitle: 'Tally XML / ODBC real-time sync server', icon: 'server', to: '/admin/tally' },
      { id: 'gst-api', label: 'GST API Tracker', subtitle: 'GSP quota consumption & rate limits', icon: 'activity', to: '/admin/settings' },
      { id: 'holidays', label: 'Holidays', subtitle: 'Company declared gazetted calendar', icon: 'sun', to: '/admin/holidays' },
    ],
  },
];

/**
 * Route paths corresponding to actual screen files under `src/app/admin/`.
 * Used by both `AdminSettingsScreen` and `AdminSidebarModal` so navigation
 * stays consistent across the Settings tab and Sidebar drawer.
 */
export const IMPLEMENTED_ADMIN_ROUTES = new Set<string>([
  '/admin',
  '/admin/employees',
  '/admin/approvals',
  '/admin/crm',
  '/admin/settings',
  '/admin/users',
  '/admin/departments',
  '/admin/clients',
  '/admin/gst',
  '/admin/memos',
  '/admin/payments',
  '/admin/parcels',
  '/admin/office-docs',
  '/admin/appointments',
  '/admin/visitors',
  '/admin/complaints',
  '/admin/help',
  '/admin/penalties',
  '/admin/referrals',
  '/admin/reimbursements',
  '/admin/grievances',
  '/admin/payroll',
  '/admin/leaves',
  '/admin/attendance',
  '/admin/assets',
  '/admin/roles',
  '/admin/attendance-controls',
  '/admin/notifications',
  '/admin/tally',
  '/admin/holidays',
]);

export function isImplementedAdminRoute(route?: string): boolean {
  return Boolean(route && IMPLEMENTED_ADMIN_ROUTES.has(route));
}
