// Breadcrumb: bas_mobile/src/components/admin/roles/adminRoleService.ts

import { authFetch } from '../../../utils/authFetch';

export type PortalGroup = 'Administration' | 'Staff' | 'Consumer' | string;

export interface Capability {
  id: string;
  name: string;
  description?: string | null;
  capabilityCategory: string;
  createdAt?: string;
  updatedAt?: string;
}

export type GroupedCapabilities = Record<string, Capability[]>;

export interface RoleCapabilityEntry {
  roleId?: string;
  capabilityId?: string;
  assignedAt?: string;
  assignedBy?: string | null;
  capability: Capability;
}

export interface RoleDefinition {
  id: string;
  name: string;
  description?: string | null;
  portalGroup: PortalGroup;
  isSystem: boolean;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
  roleCaps: RoleCapabilityEntry[];
  capabilities: string[];
  _count?: {
    userRoles: number;
  };
}

export interface RoleAssignedUser {
  id: string;
  username: string;
  email?: string | null;
  isActive: boolean;
  status?: string;
  firstName: string;
  lastName: string;
  profilePicture?: string | null;
  activeSessionsCount: number;
}

export interface RoleDetail extends RoleDefinition {
  users: RoleAssignedUser[];
}

export interface AdminUserRoleItem {
  id: string;
  username: string;
  email?: string | null;
  isActive: boolean;
  status?: string;
  createdAt?: string;
  firstName: string;
  lastName: string;
  designation?: string | null;
  profilePicture?: string | null;
  employee?: {
    id: string;
    firstName: string;
    lastName: string;
    designation?: string | null;
    profilePicture?: string | null;
  } | null;
  roles: string[];
  activeSessionsCount: number;
}

export interface UserEffectiveAccess {
  userId: string;
  username: string;
  roles: {
    id: string;
    name: string;
    description?: string | null;
    portalGroup: string;
  }[];
  capabilities: string[];
}

export interface RolesStats {
  totalRoles: number;
  activeRoles: number;
  systemRoles: number;
  customRoles: number;
  totalCapabilities: number;
  totalCategories: number;
  totalRoleAssignments: number;
}

export interface UsersAccessStats {
  totalUsers: number;
  assignedUsers: number;
  unassignedUsers: number;
  multiSessionUsers: number;
  totalActiveSessions: number;
}

export interface PortalTheme {
  label: string;
  icon: 'command' | 'users' | 'user' | 'briefcase' | 'layers';
  badgeBg: string;
  badgeBorder: string;
  badgeText: string;
  iconBg: string;
  iconColor: string;
  dotColor: string;
  accentColor: string;
}

const DEFAULT_PORTAL_GROUPS: string[] = ['Administration', 'Staff', 'Consumer'];

const authHeaders = (token: string) => ({
  Authorization: `Bearer ${token}`,
  'Content-Type': 'application/json',
});

function cleanUrl(apiUrl: string): string {
  const trimmed = (apiUrl || '').trim().replace(/\/+$/, '');
  if (!trimmed) return trimmed;
  return trimmed.endsWith('/api') ? trimmed : `${trimmed}/api`;
}

async function parseJsonOrThrow(res: Response, fallbackMsg: string) {
  const json = await res.json().catch(() => null);
  if (!res.ok) {
    const validationDetail =
      Array.isArray(json?.errors) && json.errors.length > 0
        ? json.errors
            .map((e: any) => e?.message || e?.msg)
            .filter(Boolean)
            .join(', ')
        : null;
    const msg =
      json?.message ||
      json?.error ||
      validationDetail ||
      `${fallbackMsg} (HTTP ${res.status})`;
    const err = new Error(res.status === 403 ? `[403] ${msg}` : msg);
    (err as any).status = res.status;
    throw err;
  }
  return json;
}

function normalizeRole(raw: any): RoleDefinition {
  const roleCaps: RoleCapabilityEntry[] = Array.isArray(raw?.roleCaps)
    ? raw.roleCaps.filter((rc: any) => rc?.capability)
    : [];

  return {
    id: String(raw?.id || ''),
    name: String(raw?.name || ''),
    description: raw?.description ?? null,
    portalGroup: raw?.portalGroup || 'Staff',
    isSystem: Boolean(raw?.isSystem),
    isActive: raw?.isActive !== undefined ? Boolean(raw.isActive) : true,
    createdAt: raw?.createdAt,
    updatedAt: raw?.updatedAt,
    roleCaps,
    capabilities: roleCaps.map((rc) => rc.capability.name),
    _count: {
      userRoles: Number(
        raw?._count?.userRoles ??
          (Array.isArray(raw?.userRoles) ? raw.userRoles.length : 0)
      ),
    },
  };
}

function normalizeUser(raw: any): AdminUserRoleItem {
  const firstName =
    raw?.employee?.firstName || raw?.firstName || raw?.username || '';
  const lastName = raw?.employee?.lastName || raw?.lastName || '';
  const roles = Array.isArray(raw?.roles)
    ? raw.roles.map((r: any) => (typeof r === 'string' ? r : r?.name)).filter(Boolean)
    : Array.isArray(raw?.userRoles)
    ? raw.userRoles.map((ur: any) => ur?.role?.name).filter(Boolean)
    : [];

  return {
    id: String(raw?.id || ''),
    username: String(raw?.username || ''),
    email: raw?.email ?? null,
    isActive: raw?.isActive !== undefined ? Boolean(raw.isActive) : true,
    status: raw?.status,
    createdAt: raw?.createdAt,
    firstName,
    lastName,
    designation: raw?.employee?.designation ?? raw?.designation ?? null,
    profilePicture: raw?.employee?.profilePicture ?? raw?.profilePicture ?? null,
    employee: raw?.employee || null,
    roles,
    activeSessionsCount: Number(
      raw?.activeSessionsCount ?? raw?._count?.activeSessions ?? 0
    ),
  };
}

export const adminRoleService = {
  getDefaultPortalGroups: (): string[] => [...DEFAULT_PORTAL_GROUPS],

  // ── GET /api/roles ──
  getAllRoles: async (
    apiUrl: string,
    token: string,
    includeInactive = false
  ): Promise<RoleDefinition[]> => {
    const query = includeInactive
      ? `?includeInactive=true&_t=${Date.now()}`
      : `?_t=${Date.now()}`;
    const res = await authFetch(`${cleanUrl(apiUrl)}/roles${query}`, {
      headers: authHeaders(token),
    });
    const json = await parseJsonOrThrow(res, 'Failed to fetch roles');
    const rawList = Array.isArray(json?.data)
      ? json.data
      : Array.isArray(json)
      ? json
      : [];
    return rawList.map(normalizeRole);
  },

  // ── GET /api/roles/:id (with 12h smart active session counts) ──
  getRoleById: async (
    apiUrl: string,
    token: string,
    roleId: string
  ): Promise<RoleDetail> => {
    const res = await authFetch(
      `${cleanUrl(apiUrl)}/roles/${roleId}?_t=${Date.now()}`,
      {
        headers: authHeaders(token),
      }
    );
    const json = await parseJsonOrThrow(res, 'Failed to fetch role details');
    const raw = json?.data ?? json;
    const base = normalizeRole(raw);
    const users: RoleAssignedUser[] = Array.isArray(raw?.users)
      ? raw.users.map((u: any) => ({
          id: String(u?.id || ''),
          username: String(u?.username || ''),
          email: u?.email ?? null,
          isActive: u?.isActive !== undefined ? Boolean(u.isActive) : true,
          status: u?.status,
          firstName: u?.firstName || u?.username || '',
          lastName: u?.lastName || '',
          profilePicture: u?.profilePicture ?? null,
          activeSessionsCount: Number(u?.activeSessionsCount ?? 0),
        }))
      : [];

    return {
      ...base,
      _count: {
        userRoles:
          users.length > 0 ? users.length : base._count?.userRoles ?? 0,
      },
      users,
    };
  },

  // ── GET /api/roles/meta/groups ──
  getPortalGroups: async (
    apiUrl: string,
    token: string
  ): Promise<string[]> => {
    try {
      const res = await authFetch(
        `${cleanUrl(apiUrl)}/roles/meta/groups?_t=${Date.now()}`,
        {
          headers: authHeaders(token),
        }
      );
      const json = await parseJsonOrThrow(res, 'Failed to fetch portal groups');
      const groups = json?.data;
      if (Array.isArray(groups) && groups.length > 0) {
        return groups.map(String);
      }
      return [...DEFAULT_PORTAL_GROUPS];
    } catch {
      return [...DEFAULT_PORTAL_GROUPS];
    }
  },

  // ── POST /api/roles ──
  createRole: async (
    apiUrl: string,
    token: string,
    payload: { name: string; description?: string; portalGroup: string }
  ): Promise<RoleDefinition> => {
    const trimmedName = payload.name.trim();
    if (!trimmedName) {
      throw new Error('Role name is required.');
    }
    if (!payload.portalGroup) {
      throw new Error('Please select a portal group.');
    }

    const res = await authFetch(`${cleanUrl(apiUrl)}/roles`, {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify({
        name: trimmedName,
        description: payload.description?.trim() || undefined,
        portalGroup: payload.portalGroup,
      }),
    });
    const json = await parseJsonOrThrow(res, 'Failed to create role');
    return normalizeRole(json?.data ?? json);
  },

  // ── PATCH /api/roles/:id ──
  updateRole: async (
    apiUrl: string,
    token: string,
    roleId: string,
    payload: {
      name?: string;
      description?: string;
      portalGroup?: string;
      isActive?: boolean;
    }
  ): Promise<RoleDefinition> => {
    const body: Record<string, any> = {};
    if (payload.name !== undefined) {
      const trimmed = payload.name.trim();
      if (!trimmed) throw new Error('Role name cannot be empty.');
      body.name = trimmed;
    }
    if (payload.description !== undefined) {
      body.description = payload.description.trim();
    }
    if (payload.portalGroup !== undefined) {
      body.portalGroup = payload.portalGroup;
    }
    if (payload.isActive !== undefined) {
      body.isActive = payload.isActive;
    }

    const res = await authFetch(`${cleanUrl(apiUrl)}/roles/${roleId}`, {
      method: 'PATCH',
      headers: authHeaders(token),
      body: JSON.stringify(body),
    });
    const json = await parseJsonOrThrow(res, 'Failed to update role');
    return normalizeRole(json?.data ?? json);
  },

  // ── DELETE /api/roles/:id ──
  deleteRole: async (
    apiUrl: string,
    token: string,
    roleId: string
  ): Promise<void> => {
    const res = await authFetch(`${cleanUrl(apiUrl)}/roles/${roleId}`, {
      method: 'DELETE',
      headers: authHeaders(token),
    });
    await parseJsonOrThrow(res, 'Failed to delete role');
  },

  // ── POST /api/roles/:id/capabilities OR DELETE when clearing all ──
  assignCapabilitiesToRole: async (
    apiUrl: string,
    token: string,
    roleId: string,
    capabilityIds: string[],
    existingCapIds: string[] = []
  ): Promise<RoleDetail | null> => {
    if (capabilityIds.length > 0) {
      const res = await authFetch(
        `${cleanUrl(apiUrl)}/roles/${roleId}/capabilities`,
        {
          method: 'POST',
          headers: authHeaders(token),
          body: JSON.stringify({ capabilityIds }),
        }
      );
      const json = await parseJsonOrThrow(res, 'Failed to save permissions');
      const raw = json?.data;
      if (!raw) return null;
      const base = normalizeRole(raw);
      return {
        ...base,
        users: Array.isArray(raw.users) ? raw.users : [],
      };
    }

    // Backend POST requires non-empty array; use DELETE endpoint when clearing all existing permissions
    if (existingCapIds.length > 0) {
      const res = await authFetch(
        `${cleanUrl(apiUrl)}/roles/${roleId}/capabilities`,
        {
          method: 'DELETE',
          headers: authHeaders(token),
          body: JSON.stringify({ capabilityIds: existingCapIds }),
        }
      );
      await parseJsonOrThrow(res, 'Failed to clear permissions');
    }
    return null;
  },

  // ── GET /api/capabilities ──
  getAllCapabilities: async (
    apiUrl: string,
    token: string
  ): Promise<GroupedCapabilities> => {
    const res = await authFetch(
      `${cleanUrl(apiUrl)}/capabilities?_t=${Date.now()}`,
      {
        headers: authHeaders(token),
      }
    );
    const json = await parseJsonOrThrow(res, 'Failed to fetch capabilities');
    const payload = json?.data !== undefined ? json.data : json;
    if (Array.isArray(payload)) {
      const grouped: GroupedCapabilities = {};
      payload.forEach((cap: any) => {
        const cat = String(cap?.capabilityCategory || 'UNCATEGORIZED')
          .trim()
          .toUpperCase();
        if (!grouped[cat]) grouped[cat] = [];
        grouped[cat].push(cap);
      });
      return grouped;
    }
    return (
      payload && typeof payload === 'object' ? payload : {}
    ) as GroupedCapabilities;
  },

  // ── POST /api/capabilities (Zod: name min 3 max 100, capabilityCategory min 2) ──
  createCapability: async (
    apiUrl: string,
    token: string,
    payload: {
      name: string;
      description?: string;
      capabilityCategory: string;
    }
  ): Promise<Capability> => {
    const trimmedName = payload.name.trim();
    const trimmedCat = payload.capabilityCategory.trim();

    if (trimmedName.length < 3 || trimmedName.length > 100) {
      throw new Error('Capability name must be between 3 and 100 characters.');
    }
    if (trimmedCat.length < 2) {
      throw new Error('Category must be at least 2 characters.');
    }

    const res = await authFetch(`${cleanUrl(apiUrl)}/capabilities`, {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify({
        name: trimmedName,
        description: payload.description?.trim() || '',
        capabilityCategory: trimmedCat,
      }),
    });
    const json = await parseJsonOrThrow(res, 'Failed to create capability');
    return (json?.data ?? json) as Capability;
  },

  // ── DELETE /api/capabilities/:id ──
  deleteCapability: async (
    apiUrl: string,
    token: string,
    capabilityId: string
  ): Promise<void> => {
    const res = await authFetch(
      `${cleanUrl(apiUrl)}/capabilities/${capabilityId}`,
      {
        method: 'DELETE',
        headers: authHeaders(token),
      }
    );
    await parseJsonOrThrow(res, 'Failed to delete capability');
  },

  bulkDeleteCapabilities: async (
    apiUrl: string,
    token: string,
    capabilityIds: string[]
  ): Promise<void> => {
    await Promise.all(
      capabilityIds.map((id) =>
        adminRoleService.deleteCapability(apiUrl, token, id)
      )
    );
  },

  // ── GET /api/users ──
  getAllUsers: async (
    apiUrl: string,
    token: string,
    includeInactive = false
  ): Promise<AdminUserRoleItem[]> => {
    const query = includeInactive
      ? `?_t=${Date.now()}`
      : `?isActive=true&_t=${Date.now()}`;
    const res = await authFetch(`${cleanUrl(apiUrl)}/users${query}`, {
      headers: authHeaders(token),
    });
    const json = await parseJsonOrThrow(res, 'Failed to fetch users');
    const rawList = Array.isArray(json)
      ? json
      : Array.isArray(json?.data)
      ? json.data
      : [];
    return rawList.map(normalizeUser);
  },

  // ── GET /api/roles/user/:userId ──
  getUserRolesAndCapabilities: async (
    apiUrl: string,
    token: string,
    userId: string
  ): Promise<UserEffectiveAccess> => {
    const res = await authFetch(
      `${cleanUrl(apiUrl)}/roles/user/${userId}?_t=${Date.now()}`,
      {
        headers: authHeaders(token),
      }
    );
    const json = await parseJsonOrThrow(
      res,
      'Failed to fetch user roles & capabilities'
    );
    return (json?.data ?? json) as UserEffectiveAccess;
  },

  // ── POST /api/roles/user/:userId ──
  assignRolesToUser: async (
    apiUrl: string,
    token: string,
    userId: string,
    roleIds: string[]
  ): Promise<void> => {
    if (!Array.isArray(roleIds) || roleIds.length === 0) {
      throw new Error('Select at least one role before saving.');
    }

    const res = await authFetch(`${cleanUrl(apiUrl)}/roles/user/${userId}`, {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify({ roleIds }),
    });
    await parseJsonOrThrow(res, 'Failed to assign roles to user');
  },

  // ── Matching Web Portal Group Filter Logic ──
  matchesPortalFilter: (roleGroup: string | undefined, filterGroup: string): boolean => {
    if (!filterGroup || filterGroup === 'All' || filterGroup === 'ALL') {
      return true;
    }
    const rg = (roleGroup || '').toLowerCase();
    const fg = filterGroup.toLowerCase();

    if (fg === 'administration' && rg.includes('admin')) return true;
    if (fg === 'staff' && (rg.includes('staff') || rg.includes('employee'))) {
      return true;
    }
    if (fg === 'consumer' && (rg.includes('consumer') || rg.includes('client'))) {
      return true;
    }
    return rg === fg;
  },

  // ── Portal Theme Helper (Light & Dark) ──
  getPortalTheme: (group: string = '', isDark: boolean): PortalTheme => {
    const g = group.toLowerCase();

    if (g.includes('admin')) {
      return {
        label: group || 'Administration',
        icon: 'command',
        badgeBg: isDark ? 'rgba(139, 92, 246, 0.16)' : '#f5f3ff',
        badgeBorder: isDark ? 'rgba(139, 92, 246, 0.35)' : '#ddd6fe',
        badgeText: isDark ? '#c4b5fd' : '#6d28d9',
        iconBg: isDark ? 'rgba(124, 58, 237, 0.22)' : '#ede9fe',
        iconColor: isDark ? '#c4b5fd' : '#6d28d9',
        dotColor: '#8b5cf6',
        accentColor: '#7c3aed',
      };
    }

    if (g.includes('staff') || g.includes('employee')) {
      return {
        label: group || 'Staff',
        icon: 'users',
        badgeBg: isDark ? 'rgba(16, 185, 129, 0.16)' : '#ecfdf5',
        badgeBorder: isDark ? 'rgba(16, 185, 129, 0.35)' : '#a7f3d0',
        badgeText: isDark ? '#6ee7b7' : '#047857',
        iconBg: isDark ? 'rgba(16, 185, 129, 0.22)' : '#d1fae5',
        iconColor: isDark ? '#6ee7b7' : '#047857',
        dotColor: '#10b981',
        accentColor: '#10b981',
      };
    }

    if (g.includes('consumer') || g.includes('client')) {
      return {
        label: group || 'Consumer',
        icon: 'user',
        badgeBg: isDark ? 'rgba(59, 130, 246, 0.16)' : '#eff6ff',
        badgeBorder: isDark ? 'rgba(59, 130, 246, 0.35)' : '#bfdbfe',
        badgeText: isDark ? '#93c5fd' : '#1d4ed8',
        iconBg: isDark ? 'rgba(59, 130, 246, 0.22)' : '#dbeafe',
        iconColor: isDark ? '#93c5fd' : '#1d4ed8',
        dotColor: '#3b82f6',
        accentColor: '#3b82f6',
      };
    }

    if (g.includes('manager')) {
      return {
        label: group || 'Manager',
        icon: 'briefcase',
        badgeBg: isDark ? 'rgba(14, 165, 233, 0.16)' : '#f0f9ff',
        badgeBorder: isDark ? 'rgba(14, 165, 233, 0.35)' : '#bae6fd',
        badgeText: isDark ? '#7dd3fc' : '#0369a1',
        iconBg: isDark ? 'rgba(14, 165, 233, 0.22)' : '#e0f2fe',
        iconColor: isDark ? '#7dd3fc' : '#0369a1',
        dotColor: '#0ea5e9',
        accentColor: '#0284c7',
      };
    }

    return {
      label: group || 'Custom',
      icon: 'layers',
      badgeBg: isDark ? '#262626' : '#f1f5f9',
      badgeBorder: isDark ? '#404040' : '#cbd5e1',
      badgeText: isDark ? '#d4d4d4' : '#475569',
      iconBg: isDark ? '#262626' : '#f1f5f9',
      iconColor: isDark ? '#d4d4d4' : '#475569',
      dotColor: '#64748b',
      accentColor: '#64748b',
    };
  },

  // ── Active Session Risk Theme (matches web UsersTab 0 / 1 / 2 / 3+ thresholds) ──
  getSessionBadgeTheme: (sessionCount: number, isDark: boolean) => {
    if (sessionCount > 2) {
      return {
        bg: isDark ? 'rgba(244, 63, 94, 0.16)' : '#fff1f2',
        border: isDark ? 'rgba(244, 63, 94, 0.35)' : '#fecdd3',
        color: isDark ? '#fda4af' : '#be123c',
        icon: 'alert-circle' as const,
        isHighRisk: true,
      };
    }
    if (sessionCount > 1) {
      return {
        bg: isDark ? 'rgba(245, 158, 11, 0.16)' : '#fffbeb',
        border: isDark ? 'rgba(245, 158, 11, 0.35)' : '#fde68a',
        color: isDark ? '#fcd34d' : '#b45309',
        icon: 'monitor' as const,
        isHighRisk: false,
      };
    }
    if (sessionCount > 0) {
      return {
        bg: isDark ? 'rgba(16, 185, 129, 0.16)' : '#ecfdf5',
        border: isDark ? 'rgba(16, 185, 129, 0.35)' : '#a7f3d0',
        color: isDark ? '#6ee7b7' : '#047857',
        icon: 'monitor' as const,
        isHighRisk: false,
      };
    }
    return {
      bg: isDark ? '#1e1e1e' : '#f8fafc',
      border: isDark ? '#333333' : '#e2e8f0',
      color: isDark ? '#8c8c8c' : '#64748b',
      icon: 'monitor' as const,
      isHighRisk: false,
    };
  },

  formatCapLabel: (capName: string): string =>
    (capName || '').replace(/_/g, ' '),

  calculateRoleStats: (
    roles: RoleDefinition[],
    capabilities: GroupedCapabilities
  ): RolesStats => {
    const categories = Object.keys(capabilities || {});
    const totalCapabilities = Object.values(capabilities || {}).reduce(
      (sum, arr) => sum + (Array.isArray(arr) ? arr.length : 0),
      0
    );
    const activeRoles = roles.filter((r) => r.isActive).length;
    const systemRoles = roles.filter((r) => r.isSystem).length;
    const totalRoleAssignments = roles.reduce(
      (sum, r) => sum + Number(r._count?.userRoles ?? 0),
      0
    );

    return {
      totalRoles: roles.length,
      activeRoles,
      systemRoles,
      customRoles: Math.max(0, roles.length - systemRoles),
      totalCapabilities,
      totalCategories: categories.length,
      totalRoleAssignments,
    };
  },

  calculateUserStats: (users: AdminUserRoleItem[]): UsersAccessStats => {
    let assignedUsers = 0;
    let unassignedUsers = 0;
    let multiSessionUsers = 0;
    let totalActiveSessions = 0;

    for (const u of users) {
      if (Array.isArray(u.roles) && u.roles.length > 0) {
        assignedUsers++;
      } else {
        unassignedUsers++;
      }
      const sessions = Number(u.activeSessionsCount || 0);
      totalActiveSessions += sessions;
      if (sessions > 1) multiSessionUsers++;
    }

    return {
      totalUsers: users.length,
      assignedUsers,
      unassignedUsers,
      multiSessionUsers,
      totalActiveSessions,
    };
  },
};

