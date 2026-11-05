import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { Platform } from 'react-native';
import { storage } from '../utils/storage';
import { decodeJwt, JwtPayload } from '../utils/jwt';
import { loginApi, logoutApi } from '../services/authService';
import { API_BASE, isLocalNetworkUrl, extractHostname } from '../config/api';

export interface User {
  id: string;
  userId?: string;
  username: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  roles?: string[];
  portalGroups?: string[];
  capabilities?: string[];
  employeeId?: string;
  clientId?: string;
  employee?: any;
  client?: any;
  userRoles?: any[];
  [key: string]: any;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  portal: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  apiUrl: string;
  isAdministrator: boolean;
  availablePortals: string[];
  switchPortal: (newPortal: string) => Promise<void>;
  hasCapability: (cap: string) => boolean;
  login: (identifier: string, password: string, captchaToken?: string) => Promise<void>;
  logout: () => Promise<void>;
  updateApiUrl: (url: string) => Promise<void>;
  updateUser: (userData: Partial<User>) => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [portal, setPortal] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [apiUrl, setApiUrl] = useState<string>(API_BASE);

  const determinePortal = useCallback((decoded: JwtPayload | null, userData?: any): string => {
    const groups = (decoded?.portalGroups || []).map((g) => g.toLowerCase());
    const roles = (decoded?.roles || []).map((r) => r.toLowerCase());

    const isAdmin =
      groups.includes('admin') ||
      groups.includes('administration') ||
      roles.includes('admin') ||
      roles.includes('super admin');
    const isStaff =
      groups.includes('staff') ||
      groups.includes('employee') ||
      roles.includes('employee');
    const isClient =
      groups.includes('client') || roles.includes('client');

    if (isAdmin) return 'admin';
    if (isStaff) return 'staff';
    if (isClient) return 'client';
    return 'staff';
  }, []);

  useEffect(() => {
    let isMounted = true;

    const bootstrapAuth = async () => {
      try {
        const [savedToken, savedUser, savedPortal, customUrl] = await Promise.all([
          storage.getToken(),
          storage.getUser(),
          storage.getPortal(),
          storage.getCustomApiUrl(),
        ]);

        if (!isMounted) return;

        if (customUrl) {
          if (Platform.OS !== 'web') {
            if (customUrl.includes('localhost') || customUrl.includes('127.0.0.1')) {
              setApiUrl(API_BASE);
            } else if (isLocalNetworkUrl(customUrl) && isLocalNetworkUrl(API_BASE)) {
              const customHost = extractHostname(customUrl);
              const activeHost = extractHostname(API_BASE);
              if (customHost !== activeHost) {
                setApiUrl(API_BASE);
              } else {
                setApiUrl(customUrl);
              }
            } else {
              setApiUrl(customUrl);
            }
          } else {
            setApiUrl(customUrl);
          }
        }

        if (savedToken) {
          const decoded = decodeJwt(savedToken);
          if (decoded?.exp && decoded.exp * 1000 < Date.now()) {
            await storage.clearAuth();
          } else {
            setToken(savedToken);
            setUser(savedUser);
            setPortal(savedPortal || determinePortal(decoded, savedUser));
          }
        }
      } catch (e) {
        console.warn('Failed to restore auth session', e);
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    bootstrapAuth();

    return () => {
      isMounted = false;
    };
  }, [determinePortal]);

  const login = async (
    identifier: string,
    password: string,
    captchaToken?: string
  ): Promise<void> => {
    const data = await loginApi(identifier, password, captchaToken);

    const authToken = data.token;
    const authUser = data.user;
    const decoded = decodeJwt(authToken);
    const activePortal = determinePortal(decoded, authUser);

    await Promise.all([
      storage.setToken(authToken),
      storage.setUser(authUser),
      storage.setPortal(activePortal),
    ]);

    setToken(authToken);
    setUser(authUser);
    setPortal(activePortal);
  };

  const logout = async () => {
    if (token) {
      await logoutApi(token);
    }
    await storage.clearAuth();
    setToken(null);
    setUser(null);
    setPortal(null);
  };

  const updateApiUrl = async (url: string) => {
    await storage.setCustomApiUrl(url);
    setApiUrl(url);
  };

  const hasCapability = useCallback(
    (cap: string): boolean => {
      if (!user) return false;
      const caps = user.capabilities || [];
      return caps.includes(cap);
    },
    [user]
  );

  const updateUser = useCallback(async (userData: Partial<User>) => {
    setUser((prev) => {
      const updated = { ...(prev || {}), ...userData } as User;
      storage.setUser(updated);
      return updated;
    });
  }, []);

  const refreshUser = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch(`${apiUrl}/profile/me`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      if (res.ok) {
        const data = await res.json();
        const profileData = data.data || data;
        if (profileData) {
          updateUser(profileData);
        }
      }
    } catch {
      // Keep existing user state
    }
  }, [token, apiUrl, updateUser]);

  const isAdministrator = useMemo(() => {
    if (!user && !token) return false;

    // Check portalGroups from user and token
    const decoded = token ? decodeJwt(token) : null;
    const rawGroups: string[] = [
      ...(decoded?.portalGroups || []),
      ...(user?.portalGroups || []),
    ];
    const groups = rawGroups.map((g) => String(g).toLowerCase());
    if (
      groups.some(
        (g) => g.includes('admin') || g.includes('administration')
      )
    ) {
      return true;
    }

    // Check roles
    const rawRoles: string[] = [
      ...(decoded?.roles || []),
      ...(user?.roles || []),
    ];
    const roles = rawRoles.map((r) => String(r).toLowerCase());
    if (
      roles.some(
        (r) =>
          r.includes('admin') ||
          r.includes('administrator') ||
          r.includes('super admin')
      )
    ) {
      return true;
    }

    // Check userRoles relation if present
    if (Array.isArray(user?.userRoles)) {
      const match = user.userRoles.some((ur: any) => {
        const roleName = String(ur.role?.name || ur.role || '').toLowerCase();
        const roleGroup = String(
          ur.role?.portalGroup || ur.portalGroup || ''
        ).toLowerCase();
        return (
          roleName.includes('admin') ||
          roleName.includes('administrator') ||
          roleName.includes('super admin') ||
          roleGroup.includes('admin') ||
          roleGroup.includes('administration')
        );
      });
      if (match) return true;
    }

    return false;
  }, [user, token]);

  const switchPortal = useCallback(
    async (newPortal: string) => {
      await storage.setPortal(newPortal);
      setPortal(newPortal);
    },
    []
  );

  const availablePortals = useMemo(() => {
    const list: string[] = ['staff'];
    if (isAdministrator) {
      list.unshift('admin');
    }
    const decoded = token ? decodeJwt(token) : null;
    const rawGroups = [
      ...(decoded?.portalGroups || []),
      ...(user?.portalGroups || []),
    ].map((g) => String(g).toLowerCase());
    const rawRoles = [
      ...(decoded?.roles || []),
      ...(user?.roles || []),
    ].map((r) => String(r).toLowerCase());
    if (
      rawGroups.some((g) => g.includes('client') || g.includes('consumer')) ||
      rawRoles.some((r) => r.includes('client') || r.includes('consumer'))
    ) {
      list.push('client');
    }
    return Array.from(new Set(list));
  }, [isAdministrator, user, token]);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        portal,
        isAuthenticated: !!token && !!user,
        isLoading,
        apiUrl,
        isAdministrator,
        availablePortals,
        switchPortal,
        hasCapability,
        login,
        logout,
        updateApiUrl,
        updateUser,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
