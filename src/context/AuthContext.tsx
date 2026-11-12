import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Platform, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { storage } from '../utils/storage';
import { decodeJwt, JwtPayload } from '../utils/jwt';
import { loginApi, logoutApi, fetchPermissionsApi, revokeSessionApi } from '../services/authService';
import { API_BASE, isLocalNetworkUrl, extractHostname } from '../config/api';
import { connectSocket, disconnectSocket } from '../utils/socketClient';
import { SecurityAlertModal, SecurityAlertData } from '../common/ui/SecurityAlertModal';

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
  logoutReason: string | null;
  clearLogoutReason: () => Promise<void>;
  revokeOtherSession: (sessionId?: string) => Promise<void>;
  updateApiUrl: (url: string) => Promise<void>;
  updateUser: (userData: Partial<User>) => Promise<void>;
  refreshUser: () => Promise<void>;
  refreshPermissions: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [portal, setPortal] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [apiUrl, setApiUrl] = useState<string>(API_BASE);
  const [securityAlertData, setSecurityAlertData] = useState<SecurityAlertData | null>(null);
  const [isSecurityAlertOpen, setIsSecurityAlertOpen] = useState(false);
  const [logoutReason, setLogoutReason] = useState<string | null>(null);
  const lastPermsFetchTime = useRef<number>(0);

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
        const [savedToken, savedUser, savedPortal, customUrl, savedLogoutReason] = await Promise.all([
          storage.getToken(),
          storage.getUser(),
          storage.getPortal(),
          storage.getCustomApiUrl(),
          storage.getLogoutReason(),
        ]);

        if (!isMounted) return;

        if (savedLogoutReason && !savedToken) {
          setLogoutReason(savedLogoutReason);
        }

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

            // Sync latest permissions from database in background
            fetchPermissionsApi(savedToken)
              .then((permData) => {
                const perms = permData?.data || permData?.portals || permData;
                if (perms && typeof perms === 'object' && isMounted) {
                  setUser((prev) => {
                    if (!prev) return prev;
                    const oldPerms = JSON.stringify(prev.portals || {});
                    const newPerms = JSON.stringify(perms);
                    if (oldPerms === newPerms) return prev;
                    const updated = { ...prev, portals: perms };
                    storage.setUser(updated);
                    return updated;
                  });
                }
              })
              .catch(() => {});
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
      storage.clearLogoutReason(),
    ]);

    setToken(authToken);
    setUser(authUser);
    setPortal(activePortal);
    setLogoutReason(null);
  };

  const logout = async () => {
    if (token) {
      await logoutApi(token);
    }
    await storage.clearAuth();
    await storage.clearLogoutReason();
    setToken(null);
    setUser(null);
    setPortal(null);
    setLogoutReason(null);
    disconnectSocket();
  };

  // Real-time socket events: forced logout from another device & security alert
  useEffect(() => {
    if (token && apiUrl) {
      const socket = connectSocket(token, apiUrl);

      const handleSecurityAlert = (data: any) => {
        console.log('🚨 Received security_alert from server:', data);
        setSecurityAlertData(data);
        setIsSecurityAlertOpen(true);
      };

      const handleForceLogout = async (payload: any) => {
        console.warn('⚠️ Received force_logout from server:', payload);
        const reason =
          payload?.reason || 'Your session was terminated from another device.';

        await storage.clearAuth();
        await storage.setLogoutReason(reason);

        setToken(null);
        setUser(null);
        setPortal(null);
        setLogoutReason(reason);

        disconnectSocket();

        Alert.alert('Session Terminated', reason, [{ text: 'OK' }]);

        try {
          router.replace('/');
        } catch {
          // Fallback if router not yet mounted
        }
      };

      socket.on('security_alert', handleSecurityAlert);
      socket.on('force_logout', handleForceLogout);

      return () => {
        socket.off('security_alert', handleSecurityAlert);
        socket.off('force_logout', handleForceLogout);
      };
    } else {
      disconnectSocket();
    }
  }, [token, apiUrl, router]);

  const revokeOtherSession = useCallback(
    async (sessionId?: string) => {
      if (!token) return;
      await revokeSessionApi(token, sessionId);
    },
    [token]
  );

  const clearLogoutReason = useCallback(async () => {
    await storage.clearLogoutReason();
    setLogoutReason(null);
  }, []);

  const updateApiUrl = async (url: string) => {
    await storage.setCustomApiUrl(url);
    setApiUrl(url);
  };

  const hasCapability = useCallback(
    (cap: string): boolean => {
      if (!user) return false;

      const target = cap.toLowerCase().trim();
      const capsSet = new Set<string>();

      // 1. Direct capabilities array if provided
      if (Array.isArray(user.capabilities) && user.capabilities.length > 0) {
        user.capabilities.forEach((c) => {
          if (typeof c === 'string') capsSet.add(c.toLowerCase().trim());
        });
      }

      // 2. Capabilities nested inside portals: { [portalGroup]: { [roleName]: string[] } }
      const portalsObj = (user as any).portals || (user as any).rawPortals;
      const currentPortalLower = (portal || 'staff').toLowerCase();

      if (portalsObj && typeof portalsObj === 'object') {
        const groupKeys = Object.keys(portalsObj);

        // Find keys that match current active portal
        const matchingKeys = groupKeys.filter((groupName) => {
          const groupLower = groupName.toLowerCase();
          if (
            currentPortalLower === 'admin' &&
            (groupLower.includes('admin') ||
              groupLower.includes('management') ||
              groupLower.includes('administration'))
          ) {
            return true;
          }
          if (
            currentPortalLower === 'staff' &&
            (groupLower.includes('staff') || groupLower.includes('employee'))
          ) {
            return true;
          }
          if (
            currentPortalLower === 'client' &&
            (groupLower.includes('client') ||
              groupLower.includes('customer') ||
              groupLower.includes('consumer'))
          ) {
            return true;
          }
          return false;
        });

        const targetGroups = matchingKeys.length > 0 ? matchingKeys : groupKeys;

        targetGroups.forEach((groupName) => {
          const rolesMap = portalsObj[groupName];
          if (rolesMap && typeof rolesMap === 'object') {
            Object.values(rolesMap).forEach((roleCaps: any) => {
              if (Array.isArray(roleCaps)) {
                roleCaps.forEach((c) => {
                  if (typeof c === 'string') capsSet.add(c.toLowerCase().trim());
                });
              }
            });
          }
        });
      }

      // Strict capability check: only true if capability is granted
      return capsSet.has(target);
    },
    [user, portal]
  );

  const updateUser = useCallback(async (userData: Partial<User>) => {
    setUser((prev) => {
      const updated = { ...(prev || {}), ...userData } as User;
      storage.setUser(updated);
      return updated;
    });
  }, []);

  const refreshPermissions = useCallback(async () => {
    if (!token) return;
    const now = Date.now();
    // Throttle: avoid requesting permissions more than once every 20 seconds
    if (now - lastPermsFetchTime.current < 20000) {
      return;
    }
    lastPermsFetchTime.current = now;

    try {
      const data = await fetchPermissionsApi(token);
      const perms = data?.data || data?.portals || data;
      if (perms && typeof perms === 'object') {
        setUser((prev) => {
          if (!prev) return prev;
          const oldPerms = JSON.stringify(prev.portals || {});
          const newPerms = JSON.stringify(perms);
          if (oldPerms === newPerms) return prev;
          const updated = { ...prev, portals: perms };
          storage.setUser(updated);
          return updated;
        });
      }
    } catch {
      // Keep existing state
    }
  }, [token]);

  const refreshUser = useCallback(async () => {
    if (!token) return;
    try {
      const [res, permRes] = await Promise.allSettled([
        fetch(`${apiUrl}/profile/me`, {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        }),
        fetchPermissionsApi(token),
      ]);

      let newPortals: any = null;
      if (permRes.status === 'fulfilled' && permRes.value) {
        newPortals = permRes.value.data || permRes.value.portals || permRes.value;
      }

      if (res.status === 'fulfilled' && res.value.ok) {
        const data = await res.value.json();
        const profileData = data.data || data;
        if (profileData) {
          const merged = newPortals ? { ...profileData, portals: newPortals } : profileData;
          updateUser(merged);
        }
      } else if (newPortals) {
        setUser((prev) => {
          if (!prev) return prev;
          const oldPerms = JSON.stringify(prev.portals || {});
          const newPerms = JSON.stringify(newPortals);
          if (oldPerms === newPerms) return prev;
          const updated = { ...prev, portals: newPortals };
          storage.setUser(updated);
          return updated;
        });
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
        logoutReason,
        clearLogoutReason,
        revokeOtherSession,
        updateApiUrl,
        updateUser,
        refreshUser,
        refreshPermissions,
      }}
    >
      {children}
      <SecurityAlertModal
        isOpen={isSecurityAlertOpen}
        alertData={securityAlertData}
        onDismiss={() => {
          setIsSecurityAlertOpen(false);
          setSecurityAlertData(null);
        }}
        onLogoutOtherDevice={revokeOtherSession}
      />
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
