// Breadcrumb: bas_mobile/src/components/admin/whatsapp/WhatsAppTriageDispatchModal.tsx

import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { hapticFeedback } from '../../../utils/haptics';
import { adminMemoService } from '../memo/adminMemoService';
import { adminDelegationService } from '../delegation/adminDelegationService';
import { adminAppointmentService } from '../appointment/adminAppointmentService';
import { adminVideoService } from '../video/adminVideoService';
import { adminCalendarService } from '../calendar/adminCalendarService';
import { adminHelpService, HELP_CATEGORIES, HELP_PRIORITIES } from '../help/adminHelpService';
import { adminVisitorService } from '../visitor/adminVisitorService';
import { adminParcelService, COURIER_OPTIONS } from '../parcel/adminParcelService';
import { adminOfficeDocService } from '../officedoc/adminOfficeDocService';
import { triageSupportService, whatsappCompanionService } from './whatsappService';
import {
  DispatchedEntityType,
  WA_COLORS,
  WhatsAppAiTriageEventItem,
  extract10Digits,
  formatDisplayPhone,
} from './whatsappTypes';

export type BasDispatchModuleKey = Exclude<
  DispatchedEntityType,
  'IMS_SALES_ORDER' | 'IMS_RFP' | 'IMS_PURCHASE_ORDER'
>;

export interface TriageModuleMeta {
  key: BasDispatchModuleKey;
  label: string;
  shortBtn: string;
  group: string;
  icon: keyof typeof Feather.glyphMap;
}

export const BAS_DISPATCH_MODULES: TriageModuleMeta[] = [
  { key: 'CRM_LEAD', label: 'CRM Lead', shortBtn: 'Lead', group: 'CRM & Client', icon: 'user-plus' },
  { key: 'APPOINTMENT', label: 'Appointment', shortBtn: 'Appt', group: 'CRM & Client', icon: 'calendar' },
  { key: 'CLIENT_COMPLAINT', label: 'Client Complaint', shortBtn: 'Complaint', group: 'CRM & Client', icon: 'alert-triangle' },
  { key: 'WORK_MEMO', label: 'Work Memo', shortBtn: 'Memo', group: 'Operations', icon: 'file-text' },
  { key: 'DELEGATION_TASK', label: 'Delegation Task', shortBtn: 'Task', group: 'Operations', icon: 'check-square' },
  { key: 'HELP_REQUEST', label: 'Help Slip / Ticket', shortBtn: 'Help', group: 'Operations', icon: 'help-circle' },
  { key: 'VIDEO_MEETING', label: 'Video Meeting', shortBtn: 'Zoom', group: 'Meetings', icon: 'video' },
  { key: 'CALENDAR_EVENT', label: 'Calendar Reminder', shortBtn: 'Event', group: 'Meetings', icon: 'clock' },
  { key: 'VISITOR_ENTRY', label: 'Visitor Register', shortBtn: 'Visitor', group: 'Front Desk', icon: 'users' },
  { key: 'PARCEL', label: 'Parcel / Courier', shortBtn: 'Parcel', group: 'Front Desk', icon: 'package' },
  { key: 'OFFICE_DOC', label: 'Office Doc Log', shortBtn: 'Doc', group: 'Front Desk', icon: 'folder' },
];

export interface DispatchLookups {
  employees: any[];
  clients: any[];
  departments: any[];
  workTypes: any[];
}

interface WhatsAppTriageDispatchModalProps {
  visible: boolean;
  moduleKey: BasDispatchModuleKey | null;
  triageItem: WhatsAppAiTriageEventItem | null;
  apiUrl: string;
  token: string | null;
  lookups: DispatchLookups;
  onClose: () => void;
  onCompleted: (summary: string) => void;
}

const toYmd = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const WhatsAppTriageDispatchModal: React.FC<WhatsAppTriageDispatchModalProps> = ({
  visible,
  moduleKey,
  triageItem,
  apiUrl,
  token,
  lookups,
  onClose,
  onCompleted,
}) => {
  const { theme, isDark } = useTheme();
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Shared pre-filled form state
  const [title, setTitle] = useState('');
  const [contactName, setContactName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'>('MEDIUM');
  const [dateStr, setDateStr] = useState(toYmd(new Date()));
  const [timeStr, setTimeStr] = useState('11:00');
  const [locationOrAddress, setLocationOrAddress] = useState('');
  const [selectedClientId, setSelectedClientId] = useState('');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
  const [selectedDeptId, setSelectedDeptId] = useState('');
  const [selectedWorkTypeId, setSelectedWorkTypeId] = useState('');
  const [flow, setFlow] = useState<'INWARD' | 'OUTWARD'>('INWARD');
  const [courierType, setCourierType] = useState('COURIER');
  const [trackingNo, setTrackingNo] = useState('');
  const [helpCategory, setHelpCategory] = useState('GENERAL');
  const [isConfidential, setIsConfidential] = useState(false);
  const [targetType, setTargetType] = useState<'DEPARTMENT' | 'EMPLOYEE'>('DEPARTMENT');

  // Inline lookup picker modal
  const [pickerKind, setPickerKind] = useState<
    'client' | 'employee' | 'department' | 'workType' | 'courier' | null
  >(null);
  const [pickerQuery, setPickerQuery] = useState('');

  const {
    translateY,
    panResponder,
    closeWithAnimation,
    handleBackdropPress,
    handleScroll,
    handleScrollEndDrag,
  } = useBottomSheetDismiss({ visible, onClose });

  const moduleMeta = useMemo(
    () => BAS_DISPATCH_MODULES.find((m) => m.key === moduleKey) || null,
    [moduleKey]
  );

  // Match hints whenever triageItem / moduleKey changes
  useEffect(() => {
    if (!visible || !triageItem || !moduleKey) return;
    setErrorMsg(null);
    const ai = triageItem.aiOutput;

    const rawClient = (ai.client_name || '').trim();
    const safeName =
      rawClient && !rawClient.toLowerCase().includes('finwell')
        ? rawClient
        : triageItem.senderName && !triageItem.senderName.toLowerCase().includes('finwell')
          ? triageItem.senderName
          : 'Inbound Contact';

    const cleanPhone =
      formatDisplayPhone(ai.client_phone) ||
      formatDisplayPhone(triageItem.senderPhone) ||
      extract10Digits(ai.client_phone || triageItem.senderPhone);

    const p10 = extract10Digits(ai.client_phone) || extract10Digits(triageItem.senderPhone);
    const matchedClient = lookups.clients.find((c) => {
      const c10 = extract10Digits(c.phoneNumber || c.phone || c.alternatePhoneNumber);
      if (p10 && c10 === p10) return true;
      const cn = (c.companyName || `${c.firstName || ''} ${c.lastName || ''}`).toLowerCase();
      return rawClient && cn && cn.includes(rawClient.toLowerCase());
    });

    const empHint = (ai.delegated_to_name || ai.complaint_target || '').toLowerCase();
    const matchedEmp = empHint
      ? lookups.employees.find((e) =>
          `${e.firstName || ''} ${e.lastName || ''}`.toLowerCase().includes(empHint)
        )
      : lookups.employees[0];

    const deptHint = (ai.complaint_target || '').toLowerCase();
    const matchedDept = deptHint
      ? lookups.departments.find((d) => (d.name || '').toLowerCase().includes(deptHint))
      : lookups.departments[0];

    setContactName(safeName);
    setCompanyName(matchedClient?.companyName || (rawClient && /\b(pvt|ltd|llp|corp|traders)\b/i.test(rawClient) ? rawClient : ''));
    setPhone(cleanPhone);
    setEmail('');
    setTitle((ai.document_title || ai.summary || 'WhatsApp Task').slice(0, 120));
    setDescription(
      [
        ai.work_or_inquiry_details || ai.summary,
        triageItem.cleanText ? `[Source WhatsApp]: "${triageItem.cleanText}"` : '',
      ]
        .filter(Boolean)
        .join('\n\n')
    );
    setPriority(
      ai.urgency === 'URGENT'
        ? moduleKey === 'HELP_REQUEST'
          ? 'URGENT'
          : 'HIGH'
        : ai.urgency === 'HIGH'
          ? 'HIGH'
          : ai.urgency === 'LOW'
            ? 'LOW'
            : 'MEDIUM'
    );

    const parsedDate = ai.appointment_date || ai.deadline;
    if (parsedDate) {
      const d = new Date(parsedDate);
      if (!Number.isNaN(d.getTime())) {
        setDateStr(toYmd(d));
        setTimeStr(
          `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
        );
      } else {
        setDateStr(toYmd(new Date()));
        setTimeStr('11:00');
      }
    } else {
      setDateStr(toYmd(new Date()));
      setTimeStr('11:00');
    }

    setLocationOrAddress(ai.location_or_address || '');
    setSelectedClientId(matchedClient?.id || lookups.clients[0]?.id || '');
    setSelectedEmployeeId(matchedEmp?.id || lookups.employees[0]?.id || '');
    setSelectedDeptId(matchedDept?.id || lookups.departments[0]?.id || '');
    setSelectedWorkTypeId(lookups.workTypes[0]?.id || '');
    setTrackingNo(ai.tracking_number || '');
    setCourierType(
      ai.courier_name &&
        COURIER_OPTIONS.some((c) => c.toLowerCase() === ai.courier_name?.toLowerCase())
        ? ai.courier_name.toUpperCase()
        : 'COURIER'
    );
    setFlow('INWARD');
    setIsConfidential(false);
    setTargetType(matchedEmp && !matchedDept ? 'EMPLOYEE' : 'DEPARTMENT');
    setHelpCategory('GENERAL');
  }, [visible, triageItem?.id, moduleKey]);

  const pickerItems = useMemo(() => {
    const q = pickerQuery.trim().toLowerCase();
    if (pickerKind === 'client') {
      return lookups.clients
        .map((c) => ({
          id: String(c.id),
          label:
            c.companyName ||
            `${c.firstName || ''} ${c.lastName || ''}`.trim() ||
            'Unnamed Client',
          sub: c.phoneNumber || c.fileNo || '',
        }))
        .filter((x) => !q || x.label.toLowerCase().includes(q) || x.sub.toLowerCase().includes(q));
    }
    if (pickerKind === 'employee') {
      return lookups.employees
        .map((e) => ({
          id: String(e.id),
          label: `${e.firstName || ''} ${e.lastName || ''}`.trim() || e.name || 'Employee',
          sub: e.designation || '',
        }))
        .filter((x) => !q || x.label.toLowerCase().includes(q) || x.sub.toLowerCase().includes(q));
    }
    if (pickerKind === 'department') {
      return lookups.departments
        .map((d) => ({ id: String(d.id), label: d.name || 'Department', sub: '' }))
        .filter((x) => !q || x.label.toLowerCase().includes(q));
    }
    if (pickerKind === 'workType') {
      return lookups.workTypes
        .map((w) => ({ id: String(w.id), label: w.name || 'Work Type', sub: '' }))
        .filter((x) => !q || x.label.toLowerCase().includes(q));
    }
    if (pickerKind === 'courier') {
      return COURIER_OPTIONS.map((c) => ({ id: c, label: c, sub: '' })).filter(
        (x) => !q || x.label.toLowerCase().includes(q)
      );
    }
    return [];
  }, [pickerKind, pickerQuery, lookups]);

  const selectedClientName = useMemo(() => {
    const found = lookups.clients.find((c) => String(c.id) === selectedClientId);
    return found
      ? found.companyName || `${found.firstName || ''} ${found.lastName || ''}`.trim()
      : 'Select Client';
  }, [lookups.clients, selectedClientId]);

  const selectedEmpObj = useMemo(
    () => lookups.employees.find((e) => String(e.id) === selectedEmployeeId) || null,
    [lookups.employees, selectedEmployeeId]
  );

  const selectedEmpName = selectedEmpObj
    ? `${selectedEmpObj.firstName || ''} ${selectedEmpObj.lastName || ''}`.trim()
    : 'Select Staff';

  const selectedDeptName = useMemo(() => {
    const found = lookups.departments.find((d) => String(d.id) === selectedDeptId);
    return found?.name || 'Select Department';
  }, [lookups.departments, selectedDeptId]);

  const selectedWorkTypeName = useMemo(() => {
    const found = lookups.workTypes.find((w) => String(w.id) === selectedWorkTypeId);
    return found?.name || 'Select Work Type';
  }, [lookups.workTypes, selectedWorkTypeId]);

  const buildIsoDateTime = (dStr: string, tStr: string, addHours = 0): string => {
    const cleanDate = /^\d{4}-\d{2}-\d{2}$/.test(dStr.trim()) ? dStr.trim() : toYmd(new Date());
    const cleanTime = /^\d{1,2}:\d{2}$/.test(tStr.trim()) ? tStr.trim() : '11:00';
    const [y, m, day] = cleanDate.split('-').map(Number);
    const [hh, mm] = cleanTime.split(':').map(Number);
    const dt = new Date(y, m - 1, day, (hh || 11) + addHours, mm || 0, 0);
    return Number.isNaN(dt.getTime()) ? new Date().toISOString() : dt.toISOString();
  };

  const handleDispatch = async () => {
    if (!triageItem || !moduleKey || !apiUrl || !token) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      let entityId = '';
      let displayId: string | undefined;
      let label = title.trim() || contactName.trim() || moduleMeta?.label || 'Dispatched Record';

      switch (moduleKey) {
        case 'CRM_LEAD': {
          const created = await triageSupportService.createCrmLead(apiUrl, token, {
            name: contactName.trim() || 'Inbound Prospect',
            companyName: companyName.trim() || undefined,
            phoneNumber: phone.trim() || undefined,
            emailId: email.trim() || undefined,
            status: 'NEW',
            priority: priority === 'URGENT' ? 'HIGH' : priority,
            country: 'India',
            notes: description.trim(),
          });
          entityId = created.id;
          displayId = created.displayId || created.id;
          label = created.name || contactName.trim();
          break;
        }
        case 'WORK_MEMO': {
          const created = await adminMemoService.createMemo(apiUrl, token, {
            clientId: selectedClientId || undefined,
            workTypeId: selectedWorkTypeId || undefined,
            departmentId: selectedDeptId || undefined,
            primaryInChargeId: selectedEmployeeId || undefined,
            description: description.trim() || title.trim(),
            priority: priority === 'URGENT' ? 'HIGH' : priority,
            dueDate: dateStr.trim() || undefined,
            paymentMode: 'PENDING',
            fees: 0,
          });
          entityId = created.id;
          displayId = created.memoNo || undefined;
          label = created.memoNo || title.trim() || 'Work Memo';
          break;
        }
        case 'DELEGATION_TASK': {
          if (!selectedEmployeeId) throw new Error('Please select an assignee staff member.');
          const created = await adminDelegationService.createDelegation(apiUrl, token, {
            title: title.trim() || 'WhatsApp Task',
            description: description.trim(),
            priority: priority === 'URGENT' ? 'HIGH' : priority,
            assigneeId: selectedEmployeeId,
            assigneeIds: [selectedEmployeeId],
            specificDueDate: buildIsoDateTime(dateStr, timeStr),
          });
          entityId = created?.data?.id || created?.id;
          label = created?.data?.title || title.trim();
          break;
        }
        case 'APPOINTMENT': {
          if (!selectedEmployeeId) throw new Error('Please select staff for the appointment.');
          const created = await adminAppointmentService.create(apiUrl, token, {
            title: title.trim() || `Consultation: ${contactName}`,
            description: description.trim(),
            type: 'CONSULTATION',
            priority: priority === 'URGENT' ? 'HIGH' : priority,
            startTime: buildIsoDateTime(dateStr, timeStr, 0),
            endTime: buildIsoDateTime(dateStr, timeStr, 1),
            employeeId: selectedEmployeeId,
            clientId: selectedClientId || null,
            departmentId: selectedDeptId || null,
            location: locationOrAddress.trim() || null,
            guestName: contactName.trim() || null,
            guestPhone: phone.trim() || null,
          });
          entityId = created.id;
          displayId = created.appointmentNo;
          label = created.title || title.trim();
          break;
        }
        case 'VIDEO_MEETING': {
          const participantUserId =
            selectedEmpObj?.user?.id || selectedEmpObj?.userId || selectedEmployeeId;
          const created = await adminVideoService.scheduleMeeting(apiUrl, token, {
            title: title.trim() || `Video Call: ${contactName}`,
            scheduledAt: buildIsoDateTime(dateStr, timeStr),
            participantIds: participantUserId ? [String(participantUserId)] : [],
            sendChatInvite: true,
            timezone: 'Asia/Kolkata',
          });
          entityId = created.id;
          displayId = created.zoomMeetingId || undefined;
          label = created.title || title.trim();
          break;
        }
        case 'CALENDAR_EVENT': {
          const created = await adminCalendarService.createPersonalEvent(apiUrl, {
            title: title.trim() || 'WhatsApp Reminder',
            description: description.trim(),
            startDate: buildIsoDateTime(dateStr, timeStr, 0),
            endDate: buildIsoDateTime(dateStr, timeStr, 1),
            assigneeId: selectedEmployeeId || undefined,
          });
          entityId = created?.id || `cal_${Date.now()}`;
          label = created?.title || title.trim();
          break;
        }
        case 'CLIENT_COMPLAINT': {
          const phone10 = extract10Digits(phone) || '9999999999';
          const created = await triageSupportService.createComplaint(apiUrl, token, {
            clientId: selectedClientId || undefined,
            clientName: contactName.trim() || selectedClientName || 'Client',
            phoneNumber: phone10,
            description: description.trim(),
            targetType,
            targetDeptId: targetType === 'DEPARTMENT' ? selectedDeptId || undefined : undefined,
            targetEmpId: targetType === 'EMPLOYEE' ? selectedEmployeeId || undefined : undefined,
          });
          entityId = created.id;
          displayId = created.ticketNo;
          label = created.clientName || contactName.trim();
          break;
        }
        case 'HELP_REQUEST': {
          const resolverUserId =
            selectedEmpObj?.user?.id || selectedEmpObj?.userId || selectedEmployeeId;
          if (!resolverUserId) throw new Error('Please select a staff resolver.');
          const created = await adminHelpService.createRequest(apiUrl, token, {
            title: title.trim() || 'WhatsApp Help Ticket',
            description: description.trim(),
            category: helpCategory,
            priority,
            resolverId: String(resolverUserId),
            dueDate: buildIsoDateTime(dateStr, timeStr),
          });
          entityId = created.id;
          displayId = created.ticketNumber;
          label = created.title || title.trim();
          break;
        }
        case 'VISITOR_ENTRY': {
          if (!selectedEmployeeId) throw new Error('Please select the host employee.');
          const created = await adminVisitorService.create(apiUrl, token, {
            name: contactName.trim() || 'Visitor',
            mobile: extract10Digits(phone) || phone.trim() || '0000000000',
            company: companyName.trim() || undefined,
            purpose: description.trim() || title.trim(),
            hostId: selectedEmployeeId,
          });
          entityId = created.id;
          label = created.visitor?.name || contactName.trim();
          break;
        }
        case 'PARCEL': {
          const created = await adminParcelService.create(apiUrl, token, {
            flow,
            typeOfPost: courierType,
            trackingNumber: trackingNo.trim() || undefined,
            senderName: flow === 'INWARD' ? contactName.trim() || 'External Sender' : 'Office Desk',
            receiverName: flow === 'INWARD' ? selectedEmpName || 'Office Desk' : contactName.trim(),
            deliveryAddress: locationOrAddress.trim() || undefined,
            cost: 0,
            date: buildIsoDateTime(dateStr, timeStr),
            purpose: description.trim() || title.trim(),
          });
          entityId = created.id;
          displayId = created.trackingNumber || undefined;
          label = `${created.flow} ${created.typeOfPost}`;
          break;
        }
        case 'OFFICE_DOC': {
          const created = await adminOfficeDocService.create(apiUrl, token, {
            flow,
            title: title.trim() || 'WhatsApp Document Log',
            otherParty: contactName.trim() || companyName.trim() || 'Client',
            staffId: selectedEmployeeId || null,
            location: locationOrAddress.trim() || undefined,
            isConfidential,
          });
          entityId = created.id;
          label = created.title || title.trim();
          break;
        }
      }

      if (entityId) {
        await whatsappCompanionService.markTriageConverted(apiUrl, token, triageItem.id, {
          entityType: moduleKey,
          entityId,
          displayId,
          label,
        });
      }

      hapticFeedback.success();
      onCompleted(`${moduleMeta?.label || moduleKey} (${label}) created and linked!`);
      closeWithAnimation();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to dispatch item.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!moduleKey || !triageItem || !moduleMeta) return null;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={closeWithAnimation}>
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={handleBackdropPress}
        />

        <Animated.View
          style={[
            styles.sheet,
            { backgroundColor: theme.surface, transform: [{ translateY }] },
          ]}
        >
          <View
            {...panResponder.panHandlers}
            style={[styles.header, { backgroundColor: WA_COLORS.emeraldDark }]}
          >
            <View style={styles.grabber} />
            <View style={styles.headerRow}>
              <View style={styles.headerLeft}>
                <View style={styles.headerIcon}>
                  <Feather name={moduleMeta.icon} size={17} color="#ffffff" />
                </View>
                <View>
                  <Text style={styles.headerTitle}>Dispatch → {moduleMeta.label}</Text>
                  <Text style={styles.headerSub}>Pre-filled from WhatsApp AI Triage</Text>
                </View>
              </View>
              <TouchableOpacity onPress={closeWithAnimation} style={styles.closeBtn}>
                <Feather name="x" size={18} color="#ffffff" />
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
          >
            {errorMsg && (
              <View style={styles.errorBox}>
                <Feather name="alert-circle" size={15} color="#dc2626" />
                <Text style={styles.errorText}>{errorMsg}</Text>
              </View>
            )}

            {/* Common Title for task-based / log modules */}
            {[
              'DELEGATION_TASK',
              'APPOINTMENT',
              'VIDEO_MEETING',
              'CALENDAR_EVENT',
              'HELP_REQUEST',
              'OFFICE_DOC',
            ].includes(moduleKey) && (
              <View style={styles.fieldGroup}>
                <Text style={[styles.label, { color: theme.textSecondary }]}>TITLE / SUBJECT *</Text>
                <TextInput
                  style={[
                    styles.input,
                    { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text },
                  ]}
                  value={title}
                  onChangeText={setTitle}
                  placeholder="Enter subject..."
                  placeholderTextColor={theme.textMuted}
                />
              </View>
            )}

            {/* Contact Name & Phone */}
            {[
              'CRM_LEAD',
              'CLIENT_COMPLAINT',
              'VISITOR_ENTRY',
              'PARCEL',
              'OFFICE_DOC',
              'APPOINTMENT',
            ].includes(moduleKey) && (
              <View style={styles.row2}>
                <View style={{ flex: 1, gap: 5 }}>
                  <Text style={[styles.label, { color: theme.textSecondary }]}>
                    {moduleKey === 'OFFICE_DOC' ? 'OTHER PARTY' : 'CONTACT / PARTY'}
                  </Text>
                  <TextInput
                    style={[
                      styles.input,
                      {
                        backgroundColor: theme.inputBg,
                        borderColor: theme.border,
                        color: theme.text,
                      },
                    ]}
                    value={contactName}
                    onChangeText={setContactName}
                  />
                </View>
                {['CRM_LEAD', 'CLIENT_COMPLAINT', 'VISITOR_ENTRY', 'APPOINTMENT'].includes(
                  moduleKey
                ) && (
                  <View style={{ flex: 1, gap: 5 }}>
                    <Text style={[styles.label, { color: theme.textSecondary }]}>PHONE</Text>
                    <TextInput
                      style={[
                        styles.input,
                        {
                          backgroundColor: theme.inputBg,
                          borderColor: theme.border,
                          color: theme.text,
                        },
                      ]}
                      value={phone}
                      onChangeText={setPhone}
                      keyboardType="phone-pad"
                    />
                  </View>
                )}
              </View>
            )}

            {/* Company Name */}
            {['CRM_LEAD', 'VISITOR_ENTRY'].includes(moduleKey) && (
              <View style={styles.fieldGroup}>
                <Text style={[styles.label, { color: theme.textSecondary }]}>COMPANY NAME</Text>
                <TextInput
                  style={[
                    styles.input,
                    { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text },
                  ]}
                  value={companyName}
                  onChangeText={setCompanyName}
                  placeholder="Optional company..."
                  placeholderTextColor={theme.textMuted}
                />
              </View>
            )}

            {/* Client Picker */}
            {['WORK_MEMO', 'APPOINTMENT', 'CLIENT_COMPLAINT'].includes(moduleKey) && (
              <View style={styles.fieldGroup}>
                <Text style={[styles.label, { color: theme.textSecondary }]}>LINKED CLIENT</Text>
                <TouchableOpacity
                  onPress={() => {
                    setPickerQuery('');
                    setPickerKind('client');
                  }}
                  style={[
                    styles.pickerBtn,
                    { backgroundColor: theme.inputBg, borderColor: theme.border },
                  ]}
                >
                  <Text style={[styles.pickerBtnText, { color: theme.text }]} numberOfLines={1}>
                    {selectedClientName}
                  </Text>
                  <Feather name="chevron-down" size={16} color={theme.textSecondary} />
                </TouchableOpacity>
              </View>
            )}

            {/* WorkType + Department for Work Memo / Complaint */}
            {moduleKey === 'WORK_MEMO' && (
              <View style={styles.fieldGroup}>
                <Text style={[styles.label, { color: theme.textSecondary }]}>WORK TYPE</Text>
                <TouchableOpacity
                  onPress={() => {
                    setPickerQuery('');
                    setPickerKind('workType');
                  }}
                  style={[
                    styles.pickerBtn,
                    { backgroundColor: theme.inputBg, borderColor: theme.border },
                  ]}
                >
                  <Text style={[styles.pickerBtnText, { color: theme.text }]} numberOfLines={1}>
                    {selectedWorkTypeName}
                  </Text>
                  <Feather name="chevron-down" size={16} color={theme.textSecondary} />
                </TouchableOpacity>
              </View>
            )}

            {moduleKey === 'CLIENT_COMPLAINT' && (
              <View style={styles.fieldGroup}>
                <Text style={[styles.label, { color: theme.textSecondary }]}>ASSIGN TARGET</Text>
                <View style={styles.row2}>
                  {(['DEPARTMENT', 'EMPLOYEE'] as const).map((t) => (
                    <TouchableOpacity
                      key={t}
                      onPress={() => setTargetType(t)}
                      style={[
                        styles.chipBtn,
                        {
                          borderColor: targetType === t ? WA_COLORS.emerald : theme.border,
                          backgroundColor:
                            targetType === t ? 'rgba(5,150,105,0.12)' : theme.inputBg,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.chipBtnText,
                          { color: targetType === t ? WA_COLORS.emerald : theme.textSecondary },
                        ]}
                      >
                        {t}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}

            {(['WORK_MEMO', 'APPOINTMENT'].includes(moduleKey) ||
              (moduleKey === 'CLIENT_COMPLAINT' && targetType === 'DEPARTMENT')) && (
              <View style={styles.fieldGroup}>
                <Text style={[styles.label, { color: theme.textSecondary }]}>DEPARTMENT</Text>
                <TouchableOpacity
                  onPress={() => {
                    setPickerQuery('');
                    setPickerKind('department');
                  }}
                  style={[
                    styles.pickerBtn,
                    { backgroundColor: theme.inputBg, borderColor: theme.border },
                  ]}
                >
                  <Text style={[styles.pickerBtnText, { color: theme.text }]} numberOfLines={1}>
                    {selectedDeptName}
                  </Text>
                  <Feather name="chevron-down" size={16} color={theme.textSecondary} />
                </TouchableOpacity>
              </View>
            )}

            {/* Staff / Assignee Picker */}
            {([
              'WORK_MEMO',
              'DELEGATION_TASK',
              'APPOINTMENT',
              'VIDEO_MEETING',
              'CALENDAR_EVENT',
              'HELP_REQUEST',
              'VISITOR_ENTRY',
              'PARCEL',
              'OFFICE_DOC',
            ].includes(moduleKey) ||
              (moduleKey === 'CLIENT_COMPLAINT' && targetType === 'EMPLOYEE')) && (
              <View style={styles.fieldGroup}>
                <Text style={[styles.label, { color: theme.textSecondary }]}>
                  {moduleKey === 'VISITOR_ENTRY'
                    ? 'HOST STAFF *'
                    : moduleKey === 'HELP_REQUEST'
                      ? 'RESOLVER STAFF *'
                      : 'ASSIGNED STAFF'}
                </Text>
                <TouchableOpacity
                  onPress={() => {
                    setPickerQuery('');
                    setPickerKind('employee');
                  }}
                  style={[
                    styles.pickerBtn,
                    { backgroundColor: theme.inputBg, borderColor: theme.border },
                  ]}
                >
                  <Text style={[styles.pickerBtnText, { color: theme.text }]} numberOfLines={1}>
                    {selectedEmpName}
                  </Text>
                  <Feather name="chevron-down" size={16} color={theme.textSecondary} />
                </TouchableOpacity>
              </View>
            )}

            {/* Inward/Outward Flow for Parcel / OfficeDoc */}
            {['PARCEL', 'OFFICE_DOC'].includes(moduleKey) && (
              <View style={styles.fieldGroup}>
                <Text style={[styles.label, { color: theme.textSecondary }]}>FLOW</Text>
                <View style={styles.row2}>
                  {(['INWARD', 'OUTWARD'] as const).map((fl) => (
                    <TouchableOpacity
                      key={fl}
                      onPress={() => setFlow(fl)}
                      style={[
                        styles.chipBtn,
                        {
                          borderColor: flow === fl ? WA_COLORS.emerald : theme.border,
                          backgroundColor: flow === fl ? 'rgba(5,150,105,0.12)' : theme.inputBg,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.chipBtnText,
                          { color: flow === fl ? WA_COLORS.emerald : theme.textSecondary },
                        ]}
                      >
                        {fl}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}

            {moduleKey === 'PARCEL' && (
              <View style={styles.row2}>
                <View style={{ flex: 1, gap: 5 }}>
                  <Text style={[styles.label, { color: theme.textSecondary }]}>COURIER TYPE</Text>
                  <TouchableOpacity
                    onPress={() => {
                      setPickerQuery('');
                      setPickerKind('courier');
                    }}
                    style={[
                      styles.pickerBtn,
                      { backgroundColor: theme.inputBg, borderColor: theme.border },
                    ]}
                  >
                    <Text style={[styles.pickerBtnText, { color: theme.text }]} numberOfLines={1}>
                      {courierType}
                    </Text>
                    <Feather name="chevron-down" size={15} color={theme.textSecondary} />
                  </TouchableOpacity>
                </View>
                <View style={{ flex: 1, gap: 5 }}>
                  <Text style={[styles.label, { color: theme.textSecondary }]}>DOCKET / AWB</Text>
                  <TextInput
                    style={[
                      styles.input,
                      {
                        backgroundColor: theme.inputBg,
                        borderColor: theme.border,
                        color: theme.text,
                      },
                    ]}
                    value={trackingNo}
                    onChangeText={setTrackingNo}
                    placeholder="Tracking ID..."
                    placeholderTextColor={theme.textMuted}
                  />
                </View>
              </View>
            )}

            {moduleKey === 'HELP_REQUEST' && (
              <View style={styles.fieldGroup}>
                <Text style={[styles.label, { color: theme.textSecondary }]}>HELP CATEGORY</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <View style={{ flexDirection: 'row', gap: 6 }}>
                    {HELP_CATEGORIES.map((c) => (
                      <TouchableOpacity
                        key={c.key}
                        onPress={() => setHelpCategory(c.key)}
                        style={[
                          styles.chipBtnSmall,
                          {
                            borderColor:
                              helpCategory === c.key ? WA_COLORS.emerald : theme.border,
                            backgroundColor:
                              helpCategory === c.key ? 'rgba(5,150,105,0.12)' : theme.inputBg,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.chipBtnText,
                            {
                              color:
                                helpCategory === c.key ? WA_COLORS.emerald : theme.textSecondary,
                            },
                          ]}
                        >
                          {c.label}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </ScrollView>
              </View>
            )}

            {moduleKey === 'OFFICE_DOC' && (
              <View style={styles.switchRow}>
                <Text style={[styles.switchLabel, { color: theme.text }]}>
                  Mark as Confidential Document
                </Text>
                <Switch
                  value={isConfidential}
                  onValueChange={setIsConfidential}
                  trackColor={{ false: '#cbd5e1', true: WA_COLORS.emerald }}
                />
              </View>
            )}

            {/* Date & Time */}
            {[
              'WORK_MEMO',
              'DELEGATION_TASK',
              'APPOINTMENT',
              'VIDEO_MEETING',
              'CALENDAR_EVENT',
              'HELP_REQUEST',
              'PARCEL',
            ].includes(moduleKey) && (
              <View style={styles.row2}>
                <View style={{ flex: 1, gap: 5 }}>
                  <Text style={[styles.label, { color: theme.textSecondary }]}>
                    DATE (YYYY-MM-DD)
                  </Text>
                  <TextInput
                    style={[
                      styles.input,
                      {
                        backgroundColor: theme.inputBg,
                        borderColor: theme.border,
                        color: theme.text,
                      },
                    ]}
                    value={dateStr}
                    onChangeText={setDateStr}
                  />
                </View>
                <View style={{ flex: 1, gap: 5 }}>
                  <Text style={[styles.label, { color: theme.textSecondary }]}>TIME (HH:MM)</Text>
                  <TextInput
                    style={[
                      styles.input,
                      {
                        backgroundColor: theme.inputBg,
                        borderColor: theme.border,
                        color: theme.text,
                      },
                    ]}
                    value={timeStr}
                    onChangeText={setTimeStr}
                  />
                </View>
              </View>
            )}

            {/* Location / Address */}
            {['APPOINTMENT', 'PARCEL', 'OFFICE_DOC'].includes(moduleKey) && (
              <View style={styles.fieldGroup}>
                <Text style={[styles.label, { color: theme.textSecondary }]}>
                  {moduleKey === 'PARCEL' ? 'DELIVERY ADDRESS' : 'LOCATION / CABINET'}
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text },
                  ]}
                  value={locationOrAddress}
                  onChangeText={setLocationOrAddress}
                  placeholder="Optional location..."
                  placeholderTextColor={theme.textMuted}
                />
              </View>
            )}

            {/* Priority */}
            {['CRM_LEAD', 'WORK_MEMO', 'DELEGATION_TASK', 'APPOINTMENT', 'HELP_REQUEST'].includes(
              moduleKey
            ) && (
              <View style={styles.fieldGroup}>
                <Text style={[styles.label, { color: theme.textSecondary }]}>PRIORITY</Text>
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  {(moduleKey === 'HELP_REQUEST'
                    ? HELP_PRIORITIES.map((p) => p.key)
                    : ['LOW', 'MEDIUM', 'HIGH']
                  ).map((p) => (
                    <TouchableOpacity
                      key={p}
                      onPress={() => setPriority(p as any)}
                      style={[
                        styles.chipBtn,
                        {
                          borderColor: priority === p ? WA_COLORS.emerald : theme.border,
                          backgroundColor: priority === p ? 'rgba(5,150,105,0.12)' : theme.inputBg,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.chipBtnText,
                          { color: priority === p ? WA_COLORS.emerald : theme.textSecondary },
                        ]}
                      >
                        {p}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}

            {/* Description / Notes */}
            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>
                DETAILS / WHATSAPP CONTEXT
              </Text>
              <TextInput
                style={[
                  styles.textArea,
                  {
                    backgroundColor: theme.inputBg,
                    borderColor: theme.border,
                    color: theme.text,
                  },
                ]}
                value={description}
                onChangeText={setDescription}
                multiline
              />
            </View>

            <TouchableOpacity
              disabled={submitting}
              onPress={handleDispatch}
              style={[
                styles.submitBtn,
                { backgroundColor: WA_COLORS.emerald, opacity: submitting ? 0.6 : 1 },
              ]}
            >
              {submitting ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <>
                  <Feather name="check-circle" size={16} color="#ffffff" />
                  <Text style={styles.submitBtnText}>Create {moduleMeta.label} & Link</Text>
                </>
              )}
            </TouchableOpacity>
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>

      {/* Nested Selection Sheet */}
      <Modal
        visible={Boolean(pickerKind)}
        transparent
        animationType="fade"
        onRequestClose={() => setPickerKind(null)}
      >
        <View style={styles.pickerBackdrop}>
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={() => setPickerKind(null)}
          />
          <View style={[styles.pickerSheet, { backgroundColor: theme.surface }]}>
            <View style={[styles.pickerHeader, { borderBottomColor: theme.border }]}>
              <Text style={[styles.pickerHeaderTitle, { color: theme.text }]}>
                Select {pickerKind}
              </Text>
              <TouchableOpacity onPress={() => setPickerKind(null)}>
                <Feather name="x" size={18} color={theme.textSecondary} />
              </TouchableOpacity>
            </View>
            <View style={{ padding: 10 }}>
              <TextInput
                style={[
                  styles.input,
                  { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text },
                ]}
                placeholder="Search..."
                placeholderTextColor={theme.textMuted}
                value={pickerQuery}
                onChangeText={setPickerQuery}
              />
            </View>
            <FlatList
              data={pickerItems}
              keyExtractor={(item) => item.id}
              style={{ maxHeight: 340 }}
              renderItem={({ item }) => (
                <TouchableOpacity
                  onPress={() => {
                    if (pickerKind === 'client') setSelectedClientId(item.id);
                    if (pickerKind === 'employee') setSelectedEmployeeId(item.id);
                    if (pickerKind === 'department') setSelectedDeptId(item.id);
                    if (pickerKind === 'workType') setSelectedWorkTypeId(item.id);
                    if (pickerKind === 'courier') setCourierType(item.id);
                    setPickerKind(null);
                  }}
                  style={[styles.pickerRow, { borderBottomColor: theme.border }]}
                >
                  <Text style={[styles.pickerRowTitle, { color: theme.text }]}>{item.label}</Text>
                  {item.sub ? (
                    <Text style={[styles.pickerRowSub, { color: theme.textSecondary }]}>
                      {item.sub}
                    </Text>
                  ) : null}
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '92%',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    overflow: 'hidden',
  },
  header: {
    paddingTop: 8,
    paddingBottom: 14,
    paddingHorizontal: 16,
  },
  grabber: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.45)',
    alignSelf: 'center',
    marginBottom: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
  headerSub: {
    color: '#d1fae5',
    fontSize: 11,
  },
  closeBtn: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  content: {
    padding: 16,
    paddingBottom: Platform.OS === 'ios' ? 36 : 24,
    gap: 12,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 10,
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fecaca',
  },
  errorText: {
    flex: 1,
    color: '#b91c1c',
    fontSize: 12,
  },
  fieldGroup: {
    gap: 5,
  },
  row2: {
    flexDirection: 'row',
    gap: 10,
  },
  label: {
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  input: {
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 11,
    fontSize: 13,
  },
  textArea: {
    minHeight: 84,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 9,
    fontSize: 13,
    textAlignVertical: 'top',
  },
  pickerBtn: {
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  pickerBtnText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
  },
  chipBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1.2,
    alignItems: 'center',
  },
  chipBtnSmall: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 9,
    borderWidth: 1.2,
  },
  chipBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  switchLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  submitBtn: {
    height: 45,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
  },
  submitBtnText: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '700',
  },
  pickerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'flex-end',
  },
  pickerSheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: Platform.OS === 'ios' ? 28 : 14,
    overflow: 'hidden',
  },
  pickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  pickerHeaderTitle: {
    fontSize: 14,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  pickerRow: {
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  pickerRowTitle: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  pickerRowSub: {
    fontSize: 11.5,
    marginTop: 1,
  },
});
