import React, { useState, useMemo, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Brand } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import {
  fmsService,
  FmsTaskItem,
  AllocatedInstanceRow,
  FmsHeaderField,
  getTimeLeft,
  parseJsonSafely,
} from '../../../services/fmsService';

interface FmsTaskCardProps {
  item: FmsTaskItem | AllocatedInstanceRow;
  index?: number;
  activeTab: 'my-tasks' | 'tracked';
  onExecute: (task: any) => void;
  onView: (taskId: string, instanceId?: string) => void;
  onToggleExpand?: (isExpanded: boolean, index?: number) => void;
  employeeMap?: Record<string, string>;
  clientMap?: Record<string, string>;
  clientContactMap?: Record<string, string>;
  clientCompanyMap?: Record<string, string>;
  departmentMap?: Record<string, string>;
  templateMap?: Record<string, any>;
}

const FmsTaskCardComponent: React.FC<FmsTaskCardProps> = ({
  item,
  index,
  activeTab,
  onExecute,
  onView,
  onToggleExpand,
  employeeMap,
  clientMap,
  clientContactMap,
  clientCompanyMap,
  departmentMap,
  templateMap,
}) => {
  const { theme, isDark } = useTheme();
  const [isExpanded, setIsExpanded] = useState(false);

  const handleToggleExpand = useCallback(() => {
    setIsExpanded((prev) => {
      const next = !prev;
      if (onToggleExpand) {
        onToggleExpand(next, index);
      }
      return next;
    });
  }, [onToggleExpand, index]);

  const isTracked = activeTab === 'tracked' && 'myStatus' in item;

  // Tracked Row Data extraction
  const allocatedRow = isTracked ? (item as AllocatedInstanceRow) : null;
  const taskRow = !isTracked ? (item as FmsTaskItem) : null;

  // Workflow title & Step title
  const workflowName = isTracked
    ? allocatedRow?.workflowName || 'Workflow'
    : taskRow?.instance?.template?.name || 'Workflow Task';

  // Active template lookup
  const activeTemplate = useMemo(() => {
    return (
      (allocatedRow as any)?.template ||
      templateMap?.[workflowName] ||
      templateMap?.[workflowName.toLowerCase()] ||
      (taskRow?.instance?.template?.id ? templateMap?.[taskRow.instance.template.id] : null) ||
      (taskRow?.instance?.template?.name ? templateMap?.[taskRow.instance.template.name.toLowerCase()] : null) ||
      (allocatedRow?.workflowName ? templateMap?.[allocatedRow.workflowName.toLowerCase()] : null) ||
      fmsService.getTemplateMap()[workflowName] ||
      fmsService.getTemplateMap()[workflowName.toLowerCase()] ||
      null
    );
  }, [templateMap, workflowName, taskRow, allocatedRow]);

  const targetTask = isTracked
    ? allocatedRow?.myPendingTask ||
      allocatedRow?.myLastCompletedTask ||
      (allocatedRow as any)?.currentTask ||
      null
    : taskRow;

  const stepTempId = targetTask?.stepTempId;

  const templateSteps = useMemo(() => {
    const fromAllocated = (allocatedRow as any)?.template?.steps;
    if (fromAllocated) {
      return Array.isArray(fromAllocated) ? fromAllocated : parseJsonSafely(fromAllocated, []);
    }
    const fromTask = (taskRow?.instance?.template as any)?.steps;
    if (fromTask) {
      return Array.isArray(fromTask) ? fromTask : parseJsonSafely(fromTask, []);
    }
    if (activeTemplate?.steps) {
      return Array.isArray(activeTemplate.steps)
        ? activeTemplate.steps
        : parseJsonSafely(activeTemplate.steps, []);
    }
    return [];
  }, [taskRow, allocatedRow, activeTemplate]);

  const rawStepName = (
    targetTask?.name ||
    (templateSteps.length > 0 ? templateSteps[0]?.name : null) ||
    (isTracked ? 'Workflow Step' : 'Process Task')
  ).trim();

  // Matched step from template if available (works for BOTH My Actions and Allocated Tasks)
  const matchedStep = useMemo(() => {
    if (!Array.isArray(templateSteps) || templateSteps.length === 0) return null;

    if (stepTempId) {
      const byTempId = templateSteps.find(
        (s: any) =>
          s.tempId === stepTempId ||
          s.id === stepTempId ||
          (s.tempId && String(s.tempId).toLowerCase() === String(stepTempId).toLowerCase())
      );
      if (byTempId) return byTempId;
    }

    if (rawStepName && rawStepName !== 'Workflow Step' && rawStepName !== 'Process Task') {
      const byName = templateSteps.find(
        (s: any) =>
          (s.name && s.name.toLowerCase() === rawStepName.toLowerCase()) ||
          (s.what && s.what.toLowerCase() === rawStepName.toLowerCase()) ||
          (s.tempId && s.tempId.toLowerCase() === rawStepName.toLowerCase())
      );
      if (byName) return byName;
    }

    // Match by step number / order (e.g. "Step 1" or "Step_1")
    const orderMatch = (rawStepName || stepTempId || '').match(/step[\s_-]*(\d+)/i);
    if (orderMatch) {
      const orderNum = parseInt(orderMatch[1], 10);
      const byOrder = templateSteps.find((s: any) => s.order === orderNum);
      if (byOrder) return byOrder;
      if (templateSteps[orderNum - 1]) {
        return templateSteps[orderNum - 1];
      }
    }

    // Fallback: if only 1 step or targetTask is missing, return first step
    if (!targetTask && templateSteps.length > 0) {
      return templateSteps[0];
    }

    return null;
  }, [templateSteps, stepTempId, rawStepName, targetTask]);

  // Extract Step Badge and Task Name
  const { stepBadgeLabel, displayTaskName, secondaryDetail } = useMemo(() => {
    let badge = 'Step_1';
    let title = rawStepName;
    let secondary: string | null = null;

    if (matchedStep) {
      badge = matchedStep.name
        ? matchedStep.name.replace(/\s+/g, '_')
        : matchedStep.order
        ? `Step_${matchedStep.order}`
        : 'Step_1';
      const stepWhat = (matchedStep.what || '').trim();
      title = stepWhat || matchedStep.name || rawStepName || badge;
      if (rawStepName && stepWhat && rawStepName.toLowerCase() !== stepWhat.toLowerCase()) {
        secondary = rawStepName;
      }
    } else {
      // Check if rawStepName has "Step 1: ..." or "Step 1 - ..."
      const stepMatch = rawStepName.match(/^(step[\s_]*\d+)[\s:\-–—]+(.*)$/i);
      if (stepMatch) {
        badge = stepMatch[1].replace(/\s+/g, '_');
        title = stepMatch[2].trim() || rawStepName;
      } else {
        const stepOnlyMatch = rawStepName.match(/^step[\s_]*\d+$/i);
        if (stepOnlyMatch) {
          badge = rawStepName.replace(/\s+/g, '_');
          // If title is only "Step 1" without description and we have template steps with what:
          const fallbackStep = templateSteps.find((s: any) => s.what && s.what.trim().length > 0);
          if (fallbackStep?.what) {
            title = fallbackStep.what.trim();
          } else {
            title = rawStepName;
          }
        } else {
          badge = 'Step_1';
          title = rawStepName;
        }
      }
    }

    return {
      stepBadgeLabel: badge,
      displayTaskName: title,
      secondaryDetail: secondary,
    };
  }, [matchedStep, rawStepName, templateSteps]);

  // Instructions (how) from step definition
  const instructionText = useMemo(() => {
    return (
      matchedStep?.how ||
      (allocatedRow?.myPendingTask as any)?.how ||
      (allocatedRow?.myPendingTask as any)?.instruction ||
      (allocatedRow as any)?.template?.steps?.find((s: any) => s.tempId === stepTempId)?.how ||
      (taskRow as any)?.how ||
      (taskRow as any)?.instruction ||
      (taskRow as any)?.instructions ||
      ''
    );
  }, [matchedStep, allocatedRow, taskRow, stepTempId]);

  // Header data and workflow details (fields)
  const rawHeader = isTracked ? allocatedRow?.headerData : taskRow?.instance?.headerData;
  const headerData = useMemo(() => parseJsonSafely(rawHeader, {}), [rawHeader]);

  const schemaList: FmsHeaderField[] = useMemo(() => {
    // 1. Try to get schema from latest template map if available
    if (activeTemplate?.headerSchema) {
      const parsed = Array.isArray(activeTemplate.headerSchema)
        ? activeTemplate.headerSchema
        : parseJsonSafely(activeTemplate.headerSchema, []);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }

    // 2. Try from row's instance template
    const rawSchema = isTracked
      ? allocatedRow?.headerSchema
      : (taskRow?.instance?.template as any)?.headerSchema;
    if (Array.isArray(rawSchema) && rawSchema.length > 0) return rawSchema;
    if (typeof rawSchema === 'string') {
      const parsed = parseJsonSafely(rawSchema, []);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }

    return [];
  }, [activeTemplate, isTracked, allocatedRow?.headerSchema, taskRow?.instance?.template]);

  // Workflow Details in pure text key-value format (NOT cards)
  const workflowDetails = useMemo(() => {
    if (!headerData || typeof headerData !== 'object') return [];

    const empLookup = {
      ...fmsService.getEmployeeMap(),
      ...(employeeMap || {}),
    };
    const clientLookup = {
      ...fmsService.getClientMap(),
      ...(clientMap || {}),
    };
    const clientContactLookup = {
      ...fmsService.getClientContactMap(),
      ...(clientContactMap || {}),
    };
    const clientCompanyLookup = {
      ...fmsService.getClientCompanyMap(),
      ...(clientCompanyMap || {}),
    };
    const deptLookup = {
      ...fmsService.getDepartmentMap(),
      ...(departmentMap || {}),
    };

    const details: {
      key: string;
      label: string;
      value: string;
      isEmployee?: boolean;
      isClient?: boolean;
      isDepartment?: boolean;
    }[] = [];

    const resolveFieldValue = (fieldKey: string, fieldLabel: string, fieldType?: string) => {
      const normKey = (fieldKey || '').toLowerCase().replace(/[_-\s]/g, '');
      const normLabel = (fieldLabel || '').toLowerCase().replace(/[_-\s]/g, '');

      // Locate raw value in headerData (with case-insensitive / normalized fallback)
      let rawVal = headerData[fieldKey];
      if (rawVal === undefined) {
        for (const [k, v] of Object.entries(headerData)) {
          if (k.toLowerCase().replace(/[_-\s]/g, '') === normKey) {
            rawVal = v;
            break;
          }
        }
      }

      // Check field intent from key and label
      const isContactField =
        normKey.includes('contact') ||
        normKey.includes('phone') ||
        normKey.includes('mobile') ||
        normLabel.includes('contact') ||
        normLabel.includes('phone') ||
        normLabel.includes('mobile');

      const isCompanyField =
        normKey.includes('firm') ||
        normKey.includes('company') ||
        normLabel.includes('firm') ||
        normLabel.includes('company');

      // Determine actual type
      let actualType = fieldType || 'TEXT';
      if (
        actualType === 'DEPARTMENT' ||
        actualType === 'DEPARTMENT_SELECT' ||
        normKey === 'departmentid' ||
        normKey === 'department_id' ||
        normKey.includes('department') ||
        normKey.includes('dept') ||
        normLabel.includes('department') ||
        normLabel.includes('dept')
      ) {
        actualType = 'DEPARTMENT_SELECT';
      } else if (
        actualType === 'CLIENT' ||
        actualType === 'CLIENT_SELECT' ||
        normKey === 'clientid' ||
        normKey === 'client_id' ||
        normKey.includes('client') ||
        normLabel.includes('client')
      ) {
        actualType = 'CLIENT_SELECT';
      } else if (
        actualType === 'EMPLOYEE' ||
        actualType === 'EMPLOYEE_SELECT' ||
        normKey.includes('incharge') ||
        normKey.includes('crm') ||
        normKey.includes('pc') ||
        normKey.includes('employee') ||
        normKey.includes('assignee') ||
        normKey.includes('staff') ||
        normLabel.includes('incharge') ||
        normLabel.includes('assignee') ||
        normLabel.includes('employee') ||
        normLabel.includes('staff')
      ) {
        actualType = 'EMPLOYEE_SELECT';
      }

      if (rawVal === undefined || rawVal === null || rawVal === '') {
        // If contact field is empty, check companion keys
        if (isContactField) {
          const companionContact =
            (headerData.clientId ? clientContactLookup[String(headerData.clientId)] : null) ||
            (headerData.client_id ? clientContactLookup[String(headerData.client_id)] : null) ||
            (headerData.client ? clientContactLookup[String(headerData.client)] : null) ||
            headerData['clientContact'] ||
            headerData['client_contact'] ||
            headerData['contact'] ||
            headerData['contactNumber'] ||
            headerData['contact_number'] ||
            headerData['phoneNumber'] ||
            headerData['phone_number'] ||
            headerData['phone'] ||
            headerData['mobile'] ||
            headerData['mobileNumber'] ||
            null;
          if (companionContact && String(companionContact).trim()) {
            return {
              displayVal: String(companionContact),
              isEmployee: false,
              isClient: true,
              isDepartment: false,
            };
          }
        }

        return {
          displayVal: '-',
          isEmployee: false,
          isClient: false,
          isDepartment: false,
        };
      }

      // If object, extract label/name/companyName/phone
      if (typeof rawVal === 'object') {
        const objVal =
          (isContactField ? rawVal.phoneNumber || rawVal.contactNumber || rawVal.phone || rawVal.mobile : null) ||
          rawVal.name ||
          rawVal.label ||
          rawVal.companyName ||
          rawVal.title;
        if (objVal) {
          return {
            displayVal: String(objVal),
            isEmployee: actualType === 'EMPLOYEE_SELECT',
            isClient: actualType === 'CLIENT_SELECT' || isContactField,
            isDepartment: actualType === 'DEPARTMENT_SELECT',
          };
        }
        if (rawVal.id || rawVal.value) {
          rawVal = rawVal.id || rawVal.value;
        } else {
          return {
            displayVal: JSON.stringify(rawVal),
            isEmployee: false,
            isClient: false,
            isDepartment: false,
          };
        }
      }

      const strRaw = String(rawVal).trim();

      // 1. SPECIFIC HANDLING FOR CLIENT CONTACT / PHONE FIELDS
      if (isContactField) {
        const isRawPhoneNumber =
          /^\+?[\d\s\-()]{7,20}$/.test(strRaw) && !/^[a-zA-Z]/.test(strRaw);
        if (isRawPhoneNumber) {
          return {
            displayVal: strRaw,
            isEmployee: false,
            isClient: true,
            isDepartment: false,
          };
        }

        // Look up by strRaw (which may be a Client ID) or by companion clientId
        const resolvedContact =
          clientContactLookup[strRaw] ||
          clientContactLookup[strRaw.toLowerCase()] ||
          (headerData.clientId ? clientContactLookup[String(headerData.clientId)] : null) ||
          (headerData.client_id ? clientContactLookup[String(headerData.client_id)] : null) ||
          (headerData.client ? clientContactLookup[String(headerData.client)] : null) ||
          (headerData.clientName ? clientContactLookup[String(headerData.clientName)] : null) ||
          (headerData.client_name ? clientContactLookup[String(headerData.client_name)] : null) ||
          headerData['clientContact'] ||
          headerData['client_contact'] ||
          headerData['contact'] ||
          headerData['contactNumber'] ||
          headerData['contact_number'] ||
          headerData['phoneNumber'] ||
          headerData['phone_number'] ||
          headerData['phone'] ||
          headerData['mobile'] ||
          headerData['mobileNumber'] ||
          headerData['clientPhone'] ||
          headerData['client_phone'] ||
          null;

        const cleanContact = resolvedContact ? String(resolvedContact).trim() : '';
        if (cleanContact && cleanContact !== strRaw && !/^cl[a-z0-9]+/i.test(cleanContact)) {
          return {
            displayVal: cleanContact,
            isEmployee: false,
            isClient: true,
            isDepartment: false,
          };
        }

        // Never display raw database ID like cuid/uuid
        if (strRaw.length > 14 || /^cl[a-z0-9]+/i.test(strRaw) || /^cm[a-z0-9]+/i.test(strRaw) || /^[a-z0-9_-]{20,}$/i.test(strRaw)) {
          return {
            displayVal: 'Not provided',
            isEmployee: false,
            isClient: true,
            isDepartment: false,
          };
        }

        return {
          displayVal: strRaw,
          isEmployee: false,
          isClient: true,
          isDepartment: false,
        };
      }

      // 2. SPECIFIC HANDLING FOR FIRM / COMPANY FIELDS
      if (isCompanyField) {
        const resolvedCompany =
          clientCompanyLookup[strRaw] ||
          clientCompanyLookup[strRaw.toLowerCase()] ||
          (headerData.clientId ? clientCompanyLookup[String(headerData.clientId)] : null) ||
          headerData['firmName'] ||
          headerData['firm_name'] ||
          headerData['companyName'] ||
          headerData['company_name'] ||
          null;

        const cleanCompany = resolvedCompany ? String(resolvedCompany).trim() : '';
        if (cleanCompany && cleanCompany !== strRaw && !/^cl[a-z0-9]+/i.test(cleanCompany)) {
          return {
            displayVal: cleanCompany,
            isEmployee: false,
            isClient: false,
            isDepartment: false,
          };
        }

        if (strRaw.length > 14 || /^cl[a-z0-9]+/i.test(strRaw) || /^cm[a-z0-9]+/i.test(strRaw) || /^[a-z0-9_-]{20,}$/i.test(strRaw)) {
          return {
            displayVal: 'Not provided',
            isEmployee: false,
            isClient: false,
            isDepartment: false,
          };
        }
      }

      // 3. Employee field lookup (resolves ID -> Name like "Mohd Sahil")
      if (actualType === 'EMPLOYEE_SELECT') {
        const mappedName =
          empLookup[strRaw] ||
          empLookup[strRaw.toLowerCase()] ||
          headerData[fieldKey + 'Name'] ||
          headerData[fieldKey + '_name'] ||
          (taskRow?.assigneeName && strRaw.toLowerCase() === taskRow?.stepTempId?.toLowerCase()
            ? taskRow.assigneeName
            : null);

        const cleanName = mappedName ? String(mappedName).trim() : '';
        if (cleanName && cleanName !== strRaw && !/^emp[a-z0-9]+/i.test(cleanName)) {
          return {
            displayVal: cleanName,
            isEmployee: true,
            isClient: false,
            isDepartment: false,
          };
        }

        if (strRaw.length > 14 || /^emp[a-z0-9]+/i.test(strRaw) || /^usr[a-z0-9]+/i.test(strRaw) || /^[a-z0-9_-]{20,}$/i.test(strRaw)) {
          return {
            displayVal: 'Unknown Staff',
            isEmployee: true,
            isClient: false,
            isDepartment: false,
          };
        }

        return {
          displayVal: strRaw,
          isEmployee: true,
          isClient: false,
          isDepartment: false,
        };
      }

      // 4. Client field lookup (resolves Client ID -> Client Name)
      if (actualType === 'CLIENT_SELECT') {
        const mappedClient =
          clientLookup[strRaw] ||
          clientLookup[strRaw.toLowerCase()] ||
          (headerData.clientId ? clientLookup[String(headerData.clientId)] : null) ||
          headerData[fieldKey + 'Name'] ||
          headerData[fieldKey + '_name'] ||
          headerData[fieldKey + 'Label'] ||
          headerData['clientName'] ||
          headerData['client_name'] ||
          headerData['companyName'] ||
          headerData['company_name'] ||
          headerData['clientLabel'] ||
          null;

        const cleanClient = mappedClient ? String(mappedClient).trim() : '';
        if (cleanClient && cleanClient !== strRaw && !/^cl[a-z0-9]+/i.test(cleanClient)) {
          return {
            displayVal: cleanClient,
            isEmployee: false,
            isClient: true,
            isDepartment: false,
          };
        }

        if (strRaw.length > 14 || /^cl[a-z0-9]+/i.test(strRaw) || /^cm[a-z0-9]+/i.test(strRaw) || /^[a-z0-9_-]{20,}$/i.test(strRaw)) {
          return {
            displayVal: 'Unknown Client',
            isEmployee: false,
            isClient: true,
            isDepartment: false,
          };
        }

        return {
          displayVal: strRaw,
          isEmployee: false,
          isClient: true,
          isDepartment: false,
        };
      }

      // 5. Department field lookup (resolves Department ID -> Department Name)
      if (actualType === 'DEPARTMENT_SELECT') {
        const mappedDept =
          deptLookup[strRaw] ||
          deptLookup[strRaw.toLowerCase()] ||
          (headerData.departmentId ? deptLookup[String(headerData.departmentId)] : null) ||
          headerData[fieldKey + 'Name'] ||
          headerData[fieldKey + '_name'] ||
          headerData[fieldKey + 'Label'] ||
          headerData['departmentName'] ||
          headerData['department_name'] ||
          headerData['deptName'] ||
          headerData['dept_name'] ||
          null;

        const cleanDept = mappedDept ? String(mappedDept).trim() : '';
        if (cleanDept && cleanDept !== strRaw && !/^dept[a-z0-9]+/i.test(cleanDept)) {
          return {
            displayVal: cleanDept,
            isEmployee: false,
            isClient: false,
            isDepartment: true,
          };
        }

        if (strRaw.length > 14 || /^dept[a-z0-9]+/i.test(strRaw) || /^cm[a-z0-9]+/i.test(strRaw) || /^[a-z0-9_-]{20,}$/i.test(strRaw)) {
          return {
            displayVal: 'Unknown Department',
            isEmployee: false,
            isClient: false,
            isDepartment: true,
          };
        }

        return {
          displayVal: strRaw,
          isEmployee: false,
          isClient: false,
          isDepartment: true,
        };
      }

      // 6. Boolean
      if (actualType === 'BOOLEAN') {
        return {
          displayVal: rawVal === true || strRaw === 'true' ? 'Yes' : 'No',
          isEmployee: false,
          isClient: false,
          isDepartment: false,
        };
      }

      // 7. Date / Timestamp formatting
      if (actualType === 'DATE' || normKey.includes('date') || normKey.includes('timestamp')) {
        try {
          const d = new Date(strRaw);
          if (!isNaN(d.getTime())) {
            return {
              displayVal: d.toLocaleDateString(),
              isEmployee: false,
              isClient: false,
              isDepartment: false,
            };
          }
        } catch { }
      }

      return {
        displayVal: strRaw,
        isEmployee: false,
        isClient: false,
        isDepartment: false,
      };
    };

    if (schemaList.length > 0) {
      // STRICTLY follow schemaList! Never append deleted/orphaned headerData fields.
      for (const field of schemaList) {
        if (!field || !field.key) continue;
        // Respect admin's show / showInList setting
        if (field.showInList === false || field.show === false) {
          continue;
        }
        const res = resolveFieldValue(field.key, field.label || field.key, field.type);
        details.push({
          key: field.key,
          label: field.label || field.key,
          value: res.displayVal,
          isEmployee: res.isEmployee,
          isClient: res.isClient,
          isDepartment: res.isDepartment,
        });
      }
    } else {
      // Fallback only if no schema exists
      for (const [key, val] of Object.entries(headerData)) {
        if (
          key.startsWith('__') ||
          key.toLowerCase() === 'id' ||
          key.toLowerCase() === 'instanceid'
        ) {
          continue;
        }
        const formattedLabel = key
          .replace(/([A-Z])/g, ' $1')
          .replace(/_/g, ' ')
          .trim();
        const res = resolveFieldValue(key, formattedLabel, undefined);
        details.push({
          key,
          label: formattedLabel,
          value: res.displayVal,
          isEmployee: res.isEmployee,
          isClient: res.isClient,
          isDepartment: res.isDepartment,
        });
      }
    }

    return details;
  }, [headerData, schemaList, employeeMap, clientMap, clientContactMap, clientCompanyMap, departmentMap, taskRow]);

  const instanceId = isTracked
    ? allocatedRow?.instanceId
    : taskRow?.instanceId || taskRow?.instance?.id || taskRow?.id;

  const shortInstanceId = instanceId ? instanceId.substring(0, 8).toUpperCase() : '';

  // Status computation - normalize status so Allocated Tasks matches My Actions
  const rawStatus = useMemo(() => {
    if (isTracked) {
      const s = String(allocatedRow?.myStatus || allocatedRow?.instanceStatus || 'PENDING').toUpperCase();
      if (s === 'PENDING_WITH_ME') return 'PENDING';
      if (s === 'PENDING_ON_OTHERS') return 'IN_PROGRESS';
      return s;
    }
    return String(taskRow?.status || 'PENDING').toUpperCase();
  }, [isTracked, allocatedRow?.myStatus, allocatedRow?.instanceStatus, taskRow?.status]);

  // Planned Date & SLA countdown - Memoized
  const plannedDate = isTracked
    ? allocatedRow?.myPendingTask?.plannedDate || allocatedRow?.lastActivityAt
    : taskRow?.plannedDate || taskRow?.createdAt;

  const timeLeft = useMemo(() => getTimeLeft(plannedDate), [plannedDate]);

  const formattedDate = useMemo(() => {
    if (!plannedDate) return 'No date';
    try {
      const d = new Date(plannedDate);
      return d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      });
    } catch {
      return 'No date';
    }
  }, [plannedDate]);

  // Status Badge Rendering - Memoized
  const statusBadge = useMemo(() => {
    let bg = isDark ? 'rgba(249, 115, 22, 0.12)' : '#fff7ed';
    let text = isDark ? '#fb923c' : '#c2410c';
    let label = 'PENDING';

    if (rawStatus === 'COMPLETED') {
      bg = isDark ? 'rgba(34, 197, 94, 0.15)' : '#dcfce7';
      text = isDark ? '#4ade80' : '#15803d';
      label = 'COMPLETED';
    } else if (rawStatus === 'IN_PROGRESS') {
      bg = isDark ? 'rgba(59, 130, 246, 0.15)' : '#dbeafe';
      text = isDark ? '#60a5fa' : '#1d4ed8';
      label = 'IN PROGRESS';
    } else if (rawStatus === 'CANCELLED') {
      bg = isDark ? 'rgba(239, 68, 68, 0.15)' : '#fee2e2';
      text = isDark ? '#f87171' : '#b91c1c';
      label = 'CANCELLED';
    } else {
      bg = isDark ? 'rgba(249, 115, 22, 0.16)' : '#ffedd5';
      text = Brand.orange;
      label = 'PENDING';
    }

    return (
      <View style={[styles.badge, { backgroundColor: bg }]}>
        <Text style={[styles.badgeText, { color: text }]}>{label}</Text>
      </View>
    );
  }, [rawStatus, isDark]);

  const canExecute = isTracked
    ? Boolean(allocatedRow?.myPendingTask?.id)
    : rawStatus !== 'COMPLETED' && rawStatus !== 'CANCELLED';

  const handleExecutePress = useCallback(() => {
    if (isTracked && allocatedRow?.myPendingTask) {
      onExecute({
        ...allocatedRow.myPendingTask,
        instanceId: allocatedRow.instanceId,
      });
    } else {
      onExecute(taskRow);
    }
  }, [isTracked, allocatedRow, taskRow, onExecute]);

  const handleViewPress = useCallback(() => {
    const tId = isTracked
      ? allocatedRow?.myPendingTask?.id || allocatedRow?.myLastCompletedTask?.id || ''
      : taskRow?.id || '';
    onView(tId, instanceId);
  }, [isTracked, allocatedRow, taskRow, instanceId, onView]);

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: isDark ? '#141414' : '#ffffff',
          borderColor: isDark ? '#262626' : '#e2e8f0',
        },
      ]}
    >
      {/* Top Header Section (Clickable to toggle expand/collapse) */}
      <TouchableOpacity
        onPress={handleToggleExpand}
        activeOpacity={0.7}
        style={styles.cardHeaderTouchable}
      >
        <View style={styles.cardHeaderRow}>
          {/* Chevron Toggle Button */}
          <View
            style={[
              styles.chevronBox,
              {
                backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : '#f1f5f9',
                borderColor: isDark ? '#262626' : '#e2e8f0',
              },
            ]}
          >
            <Feather
              name={isExpanded ? 'chevron-up' : 'chevron-down'}
              size={15}
              color={Brand.orange}
            />
          </View>

          {/* Step Badge */}
          <View style={styles.stepBadge}>
            <Text style={styles.stepBadgeText}>{stepBadgeLabel}</Text>
          </View>

          {/* Title & Template Name */}
          <View style={styles.titleContainer}>
            <Text
              style={[styles.taskTitle, { color: theme.text }]}
              numberOfLines={isExpanded ? undefined : 2}
            >
              {displayTaskName}
            </Text>

            <View style={styles.workflowRow}>
              <Feather name="file-text" size={11} color={theme.textMuted} />
              <Text
                style={[styles.workflowText, { color: theme.textMuted }]}
                numberOfLines={1}
              >
                {workflowName}
              </Text>
              {shortInstanceId ? (
                <Text style={[styles.instanceText, { color: theme.textMuted }]}>
                  • #{shortInstanceId}
                </Text>
              ) : null}
            </View>
          </View>
        </View>
      </TouchableOpacity>

      {/* Expanded Content Details */}
      {isExpanded && (
        <View style={styles.expandedContent}>
          {/* 1. INSTRUCTIONS (if available) */}
          {instructionText ? (
            <View
              style={[
                styles.sectionBlock,
                { borderTopColor: isDark ? '#222222' : '#f1f5f9' },
              ]}
            >
              <Text style={[styles.sectionHeaderLabel, { color: theme.textMuted }]}>
                INSTRUCTIONS
              </Text>
              <Text style={[styles.instructionText, { color: theme.text }]}>
                {instructionText}
              </Text>
            </View>
          ) : null}

          {/* 2. WORKFLOW DETAILS (Pure text layout, NOT in cards) */}
          {workflowDetails.length > 0 ? (
            <View
              style={[
                styles.sectionBlock,
                { borderTopColor: isDark ? '#222222' : '#f1f5f9' },
              ]}
            >
              <Text style={[styles.sectionHeaderLabel, { color: theme.textMuted }]}>
                WORKFLOW DETAILS
              </Text>
              <View style={styles.detailsGrid}>
                {workflowDetails.map((detail) => (
                  <View key={detail.key} style={styles.detailItem}>
                    <Text style={[styles.detailLabel, { color: theme.textMuted }]} numberOfLines={1}>
                      {detail.label.toUpperCase()}
                    </Text>
                    {detail.isEmployee && detail.value !== '-' ? (
                      <View
                        style={[
                          styles.pillBadge,
                          {
                            backgroundColor: isDark
                              ? 'rgba(99, 102, 241, 0.16)'
                              : '#eef2ff',
                          },
                        ]}
                      >
                        <Feather
                          name="user"
                          size={11}
                          color={isDark ? '#a5b4fc' : '#4f46e5'}
                        />
                        <Text
                          style={[
                            styles.pillBadgeText,
                            { color: isDark ? '#a5b4fc' : '#4338ca' },
                          ]}
                          numberOfLines={1}
                        >
                          {detail.value}
                        </Text>
                      </View>
                    ) : detail.isClient && detail.value !== '-' ? (
                      <View
                        style={[
                          styles.pillBadge,
                          {
                            backgroundColor: isDark
                              ? 'rgba(16, 185, 129, 0.16)'
                              : '#ecfdf5',
                          },
                        ]}
                      >
                        <Feather
                          name="briefcase"
                          size={11}
                          color={isDark ? '#6ee7b7' : '#059669'}
                        />
                        <Text
                          style={[
                            styles.pillBadgeText,
                            { color: isDark ? '#6ee7b7' : '#047857' },
                          ]}
                          numberOfLines={1}
                        >
                          {detail.value}
                        </Text>
                      </View>
                    ) : detail.isDepartment && detail.value !== '-' ? (
                      <View
                        style={[
                          styles.pillBadge,
                          {
                            backgroundColor: isDark
                              ? 'rgba(139, 92, 246, 0.16)'
                              : '#f5f3ff',
                          },
                        ]}
                      >
                        <Feather
                          name="layers"
                          size={11}
                          color={isDark ? '#c4b5fd' : '#7c3aed'}
                        />
                        <Text
                          style={[
                            styles.pillBadgeText,
                            { color: isDark ? '#c4b5fd' : '#6d28d9' },
                          ]}
                          numberOfLines={1}
                        >
                          {detail.value}
                        </Text>
                      </View>
                    ) : (
                      <Text style={[styles.detailValue, { color: theme.text }]}>
                        {detail.value}
                      </Text>
                    )}
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          {/* 3. DEADLINE & STATUS */}
          <View
            style={[
              styles.sectionBlock,
              { borderTopColor: isDark ? '#222222' : '#f1f5f9' },
            ]}
          >
            <Text style={[styles.sectionHeaderLabel, { color: theme.textMuted }]}>
              DEADLINE & STATUS
            </Text>
            <View style={styles.statusRow}>
              <View
                style={[
                  styles.deadlinePill,
                  { backgroundColor: isDark ? '#1e1e1e' : '#f1f5f9' },
                ]}
              >
                <Feather name="clock" size={12} color={theme.textMuted} />
                <Text style={[styles.deadlinePillText, { color: theme.text }]}>
                  {formattedDate}
                </Text>
              </View>

              {timeLeft ? (
                <View
                  style={[
                    styles.slaPill,
                    {
                      backgroundColor: timeLeft.isOverdue
                        ? isDark
                          ? 'rgba(239, 68, 68, 0.15)'
                          : '#fee2e2'
                        : isDark
                          ? 'rgba(59, 130, 246, 0.12)'
                          : '#eff6ff',
                      borderColor: timeLeft.isOverdue
                        ? 'rgba(239, 68, 68, 0.3)'
                        : 'rgba(59, 130, 246, 0.3)',
                    },
                  ]}
                >
                  <Feather
                    name={timeLeft.isOverdue ? 'alert-circle' : 'clock'}
                    size={11}
                    color={
                      timeLeft.isOverdue
                        ? '#ef4444'
                        : isDark
                          ? '#60a5fa'
                          : '#2563eb'
                    }
                  />
                  <Text
                    style={[
                      styles.slaText,
                      {
                        color: timeLeft.isOverdue
                          ? '#ef4444'
                          : isDark
                            ? '#60a5fa'
                            : '#2563eb',
                      },
                    ]}
                  >
                    {timeLeft.text}
                  </Text>
                </View>
              ) : null}

              {statusBadge}
            </View>
          </View>
        </View>
      )}

      {/* When Collapsed: Quick Status & SLA row */}
      {!isExpanded && (
        <View
          style={[
            styles.collapsedMetaRow,
            { borderTopColor: isDark ? '#1f1f1f' : '#f1f5f9' },
          ]}
        >
          <View style={styles.dateCol}>
            <Feather name="clock" size={12} color={Brand.orange} />
            <Text style={[styles.dateText, { color: theme.textMuted }]}>
              {formattedDate}
            </Text>
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            {timeLeft ? (
              <View
                style={[
                  styles.slaPill,
                  {
                    backgroundColor: timeLeft.isOverdue
                      ? isDark
                        ? 'rgba(239, 68, 68, 0.15)'
                        : '#fee2e2'
                      : isDark
                        ? 'rgba(59, 130, 246, 0.12)'
                        : '#eff6ff',
                    borderColor: timeLeft.isOverdue
                      ? 'rgba(239, 68, 68, 0.3)'
                      : 'rgba(59, 130, 246, 0.3)',
                  },
                ]}
              >
                <Feather
                  name={timeLeft.isOverdue ? 'alert-circle' : 'clock'}
                  size={11}
                  color={
                    timeLeft.isOverdue
                      ? '#ef4444'
                      : isDark
                        ? '#60a5fa'
                        : '#2563eb'
                  }
                />
                <Text
                  style={[
                    styles.slaText,
                    {
                      color: timeLeft.isOverdue
                        ? '#ef4444'
                        : isDark
                          ? '#60a5fa'
                          : '#2563eb',
                    },
                  ]}
                >
                  {timeLeft.text}
                </Text>
              </View>
            ) : null}

            {statusBadge}
          </View>
        </View>
      )}

      {/* Action Buttons (VIEW & COMPLETE) */}
      <View style={styles.actionsRow}>
        <TouchableOpacity
          style={[
            styles.btnSecondary,
            {
              backgroundColor: isDark ? '#181818' : '#ffffff',
              borderColor: isDark ? '#333333' : '#cbd5e1',
            },
          ]}
          onPress={handleViewPress}
          activeOpacity={0.7}
        >
          <Feather name="eye" size={14} color={theme.textSecondary} />
          <Text style={[styles.btnSecondaryText, { color: theme.textSecondary }]}>
            VIEW
          </Text>
        </TouchableOpacity>

        {canExecute ? (
          <TouchableOpacity
            style={[styles.btnPrimary, { backgroundColor: Brand.orange }]}
            onPress={handleExecutePress}
            activeOpacity={0.8}
          >
            <Feather name="check-circle" size={15} color="#ffffff" />
            <Text style={styles.btnPrimaryText}>COMPLETE</Text>
          </TouchableOpacity>
        ) : (
          <View
            style={[
              styles.btnCompleted,
              { backgroundColor: isDark ? '#1f1f1f' : '#f8fafc' },
            ]}
          >
            <Feather name="check" size={14} color={theme.textMuted} />
            <Text style={[styles.btnCompletedText, { color: theme.textMuted }]}>
              {rawStatus === 'COMPLETED' ? 'DONE' : 'IN REVIEW'}
            </Text>
          </View>
        )}
      </View>
    </View>
  );
};

export const FmsTaskCard = React.memo(FmsTaskCardComponent);

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  cardHeaderTouchable: {
    marginBottom: 6,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  chevronBox: {
    width: 28,
    height: 28,
    borderRadius: 7,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  stepBadge: {
    backgroundColor: 'rgba(249, 115, 22, 0.12)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(249, 115, 22, 0.25)',
    marginTop: 2,
  },
  stepBadgeText: {
    color: Brand.orange,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  titleContainer: {
    flex: 1,
    minWidth: 0,
  },
  taskTitle: {
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 20,
    marginBottom: 4,
  },
  workflowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flexWrap: 'wrap',
  },
  workflowText: {
    fontSize: 11,
    fontWeight: '600',
  },
  instanceText: {
    fontSize: 11,
    fontWeight: '600',
  },
  expandedContent: {
    marginTop: 4,
  },
  sectionBlock: {
    borderTopWidth: 1,
    paddingTop: 10,
    marginTop: 10,
  },
  sectionHeaderLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  instructionText: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500',
  },
  detailsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 12,
    columnGap: 16,
    paddingVertical: 2,
  },
  detailItem: {
    width: '46%',
    minWidth: 120,
  },
  detailLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  detailValue: {
    fontSize: 13,
    fontWeight: '700',
    lineHeight: 18,
  },
  pillBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 5,
    alignSelf: 'flex-start',
    marginTop: 2,
  },
  pillBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  deadlinePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  deadlinePillText: {
    fontSize: 11,
    fontWeight: '600',
  },
  slaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
  },
  slaText: {
    fontSize: 10,
    fontWeight: '700',
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  collapsedMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    marginBottom: 10,
    flexWrap: 'wrap',
    gap: 8,
  },
  dateCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  dateText: {
    fontSize: 11,
    fontWeight: '600',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 12,
  },
  btnSecondary: {
    flex: 1,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  btnSecondaryText: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  btnPrimary: {
    flex: 1.2,
    height: 40,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    shadowColor: Brand.orange,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  btnPrimaryText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  btnCompleted: {
    flex: 1.2,
    height: 40,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  btnCompletedText: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});
