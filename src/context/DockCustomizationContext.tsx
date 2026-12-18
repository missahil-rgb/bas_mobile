// Breadcrumb: bas_mobile/src/context/DockCustomizationContext.tsx

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Animated, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Feather } from '@expo/vector-icons';
import { useAuth } from './AuthContext';
import { useTabBarScroll } from './TabBarScrollContext';
import { hapticFeedback } from '../utils/haptics';

export type DockPortal = 'admin' | 'staff' | 'client';

export interface DockTabConfig {
  id: string;
  routeName: string;
  label: string;
  icon: keyof typeof Feather.glyphMap;
  to: string;
  params?: Record<string, string>;
}

export interface DockRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface DockZonesMetrics {
  scrollAreaRect: DockRect;
  settingsRect: DockRect | null;
  scrollOffset: number;
  slotWidth: number;
}

export type DockDropOutcome =
  | { status: 'placed'; insertIndex: number; item: DockTabConfig }
  | { status: 'locked'; item: DockTabConfig }
  | { status: 'cancelled' };

export type DropPreviewState =
  | { kind: 'insert'; index: number }
  | { kind: 'locked' }
  | null;

export const ADMIN_DEFAULT_DOCK_SLOTS: DockTabConfig[] = [
  { id: 'dashboard', routeName: 'index', label: 'Home', icon: 'grid', to: '/admin' },
  { id: 'employees', routeName: 'employees', label: 'Staff', icon: 'users', to: '/admin/employees' },
  { id: 'crm', routeName: 'crm', label: 'CRM', icon: 'trending-up', to: '/admin/crm' },
  { id: 'chat', routeName: 'chat', label: 'Chat', icon: 'message-square', to: '/admin/chat' },
];

export const STAFF_DEFAULT_DOCK_SLOTS: DockTabConfig[] = [
  { id: 'overview', routeName: 'index', label: 'Home', icon: 'home', to: '/staff' },
  { id: 'tasks', routeName: 'tasks', label: 'Tasks', icon: 'check-square', to: '/staff/tasks' },
  { id: 'calendar', routeName: 'calendar', label: 'Calendar', icon: 'calendar', to: '/staff/calendar' },
  { id: 'chat', routeName: 'chat', label: 'Chat', icon: 'message-square', to: '/staff/chat' },
];

export const CLIENT_DEFAULT_DOCK_SLOTS: DockTabConfig[] = [
  { id: 'home', routeName: 'index', label: 'Home', icon: 'home', to: '/client' },
  { id: 'chat', routeName: 'chat', label: 'Chat', icon: 'message-square', to: '/client/chat' },
  { id: 'delegations', routeName: 'delegations', label: 'Delegations', icon: 'check-square', to: '/client/delegations' },
  { id: 'challans', routeName: 'challans', label: 'Challans', icon: 'file-text', to: '/client/challans' },
];

export const MAX_NEW_USER_HOLD_HINTS = 3;

const slotsStorageKey = (p: DockPortal, uid?: string | null) =>
  `@bas_liquid_dock_slots_v2_${p}_${uid || 'default'}`;

const hintStorageKey = (p: DockPortal, uid?: string | null) =>
  `@bas_liquid_dock_hint_count_v1_${p}_${uid || 'default'}`;

export function shortenDockLabel(raw: string): string {
  const clean = (raw || '').trim();
  if (!clean) return 'Page';
  const map: Record<string, string> = {
    'Dashboard': 'Home',
    'Overview': 'Home',
    'Employee Directory': 'Staff',
    'Messages & Chat': 'Chat',
    'Messages': 'Chat',
    'WhatsApp Inbox': 'WhatsApp',
    'Leave Management': 'Leaves',
    'Leave Requests': 'Leave',
    'Work Memos': 'Memos',
    'Memos': 'Memos',
    'Tasks / Checklist': 'Checklist',
    'FMS Tasks': 'FMS',
    'Client Delegation': 'Client T.',
    'Follow-ups': 'Follow-up',
    'My Penalties': 'Penalties',
    'My Payroll': 'Payroll',
    'My Assets': 'Assets',
    'My Calendar': 'Calendar',
    'Client Portfolio': 'Clients',
    'GST Management': 'GST',
    'Visitor Log': 'Visitors',
    'Video Meetings': 'Video',
    'Office Docs': 'Docs',
    'Parcel / Dispatch': 'Parcels',
    'Tax Challans': 'Challans',
    'Client Payments': 'Payments',
    'Client Complaints': 'Complaints',
    'Help Slip': 'Help',
    'Help Desk': 'Help',
    'Users Management': 'Users',
    'Payroll Processing': 'Payroll',
    'Expense Reimbursements': 'Claims',
    'Reimbursement': 'Claims',
    'Grievance Portal': 'Grievance',
    'Attendance Controls': 'Biometric',
    'Holiday Calendar': 'Holidays',
    'Tally Integration': 'Tally',
    'Workflows (FMS)': 'FMS',
    'Pending Approvals': 'Approvals',
    'Asset Register': 'Assets',
    'CRM Pipeline': 'CRM',
    'Notifications': 'Alerts',
    'Departments': 'Depts',
    'Opportunities': 'Deals',
  };
  if (map[clean]) return map[clean];
  return clean.length > 10 ? clean.slice(0, 9).trim() : clean;
}

export function buildDockTabFromSettingsItem(
  item: {
    id: string;
    label?: string;
    title?: string;
    icon: string;
    to: string;
    params?: Record<string, string>;
  },
  portal: DockPortal
): DockTabConfig {
  const cleanPath = (item.to || '').split('?')[0].replace(/\/+$/, '');
  const prefix = portal === 'admin' ? '/admin' : portal === 'client' ? '/client' : '/staff';
  let routeName = cleanPath === prefix ? 'index' : cleanPath.replace(`${prefix}/`, '');
  if (!routeName || routeName === prefix) routeName = 'index';

  return {
    id: item.id,
    routeName,
    label: shortenDockLabel(item.label || item.title || routeName),
    icon: (item.icon || 'circle') as keyof typeof Feather.glyphMap,
    to: cleanPath,
    params: item.params,
  };
}

export function isSameDockItem(a: DockTabConfig, b: DockTabConfig): boolean {
  if (a.routeName !== b.routeName) return false;
  return JSON.stringify(a.params || {}) === JSON.stringify(b.params || {});
}

interface DockCustomizationContextValue {
  adminSlots: DockTabConfig[];
  staffSlots: DockTabConfig[];
  clientSlots: DockTabConfig[];
  getSlotsForPortal: (p: DockPortal) => DockTabConfig[];
  addOrMoveDockTab: (p: DockPortal, item: DockTabConfig, insertIndex?: number) => Promise<number | null>;
  removeDockTab: (p: DockPortal, item: DockTabConfig) => Promise<boolean>;
  resetDockToDefaults: (p: DockPortal) => Promise<void>;
  lastPlacedEvent: { portal: DockPortal; index: number; ts: number } | null;

  // Live Drag State
  isDragging: boolean;
  dragItem: DockTabConfig | null;
  dragPortal: DockPortal | null;
  dropPreview: DropPreviewState;
  dragPosition: Animated.ValueXY;
  registerDockMetrics: (metrics: DockZonesMetrics) => void;
  updateDockScrollOffset: (offset: number) => void;
  startDrag: (portal: DockPortal, item: DockTabConfig, pageX: number, pageY: number) => void;
  moveDrag: (pageX: number, pageY: number) => void;
  endDrag: () => Promise<DockDropOutcome>;
  cancelDrag: () => void;

  // Onboarding 3x Hold & Drop Hint
  hintCounts: Record<DockPortal, number>;
  hintsLoaded: boolean;
  consumeHintImpression: (p: DockPortal) => Promise<number>;
}

const DockCustomizationContext = createContext<DockCustomizationContextValue>({
  adminSlots: ADMIN_DEFAULT_DOCK_SLOTS,
  staffSlots: STAFF_DEFAULT_DOCK_SLOTS,
  clientSlots: CLIENT_DEFAULT_DOCK_SLOTS,
  getSlotsForPortal: () => ADMIN_DEFAULT_DOCK_SLOTS,
  addOrMoveDockTab: async () => null,
  removeDockTab: async () => false,
  resetDockToDefaults: async () => {},
  lastPlacedEvent: null,
  isDragging: false,
  dragItem: null,
  dragPortal: null,
  dropPreview: null,
  dragPosition: new Animated.ValueXY(),
  registerDockMetrics: () => {},
  updateDockScrollOffset: () => {},
  startDrag: () => {},
  moveDrag: () => {},
  endDrag: async () => ({ status: 'cancelled' }),
  cancelDrag: () => {},
  hintCounts: {
    admin: MAX_NEW_USER_HOLD_HINTS,
    staff: MAX_NEW_USER_HOLD_HINTS,
    client: MAX_NEW_USER_HOLD_HINTS,
  },
  hintsLoaded: false,
  consumeHintImpression: async () => MAX_NEW_USER_HOLD_HINTS,
});

export const DockCustomizationProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { user } = useAuth();
  const { resetTabBar } = useTabBarScroll();
  const userId = user?.id || user?.username || null;

  const [adminSlots, setAdminSlots] = useState<DockTabConfig[]>(ADMIN_DEFAULT_DOCK_SLOTS);
  const [staffSlots, setStaffSlots] = useState<DockTabConfig[]>(STAFF_DEFAULT_DOCK_SLOTS);
  const [clientSlots, setClientSlots] = useState<DockTabConfig[]>(CLIENT_DEFAULT_DOCK_SLOTS);
  const [lastPlacedEvent, setLastPlacedEvent] = useState<{
    portal: DockPortal;
    index: number;
    ts: number;
  } | null>(null);

  const [hintCounts, setHintCounts] = useState<Record<DockPortal, number>>({
    admin: MAX_NEW_USER_HOLD_HINTS,
    staff: MAX_NEW_USER_HOLD_HINTS,
    client: MAX_NEW_USER_HOLD_HINTS,
  });
  const [hintsLoaded, setHintsLoaded] = useState(false);

  // Drag & Drop State
  const [isDragging, setIsDragging] = useState(false);
  const [dragItem, setDragItem] = useState<DockTabConfig | null>(null);
  const [dragPortal, setDragPortal] = useState<DockPortal | null>(null);
  const [dropPreview, setDropPreview] = useState<DropPreviewState>(null);
  const dragPosition = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;

  const metricsRef = useRef<DockZonesMetrics | null>(null);
  const adminSlotsRef = useRef(adminSlots);
  const staffSlotsRef = useRef(staffSlots);
  const clientSlotsRef = useRef(clientSlots);
  const dragItemRef = useRef<DockTabConfig | null>(null);
  const dragPortalRef = useRef<DockPortal | null>(null);
  const dropPreviewRef = useRef<DropPreviewState>(null);

  useEffect(() => {
    adminSlotsRef.current = adminSlots;
  }, [adminSlots]);

  useEffect(() => {
    staffSlotsRef.current = staffSlots;
  }, [staffSlots]);

  useEffect(() => {
    clientSlotsRef.current = clientSlots;
  }, [clientSlots]);

  // Load persisted custom dock tabs & onboarding hint counts for current user
  useEffect(() => {
    let cancelled = false;
    setHintsLoaded(false);

    (async () => {
      try {
        const [aRaw, sRaw, cRaw, ahRaw, shRaw, chRaw] = await Promise.all([
          AsyncStorage.getItem(slotsStorageKey('admin', userId)),
          AsyncStorage.getItem(slotsStorageKey('staff', userId)),
          AsyncStorage.getItem(slotsStorageKey('client', userId)),
          AsyncStorage.getItem(hintStorageKey('admin', userId)),
          AsyncStorage.getItem(hintStorageKey('staff', userId)),
          AsyncStorage.getItem(hintStorageKey('client', userId)),
        ]);

        if (cancelled) return;

        if (aRaw) {
          const parsed = JSON.parse(aRaw);
          if (Array.isArray(parsed) && parsed.length >= 1) {
            setAdminSlots(parsed.filter((x: any) => x?.routeName !== 'settings'));
          } else {
            setAdminSlots(ADMIN_DEFAULT_DOCK_SLOTS);
          }
        } else {
          setAdminSlots(ADMIN_DEFAULT_DOCK_SLOTS);
        }

        if (sRaw) {
          const parsed = JSON.parse(sRaw);
          if (Array.isArray(parsed) && parsed.length >= 1) {
            setStaffSlots(parsed.filter((x: any) => x?.routeName !== 'settings'));
          } else {
            setStaffSlots(STAFF_DEFAULT_DOCK_SLOTS);
          }
        } else {
          setStaffSlots(STAFF_DEFAULT_DOCK_SLOTS);
        }

        if (cRaw) {
          const parsed = JSON.parse(cRaw);
          if (Array.isArray(parsed) && parsed.length >= 1) {
            setClientSlots(parsed.filter((x: any) => x?.routeName !== 'settings'));
          } else {
            setClientSlots(CLIENT_DEFAULT_DOCK_SLOTS);
          }
        } else {
          setClientSlots(CLIENT_DEFAULT_DOCK_SLOTS);
        }

        const aHint = ahRaw !== null ? Math.max(0, parseInt(ahRaw, 10) || 0) : 0;
        const sHint = shRaw !== null ? Math.max(0, parseInt(shRaw, 10) || 0) : 0;
        const cHint = chRaw !== null ? Math.max(0, parseInt(chRaw, 10) || 0) : 0;
        setHintCounts({ admin: aHint, staff: sHint, client: cHint });
      } catch {
        if (!cancelled) {
          setAdminSlots(ADMIN_DEFAULT_DOCK_SLOTS);
          setStaffSlots(STAFF_DEFAULT_DOCK_SLOTS);
          setClientSlots(CLIENT_DEFAULT_DOCK_SLOTS);
          setHintCounts({ admin: 0, staff: 0, client: 0 });
        }
      } finally {
        if (!cancelled) setHintsLoaded(true);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [userId]);

  const getSlotsForPortal = useCallback(
    (p: DockPortal) =>
      p === 'admin' ? adminSlots : p === 'client' ? clientSlots : staffSlots,
    [adminSlots, staffSlots, clientSlots]
  );

  /**
   * Insert a new page anywhere in the scrollable Liquid Glass dock (or move it if already present).
   * Keeps Settings permanently locked and untouched.
   */
  const addOrMoveDockTab = useCallback(
    async (
      p: DockPortal,
      item: DockTabConfig,
      insertIndex?: number
    ): Promise<number | null> => {
      if (item.routeName === 'settings') {
        hapticFeedback.error();
        return null;
      }

      const currentList =
        p === 'admin'
          ? adminSlotsRef.current
          : p === 'client'
            ? clientSlotsRef.current
            : staffSlotsRef.current;
      const existingIdx = currentList.findIndex((s) => isSameDockItem(s, item));
      const withoutItem = currentList.filter((s) => !isSameDockItem(s, item));

      let targetIdx =
        typeof insertIndex === 'number'
          ? Math.max(0, Math.min(insertIndex, currentList.length))
          : withoutItem.length;

      if (existingIdx !== -1 && targetIdx > existingIdx) {
        targetIdx = Math.max(0, targetIdx - 1);
      }
      targetIdx = Math.max(0, Math.min(targetIdx, withoutItem.length));

      const nextList = [...withoutItem];
      nextList.splice(targetIdx, 0, item);

      if (p === 'admin') {
        setAdminSlots(nextList);
      } else if (p === 'client') {
        setClientSlots(nextList);
      } else {
        setStaffSlots(nextList);
      }
      await AsyncStorage.setItem(slotsStorageKey(p, userId), JSON.stringify(nextList)).catch(
        () => {}
      );
      setLastPlacedEvent({ portal: p, index: targetIdx, ts: Date.now() });
      hapticFeedback.success();
      return targetIdx;
    },
    [userId]
  );

  const removeDockTab = useCallback(
    async (p: DockPortal, item: DockTabConfig): Promise<boolean> => {
      if (item.routeName === 'settings') {
        hapticFeedback.error();
        return false;
      }
      const currentList =
        p === 'admin'
          ? adminSlotsRef.current
          : p === 'client'
            ? clientSlotsRef.current
            : staffSlotsRef.current;
      if (currentList.length <= 1) {
        // Always retain at least 1 quick tab beside Settings
        hapticFeedback.error();
        return false;
      }
      const nextList = currentList.filter((s) => !isSameDockItem(s, item));
      if (p === 'admin') {
        setAdminSlots(nextList);
      } else if (p === 'client') {
        setClientSlots(nextList);
      } else {
        setStaffSlots(nextList);
      }
      await AsyncStorage.setItem(slotsStorageKey(p, userId), JSON.stringify(nextList)).catch(
        () => {}
      );
      hapticFeedback.selection();
      return true;
    },
    [userId]
  );

  const resetDockToDefaults = useCallback(
    async (p: DockPortal) => {
      const defaults =
        p === 'admin'
          ? ADMIN_DEFAULT_DOCK_SLOTS
          : p === 'client'
            ? CLIENT_DEFAULT_DOCK_SLOTS
            : STAFF_DEFAULT_DOCK_SLOTS;
      if (p === 'admin') {
        setAdminSlots(defaults);
      } else if (p === 'client') {
        setClientSlots(defaults);
      } else {
        setStaffSlots(defaults);
      }
      await AsyncStorage.setItem(slotsStorageKey(p, userId), JSON.stringify(defaults)).catch(
        () => {}
      );
      hapticFeedback.success();
    },
    [userId]
  );

  const consumeHintImpression = useCallback(
    async (p: DockPortal): Promise<number> => {
      let nextVal = MAX_NEW_USER_HOLD_HINTS;
      setHintCounts((prev) => {
        const current = prev[p] ?? 0;
        if (current >= MAX_NEW_USER_HOLD_HINTS) {
          nextVal = current;
          return prev;
        }
        nextVal = current + 1;
        AsyncStorage.setItem(hintStorageKey(p, userId), String(nextVal)).catch(() => {});
        return { ...prev, [p]: nextVal };
      });
      return nextVal;
    },
    [userId]
  );

  const registerDockMetrics = useCallback((metrics: DockZonesMetrics) => {
    if (metrics.scrollAreaRect.width > 0 && metrics.scrollAreaRect.height > 0) {
      metricsRef.current = metrics;
    }
  }, []);

  const updateDockScrollOffset = useCallback((offset: number) => {
    if (metricsRef.current) {
      metricsRef.current = { ...metricsRef.current, scrollOffset: offset };
    }
  }, []);

  const computeDropPreview = useCallback(
    (p: DockPortal | null, pageX: number, pageY: number): DropPreviewState => {
      const metrics = metricsRef.current;
      if (!metrics || !p) return null;

      const { scrollAreaRect, settingsRect, scrollOffset, slotWidth } = metrics;
      const inY =
        pageY >= scrollAreaRect.y - 42 &&
        pageY <= scrollAreaRect.y + scrollAreaRect.height + 34;
      if (!inY) return null;

      // Locked Settings Zone
      if (
        settingsRect &&
        pageX >= settingsRect.x - 4 &&
        pageX <= settingsRect.x + settingsRect.width + 18
      ) {
        return { kind: 'locked' };
      }

      // Scrollable Custom Tabs Zone
      if (
        pageX >= scrollAreaRect.x - 16 &&
        pageX <= scrollAreaRect.x + scrollAreaRect.width + 8
      ) {
        const listLen = (
          p === 'admin'
            ? adminSlotsRef.current
            : p === 'client'
              ? clientSlotsRef.current
              : staffSlotsRef.current
        ).length;
        const safeSlotW = Math.max(48, slotWidth);
        const contentX = Math.max(0, pageX - scrollAreaRect.x) + Math.max(0, scrollOffset);
        const insertIdx = Math.max(0, Math.min(listLen, Math.round(contentX / safeSlotW)));
        return { kind: 'insert', index: insertIdx };
      }

      return null;
    },
    []
  );

  const startDrag = useCallback(
    (p: DockPortal, item: DockTabConfig, pageX: number, pageY: number) => {
      if (item.routeName === 'settings') return;
      hapticFeedback.medium();
      resetTabBar();
      dragItemRef.current = item;
      dragPortalRef.current = p;
      dragPosition.setValue({ x: pageX, y: pageY });
      const initialPreview = computeDropPreview(p, pageX, pageY);
      dropPreviewRef.current = initialPreview;

      setDragItem(item);
      setDragPortal(p);
      setDropPreview(initialPreview);
      setIsDragging(true);
    },
    [resetTabBar, dragPosition, computeDropPreview]
  );

  const moveDrag = useCallback(
    (pageX: number, pageY: number) => {
      if (!dragItemRef.current) return;
      dragPosition.setValue({ x: pageX, y: pageY });

      const nextPreview = computeDropPreview(dragPortalRef.current, pageX, pageY);
      const prev = dropPreviewRef.current;
      const changed =
        prev?.kind !== nextPreview?.kind ||
        (prev?.kind === 'insert' &&
          nextPreview?.kind === 'insert' &&
          prev.index !== nextPreview.index);

      if (changed) {
        dropPreviewRef.current = nextPreview;
        setDropPreview(nextPreview);
        if (nextPreview !== null) {
          hapticFeedback.selection();
        }
      }
    },
    [dragPosition, computeDropPreview]
  );

  const clearDrag = useCallback(() => {
    dragItemRef.current = null;
    dragPortalRef.current = null;
    dropPreviewRef.current = null;
    setIsDragging(false);
    setDragItem(null);
    setDragPortal(null);
    setDropPreview(null);
  }, []);

  const endDrag = useCallback(async (): Promise<DockDropOutcome> => {
    const item = dragItemRef.current;
    const portal = dragPortalRef.current;
    const preview = dropPreviewRef.current;
    clearDrag();

    if (!item || !portal || !preview) return { status: 'cancelled' };

    if (preview.kind === 'locked') {
      hapticFeedback.error();
      return { status: 'locked', item };
    }

    const placedAt = await addOrMoveDockTab(portal, item, preview.index);
    if (placedAt === null) {
      return { status: 'locked', item };
    }
    return { status: 'placed', insertIndex: placedAt, item };
  }, [clearDrag, addOrMoveDockTab]);

  const cancelDrag = useCallback(() => {
    clearDrag();
  }, [clearDrag]);

  const value = useMemo<DockCustomizationContextValue>(
    () => ({
      adminSlots,
      staffSlots,
      clientSlots,
      getSlotsForPortal,
      addOrMoveDockTab,
      removeDockTab,
      resetDockToDefaults,
      lastPlacedEvent,
      isDragging,
      dragItem,
      dragPortal,
      dropPreview,
      dragPosition,
      registerDockMetrics,
      updateDockScrollOffset,
      startDrag,
      moveDrag,
      endDrag,
      cancelDrag,
      hintCounts,
      hintsLoaded,
      consumeHintImpression,
    }),
    [
      adminSlots,
      staffSlots,
      clientSlots,
      getSlotsForPortal,
      addOrMoveDockTab,
      removeDockTab,
      resetDockToDefaults,
      lastPlacedEvent,
      isDragging,
      dragItem,
      dragPortal,
      dropPreview,
      dragPosition,
      registerDockMetrics,
      updateDockScrollOffset,
      startDrag,
      moveDrag,
      endDrag,
      cancelDrag,
      hintCounts,
      hintsLoaded,
      consumeHintImpression,
    ]
  );

  return (
    <DockCustomizationContext.Provider value={value}>
      {children}
    </DockCustomizationContext.Provider>
  );
};

export const useDockCustomization = () => useContext(DockCustomizationContext);
