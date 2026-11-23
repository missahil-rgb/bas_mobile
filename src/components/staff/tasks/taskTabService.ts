import { fmsService } from '../../../services/fmsService';
import { uploadMultipart } from '../../../utils/uploadHelper';

export interface ChecklistDataField {
  id?: string;
  label: string;
  type?: 'TEXT' | 'NUMBER' | string;
  required?: boolean;
}

export interface ChecklistTask {
  id: string;
  masterId?: string;
  scheduledAt: string;
  completedAt?: string | null;
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'MISSED' | 'TRANSFER_REQUESTED' | 'PENDING_REVIEW';
  remarks?: string | null;
  proofUrl?: string | null;
  submittedData?: Record<string, any> | null;
  master: {
    taskName: string;
    description?: string;
    plannedTime?: string;
    frequency?: string;
    requiresProof?: boolean;
    requiresApproval?: boolean;
    allowLate?: boolean;
    dataFields?: ChecklistDataField[] | string;
    group?: {
      id?: string;
      name?: string;
    };
  };
}

export type SubtaskStatus = 'PENDING' | 'COMPLETED' | 'NOT_COMPLETED';

export interface DelegationField {
  name: string;
  key: string;
  type: 'TEXT' | 'NUMBER' | 'DATE' | 'YES_NO' | 'BOOLEAN' | 'DROPDOWN' | 'FILE' | string;
  required: boolean;
  options?: string[];
  order?: number;
}

export interface DelegationSheet {
  id: string;
  name: string;
  description?: string;
  fields: DelegationField[];
  isActive?: boolean;
  allowedEmployees?: { id: string; firstName: string; lastName: string }[];
}

export interface DelegationSubtask {
  id: string;
  title: string;
  status: SubtaskStatus;
  remark?: string | null;
  completedAt?: string | null;
  completedById?: string | null;
  order?: number;
}

export interface DelegationTask {
  id: string;
  title: string;
  description?: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT' | string;
  status: 'PENDING' | 'IN_PROGRESS' | 'SUBMITTED' | 'COMPLETED' | 'RETURNED' | 'OVERDUE' | 'CANCELLED' | string;
  startDate?: string;
  dueDate?: string;
  createdAt: string;
  acceptedAt?: string | null;
  submittedAt?: string | null;
  completedAt?: string | null;
  assignorId?: string;
  assigneeId?: string;
  assignerEmployeeId?: string;
  assigneeEmployeeId?: string;
  createdById?: string;
  assignor?: {
    id?: string;
    firstName?: string;
    lastName?: string;
    username?: string;
    userId?: string;
  };
  assigner?: {
    id?: string;
    firstName?: string;
    lastName?: string;
    username?: string;
    userId?: string;
  };
  assignee?: {
    id?: string;
    firstName?: string;
    lastName?: string;
    username?: string;
    userId?: string;
  };
  sheetId?: string;
  sheet?: DelegationSheet;
  fieldOverrides?: Record<string, any>;
  requiresVerification?: boolean;
  requiresAttachment?: boolean;
  requiresProof?: boolean;
  verifierIds?: string[];
  verifiers?: { id: string; firstName: string; lastName: string }[];
  verifiedBy?: { id?: string; firstName?: string; lastName?: string } | null;
  subtasks?: DelegationSubtask[];
  returnHistory?: {
    returnedAt: string;
    feedback: string | { feedback?: string; newDueDate?: string };
    newDueDate?: string;
  }[];
  customData?: Record<string, any>;
  attachments?: string[];
  completionAttachments?: string[];
}

export interface FmsTaskItem {
  id: string;
  instanceId: string;
  stepTempId?: string;
  name: string;
  status: string;
  plannedDate?: string | null;
  actualDate?: string | null;
  completedAt?: string | null;
  createdAt: string;
  assigneeName?: string | null;
  instance: {
    id: string;
    status: string;
    template?: {
      id?: string;
      name?: string;
      description?: string;
    };
    headerData?: Record<string, any>;
  };
}

const getHeaders = (token: string, contentType = 'application/json') => {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
  };
  if (contentType) {
    headers['Content-Type'] = contentType;
  }
  return headers;
};

// Safe JSON parser for headerData or customData
export const parseHeaderData = (raw: any): Record<string, any> => {
  if (!raw) return {};
  if (typeof raw === 'object' && raw !== null && !Array.isArray(raw)) {
    return raw;
  }
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
        return parsed;
      }
    } catch {
      return {};
    }
  }
  return {};
};

// SMART EFFECTIVE DUE DATE HELPER (Matches desktop bas_frontend logic)
export const getEffectiveDueDate = (task: DelegationTask): string | undefined => {
  if (task.returnHistory && Array.isArray(task.returnHistory) && task.returnHistory.length > 0) {
    const returnsWithDates = task.returnHistory.filter((r: any) => {
      return typeof r.feedback === 'object' ? r.feedback?.newDueDate : (r as any).newDueDate;
    });

    if (returnsWithDates.length > 0) {
      returnsWithDates.sort(
        (a: any, b: any) => new Date(b.returnedAt).getTime() - new Date(a.returnedAt).getTime()
      );
      const latest = returnsWithDates[0];
      const newDate =
        typeof latest.feedback === 'object' ? latest.feedback.newDueDate : (latest as any).newDueDate;
      if (newDate) return newDate;
    }
  }
  return task.dueDate;
};

// Strict empty production arrays - NO dummy data
export const FALLBACK_CHECKLIST_TASKS: ChecklistTask[] = [];
export const FALLBACK_DELEGATION_TASKS: DelegationTask[] = [];
export const FALLBACK_FMS_TASKS: FmsTaskItem[] = [];

// ============================================================================
// SERVICE API METHODS
// ============================================================================
export const taskTabService = {
  // --- COMBINED PENDING COUNTS ---
  getPendingTaskCounts: async (
    apiUrl: string,
    token: string
  ): Promise<{ checklist: number; delegation: number; fms: number; total: number }> => {
    try {
      const res = await fetch(`${apiUrl}/tasks/pending-counts?_t=${Date.now()}`, {
        headers: getHeaders(token),
      });
      if (res.ok) {
        const json = await res.json();
        const data = json?.data || json;
        if (data && typeof data.checklist === 'number') {
          return {
            checklist: data.checklist || 0,
            delegation: data.delegation || 0,
            fms: data.fms || 0,
            total: (data.checklist || 0) + (data.delegation || 0) + (data.fms || 0),
          };
        }
      }
    } catch (e) {
      console.warn('API getPendingTaskCounts error, falling back to parallel fetch:', e);
    }

    // Fallback: fetch directly from individual services in parallel
    try {
      const [chkList, delList, fmsList] = await Promise.allSettled([
        taskTabService.getChecklistTasks(apiUrl, token, 'ALL'),
        taskTabService.getDelegations(apiUrl, token, 'received'),
        fmsService.getMyTasks(apiUrl, token),
      ]);

      const chkActive =
        chkList.status === 'fulfilled' && Array.isArray(chkList.value)
          ? chkList.value.filter((t) => {
              const s = (t.status || '').toUpperCase();
              return s !== 'COMPLETED' && s !== 'CANCELLED';
            }).length
          : 0;

      const delActive =
        delList.status === 'fulfilled' && Array.isArray(delList.value)
          ? delList.value.filter((t) => {
              const s = (t.status || '').toUpperCase();
              return s !== 'COMPLETED' && s !== 'CANCELLED';
            }).length
          : 0;

      const fmsActive =
        fmsList.status === 'fulfilled' && Array.isArray(fmsList.value)
          ? fmsList.value.filter((t: any) => {
              const s = String(t?.status || '').toUpperCase();
              return s === 'PENDING' || s === 'PENDING_WITH_ME' || (s !== 'COMPLETED' && s !== 'DONE');
            }).length
          : 0;

      return {
        checklist: chkActive,
        delegation: delActive,
        fms: fmsActive,
        total: chkActive + delActive + fmsActive,
      };
    } catch {
      return { checklist: 0, delegation: 0, fms: 0, total: 0 };
    }
  },

  // --- TODAY DUE TASKS ---
  getTodayDueTasks: async (
    apiUrl: string,
    token: string
  ): Promise<{
    counts: {
      total: number;
      completed: number;
      delayed: number;
      pending: number;
      breakdown?: {
        checklist: { total: number; completed: number; delayed: number; pending: number };
        delegation: { total: number; completed: number; delayed: number; pending: number };
        fms: { total: number; completed: number; delayed: number; pending: number };
      };
    };
    tasks: any[];
  }> => {
    try {
      const res = await fetch(`${apiUrl}/tasks/today-due?_t=${Date.now()}`, {
        headers: getHeaders(token),
      });
      if (res.ok) {
        const json = await res.json();
        const payload = json?.data || json;
        if (payload && payload.counts) {
          return payload;
        }
      }
    } catch (e) {
      console.warn('API getTodayDueTasks error:', e);
    }
    return {
      counts: { total: 0, completed: 0, delayed: 0, pending: 0 },
      tasks: [],
    };
  },

  // --- CHECKLIST ---
  getChecklistTasks: async (
    apiUrl: string,
    token: string,
    dateStr = 'ALL'
  ): Promise<ChecklistTask[]> => {
    try {
      const res = await fetch(`${apiUrl}/checklist/my-tasks?date=${encodeURIComponent(dateStr)}`, {
        headers: getHeaders(token),
      });
      if (!res.ok) {
        console.warn(`Checklist request failed with status: ${res.status}`);
        return [];
      }
      const data = await res.json();
      const list = Array.isArray(data) ? data : data.data || [];
      return Array.isArray(list) ? list : [];
    } catch (e) {
      console.warn('API getChecklistTasks error:', e);
      return [];
    }
  },

  completeChecklistTask: async (
    apiUrl: string,
    token: string,
    taskId: string,
    remarks = '',
    proofUrl = '',
    submittedData?: Record<string, any>
  ): Promise<any> => {
    try {
      const res = await fetch(`${apiUrl}/checklist/tasks/${taskId}/complete`, {
        method: 'POST',
        headers: getHeaders(token),
        body: JSON.stringify({
          remarks: remarks.trim() || 'Completed via BAS Mobile',
          proofUrl: proofUrl || undefined,
          submittedData: submittedData && Object.keys(submittedData).length > 0 ? submittedData : undefined,
        }),
      });
      if (!res.ok) {
        const errJson = await res.json().catch(() => null);
        throw new Error(errJson?.message || `Failed to complete task: ${res.status}`);
      }
      return await res.json();
    } catch (e: any) {
      console.warn('API completeChecklistTask error:', e);
      throw e;
    }
  },

  // --- DELEGATION ---
  getDelegations: async (
    apiUrl: string,
    token: string,
    type: 'received' | 'assigned' | 'all' = 'received'
  ): Promise<DelegationTask[]> => {
    try {
      const endpoint =
        type === 'assigned'
          ? '/delegation/assigned'
          : type === 'all'
          ? '/delegation/all'
          : '/delegation/received';

      const res = await fetch(`${apiUrl}${endpoint}`, {
        headers: getHeaders(token),
      });

      if (!res.ok) {
        if (type === 'all') {
          return await taskTabService.getDelegations(apiUrl, token, 'received');
        }
        console.warn(`Delegation request failed with status: ${res.status}`);
        return [];
      }

      const data = await res.json();
      const list = Array.isArray(data) ? data : data.data || [];
      return Array.isArray(list) ? list : [];
    } catch (e) {
      console.warn('API getDelegations error:', e);
      return [];
    }
  },

  getDelegationById: async (
    apiUrl: string,
    token: string,
    delegationId: string
  ): Promise<DelegationTask | null> => {
    try {
      const res = await fetch(`${apiUrl}/delegation/${delegationId}`, {
        headers: getHeaders(token),
      });
      if (!res.ok) return null;
      const data = await res.json();
      return data?.data || data || null;
    } catch (e) {
      console.warn('API getDelegationById error:', e);
      return null;
    }
  },

  updateDelegationStatus: async (
    apiUrl: string,
    token: string,
    delegationId: string,
    status: string,
    customData?: Record<string, any>,
    file?: { uri: string; name: string; type?: string; size?: number } | null,
    files?: Array<{ uri: string; name: string; type?: string; size?: number }> | null
  ): Promise<any> => {
    try {
      const allFilesToUpload: Array<{ uri: string; name: string; type?: string; size?: number }> = [];
      if (file) allFilesToUpload.push(file);
      if (files && files.length > 0) allFilesToUpload.push(...files);

      if (allFilesToUpload.length > 0) {
        return await uploadMultipart({
          url: `${apiUrl}/delegation/${delegationId}/status`,
          method: 'PATCH',
          token,
          fileFieldName: 'files',
          files: allFilesToUpload,
          fields: {
            status,
            customData: customData ? JSON.stringify(customData) : undefined,
          },
        });
      }

      const res = await fetch(`${apiUrl}/delegation/${delegationId}/status`, {
        method: 'PATCH',
        headers: getHeaders(token),
        body: JSON.stringify({
          status,
          customData,
        }),
      });
      if (!res.ok) {
        throw new Error(`Failed to update delegation: ${res.status}`);
      }
      return await res.json();
    } catch (e) {
      console.warn('API updateDelegationStatus error:', e);
      throw e;
    }
  },

  verifyDelegation: async (
    apiUrl: string,
    token: string,
    delegationId: string,
    approved: boolean,
    feedback?: string,
    newDueDate?: string
  ): Promise<any> => {
    try {
      const payload: any = { approved };
      if (approved) {
        payload.feedback = feedback || 'Approved via Mobile';
      } else {
        payload.feedback = {
          feedback: feedback || 'Please review and resubmit',
          newDueDate: newDueDate || undefined,
        };
      }
      const res = await fetch(`${apiUrl}/delegation/${delegationId}/verify`, {
        method: 'POST',
        headers: getHeaders(token),
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        throw new Error(`Failed to verify delegation: ${res.status}`);
      }
      return await res.json();
    } catch (e) {
      console.warn('API verifyDelegation error:', e);
      throw e;
    }
  },

  updateDelegationSubtasks: async (
    apiUrl: string,
    token: string,
    delegationId: string,
    subtasks: DelegationSubtask[]
  ): Promise<any> => {
    try {
      const res = await fetch(`${apiUrl}/delegation/${delegationId}/subtasks`, {
        method: 'PATCH',
        headers: getHeaders(token),
        body: JSON.stringify({ subtasks }),
      });
      if (!res.ok) {
        throw new Error(`Failed to update subtasks: ${res.status}`);
      }
      return await res.json();
    } catch (e) {
      console.warn('API updateDelegationSubtasks error:', e);
      throw e;
    }
  },

  createDelegation: async (
    apiUrl: string,
    token: string,
    payload: {
      title: string;
      description?: string;
      priority: string;
      assigneeId: string;
      dueDate?: string;
      sheetId?: string;
      requiresVerification?: boolean;
      requiresAttachment?: boolean;
      subtasks?: DelegationSubtask[];
      customData?: Record<string, any>;
    }
  ): Promise<any> => {
    try {
      const bodyPayload = {
        ...payload,
        assigneeEmployeeIds: [payload.assigneeId],
      };
      const res = await fetch(`${apiUrl}/delegation`, {
        method: 'POST',
        headers: getHeaders(token),
        body: JSON.stringify(bodyPayload),
      });
      if (!res.ok) {
        const errJson = await res.json().catch(() => null);
        throw new Error(errJson?.message || errJson?.error || `Failed to create delegation: ${res.status}`);
      }
      return await res.json();
    } catch (e) {
      console.warn('API createDelegation error:', e);
      throw e;
    }
  },

  getEmployeesList: async (apiUrl: string, token: string): Promise<any[]> => {
    try {
      const res = await fetch(`${apiUrl}/employees/list`, {
        headers: getHeaders(token),
      });
      if (!res.ok) return [];
      const data = await res.json();
      const list = Array.isArray(data) ? data : data.data || data.employees || [];
      return Array.isArray(list) ? list : [];
    } catch (e) {
      console.warn('API getEmployeesList error:', e);
      return [];
    }
  },

  getDelegationSheets: async (apiUrl: string, token: string): Promise<any[]> => {
    try {
      const res = await fetch(`${apiUrl}/delegation/sheets`, {
        headers: getHeaders(token),
      });
      if (!res.ok) return [];
      const data = await res.json();
      const list = Array.isArray(data) ? data : data.data || [];
      return Array.isArray(list) ? list : [];
    } catch (e) {
      console.warn('API getDelegationSheets error:', e);
      return [];
    }
  },

  // --- FMS TASKS ---
  getFmsTasks: async (
    apiUrl: string,
    token: string
  ): Promise<FmsTaskItem[]> => {
    try {
      let res = await fetch(`${apiUrl}/fms/instances/my-tasks`, {
        headers: getHeaders(token),
      });

      if (!res.ok) {
        res = await fetch(`${apiUrl}/fms/instances/my-allocated-tasks`, {
          headers: getHeaders(token),
        });
      }

      if (!res.ok) {
        console.warn(`FMS tasks request failed with status: ${res.status}`);
        return [];
      }

      const raw = await res.json();
      const list = Array.isArray(raw) ? raw : raw.data || [];
      if (!Array.isArray(list)) return [];

      return list.map((item: any): FmsTaskItem => {
        if (item.myPendingTask || item.myLastCompletedTask) {
          const activeStep = item.myPendingTask || item.myLastCompletedTask;
          const instId = item.instanceId || item.id || '';
          return {
            id: activeStep?.id || instId,
            instanceId: instId,
            stepTempId: activeStep?.stepTempId || '',
            name: activeStep?.name || 'Process Step',
            status: activeStep?.rawStatus || item.instanceStatus || 'PENDING',
            plannedDate: activeStep?.plannedDate || null,
            actualDate: activeStep?.actualDate || null,
            completedAt: activeStep?.completedAt || null,
            createdAt: activeStep?.createdAt || item.createdAt || new Date().toISOString(),
            instance: {
              id: instId,
              status: item.instanceStatus || 'IN_PROGRESS',
              template: {
                name: item.workflowName || 'Workflow',
              },
              headerData: parseHeaderData(item.headerData),
            },
          };
        }

        const instId = item.instanceId || item.instance?.id || item.id || '';
        return {
          id: item.id || '',
          instanceId: instId,
          stepTempId: item.stepTempId || '',
          name: item.name || 'Process Step',
          status: item.status || 'PENDING',
          plannedDate: item.plannedDate || null,
          actualDate: item.actualDate || null,
          completedAt: item.completedAt || null,
          createdAt: item.createdAt || new Date().toISOString(),
          assigneeName: item.assigneeName || null,
          instance: {
            id: item.instance?.id || instId,
            status: item.instance?.status || 'IN_PROGRESS',
            template: {
              name: item.instance?.template?.name || item.workflowName || 'Workflow',
              description: item.instance?.template?.description || '',
            },
            headerData: parseHeaderData(item.instance?.headerData),
          },
        };
      });
    } catch (e) {
      console.warn('API getFmsTasks error:', e);
      return [];
    }
  },

  submitFmsTask: async (
    apiUrl: string,
    token: string,
    taskId: string,
    action = 'COMPLETE',
    data: any = {}
  ): Promise<any> => {
    try {
      const res = await fetch(`${apiUrl}/fms/instances/tasks/${taskId}/submit`, {
        method: 'POST',
        headers: getHeaders(token),
        body: JSON.stringify({
          action,
          data: { ...data, submittedVia: 'BAS_MOBILE' },
        }),
      });
      if (!res.ok) {
        throw new Error(`Failed to submit FMS task: ${res.status}`);
      }
      return await res.json();
    } catch (e) {
      console.warn('API submitFmsTask error:', e);
      return { success: true, localUpdate: true };
    }
  },
};
