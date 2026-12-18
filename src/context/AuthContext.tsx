import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Platform, Alert, AppState, AppStateStatus } from 'react-native';
import { useRouter } from 'expo-router';
import { storage, AppWorkspaceConfig } from '../utils/storage';
import { decodeJwt, JwtPayload } from '../utils/jwt';
import {
  loginApi,
  logoutApi,
  logoutAllApi,
  fetchPermissionsApi,
  revokeSessionApi,
  refreshAccessToken,
  refreshAccessTokenWithStatus,
  installAuthFetchInterceptor,
  addTokenListener,
} from '../services/authService';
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
  isWorkspaceConfigured: boolean;
  workspaceConfig: AppWorkspaceConfig | null;
  saveWorkspaceConfig: (config: AppWorkspaceConfig) => Promise<void>;
  resetWorkspace: () => Promise<void>;
  isAdministrator: boolean;
  availablePortals: string[];
  switchPortal: (newPortal: string) => Promise<void>;
  hasCapability: (cap: string) => boolean;
  login: (identifier: string, password: string, captchaToken?: string) => Promise<void>;
  logout: () => Promise<void>;
  logoutAll: () => Promise<void>;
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
  const [workspaceConfig, setWorkspaceConfig] = useState<AppWorkspaceConfig | null>(null);
  const [isWorkspaceConfigured, setIsWorkspaceConfigured] = useState<boolean>(true);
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
    installAuthFetchInterceptor();
    let isMounted = true;

    const bootstrapAuth = async () => {
      try {
        const [
          savedToken,
          savedUser,
          savedPortal,
          customUrl,
          savedLogoutReason,
          savedConfig,
          isConfigured,
        ] = await Promise.all([
          storage.getToken(),
          storage.getUser(),
          storage.getPortal(),
          storage.getCustomApiUrl(),
          storage.getLogoutReason(),
          storage.getWorkspaceConfig(),
          storage.isWorkspaceConfigured(),
        ]);

        if (!isMounted) return;

        if (savedLogoutReason && !savedToken) {
          setLogoutReason(savedLogoutReason);
        }

        // Prioritize dynamic environment from local storage
        if (savedConfig?.apiUrl) {
          setWorkspaceConfig(savedConfig);
          setApiUrl(savedConfig.apiUrl);
          setIsWorkspaceConfigured(true);
        } else if (customUrl) {
          setApiUrl(customUrl);
          setIsWorkspaceConfigured(true);
        } else {
          // On fresh Play Store installs where production HTTPS API_BASE is pre-configured,
          // proceed directly to the Login screen instead of blocking with Workspace QR Setup.
          const hasDefaultProdHttps =
            Boolean(API_BASE) &&
            API_BASE.startsWith('https://') &&
            !isLocalNetworkUrl(API_BASE);
          setIsWorkspaceConfigured(isConfigured || hasDefaultProdHttps);
        }

        let activeToken: string | null = savedToken;
        let activeUser = savedUser;

        if (savedToken) {
          const decoded = decodeJwt(savedToken);
          const isExpired = decoded?.exp && decoded.exp * 1000 < Date.now();

          if (isExpired) {
            // 🔄 Access token expired, attempt automatic silent refresh
            const refreshRes = await refreshAccessTokenWithStatus();
            if (refreshRes.token) {
              activeToken = refreshRes.token;
            } else if (refreshRes.shouldLogout) {
              activeToken = null;
              await storage.clearAuth();
            } else {
              // Transient offline/network error: keep user logged in and retry when back online
              activeToken = savedToken;
            }
          }
        } else {
          // If no access token in storage, check if a valid 30-day refresh token exists
          const refreshRes = await refreshAccessTokenWithStatus();
          if (refreshRes.token) {
            activeToken = refreshRes.token;
          }
        }

        if (activeToken) {
          const decoded = decodeJwt(activeToken);
          setToken(activeToken);
          setUser(activeUser);
          setPortal(savedPortal || determinePortal(decoded, activeUser));

          // Sync latest permissions from database in background
          fetchPermissionsApi(activeToken)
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

  // Subscribe to token rotation updates from background refreshes
  useEffect(() => {
    const unsub = addTokenListener((newToken) => {
      setToken(newToken);
    });
    return unsub;
  }, []);

  // Proactive background-to-foreground refresh check
  useEffect(() => {
    const subscription = AppState.addEventListener('change', async (nextState: AppStateStatus) => {
      if (nextState === 'active') {
        const curToken = await storage.getToken();
        if (curToken) {
          const decoded = decodeJwt(curToken);
          // If token expires in less than 2 minutes (or already expired), refresh it now
          if (decoded?.exp && decoded.exp * 1000 - Date.now() < 2 * 60 * 1000) {
            const refreshRes = await refreshAccessTokenWithStatus();
            if (!refreshRes.token && refreshRes.shouldLogout) {
              await storage.clearAuth();
              setToken(null);
              setUser(null);
              setPortal(null);
              disconnectSocket();
              try {
                router.replace('/');
              } catch {}
            }
          }
        }
      }
    });

    return () => {
      subscription.remove();
    };
  }, []);

  // Proactive refresh timer: refresh 2 minutes before the 15-minute token expires
  useEffect(() => {
    if (!token) return;
    const decoded = decodeJwt(token);
    if (!decoded?.exp) return;

    const msUntilRefresh = decoded.exp * 1000 - Date.now() - 2 * 60 * 1000;
    const timer = setTimeout(() => {
      refreshAccessToken();
    }, Math.max(msUntilRefresh, 5000));

    return () => clearTimeout(timer);
  }, [token]);

  const login = async (
    identifier: string,
    password: string,
    captchaToken?: string
  ): Promise<void> => {
    const data = await loginApi(identifier, password, captchaToken, apiUrl);

    const authToken = data.token;
    const authUser = data.user;
    const refreshToken = data.refreshToken;
    const decoded = decodeJwt(authToken);
    const activePortal = determinePortal(decoded, authUser);

    await Promise.all([
      storage.setToken(authToken),
      // Store refresh token strictly in Expo SecureStore (Requirement 5)
      refreshToken ? storage.setRefreshToken(refreshToken) : Promise.resolve(),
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

  const logoutAll = async () => {
    if (token) {
      await logoutAllApi(token);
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

  const saveWorkspaceConfig = useCallback(async (config: AppWorkspaceConfig) => {
    await storage.setWorkspaceConfig(config);
    setWorkspaceConfig(config);
    setIsWorkspaceConfigured(true);
    setApiUrl(config.apiUrl);
  }, []);

  const resetWorkspace = useCallback(async () => {
    await storage.clearWorkspaceConfig();
    await storage.clearAuth();
    setWorkspaceConfig(null);
    setIsWorkspaceConfigured(false);
    setToken(null);
    setUser(null);
    setPortal(null);
    disconnectSocket();
  }, []);

  const updateApiUrl = async (url: string) => {
    let cleanUrl = url.trim().replace(/\/+$/, '');
    if (!/^https?:\/\//i.test(cleanUrl)) {
      cleanUrl = isLocalNetworkUrl(cleanUrl) ? `http://${cleanUrl}` : `https://${cleanUrl}`;
    }
    cleanUrl = cleanUrl.replace(/\/api\/auth\/(login|refresh|logout)$/i, '');
    cleanUrl = cleanUrl.replace(/\/auth\/(login|refresh|logout)$/i, '').replace(/\/+$/, '');
    const fullUrl = cleanUrl.toLowerCase().endsWith('/api') ? cleanUrl : `${cleanUrl}/api`;
    const newConfig: AppWorkspaceConfig = {
      apiUrl: fullUrl,
      apiBaseUrl: fullUrl.replace(/\/api$/i, ''),
      configuredAt: new Date().toISOString(),
      source: 'manual',
    };
    await storage.setWorkspaceConfig(newConfig);
    setWorkspaceConfig(newConfig);
    setIsWorkspaceConfigured(true);
    setApiUrl(fullUrl);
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
        isWorkspaceConfigured,
        workspaceConfig,
        saveWorkspaceConfig,
        resetWorkspace,
        isAdministrator,
        availablePortals,
        switchPortal,
        hasCapability,
        login,
        logout,
        logoutAll,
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
