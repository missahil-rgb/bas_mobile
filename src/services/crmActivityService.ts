// Breadcrumb: bas_mobile/src/services/crmActivityService.ts

export type ActivityEntityType =
  | 'LEAD'
  | 'ACCOUNT'
  | 'CONTACT'
  | 'OPPORTUNITY'
  | 'FOLLOWUP'
  | 'CLIENT'
  | 'PROPOSAL_REQUEST';

export type ActivityStatus = 'PENDING' | 'COMPLETED' | 'CANCELLED';

export type ActivityPriority = 'LOW' | 'MEDIUM' | 'HIGH';

export interface CrmActivity {
  id: string;
  activityTypeId: string;
  activityTypeName?: string;
  activityType?: {
    id: string;
    name: string;
    icon?: string;
    isActive?: boolean;
  };
  entityType: ActivityEntityType;
  entityId: string;
  assignedEmployeeId: string;
  assignedEmployeeName?: string;
  assignedEmployee?: {
    id: string;
    firstName: string;
    lastName: string;
  };
  dueAt?: string;
  completedAt?: string;
  status: ActivityStatus;
  priority?: ActivityPriority | string;
  remarks?: string;
  reminderAt?: string;
  outcomeId?: string;
  outcomeName?: string;
  outcome?: {
    id: string;
    name: string;
    isActive?: boolean;
  };
  createdAt: string;
  updatedAt?: string;

  // Resolved helper fields for UI display
  resolvedEntityName?: string;
  resolvedEntitySub?: string;
}

export type ActivityTabKey = 'PENDING' | 'COMPLETED' | 'ALL';

export interface ActivityTabCounts {
  PENDING: number;
  COMPLETED: number;
  ALL: number;
  OVERDUE: number;
}

export interface ActivityFilterParams {
  page?: number;
  limit?: number;
  status?: string;
  assignedEmployeeId?: string;
  entityType?: string;
  entityId?: string;
}

export interface CreateActivityPayload {
  activityTypeId: string;
  entityType: ActivityEntityType;
  entityId: string;
  assignedEmployeeId: string;
  dueAt?: string | null;
  priority?: string;
  remarks?: string;
  status?: 'PENDING' | 'COMPLETED';
  outcomeId?: string | null;
}

export interface ActivityConfigItem {
  id: string;
  name: string;
  isActive?: boolean;
}

export interface EntityLookupItem {
  id: string;
  label: string;
  subLabel?: string;
  type: ActivityEntityType;
}

export interface EmployeeLiteItem {
  id: string;
  name: string;
  designation?: string;
  department?: string;
}

const authHeaders = (token: string) => ({
  Authorization: `Bearer ${token}`,
  'Content-Type': 'application/json',
});

export const crmActivityService = {
  // 1. Fetch Activities
  async fetchActivities(
    apiUrl: string,
    token: string,
    tab: ActivityTabKey,
    employeeId: string,
    params: ActivityFilterParams
  ): Promise<{ data: CrmActivity[]; meta: { total: number; totalPages: number; page: number; limit: number } }> {
    const query = new URLSearchParams();
    if (params.page) query.append('page', String(params.page));
    if (params.limit) query.append('limit', String(params.limit));

    if (employeeId && employeeId !== 'ALL') {
      query.append('assignedEmployeeId', employeeId);
    }

    if (tab === 'PENDING') {
      query.append('status', 'PENDING');
    } else if (tab === 'COMPLETED') {
      query.append('status', 'COMPLETED');
    }
    // 'ALL' does not append a status query

    const res = await fetch(`${apiUrl}/crm/activities?${query.toString()}`, {
      headers: authHeaders(token),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to fetch CRM activities');
    }

    const json = await res.json();
    return {
      data: json.data || [],
      meta: {
        total: json.meta?.total || (json.data ? json.data.length : 0),
        totalPages: json.meta?.totalPages || 1,
        page: json.meta?.page || params.page || 1,
        limit: json.meta?.limit || params.limit || 20,
      },
    };
  },

  // 2. Fetch Tab Counts concurrently
  async fetchTabCounts(
    apiUrl: string,
    token: string,
    employeeId: string
  ): Promise<ActivityTabCounts> {
    if (!employeeId) {
      return { PENDING: 0, COMPLETED: 0, ALL: 0, OVERDUE: 0 };
    }

    try {
      const headers = authHeaders(token);
      const [pendingRes, completedRes, allRes] = await Promise.all([
        fetch(`${apiUrl}/crm/activities?assignedEmployeeId=${employeeId}&status=PENDING&limit=1`, { headers }),
        fetch(`${apiUrl}/crm/activities?assignedEmployeeId=${employeeId}&status=COMPLETED&limit=1`, { headers }),
        fetch(`${apiUrl}/crm/activities?assignedEmployeeId=${employeeId}&limit=1`, { headers }),
      ]);

      const [pendingJson, completedJson, allJson] = await Promise.all([
        pendingRes.ok ? pendingRes.json() : { meta: { total: 0 } },
        completedRes.ok ? completedRes.json() : { meta: { total: 0 } },
        allRes.ok ? allRes.json() : { meta: { total: 0 } },
      ]);

      return {
        PENDING: pendingJson.meta?.total ?? 0,
        COMPLETED: completedJson.meta?.total ?? 0,
        ALL: allJson.meta?.total ?? 0,
        OVERDUE: 0, // Can be computed on client
      };
    } catch {
      return { PENDING: 0, COMPLETED: 0, ALL: 0, OVERDUE: 0 };
    }
  },

  // 3. Create Activity
  async createActivity(
    apiUrl: string,
    token: string,
    payload: CreateActivityPayload
  ): Promise<CrmActivity> {
    const res = await fetch(`${apiUrl}/crm/activities`, {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to create activity');
    }

    const json = await res.json();
    return json.data;
  },

  // 4. Update Activity
  async updateActivity(
    apiUrl: string,
    token: string,
    id: string,
    payload: Partial<CrmActivity>
  ): Promise<CrmActivity> {
    const res = await fetch(`${apiUrl}/crm/activities/${id}`, {
      method: 'PATCH',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to update activity');
    }

    const json = await res.json();
    return json.data;
  },

  // 5. Complete Activity
  async completeActivity(
    apiUrl: string,
    token: string,
    id: string,
    data?: { outcomeId?: string; remarks?: string }
  ): Promise<CrmActivity> {
    const res = await fetch(`${apiUrl}/crm/activities/${id}/complete`, {
      method: 'PATCH',
      headers: authHeaders(token),
      body: JSON.stringify(data || {}),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to complete activity');
    }

    const json = await res.json();
    return json.data;
  },

  // 6. Cancel Activity
  async cancelActivity(
    apiUrl: string,
    token: string,
    id: string,
    data?: { remarks?: string }
  ): Promise<CrmActivity> {
    const res = await fetch(`${apiUrl}/crm/activities/${id}/cancel`, {
      method: 'PATCH',
      headers: authHeaders(token),
      body: JSON.stringify(data || {}),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to cancel activity');
    }

    const json = await res.json();
    return json.data;
  },

  // 7. Delete Activity
  async deleteActivity(
    apiUrl: string,
    token: string,
    id: string
  ): Promise<void> {
    const res = await fetch(`${apiUrl}/crm/activities/${id}`, {
      method: 'DELETE',
      headers: authHeaders(token),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to delete activity');
    }
  },

  // 8. Fetch Activity Types
  async fetchActivityTypes(apiUrl: string, token: string): Promise<ActivityConfigItem[]> {
    try {
      const res = await fetch(`${apiUrl}/crm/config/activity-types`, {
        headers: authHeaders(token),
      });
      if (!res.ok) return [];
      const json = await res.json();
      const list = json.data || (Array.isArray(json) ? json : []);
      return list.map((t: any) => ({
        id: t.id,
        name: t.name || 'Activity',
        isActive: t.isActive,
      }));
    } catch {
      return [];
    }
  },

  // 9. Fetch Followup / Activity Outcomes
  async fetchOutcomes(apiUrl: string, token: string): Promise<ActivityConfigItem[]> {
    try {
      const res = await fetch(`${apiUrl}/crm/config/followup-outcomes`, {
        headers: authHeaders(token),
      });
      if (!res.ok) return [];
      const json = await res.json();
      const list = json.data || (Array.isArray(json) ? json : []);
      return list.map((o: any) => ({
        id: o.id,
        name: o.name || 'Outcome',
        isActive: o.isActive,
      }));
    } catch {
      return [];
    }
  },

  // 10. Fetch Leads for entity resolution and picker
  async fetchLeads(apiUrl: string, token: string): Promise<EntityLookupItem[]> {
    try {
      const res = await fetch(`${apiUrl}/crm/leads?limit=150`, {
        headers: authHeaders(token),
      });
      if (!res.ok) return [];
      const json = await res.json();
      const list = json.data || [];
      return list.map((l: any) => ({
        id: l.id,
        label: l.name || 'Unnamed Lead',
        subLabel: l.companyName || l.phone,
        type: 'LEAD' as ActivityEntityType,
      }));
    } catch {
      return [];
    }
  },

  // 11. Fetch Opportunities for entity resolution and picker
  async fetchOpportunities(apiUrl: string, token: string): Promise<EntityLookupItem[]> {
    try {
      const res = await fetch(`${apiUrl}/crm/opportunities?limit=150`, {
        headers: authHeaders(token),
      });
      if (!res.ok) return [];
      const json = await res.json();
      const list = json.data || [];
      return list.map((o: any) => ({
        id: o.id,
        label: o.title || 'Untitled Deal',
        subLabel: o.stage?.name || (o.value ? `₹${Number(o.value).toLocaleString()}` : undefined),
        type: 'OPPORTUNITY' as ActivityEntityType,
      }));
    } catch {
      return [];
    }
  },

  // 12. Fetch Contacts for entity resolution and picker
  async fetchContacts(apiUrl: string, token: string): Promise<EntityLookupItem[]> {
    try {
      const res = await fetch(`${apiUrl}/crm/contacts?limit=150`, {
        headers: authHeaders(token),
      });
      if (!res.ok) return [];
      const json = await res.json();
      const list = json.data || [];
      return list.map((c: any) => ({
        id: c.id,
        label: `${c.firstName || ''} ${c.lastName || ''}`.trim() || 'Contact',
        subLabel: c.emailId || c.phone,
        type: 'CONTACT' as ActivityEntityType,
      }));
    } catch {
      return [];
    }
  },

  // 13. Fetch Employees
  async fetchEmployees(apiUrl: string, token: string): Promise<EmployeeLiteItem[]> {
    try {
      // First try /employees/list
      const resList = await fetch(`${apiUrl}/employees/list`, {
        headers: authHeaders(token),
      });
      if (resList.ok) {
        const json = await resList.json();
        const list = Array.isArray(json) ? json : json.data || json.employees || [];
        return list.map((e: any) => ({
          id: e.id || e.employeeId || '',
          name: `${e.firstName || ''} ${e.lastName || ''}`.trim() || e.name || e.username || 'Employee',
          designation: typeof e.designation === 'object' ? e.designation?.title || e.designation?.name : e.designation || e.role,
          department: typeof e.department === 'object' ? e.department?.name : e.department,
        }));
      }

      // Then try lite endpoint
      const resLite = await fetch(`${apiUrl}/employees/lite`, {
        headers: authHeaders(token),
      });
      if (resLite.ok) {
        const json = await resLite.json();
        const list = Array.isArray(json) ? json : json.data || json.employees || [];
        return list.map((e: any) => ({
          id: e.id || e.employeeId || '',
          name: `${e.firstName || ''} ${e.lastName || ''}`.trim() || e.name || e.username || 'Employee',
          designation: typeof e.designation === 'object' ? e.designation?.title || e.designation?.name : e.designation || e.role,
          department: typeof e.department === 'object' ? e.department?.name : e.department,
        }));
      }

      // Fallback to /employees
      const resFull = await fetch(`${apiUrl}/employees?limit=200`, {
        headers: authHeaders(token),
      });
      if (!resFull.ok) return [];
      const jsonFull = await resFull.json();
      const list = Array.isArray(jsonFull) ? jsonFull : jsonFull.data || jsonFull.employees || [];
      return list.map((e: any) => ({
        id: e.id || e.employeeId || '',
        name: `${e.firstName || ''} ${e.lastName || ''}`.trim() || e.name || e.username || 'Employee',
        designation: typeof e.designation === 'object' ? e.designation?.title || e.designation?.name : e.designation || e.role,
        department: typeof e.department === 'object' ? e.department?.name : e.department,
      }));
    } catch {
      return [];
    }
  },
};

