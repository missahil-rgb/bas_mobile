import React, { useEffect, useState, useMemo, useCallback } from 'react';
import {
  ScrollView,
  StyleSheet,
  Platform,
  RefreshControl,
  View,
  ActivityIndicator,
  Alert,
  AppState,
  AppStateStatus,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { useTabBarScroll } from '../../context/TabBarScrollContext';
import { useTheme } from '../../hooks/useTheme';
import { Brand } from '../../constants/theme';
import { getCurrentLocation } from '../../utils/locationHelper';
import {
  EnhancedFmsTask,
  normalizeEvent,
} from '../../staff/utils/staffHelpers';
import {
  Header,
  HomeGradientBackground,
  StaffTaskCarousel,
  StaffShiftWidget,
  StaffMetricsGrid,
  StaffAttentionBanner,
  StaffQuickHub,
} from '../../components/staff/home';
import { isUserLeave } from '../../components/staff/leave';
import { taskTabService } from '../../components/staff/tasks';
import { SkeletonLoader } from '../../components/common';
import { hapticFeedback } from '../../utils/haptics';
import { connectSocket } from '../../utils/socketClient';
import { attendanceService } from '../../components/staff/attendance/attendanceService';

export default function StaffHomeScreen() {
  const { token, user, apiUrl, hasCapability } = useAuth();
  const { theme, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { onScroll: onTabBarScroll } = useTabBarScroll();

  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [ipAddress, setIpAddress] = useState('Detecting...');

  const [selectedMarkMode, setSelectedMarkMode] = useState<string>('NOT_SELECTED');
  const [showCheckoutConfirm, setShowCheckoutConfirm] = useState(false);
  const [attendanceConfig, setAttendanceConfig] = useState<any>(null);

  const [fmsTasks, setFmsTasks] = useState<EnhancedFmsTask[]>([]);
  const [delegationTasks, setDelegationTasks] = useState<any[]>([]);
  const [checklistTasks, setChecklistTasks] = useState<any[]>([]);
  const [helpTasks, setHelpTasks] = useState<any[]>([]);
  const [grievanceTasks, setGrievanceTasks] = useState<any[]>([]);

  const [attendanceError, setAttendanceError] = useState<string | null>(null);
  const [employeeScore, setEmployeeScore] = useState<number | null>(null);
  const [scoreLoading, setScoreLoading] = useState<boolean>(true);
  const [scoreDateRange, setScoreDateRange] = useState<{
    fromStr: string;
    toStr: string;
    display: string;
  }>({
    fromStr: '',
    toStr: '',
    display: '',
  });

  const [todaysTasks, setTodaysTasks] = useState<{
    total: number;
    completed: number;
    delayed: number;
    pending: number;
  }>({
    total: 0,
    completed: 0,
    delayed: 0,
    pending: 0,
  });
  const [todayDueTasksList, setTodayDueTasksList] = useState<any[]>([]);

  const currentDateDisplay = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  const formatRangeDisplay = useCallback((fromStr: string, toStr: string) => {
    if (!fromStr || !toStr) return '';
    const d1 = new Date(fromStr);
    const d2 = new Date(toStr);
    if (isNaN(d1.getTime()) || isNaN(d2.getTime())) {
      return `${fromStr} - ${toStr}`;
    }
    const m1 = d1.toLocaleDateString('en-US', { month: 'short' });
    const day1 = d1.getDate();
    const m2 = d2.toLocaleDateString('en-US', { month: 'short' });
    const day2 = d2.getDate();
    const y = d2.getFullYear();
    if (m1 === m2) {
      return `${day1} – ${day2} ${m2} ${y}`;
    }
    return `${day1} ${m1} – ${day2} ${m2} ${y}`;
  }, []);

  const getCurrentWeekRange = useCallback(() => {
    const now = new Date();
    const day = now.getDay();
    const diffToMonday = day === 0 ? -6 : 1 - day;
    const monday = new Date(now);
    monday.setDate(now.getDate() + diffToMonday);

    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);

    const pad = (n: number) => String(n).padStart(2, '0');
    const format = (d: Date) =>
      `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

    return {
      fromStr: format(monday),
      toStr: format(sunday),
    };
  }, []);

  const [data, setData] = useState({
    attendanceHistory: [] as any[],
    todaysAttendance: null as any,
    leaveBalances: [] as any[],
    leaveBreakdown: [] as any[],
    totalLeaveQuota: 0,
    totalLeaveUsed: 0,
    claimAmount: 0,
    penalties: 0,
    activePenaltiesList: [] as any[],
    upcomingEvents: [] as any[],
    allowedIps: [] as any[],
    officeLocations: [] as any[],
    holidays: [] as any[],
    approvedLeaves: [] as any[],
  });

  const getHeaders = useCallback(
    () => ({
      Authorization: `Bearer ${token || ''}`,
      'Content-Type': 'application/json',
    }),
    [token]
  );

  const safeFetch = useCallback(
    async (url: string) => {
      try {
        const res = await fetch(url, { headers: getHeaders() });
        if (res.ok) {
          const json = await res.json();
          return json;
        }
        return { data: [] };
      } catch {
        return { data: [] };
      }
    },
    [getHeaders]
  );

  // Fetch Attendance Policy / Config for the employee
  const fetchAttendanceConfig = useCallback(async () => {
    if (!token) return;
    try {
      const authUser: any = user;
      const employeeId = authUser?.employee?.id || authUser?.employeeId;
      if (!employeeId) {
        setAttendanceConfig(null);
        return;
      }
      const res = await safeFetch(`${apiUrl}/attendance/config/employees/${employeeId}`);
      const raw = res?.data || res;
      if (raw) {
        const allowed: string[] = [];
        if (raw.allowIpBased) allowed.push('IP_BASED');
        if (raw.allowGeoFence) allowed.push('GEO_FENCE');
        if (raw.allowFieldLocation) allowed.push('FIELD_LOCATION');

        const configObj = {
          ...raw,
          allowedModes: allowed.length > 0 ? allowed : ['IP_BASED', 'GEO_FENCE'],
        };
        setAttendanceConfig(configObj);
      }
    } catch {
      setAttendanceConfig(null);
    }
  }, [token, user, apiUrl, safeFetch]);

  // Synchronize attendance mark mode selection with loaded config
  useEffect(() => {
    if (attendanceConfig) {
      if (
        attendanceConfig.defaultMode &&
        attendanceConfig.allowedModes?.includes(attendanceConfig.defaultMode)
      ) {
        setSelectedMarkMode(attendanceConfig.defaultMode);
      } else if (attendanceConfig.allowedModes && attendanceConfig.allowedModes.length > 0) {
        setSelectedMarkMode(attendanceConfig.allowedModes[0]);
      } else {
        setSelectedMarkMode('NOT_SELECTED');
      }
    } else {
      setSelectedMarkMode('IP_BASED');
    }
  }, [attendanceConfig]);

  // Main comprehensive data fetcher (mirroring EmployeeDashboard.tsx)
  const fetchData = useCallback(async () => {
    if (!token) return;

    try {
      const startDate = new Date();
      const endDate = new Date();
      endDate.setMonth(endDate.getMonth() + 3);

      const userId = user?.id || (user as any)?.userId || '';
      const empId =
        (user as any)?.employee?.id ||
        (user as any)?.employeeId ||
        userId;
      const attUrl = empId
        ? `${apiUrl}/attendance?employeeId=${encodeURIComponent(empId)}&limit=1000`
        : `${apiUrl}/attendance?limit=1000`;

      const { fromStr, toStr } = getCurrentWeekRange();
      const scoreUrl = `${apiUrl}/admin-score/overview?from=${fromStr}&to=${toStr}`;

      const [
        attData,
        balData,
        typeData,
        claimData,
        penData,
        calData,
        ipsData,
        locsData,
        fmsRes,
        delegationRes,
        checklistRes,
        helpRes,
        grievanceOwnRes,
        grievanceAssignedRes,
        scoreRes,
        holidaysRes,
        leaveReqsRes,
      ] = await Promise.allSettled([
        safeFetch(attUrl),
        safeFetch(`${apiUrl}/leave-balances?year=${startDate.getFullYear()}${userId ? `&employeeId=${encodeURIComponent(userId)}` : empId ? `&employeeId=${encodeURIComponent(empId)}` : ''}`),
        safeFetch(`${apiUrl}/leave-types`),
        safeFetch(`${apiUrl}/reimbursements/mine?status=PENDING`),
        safeFetch(`${apiUrl}/penalties/my-penalties`),
        safeFetch(
          `${apiUrl}/calendar?start=${startDate.toISOString()}&end=${endDate.toISOString()}`
        ),
        safeFetch(`${apiUrl}/allowed-ips`),
        safeFetch(`${apiUrl}/attendance/policy/locations`),
        safeFetch(`${apiUrl}/fms/instances/my-tasks`),
        safeFetch(`${apiUrl}/delegation/received`),
        safeFetch(
          `${apiUrl}/checklist/my-tasks?date=${new Date().toLocaleDateString('en-CA')}`
        ),
        safeFetch(`${apiUrl}/help/dashboard`),
        safeFetch(`${apiUrl}/grievances/mine`),
        safeFetch(`${apiUrl}/grievances/assigned`),
        safeFetch(scoreUrl),
        safeFetch(`${apiUrl}/holidays?year=${startDate.getFullYear()}`),
        safeFetch(`${apiUrl}/leave-requests${empId ? `?employeeId=${encodeURIComponent(empId)}` : ''}`),
      ]);

      // Process FMS Tasks
      if (fmsRes.status === 'fulfilled') {
        const val: any = fmsRes.value;
        const rawData = Array.isArray(val) ? val : val?.data || [];
        const processedFms: EnhancedFmsTask[] = rawData.map((task: any) => {
          const steps = task.instance?.template?.steps || [];
          const stepDef = steps.find(
            (s: any) => String(s.tempId) === String(task.stepTempId)
          );
          const activityName =
            stepDef?.what || task.name || stepDef?.name || 'Pending Task';
          let contextInfo = '';
          if (
            task.instance?.headerData &&
            typeof task.instance.headerData === 'object'
          ) {
            const values = Object.values(task.instance.headerData).filter(
              (v) => v && typeof v === 'string'
            );
            if (values.length > 0) contextInfo = values.slice(0, 1).join(', ');
          }
          const workflowName = task.instance?.template?.name || 'Workflow';
          const stepOrder = stepDef?.order ? `Step ${stepDef.order}` : '';
          let subtitle = workflowName;
          if (stepOrder) subtitle += ` • ${stepOrder}`;
          if (contextInfo) subtitle += ` • ${contextInfo}`;
          return { ...task, uiTitle: activityName, uiSubtitle: subtitle };
        });
        setFmsTasks(
          processedFms.filter(
            (t: any) => t.status !== 'COMPLETED' && t.status !== 'DONE'
          )
        );
      } else {
        setFmsTasks([]);
      }

      // Process Delegation Tasks
      if (delegationRes.status === 'fulfilled') {
        const val: any = delegationRes.value;
        const rawDelegation = Array.isArray(val) ? val : val?.data || [];
        setDelegationTasks(
          rawDelegation.filter(
            (t: any) =>
              t.status !== 'COMPLETED' &&
              t.status !== 'DONE' &&
              t.status !== 'APPROVED' &&
              t.status !== 'CANCELLED' &&
              t.status !== 'SUBMITTED'
          )
        );
      } else {
        setDelegationTasks([]);
      }

      // Process Checklist Tasks
      if (checklistRes.status === 'fulfilled') {
        const val: any = checklistRes.value;
        const raw = Array.isArray(val) ? val : val?.data || [];
        setChecklistTasks(
          raw.filter(
            (t: any) => t.status !== 'COMPLETED' && t.status !== 'MISSED'
          )
        );
      } else {
        setChecklistTasks([]);
      }

      // Process Help Tasks
      if (helpRes.status === 'fulfilled') {
        const val: any = helpRes.value;
        const todo = Array.isArray(val?.todo)
          ? val.todo
          : Array.isArray(val?.data?.todo)
            ? val.data.todo
            : [];
        setHelpTasks(
          todo.filter((t: any) => {
            const st = String(t.status || '').toUpperCase();
            return (
              st === 'PENDING' ||
              st === 'IN_PROGRESS' ||
              st === 'OPEN' ||
              st === 'TODO'
            );
          })
        );
      } else {
        setHelpTasks([]);
      }

      // Process Grievance Tasks
      const ownGrievances =
        grievanceOwnRes.status === 'fulfilled'
          ? Array.isArray(grievanceOwnRes.value)
            ? grievanceOwnRes.value
            : (grievanceOwnRes.value as any)?.data || []
          : [];
      const assignedGrievances =
        grievanceAssignedRes.status === 'fulfilled'
          ? Array.isArray(grievanceAssignedRes.value)
            ? grievanceAssignedRes.value
            : (grievanceAssignedRes.value as any)?.data || []
          : [];
      const combinedGrievances = [...ownGrievances, ...assignedGrievances];
      const uniqueGrievances = Array.from(
        new Map(combinedGrievances.map((item: any) => [item.id, item])).values()
      );
      setGrievanceTasks(
        uniqueGrievances.filter(
          (t: any) => t.status !== 'RESOLVED' && t.status !== 'CLOSED'
        )
      );

      // Fetch Today Due Tasks from backend (FMS counts each step individually)
      try {
        const todayDueRes = await taskTabService.getTodayDueTasks(apiUrl, token);
        if (todayDueRes?.counts) {
          setTodaysTasks(todayDueRes.counts);
          setTodayDueTasksList(todayDueRes.tasks || []);
        }
      } catch (err) {
        console.warn('Failed to fetch today due tasks:', err);
      }

      // Process Calendar Events
      const calVal: any =
        calData.status === 'fulfilled' ? calData.value : { data: [] };
      const rawEvents =
        calVal?.data || (Array.isArray(calVal) ? calVal : []) || [];
      const now = new Date();
      now.setHours(0, 0, 0, 0);
      const processedEvents = rawEvents
        .map(normalizeEvent)
        .filter((e: any) => {
          if (!e.parsedDate || isNaN(e.parsedDate.getTime())) return false;
          return e.parsedDate >= now;
        })
        .sort((a: any, b: any) => a.parsedDate.getTime() - b.parsedDate.getTime())
        .slice(0, 10);

      // Process Metrics & Attendance
      const attVal: any =
        attData.status === 'fulfilled' ? attData.value : { data: [] };
      const balVal: any =
        balData.status === 'fulfilled' ? balData.value : { data: [] };
      const typeVal: any =
        typeData.status === 'fulfilled' ? typeData.value : { data: [] };
      const claimVal: any =
        claimData.status === 'fulfilled' ? claimData.value : { data: [] };
      const penVal: any =
        penData.status === 'fulfilled' ? penData.value : { data: [] };
      const ipsVal: any =
        ipsData.status === 'fulfilled' ? ipsData.value : { data: [] };
      const locsVal: any =
        locsData.status === 'fulfilled' ? locsData.value : { data: [] };

      const records = attVal.data || (Array.isArray(attVal) ? attVal : []);
      const balances = balVal.data || (Array.isArray(balVal) ? balVal : []);
      const types = typeVal.data || (Array.isArray(typeVal) ? typeVal : []);
      const claims = claimVal.data || (Array.isArray(claimVal) ? claimVal : []);
      const pens = penVal.data || (Array.isArray(penVal) ? penVal : []);
      const activePens = pens.filter((p: any) => p.status === 'ISSUED');

      const todayStr = new Date().toLocaleDateString('en-CA');
      const todayRecord = records.find((r: any) => {
        if (empId && r.employeeId && r.employeeId !== empId) return false;
        return (r.date.includes('T') ? r.date.split('T')[0] : r.date) === todayStr;
      });

      const leaveReqVal: any =
        leaveReqsRes.status === 'fulfilled' ? leaveReqsRes.value : { data: [] };
      const rawLeaveReqs = Array.isArray(leaveReqVal)
        ? leaveReqVal
        : leaveReqVal?.data || [];

      // Strictly filter leave requests belonging to the logged-in user
      const myLeaveRequests = rawLeaveReqs.filter((l: any) => isUserLeave(l, user));

      // Strictly filter leave balances belonging to the logged-in user
      const userBalances = balances.filter((b: any) => isUserLeave(b, user));

      // Active leave types from API
      const rawActiveTypes = Array.isArray(types)
        ? types.filter((t: any) => t.isActive !== false && !t.isArchived)
        : [];

      // Combine leave types from activeTypes, user balances, and system defaults
      const typeMap = new Map<string, any>();
      for (const t of rawActiveTypes) {
        if (t && t.name) typeMap.set(t.name.trim().toLowerCase(), t);
      }
      for (const b of userBalances.length > 0 ? userBalances : balances) {
        const t = b.leaveType || { id: b.leaveTypeId, name: b.name || 'Leave', annualEntitlement: b.entitled };
        if (t && t.name && !typeMap.has(t.name.trim().toLowerCase())) {
          typeMap.set(t.name.trim().toLowerCase(), t);
        }
      }
      // If none found, provide standard BAS company leave types
      if (typeMap.size === 0) {
        typeMap.set('casual leave', { id: 'default-cl', name: 'Casual Leave', annualEntitlement: 10, isPaid: true });
        typeMap.set('emergency leave', { id: 'default-el', name: 'Emergency Leave', annualEntitlement: 6, isPaid: true });
        typeMap.set('sick leave', { id: 'default-sl', name: 'Sick Leave', annualEntitlement: 10, isPaid: true });
      }

      const activeTypes = Array.from(typeMap.values());
      const currentUserId = user?.userId || user?.id || (user as any)?.employeeId;

      const mergedLeaves = activeTypes.map((type: any) => {
        const typeNameLower = (type.name || '').trim().toLowerCase();
        const existing =
          userBalances.find(
            (b: any) =>
              b.leaveTypeId === type.id ||
              (b.leaveType?.name && b.leaveType.name.trim().toLowerCase() === typeNameLower) ||
              (b.name && b.name.trim().toLowerCase() === typeNameLower)
          ) ||
          balances.find(
            (b: any) =>
              (b.leaveTypeId === type.id || (b.leaveType?.name && b.leaveType.name.trim().toLowerCase() === typeNameLower)) &&
              (!currentUserId || String(b.employeeId) === String(currentUserId))
          );

        // Sum real used days from approved leave requests
        const approvedDays = myLeaveRequests
          .filter(
            (l: any) =>
              (l.leaveTypeId === type.id || (l.leaveType?.name && l.leaveType.name.trim().toLowerCase() === typeNameLower)) &&
              (l.status === 'APPROVED' || !l.status)
          )
          .reduce(
            (sum: number, l: any) => sum + (Number(l.totalDays) || 0),
            0
          );

        const pendingDays = myLeaveRequests
          .filter(
            (l: any) =>
              (l.leaveTypeId === type.id || (l.leaveType?.name && l.leaveType.name.trim().toLowerCase() === typeNameLower)) &&
              l.status === 'PENDING'
          )
          .reduce(
            (sum: number, l: any) => sum + (Number(l.totalDays) || 0),
            0
          );

        const annualEntitlement = Number(type.annualEntitlement || 0);
        const carriedForward = Number(existing?.carriedForward || 0);
        const adjustments = Number(existing?.adjustments || 0);

        const entitled =
          existing?.entitled !== undefined && existing.entitled !== null
            ? Number(existing.entitled)
            : annualEntitlement + carriedForward + adjustments;

        const used = Math.max(Number(existing?.used || 0), approvedDays);

        const available =
          existing?.available !== undefined &&
            existing.available !== null &&
            Number(existing.available) > 0
            ? Number(existing.available)
            : Math.max(0, entitled - used - pendingDays);

        return {
          id: existing?.id || `virt-${type.id}`,
          leaveTypeId: type.id,
          leaveType: type,
          name: type.name || 'Leave',
          entitled,
          used,
          available,
        };
      });

      const validLeaves = mergedLeaves.filter((b: any) => {
        const name = (b.leaveType?.name || b.name || '').toLowerCase();
        const isPaid = b.leaveType?.isPaid !== false;
        const isExcluded =
          name.includes('unpaid') ||
          name.includes('lwp') ||
          name.includes('loss of pay');
        return isPaid && !isExcluded;
      });

      const finalLeaves = validLeaves.length > 0 ? validLeaves : mergedLeaves;

      const totalLeaveQuota = finalLeaves.reduce(
        (acc: number, curr: any) => acc + (Number(curr.entitled) || 0),
        0
      );
      const totalLeaveUsed = finalLeaves.reduce(
        (acc: number, curr: any) => acc + (Number(curr.used) || 0),
        0
      );

      const fetchedIps = Array.isArray(ipsVal)
        ? ipsVal
        : ipsVal.data || (Array.isArray(ipsVal.ips) ? ipsVal.ips : []);
      const fetchedLocs = Array.isArray(locsVal)
        ? locsVal
        : locsVal.data || [];

      const holidayVal: any =
        holidaysRes.status === 'fulfilled' ? holidaysRes.value : { data: [] };
      const rawHolidays = Array.isArray(holidayVal)
        ? holidayVal
        : holidayVal?.data || [];

      setData({
        attendanceHistory: records,
        todaysAttendance: todayRecord || null,
        leaveBalances: finalLeaves.map((b: any) => ({
          id: b.id || b.leaveTypeId || b.leaveType?.id,
          name: b.leaveType?.name || b.name || 'Leave',
          entitled: Number(b.entitled || 0),
          used: Number(b.used || 0),
          available: Number(b.available || 0),
        })),
        leaveBreakdown: finalLeaves.map((b: any) => ({
          name: b.leaveType?.name || b.name || 'Leave',
          count: Number(b.available || 0),
        })),
        totalLeaveQuota,
        totalLeaveUsed,
        claimAmount: claims.reduce(
          (acc: number, c: any) => acc + (Number(c.amount) || 0),
          0
        ),
        penalties: activePens.length,
        activePenaltiesList: activePens,
        upcomingEvents: processedEvents,
        allowedIps: fetchedIps,
        officeLocations: fetchedLocs,
        holidays: rawHolidays,
        approvedLeaves: rawLeaveReqs,
      });

      // Process Current Week Employee Score & Date Range
      if (scoreRes.status === 'fulfilled') {
        const scoreVal: any = scoreRes.value;
        const activeFrom = scoreVal?.dateRange?.from || fromStr;
        const activeTo = scoreVal?.dateRange?.to || toStr;
        setScoreDateRange({
          fromStr: activeFrom,
          toStr: activeTo,
          display: formatRangeDisplay(activeFrom, activeTo),
        });

        const employees: any[] =
          scoreVal?.data?.employees ||
          (Array.isArray(scoreVal?.data) ? scoreVal.data : []) ||
          (Array.isArray(scoreVal) ? scoreVal : []);

        const authUser: any = user;
        const myEmpId =
          authUser?.employee?.id || authUser?.employeeId || authUser?.id;
        const myName = (
          authUser?.name ||
          `${authUser?.firstName || ''} ${authUser?.lastName || ''}`
        ).trim().toLowerCase();
        const username = authUser?.username?.toLowerCase();

        const myEmp = employees.find((e: any) => {
          if (
            myEmpId &&
            (String(e.id) === String(myEmpId) ||
              String(e.dbId) === String(myEmpId))
          ) {
            return true;
          }
          if (e.name && myName && e.name.trim().toLowerCase() === myName) {
            return true;
          }
          if (
            e.user?.id &&
            authUser?.id &&
            String(e.user.id) === String(authUser.id)
          ) {
            return true;
          }
          if (
            e.user?.username &&
            username &&
            e.user.username.toLowerCase() === username
          ) {
            return true;
          }
          return false;
        });

        if (myEmp) {
          const calcScore =
            myEmp.totalTasks > 0 ? (myEmp.overallScore ?? 0) : 0;
          setEmployeeScore(calcScore);
        } else {
          setEmployeeScore(0);
        }
      } else {
        setScoreDateRange({
          fromStr,
          toStr,
          display: formatRangeDisplay(fromStr, toStr),
        });
        setEmployeeScore(0);
      }
      setScoreLoading(false);

      await fetchAttendanceConfig();
    } catch {
      // Keep existing state
    } finally {
      setIsLoading(false);
      setRefreshing(false);
      setScoreLoading(false);
    }
  }, [token, user, apiUrl, safeFetch, fetchAttendanceConfig, getCurrentWeekRange, formatRangeDisplay]);

  // Dynamic Live IP address fetcher with fallback and state synchronization
  const refreshIpAddress = useCallback(async (): Promise<string> => {
    try {
      const freshIp = await attendanceService.fetchPublicIp(apiUrl);
      if (freshIp && freshIp.trim()) {
        const clean = freshIp.trim();
        setIpAddress(clean);
        return clean;
      }
      setIpAddress((prev) => (prev && prev !== 'Detecting...' ? prev : 'Offline'));
      return '';
    } catch {
      setIpAddress((prev) => (prev && prev !== 'Detecting...' ? prev : 'Offline'));
      return '';
    }
  }, [apiUrl]);

  // Dynamic AppState listener: auto-refresh IP and attendance configuration when app is resumed
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState: AppStateStatus) => {
      if (nextState === 'active') {
        refreshIpAddress();
        if (token) {
          fetchData();
          fetchAttendanceConfig();
        }
      }
    });

    return () => {
      subscription.remove();
    };
  }, [refreshIpAddress, token, fetchData, fetchAttendanceConfig]);

  // Initial load, IP address fetch, and periodic background refresh (8s on IP mode, 30s otherwise)
  useEffect(() => {
    refreshIpAddress();

    if (token) fetchData();

    const intervalTime = selectedMarkMode === 'IP_BASED' ? 8000 : 30000;
    const interval = setInterval(() => {
      refreshIpAddress();
      if (token) fetchData();
    }, intervalTime);

    return () => clearInterval(interval);
  }, [token, fetchData, refreshIpAddress, selectedMarkMode]);

  // Real-time WebSocket listener: refresh home data on FMS task completion or update
  useEffect(() => {
    if (!token || !apiUrl) return;
    const socket = connectSocket(token, apiUrl);

    const handleFmsSocketUpdate = (payload: any) => {
      console.log('⚡ [Staff Home] Real-time FMS socket event received:', payload?.event || payload?.action || 'fms_update');
      fetchData();
    };

    socket.on('fms_task_completed', handleFmsSocketUpdate);
    socket.on('fms_task_updated', handleFmsSocketUpdate);
    socket.on('fms_event', handleFmsSocketUpdate);

    return () => {
      socket.off('fms_task_completed', handleFmsSocketUpdate);
      socket.off('fms_task_updated', handleFmsSocketUpdate);
      socket.off('fms_event', handleFmsSocketUpdate);
    };
  }, [token, apiUrl, fetchData]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    refreshIpAddress();
    fetchData();
  }, [fetchData, refreshIpAddress]);

  // Attendance Clock Action Handlers
  const todaysAttendance = data.todaysAttendance;
  const hasCheckedIn = !!todaysAttendance?.checkInTime;
  const hasCheckedOut = !!todaysAttendance?.checkOutTime;
  const isAttendanceClosedForToday = hasCheckedIn && hasCheckedOut;
  const isCheckoutPending = hasCheckedIn && !hasCheckedOut;

  const requiresFaceVerification = useMemo(() => {
    if (!selectedMarkMode || selectedMarkMode === 'NOT_SELECTED') return false;
    const normalized = String(selectedMarkMode).toUpperCase();
    return (
      normalized.includes('FACE') ||
      normalized === 'FACE_RECOGNITION' ||
      normalized === 'FACE_VERIFICATION'
    );
  }, [selectedMarkMode]);

  const triggerClockAction = () => {
    if (actionLoading) return;
    if (isCheckoutPending) {
      hapticFeedback.punchOut();
      setShowCheckoutConfirm(true);
    } else {
      executeClockAction();
    }
  };

  const executeClockAction = async () => {
    if (actionLoading) return;
    setShowCheckoutConfirm(false);
    if (!token) return;
    if (isAttendanceClosedForToday) {
      hapticFeedback.error();
      return setAttendanceError('Attendance already completed for today.');
    }
    if (!selectedMarkMode || selectedMarkMode === 'NOT_SELECTED') {
      hapticFeedback.error();
      return setAttendanceError('Please select a valid attendance mode first.');
    }
    if (requiresFaceVerification) {
      hapticFeedback.error();
      return setAttendanceError(
        'Face verification is required. Please use web attendance.'
      );
    }

    const isOut = isCheckoutPending;
    // Immediate Press: Medium for Punch In, Heavy for Punch Out before the API call starts
    if (isOut) {
      hapticFeedback.punchOut();
    } else {
      hapticFeedback.punchIn();
    }

    setActionLoading(true);
    setAttendanceError(null);

    // 🔄 Dynamic fresh IP resolution right before clocking
    // Unconditionally fetches the fresh network IP so switching to office Wi-Fi is immediately captured.
    let activeIp = '';
    if (selectedMarkMode === 'IP_BASED') {
      try {
        const fresh = await attendanceService.fetchPublicIp(apiUrl);
        if (fresh) {
          activeIp = fresh;
          setIpAddress(fresh);
        }
      } catch {}

      // If the first attempt was empty (e.g. Wi-Fi route still switching), wait 350ms and retry once
      if (!activeIp) {
        try {
          await new Promise((resolve) => setTimeout(resolve, 350));
          const retry = await attendanceService.fetchPublicIp(apiUrl);
          if (retry) {
            activeIp = retry;
            setIpAddress(retry);
          }
        } catch {}
      }
    } else {
      activeIp = ipAddress && ipAddress !== 'Detecting...' && ipAddress !== 'Offline' ? ipAddress : '';
    }

    const url = isOut
      ? `${apiUrl}/attendance/${todaysAttendance.id}/checkout`
      : `${apiUrl}/attendance`;

    try {
      let locationPayload: any = {};
      if (
        selectedMarkMode === 'GEO_FENCE' ||
        selectedMarkMode === 'FIELD_LOCATION'
      ) {
        const loc = await getCurrentLocation();
        locationPayload = {
          latitude: Number(loc.latitude),
          longitude: Number(loc.longitude),
          accuracy: loc.accuracy !== null ? Number(loc.accuracy) : null,
          address: loc.address?.trim() || '',
        };
        if (
          locationPayload.latitude === undefined ||
          Number.isNaN(locationPayload.latitude) ||
          locationPayload.longitude === undefined ||
          Number.isNaN(locationPayload.longitude)
        ) {
          throw new Error('Latitude and longitude are required.');
        }
      }

      const requestHeaders: Record<string, string> = {
        ...getHeaders(),
      };
      // Do not inject x-client-ip header. Let the reverse proxy (Nginx) and backend
      // evaluate the authentic connection socket IP directly.

      const requestBody = isOut
        ? {
          checkOutTime: new Date().toISOString(),
          markMode: selectedMarkMode,
          clientIp: activeIp || undefined,
          deviceInfo: Platform.OS === 'ios' ? 'iOS BAS App' : 'Android BAS App',
          ...locationPayload,
        }
        : {
          checkInTime: new Date().toISOString(),
          markMode: selectedMarkMode,
          clientIp: activeIp || undefined,
          deviceInfo: Platform.OS === 'ios' ? 'iOS BAS App' : 'Android BAS App',
          status: 'PRESENT',
          ...locationPayload,
        };

      const response = await fetch(url, {
        method: isOut ? 'PATCH' : 'POST',
        headers: requestHeaders,
        body: JSON.stringify(requestBody),
      });

      const resData = await response.json();
      if (!response.ok) {
        throw new Error(
          resData?.error || resData?.message || 'Attendance update failed.'
        );
      }

      // Confirmation Result: Success
      hapticFeedback.success();
      Alert.alert(
        'Success',
        isOut
          ? 'Check-out recorded successfully!'
          : 'Check-in recorded successfully!'
      );
      await fetchData();
    } catch (e: any) {
      // Confirmation Result: Error
      hapticFeedback.error();
      const errorMsg = e.message || 'Connection Error';
      setAttendanceError(errorMsg);
      Alert.alert(
        isOut ? 'Check-Out Failed' : 'Check-In Failed',
        errorMsg
      );
    } finally {
      setActionLoading(false);
    }
  };

  const totalPendingTasks =
    fmsTasks.length +
    delegationTasks.length +
    checklistTasks.length +
    helpTasks.length +
    grievanceTasks.length;

  const currentMonthAttendance = useMemo(() => {
    const now = new Date();
    const curYear = now.getFullYear();
    const curMonth = now.getMonth(); // 0-indexed (0 = Jan, 10 = Nov)
    const monthName = now.toLocaleDateString('en-US', {
      month: 'short',
      year: 'numeric',
    });

    const daysInMonth = new Date(curYear, curMonth + 1, 0).getDate();

    // 1. Build set of official holiday dates for this month
    const holidayDates = new Set<string>();
    (data.holidays || []).forEach((h: any) => {
      const dStr = String(h.date || '').split('T')[0];
      if (/^\d{4}-\d{2}-\d{2}$/.test(dStr)) {
        holidayDates.add(dStr);
      }
    });

    (data.upcomingEvents || []).forEach((ev: any) => {
      const isHol =
        ev.type === 'HOLIDAY' ||
        ev.category === 'HOLIDAY' ||
        String(ev.title || '').toLowerCase().includes('holiday');
      if (isHol && ev.rawDate) {
        const dStr = String(ev.rawDate).split('T')[0];
        if (/^\d{4}-\d{2}-\d{2}$/.test(dStr)) {
          holidayDates.add(dStr);
        }
      }
    });

    // 2. Calculate working days in the month (excluding Sundays & official holidays)
    let workingDays = 0;
    for (let d = 1; d <= daysInMonth; d++) {
      const dateKey = `${curYear}-${String(curMonth + 1).padStart(2, '0')}-${String(d).padStart(
        2,
        '0'
      )}`;
      const dayOfWeek = new Date(curYear, curMonth, d).getDay(); // 0 is Sunday
      const isSunday = dayOfWeek === 0;
      const isHoliday = holidayDates.has(dateKey);
      if (!isSunday && !isHoliday) {
        workingDays++;
      }
    }

    // 3. Map employee's attendance records in the current month by dateKey
    const history = data.attendanceHistory || [];
    const attendanceByDate = new Map<string, any>();
    const empId =
      (user as any)?.employee?.id || (user as any)?.employeeId || '';

    history.forEach((rec: any) => {
      if (!rec?.date) return;
      if (
        empId &&
        rec.employeeId &&
        String(rec.employeeId) !== String(empId)
      ) {
        return;
      }

      // Extract accurate date key (prefer checkInTime local date, fallback to date string)
      let dateKey = '';
      if (rec.checkInTime) {
        const d = new Date(rec.checkInTime);
        if (!isNaN(d.getTime())) {
          dateKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
            d.getDate()
          ).padStart(2, '0')}`;
        }
      }
      if (!dateKey && rec.date) {
        const s = String(rec.date).split('T')[0];
        if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
          dateKey = s;
        } else {
          const d = new Date(rec.date);
          if (!isNaN(d.getTime())) {
            dateKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
              d.getDate()
            ).padStart(2, '0')}`;
          }
        }
      }

      if (!dateKey) return;
      const [rY, rM] = dateKey.split('-').map(Number);
      if (rY === curYear && rM === curMonth + 1) {
        const existing = attendanceByDate.get(dateKey);
        if (!existing) {
          attendanceByDate.set(dateKey, rec);
        } else {
          if (rec.checkInTime && !existing.checkInTime) {
            attendanceByDate.set(dateKey, rec);
          }
        }
      }
    });

    // 4. Calculate attendance stats strictly based on records
    let present = 0;
    let late = 0;
    let absent = 0;

    attendanceByDate.forEach((rec: any) => {
      const st = String(rec.status || '').toUpperCase();
      const hasPunch = !!rec.checkInTime;

      if (st === 'ABSENT') {
        absent++;
      } else if (st === 'LATE' || st === 'HALF_DAY') {
        late++;
      } else if (
        st === 'PRESENT' ||
        st === 'COMPLETED' ||
        st === 'ON_DUTY' ||
        st === 'WFH' ||
        st === 'EARLY_LEAVE' ||
        hasPunch
      ) {
        present++;
      }
    });

    return {
      monthName,
      workingDays,
      present,
      late,
      absent,
      totalRecorded: present + late + absent,
    };
  }, [
    data.attendanceHistory,
    data.holidays,
    data.upcomingEvents,
    user,
  ]);

  const handleTaskAction = (type: string, task: any) => {
    switch (type) {
      case 'FMS':
        router.push('/staff/fms' as any);
        break;
      case 'DELEGATION':
      case 'CHECKLIST':
      case 'GRIEVANCE':
        router.push('/staff/tasks');
        break;
      case 'HELP':
        router.push('/staff/chat');
        break;
      default:
        router.push('/staff/tasks');
    }
  };

  const handleViewAllWorkflow = () => {
    router.push('/staff/tasks');
  };

  const handleNavigate = (route: string) => {
    router.push(route as any);
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, isDark && { backgroundColor: theme.background }]}
      edges={['top', 'left', 'right']}
    >
      {/* 100% Vector Code Gradient: Eliminates image decoding lag and screen flicker (disabled in dark mode) */}
      <HomeGradientBackground isDark={isDark} />

      <Header transparentBg={true} />

      {isLoading ? (
        <SkeletonLoader type="home" />
      ) : (
        <ScrollView
          style={styles.container}
          contentContainerStyle={[
            styles.content,
            { paddingBottom: Math.max(insets.bottom, 12) + 84 },
          ]}
          showsVerticalScrollIndicator={false}
          onScroll={onTabBarScroll}
          scrollEventThrottle={16}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={Brand.orange}
              colors={[Brand.orange]}
            />
          }
        >
          {/* Priority Task Carousel: 5 Closest Due Date Delegation, FMS & Checklist Tasks */}
          <StaffTaskCarousel
            fmsTasks={fmsTasks}
            delegationTasks={delegationTasks}
            checklistTasks={checklistTasks}
            onTaskPress={(task) => handleTaskAction(task.type, task.raw)}
          />

          {/* 1. Mobile-Native Shift Punch & Work Control */}
          <StaffShiftWidget
            userName={
              user?.name ||
              `${user?.firstName || ''} ${user?.lastName || ''}`.trim() ||
              user?.employee?.name ||
              `${user?.employee?.firstName || ''} ${user?.employee?.lastName || ''}`.trim() ||
              user?.username ||
              'Staff'
            }
            ipAddress={ipAddress}
            onRefreshIp={refreshIpAddress}
            currentDateDisplay={currentDateDisplay}
            selectedMarkMode={selectedMarkMode}
            allowedModes={
              attendanceConfig?.allowedModes || [
                'IP_BASED',
                'GEO_FENCE',
              ]
            }
            onSelectMode={(mode) => setSelectedMarkMode(mode)}
            todaysAttendance={todaysAttendance}
            actionLoading={actionLoading}
            attendanceError={attendanceError}
            onClockAction={triggerClockAction}
            showCheckoutConfirm={showCheckoutConfirm}
            onCancelCheckout={() => setShowCheckoutConfirm(false)}
            onConfirmCheckout={executeClockAction}
          />

          {/* 2. Immediate Attention Notice (if violation exists) */}
          <StaffAttentionBanner
            activePenalties={
              hasCapability('view_own_penalties')
                ? data.activePenaltiesList
                : []
            }
          />

          {/* 3. Daily Vital Metrics (Clean 2x2 Grid) */}
          <StaffMetricsGrid
            employeeScore={employeeScore}
            scoreLoading={scoreLoading}
            scoreDateRange={scoreDateRange}
            currentMonthAttendance={currentMonthAttendance}
            todaysTasks={todaysTasks}
            todayDueTasksList={todayDueTasksList}
            leaveBalances={data.leaveBalances}
            totalLeaveQuota={data.totalLeaveQuota}
            totalLeaveUsed={data.totalLeaveUsed}
            claimsAmount={data.claimAmount}
            pendingTasksCount={totalPendingTasks}
            penaltiesCount={data.penalties}
            onTasksPress={handleViewAllWorkflow}
            onLeavePress={() => router.push('/staff/leave' as any)}
            onAttendancePress={() => router.push('/staff/attendance' as any)}
          />

          {/* 4. Quick Services Hub (8-Icon App Grid) */}
          <StaffQuickHub />
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 96,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
