// Breadcrumb: bas_mobile/src/components/admin/notifications/adminNotificationControlService.ts

import { authFetch } from '../../../utils/authFetch';
import { uploadMultipart } from '../../../utils/uploadHelper';

export interface NotificationTemplate {
  id: string;
  code: string;
  name: string;
  channel: 'EMAIL' | 'WHATSAPP' | 'IN_APP' | 'SMS' | string;
  channels?: string[];
  targetRole?: string | null;
  subject: string;
  body: string;
  isActive: boolean;
  waTemplateName?: string | null;
  waTemplateLanguage?: string | null;
  attachments?: any;
  variables?: any;
}

export interface NotificationRuleTarget {
  type: string;
  id?: string | null;
  inAppTemplateId?: string | null;
  emailTemplateId?: string | null;
  whatsappTemplateId?: string | null;
  activeChannels?: string[];
}

export interface NotificationRule {
  id: string;
  name?: string;
  code?: string;
  eventId: string;
  templateId?: string | null;
  inAppTemplateId?: string | null;
  emailTemplateId?: string | null;
  whatsappTemplateId?: string | null;
  isActive: boolean;
  channels: string[];
  recipientType: string;
  targetId?: string | null;
  targets?: NotificationRuleTarget[];
  excludedUserIds?: string[];
  variableMapping?: Record<string, string>;
  template?: NotificationTemplate;
  fmsContext?: {
    headerFields?: { key: string; label?: string }[];
    stepFields?: { key: string; label?: string }[];
  };
}

export interface NotificationEvent {
  id: string;
  code: string;
  name: string;
  category: string;
  description: string;
  variables?: any;
  rules: NotificationRule[];
}

export interface RoleOption {
  id: string;
  name: string;
}

export interface EmployeeOption {
  id: string;
  userId?: string;
  name: string;
  firstName?: string;
  lastName?: string;
  designation?: string;
}

export interface ClientOption {
  id: string;
  userId?: string;
  name: string;
  companyName?: string;
}

export interface WhatsAppDeliveryLogItem {
  id: string;
  waMessageId: string | null;
  messageType: string;
  body: string | null;
  status: 'SENT' | 'DELIVERED' | 'READ' | 'FAILED';
  errorMessage: string | null;
  createdAt: string;
  conversation?: {
    id: string;
    waId: string;
    profileName: string | null;
    client?: {
      id: string;
      firstName?: string;
      lastName?: string;
      companyName?: string;
    } | null;
    employee?: {
      id: string;
      firstName?: string;
      lastName?: string;
    } | null;
  };
}

export interface WhatsAppMetaHealth {
  phoneId: string;
  wabaId: string;
  displayPhoneNumber: string;
  verifiedName: string;
  qualityRating: string;
  connectionStatus: string;
  codeVerificationStatus: string;
  isCodeExpired: boolean;
  alert?: {
    severity: string;
    title: string;
    message: string;
    actionUrl?: string;
  } | null;
}

export interface NotificationControlStats {
  totalEvents: number;
  totalRules: number;
  activeRules: number;
  templatesCount: number;
  categoriesCount: number;
}

export const NOTIFICATION_VARIABLES: Record<
  string,
  { key: string; label: string }[]
> = {
  GLOBAL: [
    { key: '{{recipientName}}', label: 'Recipient Name' },
    { key: '{{companyName}}', label: 'Company Name' },
    { key: '{{currentDate}}', label: 'Current Date' },
    { key: '{{year}}', label: 'Current Year' },
    { key: '{{recipientEmail}}', label: 'Recipient Email' },
    { key: '{{recipientPhone}}', label: 'Recipient Phone Number' },
    { key: '{{link}}', label: 'Action Link / URL' },
  ],
  LEAVE: [
    { key: '{{employeeName}}', label: 'Employee Name' },
    { key: '{{leaveType}}', label: 'Leave Type' },
    { key: '{{startDate}}', label: 'Start Date' },
    { key: '{{endDate}}', label: 'End Date' },
    { key: '{{totalDays}}', label: 'Total Days' },
    { key: '{{reason}}', label: 'Reason' },
    { key: '{{status}}', label: 'Approval Status' },
    { key: '{{managerName}}', label: 'Approving Manager Name' },
    { key: '{{halfday}}', label: 'Half Day' },
    { key: '{{cancellationReason}}', label: 'Rejection/Cancellation Reason' },
  ],
  ATTENDANCE: [
    { key: '{{employeeName}}', label: 'Employee Name' },
    { key: '{{date}}', label: 'Attendance Date' },
    { key: '{{checkInTime}}', label: 'Check-In Time' },
    { key: '{{checkOutTime}}', label: 'Check-Out Time' },
    { key: '{{status}}', label: 'Status' },
    { key: '{{remarks}}', label: 'Remarks' },
  ],
  PAYROLL: [
    { key: '{{employeeName}}', label: 'Employee Name' },
    { key: '{{month}}', label: 'Salary Month' },
    { key: '{{year}}', label: 'Salary Year' },
    { key: '{{netPay}}', label: 'Net Salary' },
    { key: '{{gross}}', label: 'Gross Salary' },
    { key: '{{totalDeductions}}', label: 'Total Deductions' },
    { key: '{{status}}', label: 'Payment Status' },
  ],
  REIMBURSEMENT: [
    { key: '{{employeeName}}', label: 'Employee Name' },
    { key: '{{category}}', label: 'Expense Category' },
    { key: '{{amount}}', label: 'Claim Amount' },
    { key: '{{description}}', label: 'Description' },
    { key: '{{status}}', label: 'Status' },
    { key: '{{rejectionReason}}', label: 'Rejection Reason' },
  ],
  PENALTY: [
    { key: '{{employeeName}}', label: 'Employee Name' },
    { key: '{{amount}}', label: 'Penalty Amount' },
    { key: '{{reason}}', label: 'Violation Reason' },
    { key: '{{penaltyDate}}', label: 'Date Issued' },
  ],
  MEMO: [
    { key: '{{memoNo}}', label: 'Memo Number' },
    { key: '{{workType}}', label: 'Work Type' },
    { key: '{{clientName}}', label: 'Client Name' },
    { key: '{{status}}', label: 'Status' },
    { key: '{{dueDate}}', label: 'Due Date' },
    { key: '{{description}}', label: 'Description' },
    { key: '{{tentativeFees}}', label: 'Fees' },
    { key: '{{primaryInCharge}}', label: 'Primary In-Charge' },
    { key: '{{secondaryInCharge}}', label: 'Secondary In-Charge' },
    { key: '{{assignedCrm}}', label: 'Assigned CRM' },
    { key: '{{assignedPc}}', label: 'Assigned PC' },
    { key: '{{financialYear}}', label: 'Financial Year' },
    { key: '{{link}}', label: 'Memo Link' },
  ],
  REFERRAL: [
    { key: '{{fullName}}', label: 'Candidate Name' },
    { key: '{{email}}', label: 'Candidate Email' },
    { key: '{{currentStatus}}', label: 'Application Status' },
  ],
  FMS: [
    { key: '{{id}}', label: 'Workflow Instance ID' },
    { key: '{{status}}', label: 'Workflow Status' },
    { key: '{{taskName}}', label: 'Current Task / Step Name' },
    { key: '{{templateName}}', label: 'Workflow / FMS Name' },
    { key: '{{assigneeName}}', label: 'Step Assignee' },
    { key: '{{dueDate}}', label: 'Step Deadline' },
    { key: '{{overdueMins}}', label: 'Overdue Duration (Mins)' },
    { key: '{{adminNote}}', label: 'Admin Note / Remark' },
    { key: '{{headerData}}', label: 'Process Data' },
  ],
  CHECKLIST: [
    { key: '{{taskCount}}', label: 'Total Task Count' },
    { key: '{{totalTaskCount}}', label: 'Total Task Count (All Tasks)' },
    { key: '{{taskList}}', label: 'All Task Names (Sequenced with Time)' },
    { key: '{{tasks}}', label: 'All Task Names (List)' },
    { key: '{{taskName}}', label: 'Task Title / Name' },
    { key: '{{name}}', label: 'Task Title' },
    { key: '{{date}}', label: 'Assignment Date' },
    { key: '{{dueDate}}', label: 'Due Date' },
    { key: '{{scheduledAt}}', label: 'Scheduled Date' },
    { key: '{{employeeName}}', label: 'Employee Name' },
    { key: '{{assigneeName}}', label: 'Assigned Staff / Doer' },
    { key: '{{status}}', label: 'Task Status' },
    { key: '{{groupName}}', label: 'Checklist Group Name' },
    { key: '{{clientName}}', label: 'Client / Firm Name' },
    { key: '{{remarks}}', label: 'Remarks' },
    { key: '{{link}}', label: 'Checklist Link' },
  ],
  OPERATIONS: [
    { key: '{{taskCount}}', label: 'Checklist: Total Task Count' },
    { key: '{{totalTaskCount}}', label: 'Checklist: Total Task Count (All Tasks)' },
    { key: '{{taskList}}', label: 'Checklist: All Task Names (Sequenced with Time)' },
    { key: '{{tasks}}', label: 'Checklist: All Task Names (List)' },
    { key: '{{taskName}}', label: 'Task / Step Name' },
    { key: '{{name}}', label: 'Task Title' },
    { key: '{{date}}', label: 'Assignment / Scheduled Date' },
    { key: '{{dueDate}}', label: 'Due Date' },
    { key: '{{employeeName}}', label: 'Employee Name' },
    { key: '{{assigneeName}}', label: 'Assigned Staff / Step Assignee' },
    { key: '{{groupName}}', label: 'Checklist Group Name' },
    { key: '{{templateName}}', label: 'Workflow / FMS Name' },
    { key: '{{status}}', label: 'Status' },
    { key: '{{remarks}}', label: 'Remarks' },
    { key: '{{link}}', label: 'Module Link' },
  ],
  DELEGATION: [
    { key: '{{title}}', label: 'Task Title' },
    { key: '{{status}}', label: 'Task Status' },
    { key: '{{priority}}', label: 'Priority' },
    { key: '{{dueDate}}', label: 'Due Date' },
    { key: '{{startDate}}', label: 'Start Date' },
    { key: '{{assigneeName}}', label: 'Assignee Name (Assigned To)' },
    { key: '{{assignorName}}', label: 'Assignor Name (Assigned By)' },
    { key: '{{description}}', label: 'Task Description / Notes' },
    { key: '{{taskId}}', label: 'Task ID' },
    { key: '{{feedback}}', label: 'Return/Verification Feedback' },
    { key: '{{remarks}}', label: 'Remarks / Instructions' },
    { key: '{{link}}', label: 'Task Link' },
  ],
  APPOINTMENT: [
    { key: '{{appointmentNo}}', label: 'Appointment No' },
    { key: '{{title}}', label: 'Title' },
    { key: '{{guestName}}', label: 'Visitor/Guest Name' },
    { key: '{{startTime}}', label: 'Start Time' },
    { key: '{{status}}', label: 'Status' },
    { key: '{{location}}', label: 'Location' },
  ],
  VISITOR: [
    { key: '{{name}}', label: 'Visitor Name' },
    { key: '{{company}}', label: 'Visitor Company' },
    { key: '{{mobile}}', label: 'Mobile Number' },
  ],
  PARCEL: [
    { key: '{{senderName}}', label: 'Sender Name' },
    { key: '{{receiverName}}', label: 'Receiver Name' },
    { key: '{{typeOfPost}}', label: 'Courier Type' },
    { key: '{{trackingNumber}}', label: 'Tracking Number' },
    { key: '{{deliveryAddress}}', label: 'Delivery Address' },
  ],
  OFFICEDOC: [
    { key: '{{title}}', label: 'Document Title' },
    { key: '{{flow}}', label: 'Flow (Inward/Outward)' },
    { key: '{{otherParty}}', label: 'Other Party' },
    { key: '{{location}}', label: 'Location' },
  ],
  ASSET: [
    { key: '{{assetName}}', label: 'Asset Name' },
    { key: '{{assetCode}}', label: 'Asset Code' },
    { key: '{{assetId}}', label: 'Asset ID' },
    { key: '{{category}}', label: 'Asset Category' },
    { key: '{{serialNumber}}', label: 'Serial Number' },
    { key: '{{status}}', label: 'Request/Asset Status' },
    { key: '{{condition}}', label: 'Asset Condition' },
    { key: '{{priority}}', label: 'Request Priority' },
    { key: '{{reason}}', label: 'Reason / Issue Description' },
    { key: '{{comment}}', label: 'Admin Comment' },
    { key: '{{resolution}}', label: 'Issue Resolution Details' },
    { key: '{{employeeName}}', label: 'Employee Name' },
  ],
  PAYMENT: [
    { key: '{{receiptNo}}', label: 'Receipt Number' },
    { key: '{{amount}}', label: 'Amount' },
    { key: '{{modeOfPayment}}', label: 'Payment Mode' },
    { key: '{{purpose}}', label: 'Purpose' },
    { key: '{{status}}', label: 'Payment Status' },
    { key: '{{mode}}', label: 'Payment Mode' },
    { key: '{{date}}', label: 'Payment Date' },
    { key: '{{clientName}}', label: 'Client Name' },
  ],
  CHALLAN: [
    { key: '{{challanRefNo}}', label: 'Challan Ref No' },
    { key: '{{taxMonth}}', label: 'Tax Month' },
    { key: '{{taxYear}}', label: 'Tax Year' },
    { key: '{{amountReceived}}', label: 'Amount' },
    { key: '{{firmName}}', label: 'Firm Name' },
  ],
  CLIENT: [
    { key: '{{clientName}}', label: 'Client Full Name' },
    { key: '{{firstName}}', label: 'Client First Name' },
    { key: '{{companyName}}', label: 'Company Name' },
    { key: '{{displayId}}', label: 'Client ID' },
    { key: '{{emailId}}', label: 'Email Address' },
    { key: '{{phoneNumber}}', label: 'Phone Number' },
    { key: '{{contactPerson}}', label: 'Contact Person' },
    { key: '{{gstNo}}', label: 'GSTIN Number' },
    { key: '{{panNo}}', label: 'PAN Number' },
  ],
  COMPLAINT: [
    { key: '{{ticketNo}}', label: 'Ticket Number' },
    { key: '{{clientName}}', label: 'Client Name' },
    { key: '{{description}}', label: 'Description' },
    { key: '{{status}}', label: 'Status' },
  ],
  GRIEVANCE: [
    { key: '{{title}}', label: 'Grievance Title' },
    { key: '{{category}}', label: 'Category' },
    { key: '{{status}}', label: 'Current Status' },
    { key: '{{newStatus}}', label: 'Updated Status' },
    { key: '{{description}}', label: 'Grievance Description' },
    { key: '{{messageSnippet}}', label: 'Comment Snippet' },
  ],
  HELP_DESK: [
    { key: '{{ticketNumber}}', label: 'Ticket Number' },
    { key: '{{title}}', label: 'Ticket Subject/Title' },
    { key: '{{category}}', label: 'Ticket Category' },
    { key: '{{priority}}', label: 'Priority Level' },
    { key: '{{requesterName}}', label: 'Requester Name' },
    { key: '{{resolverName}}', label: 'Resolver/Assignee Name' },
    { key: '{{reason}}', label: 'Rejection Reason' },
  ],
  GAMIFICATION: [
    { key: '{{points}}', label: 'Points Awarded' },
    { key: '{{badge}}', label: 'Feedback Badge' },
    { key: '{{ticketNumber}}', label: 'Ticket Number' },
  ],
};

export const RECIPIENT_TYPE_OPTIONS = [
  { value: 'DYNAMIC_EMPLOYEE', label: "Action's Employee" },
  { value: 'DYNAMIC_CLIENT', label: "Action's Client" },
  { value: 'REPORTING_MANAGER', label: 'Reporting Manager' },
  { value: 'ROLE', label: 'Specific Role' },
  { value: 'ALL_USERS', label: 'All System Users' },
  { value: 'ALL_EMPLOYEES', label: 'All Employees' },
  { value: 'ALL_CLIENTS', label: 'All Clients' },
  { value: 'INDIVIDUAL', label: 'Specific Employee' },
  { value: 'CLIENT', label: 'Specific Client' },
  { value: 'WHATSAPP_GROUP', label: 'WhatsApp Group' },
  { value: 'CUSTOM_NUMBER', label: 'Custom Phone Number' },
];

const cleanUrl = (apiUrl: string) => {
  const trimmed = (apiUrl || '').replace(/\/+$/, '');
  return trimmed.endsWith('/api') ? trimmed : `${trimmed}/api`;
};

const buildHeaders = (token: string | null) => ({
  'Content-Type': 'application/json',
  ...(token ? { Authorization: `Bearer ${token}` } : {}),
});

const parseJsonOrThrow = async (res: Response, fallbackMsg: string) => {
  const text = await res.text();
  let json: any = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }
  if (!res.ok) {
    const baseErr =
      json?.message || json?.error || `${fallbackMsg} (${res.status})`;
    const details = json?.details ? `: ${json.details}` : '';
    throw new Error(`${baseErr}${details}`);
  }
  return json;
};

export const adminNotificationControlService = {
  formatRecipientType(type: string): string {
    if (!type) return 'Custom Routing';
    const opt = RECIPIENT_TYPE_OPTIONS.find((o) => o.value === type);
    if (opt) return opt.label;
    return type
      .replace(/_/g, ' ')
      .toLowerCase()
      .replace(/\b\w/g, (l) => l.toUpperCase());
  },

  getSafeRecipientType(type: string): string {
    if (['INDIVIDUAL', 'GROUP', 'DYNAMIC', 'ALL_USERS'].includes(type)) {
      return type;
    }
    if (type.includes('DYNAMIC') || type === 'REPORTING_MANAGER') {
      return 'DYNAMIC';
    }
    if (type === 'ROLE' || type === 'WHATSAPP_GROUP') {
      return 'GROUP';
    }
    if (
      type === 'CLIENT' ||
      type === 'CUSTOM_NUMBER' ||
      type === 'ALL_EMPLOYEES' ||
      type === 'ALL_CLIENTS'
    ) {
      return 'INDIVIDUAL';
    }
    return 'ALL_USERS';
  },

  extractTemplateVariables(texts: string[]): string[] {
    const combined = texts.filter(Boolean).join(' ');
    const matches = combined.match(/\{\{(.*?)\}\}/g);
    if (!matches) return [];
    return Array.from(
      new Set(matches.map((m) => m.replace(/\{\{|\}\}/g, '').trim()))
    );
  },

  stripHtmlForPreview(html: string): string {
    if (!html) return '';
    return html
      .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(p|div|li|h[1-6]|tr)>/gi, '\n')
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  },

  calculateStats(
    events: NotificationEvent[],
    templates: NotificationTemplate[]
  ): NotificationControlStats {
    let totalRules = 0;
    let activeRules = 0;
    const cats = new Set<string>();
    events.forEach((ev) => {
      cats.add(ev.category || 'General System');
      (ev.rules || []).forEach((r) => {
        totalRules += 1;
        if (r.isActive) activeRules += 1;
      });
    });
    return {
      totalEvents: events.length,
      totalRules,
      activeRules,
      templatesCount: templates.length,
      categoriesCount: cats.size,
    };
  },

  async getEvents(
    apiUrl: string,
    token: string | null
  ): Promise<NotificationEvent[]> {
    const res = await authFetch(
      `${cleanUrl(apiUrl)}/notifications/events?_t=${Date.now()}`,
      { method: 'GET', headers: buildHeaders(token) }
    );
    const json = await parseJsonOrThrow(res, 'Failed to load events');
    const data = Array.isArray(json) ? json : json?.data || [];
    return data;
  },

  async getTemplates(
    apiUrl: string,
    token: string | null
  ): Promise<NotificationTemplate[]> {
    const res = await authFetch(
      `${cleanUrl(apiUrl)}/notifications/templates?_t=${Date.now()}`,
      { method: 'GET', headers: buildHeaders(token) }
    );
    const json = await parseJsonOrThrow(res, 'Failed to load templates');
    const data = Array.isArray(json) ? json : json?.data || [];
    return data;
  },

  async createTemplate(
    apiUrl: string,
    token: string | null,
    payload: Partial<NotificationTemplate>
  ): Promise<NotificationTemplate> {
    const res = await authFetch(`${cleanUrl(apiUrl)}/notifications/templates`, {
      method: 'POST',
      headers: buildHeaders(token),
      body: JSON.stringify(payload),
    });
    const json = await parseJsonOrThrow(res, 'Failed to create template');
    return json?.data || json;
  },

  async updateTemplate(
    apiUrl: string,
    token: string | null,
    id: string,
    payload: Partial<NotificationTemplate>
  ): Promise<NotificationTemplate> {
    const res = await authFetch(
      `${cleanUrl(apiUrl)}/notifications/templates/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        headers: buildHeaders(token),
        body: JSON.stringify(payload),
      }
    );
    const json = await parseJsonOrThrow(res, 'Failed to update template');
    return json?.data || json;
  },

  async deleteTemplate(
    apiUrl: string,
    token: string | null,
    id: string
  ): Promise<void> {
    const res = await authFetch(
      `${cleanUrl(apiUrl)}/notifications/templates/${encodeURIComponent(id)}`,
      {
        method: 'DELETE',
        headers: buildHeaders(token),
      }
    );
    await parseJsonOrThrow(res, 'Failed to delete template');
  },

  async syncMetaTemplates(
    apiUrl: string,
    token: string | null
  ): Promise<{ success: boolean; message?: string; count?: number }> {
    const res = await authFetch(
      `${cleanUrl(apiUrl)}/notifications/templates/sync-meta`,
      {
        method: 'POST',
        headers: buildHeaders(token),
        body: JSON.stringify({}),
      }
    );
    return await parseJsonOrThrow(res, 'Failed to sync Meta templates');
  },

  async toggleRule(
    apiUrl: string,
    token: string | null,
    ruleId: string,
    isActive: boolean
  ): Promise<NotificationRule> {
    const res = await authFetch(
      `${cleanUrl(apiUrl)}/notifications/rules/${encodeURIComponent(ruleId)}/toggle`,
      {
        method: 'PATCH',
        headers: buildHeaders(token),
        body: JSON.stringify({ isActive }),
      }
    );
    const json = await parseJsonOrThrow(res, 'Failed to update rule status');
    return json?.data || json;
  },

  async updateRule(
    apiUrl: string,
    token: string | null,
    ruleId: string,
    payload: any
  ): Promise<NotificationRule> {
    const res = await authFetch(
      `${cleanUrl(apiUrl)}/notifications/rules/${encodeURIComponent(ruleId)}`,
      {
        method: 'PATCH',
        headers: buildHeaders(token),
        body: JSON.stringify(payload),
      }
    );
    const json = await parseJsonOrThrow(res, 'Failed to update rule configuration');
    return json?.data || json;
  },

  async sendBroadcast(
    apiUrl: string,
    token: string | null,
    payload: any
  ): Promise<any> {
    const res = await authFetch(
      `${cleanUrl(apiUrl)}/notifications/broadcast`,
      {
        method: 'POST',
        headers: buildHeaders(token),
        body: JSON.stringify(payload),
      }
    );
    const text = await res.text();
    let json: any = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = null;
    }
    if (!res.ok) {
      if (json?.report) return json;
      throw new Error(
        json?.message || json?.error || `Broadcast failed (${res.status})`
      );
    }
    return json;
  },

  async uploadFile(
    apiUrl: string,
    token: string | null,
    file: { uri: string; name: string; type?: string }
  ): Promise<{ url: string; name: string; type: string; size?: number }> {
    const json = await uploadMultipart<any>({
      url: `${cleanUrl(apiUrl)}/notifications/upload`,
      token,
      fileFieldName: 'file',
      file,
    });
    return {
      url: json.url,
      name: json.name || file.name,
      type: json.type || file.type || 'application/octet-stream',
      size: json.size,
    };
  },

  async getDeliveryLogs(
    apiUrl: string,
    token: string | null,
    params: { status?: string; search?: string; page?: number; limit?: number }
  ) {
    const sp = new URLSearchParams();
    if (params.status) sp.append('status', params.status);
    if (params.search) sp.append('search', params.search);
    if (params.page) sp.append('page', String(params.page));
    if (params.limit) sp.append('limit', String(params.limit));
    sp.append('_t', String(Date.now()));

    const res = await authFetch(
      `${cleanUrl(apiUrl)}/whatsapp/conversations/delivery-logs?${sp.toString()}`,
      { method: 'GET', headers: buildHeaders(token) }
    );
    return await parseJsonOrThrow(res, 'Failed to load WhatsApp logs');
  },

  async getMetaHealth(
    apiUrl: string,
    token: string | null
  ): Promise<WhatsAppMetaHealth | null> {
    try {
      const res = await authFetch(
        `${cleanUrl(apiUrl)}/whatsapp/conversations/health?_t=${Date.now()}`,
        { method: 'GET', headers: buildHeaders(token) }
      );
      if (!res.ok) return null;
      const json = await res.json();
      return json?.data || null;
    } catch {
      return null;
    }
  },

  async markStaleSentAsFailed(
    apiUrl: string,
    token: string | null,
    reason?: string
  ) {
    const res = await authFetch(
      `${cleanUrl(apiUrl)}/whatsapp/conversations/mark-stale-failed`,
      {
        method: 'POST',
        headers: buildHeaders(token),
        body: JSON.stringify({ reason }),
      }
    );
    return await parseJsonOrThrow(res, 'Failed to clear stale queue');
  },

  async getRoles(apiUrl: string, token: string | null): Promise<RoleOption[]> {
    try {
      const res = await authFetch(`${cleanUrl(apiUrl)}/roles?_t=${Date.now()}`, {
        method: 'GET',
        headers: buildHeaders(token),
      });
      if (!res.ok) return [];
      const json = await res.json();
      const raw = Array.isArray(json)
        ? json
        : Array.isArray(json?.data)
        ? json.data
        : Array.isArray(json?.roles)
        ? json.roles
        : [];
      return raw.map((r: any) => ({
        id: String(r.id || r._id || ''),
        name: String(r.name || 'Role'),
      }));
    } catch {
      return [];
    }
  },

  async getEmployees(
    apiUrl: string,
    token: string | null
  ): Promise<EmployeeOption[]> {
    try {
      let res = await authFetch(
        `${cleanUrl(apiUrl)}/employees/list?_t=${Date.now()}`,
        { method: 'GET', headers: buildHeaders(token) }
      );
      if (!res.ok) {
        res = await authFetch(
          `${cleanUrl(apiUrl)}/employees?_t=${Date.now()}`,
          { method: 'GET', headers: buildHeaders(token) }
        );
      }
      if (!res.ok) return [];
      const json = await res.json();
      const raw = Array.isArray(json)
        ? json
        : Array.isArray(json?.data)
        ? json.data
        : Array.isArray(json?.employees)
        ? json.employees
        : [];
      return raw.map((e: any) => ({
        id: String(e.id || e.employeeId || e._id || ''),
        userId: e.userId ? String(e.userId) : undefined,
        name:
          e.name ||
          `${e.firstName || ''} ${e.lastName || ''}`.trim() ||
          'Employee',
        firstName: e.firstName,
        lastName: e.lastName,
        designation: e.designation,
      }));
    } catch {
      return [];
    }
  },

  async getClients(
    apiUrl: string,
    token: string | null
  ): Promise<ClientOption[]> {
    try {
      const res = await authFetch(
        `${cleanUrl(apiUrl)}/clients?limit=10000&_t=${Date.now()}`,
        { method: 'GET', headers: buildHeaders(token) }
      );
      if (!res.ok) return [];
      const json = await res.json();
      const raw = Array.isArray(json)
        ? json
        : Array.isArray(json?.data)
        ? json.data
        : Array.isArray(json?.clients)
        ? json.clients
        : [];
      return raw.map((c: any) => {
        const person = `${c.firstName || ''} ${c.lastName || ''}`.trim();
        const fallback =
          c.clientName && c.clientName !== 'Unknown Client'
            ? c.clientName
            : c.name && c.name !== 'Unknown Client'
            ? c.name
            : person && c.companyName
            ? `${person} (${c.companyName})`
            : person || c.companyName || c.emailId || c.displayId || 'Client';
        return {
          id: String(c.id || c._id || ''),
          userId: c.userId ? String(c.userId) : undefined,
          name: fallback,
          companyName: c.companyName,
        };
      });
    } catch {
      return [];
    }
  },
};
