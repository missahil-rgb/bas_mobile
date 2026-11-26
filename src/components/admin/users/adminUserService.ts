// Breadcrumb: bas_mobile/src/components/admin/users/adminUserService.ts

export interface Capability {
  id: string;
  name: string;
  description?: string;
  capabilityCategory: string;
}

export type GroupedCapabilities = Record<string, Capability[]>;

export interface RoleDefinition {
  id: string;
  name: string;
  description?: string;
  portalGroup?: 'Administration' | 'Staff' | 'Consumer' | string;
  capabilities: string[];
  roleCaps?: {
    capability: Capability;
  }[];
  _count?: {
    users?: number;
  };
}

export interface AdminUser {
  id: string;
  firstName?: string;
  lastName?: string;
  username: string;
  email: string;
  role?: string;
  roles?: string[];
  userRoles?: {
    role: {
      id: string;
      name: string;
      portalGroup?: string;
    };
  }[];
  isActive: boolean;
  status?: 'active' | 'inactive';
  profilePicture?: string;
  lastActive?: string;
  employeeId?: string;
  employee?: {
    id: string;
    firstName?: string;
    lastName?: string;
    designation?: string;
    department?: string;
    phone?: string;
  };
  clientId?: string;
  client?: {
    id: string;
    name?: string;
    companyName?: string;
  };
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateUserPayload {
  username: string;
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
  roles: string[];
  employeeId?: string;
  clientId?: string;
}

export interface UpdateUserPayload {
  username?: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  password?: string;
  roles?: string[];
  isActive?: boolean;
  employeeId?: string;
  clientId?: string;
}

export interface UserLimits {
  maxLimit: number | null;
  activeCount: number;
}

export interface UserStats {
  total: number;
  active: number;
  inactive: number;
  rolesCount: number;
  maxLimit: number | null;
}

export interface LinkableEmployee {
  id: string;
  firstName: string;
  lastName: string;
  designation?: string;
  department?: string;
  email?: string;
}

export interface LinkableClient {
  id: string;
  name: string;
  companyName?: string;
}

const formatRoleForBackend = (role: string): string => {
  const lower = role.toLowerCase();
  if (['hr', 'pc', 'ea'].includes(lower)) return lower.toUpperCase();
  return lower.charAt(0).toUpperCase() + lower.slice(1);
};

export const adminUserService = {
  // GET /api/users
  async getAllUsers(
    apiUrl: string,
    token: string,
    params: { includeInactive?: boolean } = { includeInactive: true }
  ): Promise<AdminUser[]> {
    const cleanUrl = apiUrl.replace(/\/+$/, '');
    const query = params.includeInactive ? '' : '?isActive=true';

    const res = await fetch(`${cleanUrl}/users${query}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to fetch users (${res.status})`);
    }

    const json = await res.json();
    const rawList: any[] = Array.isArray(json) ? json : json.data || [];

    return rawList.map((u: any) => {
      let roleNames: string[] = [];
      if (Array.isArray(u.roles)) {
        roleNames = u.roles.map((r: any) => (typeof r === 'string' ? r : r.name || ''));
      } else if (Array.isArray(u.userRoles)) {
        roleNames = u.userRoles.map((ur: any) => ur.role?.name || '').filter(Boolean);
      } else if (u.role) {
        roleNames = [u.role];
      }

      return {
        ...u,
        isActive: u.isActive !== undefined ? !!u.isActive : u.status === 'active',
        status: (u.isActive ?? u.status === 'active') ? 'active' : 'inactive',
        roles: roleNames,
        role: roleNames[0] || 'Staff',
      };
    });
  },

  // GET /api/users/limits
  async getLimits(apiUrl: string, token: string): Promise<UserLimits> {
    try {
      const cleanUrl = apiUrl.replace(/\/+$/, '');
      const res = await fetch(`${cleanUrl}/users/limits`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!res.ok) {
        return { maxLimit: null, activeCount: 0 };
      }

      const json = await res.json();
      return json.data || json || { maxLimit: null, activeCount: 0 };
    } catch {
      return { maxLimit: null, activeCount: 0 };
    }
  },

  // POST /api/users (Create User)
  async createUser(apiUrl: string, token: string, payload: CreateUserPayload): Promise<AdminUser> {
    const cleanUrl = apiUrl.replace(/\/+$/, '');
    const body = {
      username: payload.username.trim(),
      email: payload.email.trim(),
      password: payload.password,
      firstName: payload.firstName?.trim() || undefined,
      lastName: payload.lastName?.trim() || undefined,
      roles: payload.roles.map(formatRoleForBackend),
      employeeId: payload.employeeId || undefined,
      clientId: payload.clientId || undefined,
    };

    const res = await fetch(`${cleanUrl}/users`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to create user (${res.status})`);
    }

    const json = await res.json();
    return json.data || json;
  },

  // PATCH /api/users/:id & PATCH /api/users/:id/roles
  async updateUser(apiUrl: string, token: string, id: string, payload: UpdateUserPayload): Promise<void> {
    const cleanUrl = apiUrl.replace(/\/+$/, '');
    const promises: Promise<any>[] = [];

    const userUpdate: any = {};
    if (payload.username !== undefined) userUpdate.username = payload.username.trim();
    if (payload.email !== undefined) userUpdate.email = payload.email.trim();
    if (payload.firstName !== undefined) userUpdate.firstName = payload.firstName.trim();
    if (payload.lastName !== undefined) userUpdate.lastName = payload.lastName.trim();
    if (payload.isActive !== undefined) userUpdate.isActive = payload.isActive;
    if (payload.employeeId !== undefined) userUpdate.employeeId = payload.employeeId || null;
    if (payload.clientId !== undefined) userUpdate.clientId = payload.clientId || null;

    if (Object.keys(userUpdate).length > 0) {
      promises.push(
        fetch(`${cleanUrl}/users/${id}`, {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(userUpdate),
        }).then(async (res) => {
          if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            throw new Error(err.message || 'Failed to update user profile');
          }
        })
      );
    }

    if (payload.roles && payload.roles.length > 0) {
      promises.push(
        fetch(`${cleanUrl}/users/${id}/roles`, {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            roles: payload.roles.map(formatRoleForBackend),
          }),
        }).then(async (res) => {
          if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            throw new Error(err.message || 'Failed to update user roles');
          }
        })
      );
    }

    if (payload.password && payload.password.trim() !== '') {
      promises.push(
        fetch(`${cleanUrl}/users/${id}/reset-password`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ newPassword: payload.password.trim() }),
        }).then(async (res) => {
          if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            throw new Error(err.message || 'Failed to reset password');
          }
        })
      );
    }

    await Promise.all(promises);
  },

  // POST /api/users/:id/reset-password
  async resetPassword(apiUrl: string, token: string, id: string, newPassword?: string): Promise<void> {
    const cleanUrl = apiUrl.replace(/\/+$/, '');
    const res = await fetch(`${cleanUrl}/users/${id}/reset-password`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ newPassword: newPassword || 'Welcome@123' }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to reset password (${res.status})`);
    }
  },

  // DELETE /api/users/:id
  async deleteUser(apiUrl: string, token: string, id: string): Promise<void> {
    const cleanUrl = apiUrl.replace(/\/+$/, '');
    const res = await fetch(`${cleanUrl}/users/${id}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to delete user (${res.status})`);
    }
  },

  // GET /api/roles
  async getAllRoles(apiUrl: string, token: string): Promise<RoleDefinition[]> {
    const cleanUrl = apiUrl.replace(/\/+$/, '');
    const res = await fetch(`${cleanUrl}/roles`, {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to fetch roles (${res.status})`);
    }

    const json = await res.json();
    const rawRoles: any[] = Array.isArray(json) ? json : json.data || [];

    return rawRoles.map((role: any) => ({
      ...role,
      roleCaps: role.roleCaps || [],
      capabilities: role.roleCaps
        ? role.roleCaps.map((rc: any) => rc.capability?.name || '').filter(Boolean)
        : Array.isArray(role.capabilities)
          ? role.capabilities
          : [],
    }));
  },

  // GET /api/capabilities
  async getAllCapabilities(apiUrl: string, token: string): Promise<GroupedCapabilities> {
    const cleanUrl = apiUrl.replace(/\/+$/, '');
    const res = await fetch(`${cleanUrl}/capabilities`, {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to fetch capabilities (${res.status})`);
    }

    const json = await res.json();
    return json.data || json || {};
  },

  // GET /api/roles/meta/groups
  async getPortalGroups(apiUrl: string, token: string): Promise<string[]> {
    try {
      const cleanUrl = apiUrl.replace(/\/+$/, '');
      const res = await fetch(`${cleanUrl}/roles/meta/groups`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!res.ok) {
        return ['Administration', 'Staff', 'Consumer'];
      }

      const json = await res.json();
      return json.data || json || ['Administration', 'Staff', 'Consumer'];
    } catch {
      return ['Administration', 'Staff', 'Consumer'];
    }
  },

  // POST /api/roles
  async createRole(
    apiUrl: string,
    token: string,
    data: { name: string; description?: string; portalGroup: string }
  ): Promise<RoleDefinition> {
    const cleanUrl = apiUrl.replace(/\/+$/, '');
    const res = await fetch(`${cleanUrl}/roles`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to create role (${res.status})`);
    }

    const json = await res.json();
    return json.data || json;
  },

  // DELETE /api/roles/:id
  async deleteRole(apiUrl: string, token: string, id: string): Promise<void> {
    const cleanUrl = apiUrl.replace(/\/+$/, '');
    const res = await fetch(`${cleanUrl}/roles/${id}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to delete role (${res.status})`);
    }
  },

  // POST /api/roles/:roleId/capabilities
  async assignCapabilities(
    apiUrl: string,
    token: string,
    roleId: string,
    capabilityIds: string[]
  ): Promise<void> {
    const cleanUrl = apiUrl.replace(/\/+$/, '');
    const res = await fetch(`${cleanUrl}/roles/${roleId}/capabilities`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ capabilityIds }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to assign capabilities (${res.status})`);
    }
  },

  // POST /api/roles/user/:userId
  async assignRolesToUser(
    apiUrl: string,
    token: string,
    userId: string,
    roleIds: string[]
  ): Promise<void> {
    const cleanUrl = apiUrl.replace(/\/+$/, '');
    const res = await fetch(`${cleanUrl}/roles/user/${userId}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ roleIds }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to assign roles to user (${res.status})`);
    }
  },

  // GET /api/employees (Light list for linking)
  async fetchLinkableEmployees(apiUrl: string, token: string): Promise<LinkableEmployee[]> {
    try {
      const cleanUrl = apiUrl.replace(/\/+$/, '');
      const res = await fetch(`${cleanUrl}/employees`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!res.ok) return [];
      const json = await res.json();
      const list: any[] = Array.isArray(json) ? json : json.data || [];
      return list.map((e: any) => ({
        id: e.id,
        firstName: e.firstName || '',
        lastName: e.lastName || '',
        designation: e.designation,
        department: e.department?.name || e.department,
        email: e.email,
      }));
    } catch {
      return [];
    }
  },

  // GET /api/clients (Light list for linking)
  async fetchLinkableClients(apiUrl: string, token: string): Promise<LinkableClient[]> {
    try {
      const cleanUrl = apiUrl.replace(/\/+$/, '');
      const res = await fetch(`${cleanUrl}/clients`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!res.ok) return [];
      const json = await res.json();
      const list: any[] = Array.isArray(json) ? json : json.data || [];
      return list.map((c: any) => ({
        id: c.id,
        name: c.name || c.contactPerson || 'Client',
        companyName: c.companyName || c.clientName,
      }));
    } catch {
      return [];
    }
  },
};
