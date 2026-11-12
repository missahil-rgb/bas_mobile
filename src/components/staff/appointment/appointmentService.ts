export interface ClientItem {
  id: string;
  companyName?: string;
  name?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
}

export interface DepartmentItem {
  id: string;
  name: string;
  code?: string;
}

export interface Appointment {
  id: string;
  appointmentNo?: string;
  title: string;
  description?: string | null;
  type: string;
  priority: string;
  startTime: string;
  endTime: string;
  status: string;
  location?: string | null;
  meetingLink?: string | null;
  clientId?: string | null;
  departmentId?: string | null;
  employeeId: string;
  notes?: string | null;
  guestName?: string | null;
  guestPhone?: string | null;
  guestEmail?: string | null;
  guestCompany?: string | null;
  createdAt?: string;
  updatedAt?: string;
  client?: ClientItem | null;
  department?: DepartmentItem | null;
  employee?: {
    id: string;
    firstName: string;
    lastName?: string;
    designation?: string;
  } | null;
}

export interface AppointmentFilters {
  status?: string;
  startDate?: string;
  endDate?: string;
  clientId?: string;
  departmentId?: string;
}

export interface SlotCheckResult {
  available: boolean;
  reason?: string;
  conflicts?: any[];
}

export interface CreateAppointmentPayload {
  title: string;
  employeeId: string;
  startTime: string;
  endTime: string;
  type?: string;
  priority?: string;
  description?: string;
  departmentId?: string | null;
  status?: string;
  clientId?: string | null;
  guestName?: string | null;
  guestPhone?: string | null;
  guestEmail?: string | null;
  guestCompany?: string | null;
  location?: string | null;
  meetingLink?: string | null;
}

export interface UpdateAppointmentPayload extends Partial<CreateAppointmentPayload> {
  updatedBy?: string;
}

// In-memory cache for appointments, clients, and departments to prevent 429
let cachedAppointments: { [key: string]: { data: Appointment[]; timestamp: number } } = {};
let cachedClients: { data: ClientItem[]; timestamp: number } | null = null;
let cachedDepartments: { data: DepartmentItem[]; timestamp: number } | null = null;

const CACHE_TTL = 15000; // 15 seconds

export const appointmentService = {
  invalidateCache() {
    cachedAppointments = {};
    cachedClients = null;
    cachedDepartments = null;
  },

  /**
   * Get employee appointments with optional status & date filters
   */
  async getMyAppointments(
    apiUrl: string,
    token: string | null,
    employeeId: string,
    filters?: AppointmentFilters,
    forceRefresh: boolean = false
  ): Promise<Appointment[]> {
    if (!employeeId) return [];

    const queryParams = new URLSearchParams();
    queryParams.append('employeeId', employeeId);

    if (filters?.status && filters.status !== 'ALL') {
      queryParams.append('status', filters.status);
    }
    if (filters?.startDate) {
      queryParams.append('startDate', filters.startDate);
    }
    if (filters?.endDate) {
      queryParams.append('endDate', filters.endDate);
    }
    if (filters?.clientId) {
      queryParams.append('clientId', filters.clientId);
    }
    if (filters?.departmentId) {
      queryParams.append('departmentId', filters.departmentId);
    }

    const cacheKey = `${employeeId}_${queryParams.toString()}`;
    if (!forceRefresh && cachedAppointments[cacheKey] && Date.now() - cachedAppointments[cacheKey].timestamp < CACHE_TTL) {
      return cachedAppointments[cacheKey].data;
    }

    try {
      const res = await fetch(`${apiUrl}/appointments?${queryParams.toString()}`, {
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      if (!res.ok) {
        if (res.status === 429 && cachedAppointments[cacheKey]) {
          return cachedAppointments[cacheKey].data;
        }
        throw new Error(`Failed to fetch appointments: HTTP ${res.status}`);
      }

      const json = await res.json();
      const list = Array.isArray(json) ? json : json.data || [];
      cachedAppointments[cacheKey] = { data: list, timestamp: Date.now() };
      return list;
    } catch (err: any) {
      if (cachedAppointments[cacheKey]) {
        return cachedAppointments[cacheKey].data;
      }
      console.warn('Error fetching appointments:', err.message || err);
      return [];
    }
  },

  /**
   * Check slot availability against /appointments/availability
   */
  async checkSlot(
    apiUrl: string,
    token: string | null,
    employeeId: string,
    startTime: string,
    endTime: string,
    excludeId?: string
  ): Promise<SlotCheckResult> {
    const queryParams = new URLSearchParams({
      employeeId,
      startTime,
      endTime,
    });
    if (excludeId) {
      queryParams.append('excludeId', excludeId);
    }

    try {
      const res = await fetch(`${apiUrl}/appointments/availability?${queryParams.toString()}`, {
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.message || `Check slot failed: HTTP ${res.status}`);
      }

      const json = await res.json();
      return {
        available: json.available ?? json.success ?? false,
        reason: json.reason || json.message,
        conflicts: json.conflicts || [],
      };
    } catch (err: any) {
      console.warn('Error checking slot availability:', err.message || err);
      return {
        available: false,
        reason: err.message || 'Error checking availability',
      };
    }
  },

  /**
   * Create a new appointment
   */
  async createAppointment(
    apiUrl: string,
    token: string | null,
    payload: CreateAppointmentPayload
  ): Promise<Appointment> {
    const res = await fetch(`${apiUrl}/appointments`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      throw new Error(errJson.message || `Failed to create appointment: HTTP ${res.status}`);
    }

    appointmentService.invalidateCache();
    const json = await res.json();
    return json.data || json;
  },

  /**
   * Update an appointment
   */
  async updateAppointment(
    apiUrl: string,
    token: string | null,
    id: string,
    payload: UpdateAppointmentPayload
  ): Promise<Appointment> {
    const res = await fetch(`${apiUrl}/appointments/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      throw new Error(errJson.message || `Failed to update appointment: HTTP ${res.status}`);
    }

    appointmentService.invalidateCache();
    const json = await res.json();
    return json.data || json;
  },

  /**
   * Delete an appointment
   */
  async deleteAppointment(
    apiUrl: string,
    token: string | null,
    id: string
  ): Promise<boolean> {
    const res = await fetch(`${apiUrl}/appointments/${id}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });

    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      throw new Error(errJson.message || `Failed to delete appointment: HTTP ${res.status}`);
    }

    appointmentService.invalidateCache();
    return true;
  },

  /**
   * Fetch clients list
   */
  async getClients(apiUrl: string, token: string | null, forceRefresh: boolean = false): Promise<ClientItem[]> {
    if (!forceRefresh && cachedClients && Date.now() - cachedClients.timestamp < CACHE_TTL * 4) {
      return cachedClients.data;
    }

    try {
      const res = await fetch(`${apiUrl}/clients`, {
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      if (!res.ok) {
        if (cachedClients) return cachedClients.data;
        return [];
      }

      const json = await res.json();
      const list = Array.isArray(json) ? json : json.data || [];
      cachedClients = { data: list, timestamp: Date.now() };
      return list;
    } catch {
      return cachedClients ? cachedClients.data : [];
    }
  },

  /**
   * Fetch departments list
   */
  async getDepartments(apiUrl: string, token: string | null, forceRefresh: boolean = false): Promise<DepartmentItem[]> {
    if (!forceRefresh && cachedDepartments && Date.now() - cachedDepartments.timestamp < CACHE_TTL * 4) {
      return cachedDepartments.data;
    }

    try {
      const res = await fetch(`${apiUrl}/departments`, {
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      if (!res.ok) {
        if (cachedDepartments) return cachedDepartments.data;
        return [];
      }

      const json = await res.json();
      const list = Array.isArray(json) ? json : json.data || [];
      cachedDepartments = { data: list, timestamp: Date.now() };
      return list;
    } catch {
      return cachedDepartments ? cachedDepartments.data : [];
    }
  },
};

