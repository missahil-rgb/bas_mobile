// Breadcrumb: bas_mobile/src/admin/data/adminSidebarData.ts

export interface AdminMenuItem {
  id: string;
  label: string;
  subtitle: string;
  icon: string;
  to?: string;
  badge?: string;
  capability?: string;
  anyCapabilities?: string[];
}

export interface AdminMenuCategory {
  category: string;
  icon: string;
  items: AdminMenuItem[];
}

/**
 * Admin module navigation catalog & RBAC capability mapping
 * aligned 1:1 with bas_frontend/src/components/administrationDashboard/AdminsidebarData.tsx.
 */
export const ADMIN_MENU_STRUCTURE: AdminMenuCategory[] = [
  {
    category: 'Overview',
    icon: 'activity',
    items: [
      { id: 'dashboard', label: 'Dashboard', subtitle: 'Executive business overview & stats', icon: 'grid', to: '/admin' },
      { id: 'chat', label: 'Messages & Chat', subtitle: 'Direct team messages & group channels', icon: 'message-square', to: '/admin/chat' },
      { id: 'calendar', label: 'Calendar', subtitle: 'Meetings, hearings & deadlines', icon: 'calendar', to: '/admin/calendar' },
      { id: 'analytics', label: 'Analytics', subtitle: 'Organizational KPI & productivity charts', icon: 'bar-chart-2', to: '/admin/analytics', capability: 'view_analytics_dashboard' },
    ],
  },
  {
    category: 'Management',
    icon: 'layers',
    items: [
      { id: 'users', label: 'Users Management', subtitle: 'System login accounts & credentials', icon: 'users', to: '/admin/users', capability: 'list_users' },
      { id: 'employees', label: 'Employee Directory', subtitle: 'Staff profiles, designations & records', icon: 'briefcase', to: '/admin/employees', badge: 'Active', capability: 'list_employees' },
      { id: 'departments', label: 'Departments', subtitle: 'GST, Audit, Accounts, IT & HR units', icon: 'layers', to: '/admin/departments', capability: 'list_departments' },
      { id: 'clients', label: 'Client Portfolio', subtitle: 'Corporate accounts & active GSTINs', icon: 'globe', to: '/admin/clients', capability: 'list_clients' },
      { id: 'gst-mgmt', label: 'GST Management', subtitle: 'GSTR returns, ledgers & ITC verification', icon: 'file-text', to: '/admin/gst', capability: 'view_gst_profiles' },
      { id: 'memos', label: 'Work Memos', subtitle: 'Official notices, circulars & announcements', icon: 'file-text', to: '/admin/memos', capability: 'list_memos' },
      { id: 'visitors', label: 'Visitor Log', subtitle: 'Office guest check-in & meeting records', icon: 'user-check', to: '/admin/visitors', capability: 'view_visitor_history' },
      { id: 'appointments', label: 'Appointments', subtitle: 'Client consultations & conference schedules', icon: 'clock', to: '/admin/appointments', capability: 'list_appointments' },
      { id: 'video-meets', label: 'Video Meetings', subtitle: 'Virtual conference rooms & client huddles', icon: 'video', to: '/admin/video', capability: 'view_meetings_page' },
      {
        id: 'whatsapp',
        label: 'WhatsApp Inbox',
        subtitle: 'Automated client messaging & broadcast',
        icon: 'message-circle',
        to: '/admin/whatsapp',
        capability: 'view_whatsapp_chat_page',
        anyCapabilities: ['view_whatsapp_chat_page', 'list_whatsapp_conversations', 'view_whatsapp_ai_triage'],
      },
      { id: 'office-docs', label: 'Office Docs', subtitle: 'Standard templates, policies & NDAs', icon: 'folder', to: '/admin/office-docs', capability: 'list_office_docs' },
      { id: 'parcels', label: 'Parcel / Dispatch', subtitle: 'Courier, physical challan & file tracking', icon: 'package', to: '/admin/parcels', capability: 'list_parcels' },
      { id: 'challans', label: 'Tax Challans', subtitle: 'Verified GST & Advance Tax bank proofs', icon: 'file', to: '/admin/challans', capability: 'list_challans' },
      { id: 'payments', label: 'Client Payments', subtitle: 'Invoices, receipts & bank confirmations', icon: 'dollar-sign', to: '/admin/payments', capability: 'list_payments' },
      { id: 'complaints', label: 'Client Complaints', subtitle: 'Service grievances & escalations', icon: 'alert-triangle', to: '/admin/complaints', capability: 'list_complaints' },
      { id: 'help', label: 'Help Slip', subtitle: 'Internal IT & hardware service tickets', icon: 'help-circle', to: '/admin/help', capability: 'list_assets' },
      { id: 'penalties', label: 'Penalties', subtitle: 'Punctuality policy deductions & waivers', icon: 'alert-circle', to: '/admin/penalties', capability: 'list_penalties' },
    ],
  },
  {
    category: 'HR',
    icon: 'user-check',
    items: [
      { id: 'referrals', label: 'Referrals', subtitle: 'Candidate & client referral rewards', icon: 'user-plus', to: '/admin/referrals', capability: 'list_referrals' },
      { id: 'reimbursements', label: 'Reimbursements', subtitle: 'Staff travel, meal & expense bills', icon: 'dollar-sign', to: '/admin/reimbursements', badge: 'Review', capability: 'list_reimbursements' },
      { id: 'grievance', label: 'Grievances', subtitle: 'Confidential staff workplace submissions', icon: 'message-square', to: '/admin/grievances', capability: 'list_grievances' },
      { id: 'payroll', label: 'Payroll', subtitle: 'Salary calculation, TDS & monthly slips', icon: 'credit-card', to: '/admin/payroll', capability: 'list_payroll_runs' },
      { id: 'leaves', label: 'Leave Management', subtitle: 'Pending leave requests & balances', icon: 'calendar', to: '/admin/leaves', badge: 'Review', capability: 'list_leave_requests' },
      { id: 'attendance', label: 'Attendance', subtitle: 'Punctuality monitor, punch logs & bio sync', icon: 'clock', to: '/admin/attendance', capability: 'list_attendance' },
      { id: 'assets', label: 'Asset Register', subtitle: 'Allocated laptops, SIM cards & hardware', icon: 'box', to: '/admin/assets', capability: 'list_assets' },
    ],
  },
  {
    category: 'Operations',
    icon: 'layout',
    items: [
      { id: 'workflows', label: 'FMS Workflows', subtitle: 'Flow Management System process steps', icon: 'git-commit', to: '/admin/workflows', badge: 'Core', capability: 'view_fms_template', anyCapabilities: ['view_fms_template', 'list_fms_templates'] },
      { id: 'checklists', label: 'Checklists', subtitle: 'Daily recurring operational checklists', icon: 'check-square', to: '/admin/checklists', capability: 'list_checklist_groups' },
      { id: 'delegation', label: 'Task Delegation', subtitle: 'Inter-department task assignments', icon: 'share-2', to: '/admin/delegation', capability: 'view_delegation_logs' },
      { id: 'consumer-delegation', label: 'Client Delegation', subtitle: 'Client specific delegation sheets', icon: 'external-link', to: '/admin/client-delegation', capability: 'view_delegation_logs' },
    ],
  },
  {
    category: 'CRM & Sales',
    icon: 'target',
    items: [
      { id: 'crm-leads', label: 'Leads', subtitle: 'Inbound sales inquiries & potential clients', icon: 'target', to: '/admin/crm', badge: 'Live', capability: 'view_crm_lead' },
      { id: 'crm-accounts', label: 'Accounts', subtitle: 'Enterprise business client accounts', icon: 'briefcase', to: '/admin/crm', capability: 'view_crm_account' },
      { id: 'crm-contacts', label: 'Contacts', subtitle: 'Client stakeholders & decision makers', icon: 'users', to: '/admin/crm', capability: 'view_crm_contact' },
      { id: 'crm-opps', label: 'Opportunities', subtitle: 'Sales pipeline stages & deal values', icon: 'activity', to: '/admin/crm', capability: 'view_crm_opportunity' },
      { id: 'crm-followups', label: 'Follow-ups', subtitle: 'Scheduled sales calls & demos', icon: 'clock', to: '/admin/crm', capability: 'view_crm_followup' },
      { id: 'crm-activities', label: 'Activity Log', subtitle: 'Call logs, notes & meeting minutes', icon: 'file-text', to: '/admin/crm', capability: 'list_crm_activities' },
      { id: 'crm-proposals', label: 'Proposal Requests', subtitle: 'Custom client quotation approvals', icon: 'layers', to: '/admin/crm', capability: 'view_crm_proposal_request' },
      { id: 'crm-analytics', label: 'Global Analytics', subtitle: 'Sales conversion & revenue metrics', icon: 'bar-chart-2', to: '/admin/crm', capability: 'view_crm_reports' },
      { id: 'crm-settings', label: 'CRM Settings', subtitle: 'Pipeline stages, sources & fields', icon: 'settings', to: '/admin/crm', capability: 'list_crm_pipelines' },
    ],
  },
  {
    category: 'IMS (Inventory)',
    icon: 'box',
    items: [
      { id: 'ims-dash', label: 'Inventory Dashboard', subtitle: 'Stock value, inventory turnover & alerts', icon: 'box', to: '/admin/inventory', capability: 'view_ims_inventory' },
      { id: 'ims-feasibility', label: 'Order Feasibility', subtitle: 'Production capacity & raw material check', icon: 'check-circle', to: '/admin/inventory', capability: 'view_ims_order_feasibility' },
      { id: 'ims-ledger', label: 'Stock Ledger', subtitle: 'Item movement, opening & closing stocks', icon: 'list', to: '/admin/inventory', capability: 'view_ims_stock_ledger' },
      { id: 'ims-batches', label: 'Batch Tracking', subtitle: 'Lot numbers, expiry dates & warranties', icon: 'layers', to: '/admin/inventory', capability: 'view_ims_stock_ledger' },
      { id: 'ims-orders', label: 'Sales Orders', subtitle: 'Confirmed client purchase orders', icon: 'shopping-cart', to: '/admin/inventory', capability: 'view_ims_stock_ledger' },
      { id: 'ims-delivery', label: 'Delivery Notes', subtitle: 'Dispatch challans & transporter receipts', icon: 'truck', to: '/admin/inventory', capability: 'view_ims_stock_ledger' },
      { id: 'ims-invoices', label: 'Sales Invoices', subtitle: 'GST e-invoices & bill of supply', icon: 'file-text', to: '/admin/inventory', capability: 'view_ims_stock_ledger' },
      { id: 'ims-rfp', label: 'RFP / Quotations', subtitle: 'Vendor requests for pricing & tenders', icon: 'file-plus', to: '/admin/inventory', capability: 'view_ims_rfps' },
      { id: 'ims-po', label: 'Purchase Orders', subtitle: 'Procurement orders issued to suppliers', icon: 'shopping-bag', to: '/admin/inventory', capability: 'view_ims_purchase_orders' },
      { id: 'ims-grn', label: 'Goods Receipt (GRN)', subtitle: 'Warehouse physical material intake', icon: 'download', to: '/admin/inventory', capability: 'view_ims_grns' },
      { id: 'ims-replenish', label: 'Smart Replenish', subtitle: 'Automated reorder point notifications', icon: 'alert-circle', to: '/admin/inventory', capability: 'view_ims_smart_replenish' },
      { id: 'ims-production', label: 'Production', subtitle: 'Manufacturing batches & work orders', icon: 'tool', to: '/admin/inventory', capability: 'view_ims_production' },
      { id: 'ims-setup', label: 'Master Setup', subtitle: 'SKUs, HSN codes, categories & units', icon: 'sliders', to: '/admin/inventory', capability: 'view_ims_settings' },
    ],
  },
  {
    category: 'System',
    icon: 'cpu',
    items: [
      { id: 'roles', label: 'Roles & Permissions', subtitle: 'RBAC capability tags & module access', icon: 'shield', to: '/admin/roles', badge: 'Security', capability: 'list_roles' },
      { id: 'ip-mgmt', label: 'Attendance Controls', subtitle: 'Allowed IP ranges & office Wi-Fi rules', icon: 'wifi', to: '/admin/attendance-controls', capability: 'list_allowed_ips' },
      { id: 'notifications', label: 'Notifications', subtitle: 'Trigger rules, SMS & email templates', icon: 'bell', to: '/admin/notifications', capability: 'edit_notification_rule' },
      { id: 'tally-sync', label: 'Tally Connections', subtitle: 'Tally XML / ODBC real-time sync server', icon: 'server', to: '/admin/tally', capability: 'tally_sync' },
      { id: 'gst-api', label: 'GST API Tracker', subtitle: 'GSP quota consumption & rate limits', icon: 'activity', to: '/admin/settings', capability: 'view_gst_api_tracker' },
      { id: 'holidays', label: 'Holidays', subtitle: 'Company declared gazetted calendar', icon: 'sun', to: '/admin/holidays', capability: 'view_holidays' },
    ],
  },
  {
    category: 'Finance · Tally',
    icon: 'trending-up',
    items: [
      { id: 'debtors-recovery', label: 'Debtors Recovery', subtitle: 'Sundry debtors outstandings, follow-ups & analytics', icon: 'dollar-sign', to: '/admin/debtors-recovery', capability: 'view_debtors_recovery' },
      { id: 'creditors-analysis', label: 'Creditors Analysis', subtitle: 'Payables aging, cash outflow forecast & 360° profile', icon: 'credit-card', to: '/admin/creditors-analysis', capability: 'view_creditors_analysis' },
      { id: 'stock-analytics', label: 'Stock Analytics', subtitle: 'Inventory valuation, FSND, ABC, ROP & SKU 360°', icon: 'box', to: '/admin/stock-analytics', capability: 'view_stock_analytics' },
      { id: 'gp-sheet', label: 'GP Sheet', subtitle: 'Gross profit, COGS & ledger drilldowns', icon: 'file-text', to: '/admin/gp-sheet', capability: 'view_gp_sheet' },
      { id: 'cash-flow', label: 'Cash Flow', subtitle: 'Operating, investing, financing & bank balances', icon: 'activity', to: '/admin/cash-flow', capability: 'view_cash_flow' },
      { id: 'funds-flow', label: 'Funds Flow', subtitle: 'Sources, applications & working capital changes', icon: 'repeat', to: '/admin/funds-flow', capability: 'view_funds_flow' },
      { id: 'net-worth', label: 'Net Worth Analysis', subtitle: 'Enterprise asset & equity dual reconciliation', icon: 'shield', to: '/admin/net-worth', capability: 'view_net_worth' },
      { id: 'fss', label: 'FSS Analysis', subtitle: 'Schedule III BS, P&L, notes, ratios & Form 3CB', icon: 'bar-chart-2', to: '/admin/fss', capability: 'view_fss_analysis' },
      { id: 'tally-auto-entry', label: 'Bank Auto Entry', subtitle: 'Parse bank statements, rules & post to Tally', icon: 'upload-cloud', to: '/admin/tally-auto-entry', capability: 'view_tally_auto_entry' },
      { id: 'tally-agent', label: 'Tally Agent Mode', subtitle: 'Conversational AI queries on live Tally Prime', icon: 'cpu', to: '/admin/tally-agent', capability: 'view_tally_agent_mode' },
      { id: 'tally-ledgers', label: 'Tally Ledgers (Sync)', subtitle: 'All synced ledgers, GST history & JSON import', icon: 'folder', to: '/admin/tally-ledgers', anyCapabilities: ['view_finance_gst_audit', 'view_2a_vs_tally', 'view_2b_vs_tally', 'view_3b_vs_tally'] },
      { id: 'tally-vouchers', label: 'Tally Vouchers (All)', subtitle: 'Synced vouchers, inventory, E-Way, bills & XML', icon: 'list', to: '/admin/tally-vouchers', anyCapabilities: ['view_finance_gst_audit', 'view_2a_vs_tally', 'view_2b_vs_tally', 'view_3b_vs_tally'] },
      { id: 'tally-memo-verification', label: 'Memo Tally Verify', subtitle: 'Memo queue verification, bulk send & training', icon: 'user-check', to: '/admin/tally-memo-verification', anyCapabilities: ['list_memos', 'view_finance_gst_audit', 'view_debtors_recovery', 'view_tally_auto_entry', 'tally_sync'] },
    ],
  },
  {
    category: 'Finance · GST',
    icon: 'file-text',
    items: [
      { id: 'gst-compliance', label: 'Compliance Dashboard', subtitle: 'Liability, ITC & return compliance overview', icon: 'shield', to: '/admin/gst-compliance', capability: 'view_gst_compliance' },
      { id: 'gst-hub', label: 'GST Hub', subtitle: 'Cash/ITC balances, notices & portal session', icon: 'layers', to: '/admin/gst-hub', capability: 'view_gst_hub' },
      { id: 'gst-public-search', label: 'GST Public Search', subtitle: 'Live taxpayer GSTIN lookup & status', icon: 'globe', to: '/admin/gst-public-search', capability: 'view_gst_public_search' },
      { id: 'gst-api-usage', label: 'GST API Tracker', subtitle: 'GSP quota consumption & call logs', icon: 'activity', to: '/admin/gst-api-usage', capability: 'view_gst_api_tracker' },
      { id: 'gst-gstr1-summary', label: 'GSTR-1 Summary', subtitle: 'Section-wise outward supplies & tax summary', icon: 'file-text', to: '/admin/gst-gstr1-summary', capability: 'view_gstr1_summary' },
      { id: 'gst-returns-track', label: 'GSTR-Returns Track', subtitle: 'Annual filing status & ARN tracker', icon: 'calendar', to: '/admin/gst-returns-track', capability: 'view_gst_returns_track' },
      { id: 'gst-outward-summary', label: 'Outward Supply (1 vs 3B)', subtitle: 'GSTR-1 vs GSTR-3B outward variance', icon: 'repeat', to: '/admin/gst-outward-summary', capability: 'view_gst_outward_summary' },
      { id: 'gst-comparison', label: 'Liability & ITC Comparison', subtitle: 'Credit & liability statement comparison', icon: 'bar-chart-2', to: '/admin/gst-comparison', capability: 'view_gst_liability_itc_comparison' },
      { id: 'gst-gstr2a', label: 'GSTR-2A', subtitle: 'Auto-drafted inward supplies register', icon: 'list', to: '/admin/gst-gstr2a', capability: 'view_gstr2a' },
      { id: 'gst-gstr2b', label: 'GSTR-2B', subtitle: 'Static monthly ITC statement', icon: 'check-square', to: '/admin/gst-gstr2b', capability: 'view_gstr2b' },
      { id: 'gst-gstr2a-vs-2b', label: 'GSTR-2A x 2B', subtitle: 'Supplier-wise 2A vs 2B reconciliation', icon: 'repeat', to: '/admin/gst-gstr2a-vs-2b', capability: 'view_gstr2a_vs_2b' },
      { id: 'gst-gstr3b', label: 'GSTR-3B', subtitle: 'Monthly summary return & tax payment', icon: 'check-circle', to: '/admin/gst-gstr3b', capability: 'view_gstr3b' },
      { id: 'gst-gstr3b-auto', label: 'GSTR-3B Auto', subtitle: 'System-computed GSTR-3B auto liability', icon: 'cpu', to: '/admin/gst-gstr3b-auto', capability: 'view_gstr3b_auto' },
      { id: 'gst-ledger', label: 'GST Ledgers', subtitle: 'Electronic cash, ITC & liability ledgers', icon: 'book-open', to: '/admin/gst-ledger', capability: 'view_gst_ledgers' },
      { id: 'gst-notices', label: 'GST Notices', subtitle: 'Portal notices, orders & demand details', icon: 'alert-triangle', to: '/admin/gst-notices', capability: 'view_gst_notices' },
      { id: 'gst-gstr9', label: 'GSTR-9 Auto', subtitle: 'Annual return auto-calculated summary', icon: 'bar-chart-2', to: '/admin/gst-gstr9', capability: 'view_gstr9_auto' },
      { id: 'gst-gstr9-table8a', label: 'GSTR-9 Table 8A', subtitle: 'Annual Table 8A ITC reconciliation', icon: 'file-text', to: '/admin/gst-gstr9-table8a', capability: 'view_gstr9_table8a' },
      { id: 'training', label: 'Training & Learning', subtitle: 'Self-paced courses, assignments & audit trail', icon: 'book-open', to: '/admin/training', anyCapabilities: ['view_training_dashboard', 'view_training_courses'] },
    ],
  },
];

/**
 * Capability evaluator strictly matching bas_frontend AdminsidebarUI.tsx RBAC rules.
 */
export function hasAdminMenuAccess(
  item: AdminMenuItem,
  hasCapability?: (cap: string) => boolean
): boolean {
  if (!item.capability && !item.anyCapabilities?.length) return true;
  if (!hasCapability) return false;
  if (item.anyCapabilities?.length) {
    return item.anyCapabilities.some((cap) => hasCapability(cap));
  }
  return item.capability ? hasCapability(item.capability) : true;
}

/**
 * Route paths corresponding to actual screen files under `src/app/admin/`.
 * Used by both `AdminSettingsScreen` and `AdminSidebarModal` so navigation
 * stays consistent across the Settings tab and Sidebar drawer.
 */
export const IMPLEMENTED_ADMIN_ROUTES = new Set<string>([
  '/admin',
  '/admin/calendar',
  '/admin/chat',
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
  '/admin/video',
  '/admin/whatsapp',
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
  '/admin/checklists',
  '/admin/delegation',
  '/admin/client-delegation',
  '/admin/workflows',
  '/admin/roles',
  '/admin/attendance-controls',
  '/admin/notifications',
  '/admin/tally',
  '/admin/holidays',
  '/admin/debtors-recovery',
  '/admin/creditors-analysis',
  '/admin/stock-analytics',
  '/admin/gp-sheet',
  '/admin/cash-flow',
  '/admin/funds-flow',
  '/admin/net-worth',
  '/admin/fss',
  '/admin/tally-auto-entry',
  '/admin/tally-agent',
  '/admin/tally-ledgers',
  '/admin/tally-vouchers',
  '/admin/tally-memo-verification',
  '/admin/gst-compliance',
  '/admin/gst-hub',
  '/admin/gst-public-search',
  '/admin/gst-api-usage',
  '/admin/gst-gstr1-summary',
  '/admin/gst-returns-track',
  '/admin/gst-outward-summary',
  '/admin/gst-comparison',
  '/admin/gst-gstr2a',
  '/admin/gst-gstr2b',
  '/admin/gst-gstr2a-vs-2b',
  '/admin/gst-gstr3b',
  '/admin/gst-gstr3b-auto',
  '/admin/gst-ledger',
  '/admin/gst-notices',
  '/admin/gst-gstr9',
  '/admin/gst-gstr9-table8a',
  '/admin/training',
]);

export const isImplementedAdminRoute = (route?: string): boolean => {
  if (!route) return false;
  return IMPLEMENTED_ADMIN_ROUTES.has(route);
};
