// Breadcrumb: bas_mobile/src/components/admin/appointment/AdminAppointmentCard.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { hapticFeedback } from '../../../utils/haptics';
import {
  Appointment,
  getAppointmentStatusTheme,
  getAppointmentPriorityTheme,
  getAppointmentTypeTheme,
  formatAppointmentDate,
  formatAppointmentTimeRange,
  isTodayAppointment,
} from './adminAppointmentService';

export interface AdminAppointmentCardProps {
  appointment: Appointment;
  canEdit?: boolean;
  canDelete?: boolean;
  onPress: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
}

export const AdminAppointmentCard: React.FC<AdminAppointmentCardProps> = ({
  appointment,
  canEdit = true,
  canDelete = true,
  onPress,
  onEdit,
  onDelete,
}) => {
  const { isDark } = useTheme();
  const statusTheme = getAppointmentStatusTheme(appointment.status);
  const priorityTheme = getAppointmentPriorityTheme(appointment.priority);
  const typeTheme = getAppointmentTypeTheme(appointment.type);
  const isToday = isTodayAppointment(appointment.startTime);

  // Counterparty display (Client Company or Guest)
  const partyName =
    appointment.client?.companyName ||
    appointment.guestName ||
    (appointment.guestCompany ? `${appointment.guestCompany}` : 'General / Internal');

  // Staff display
  const staff = appointment.employee;
  const staffFullName = staff
    ? `${staff.firstName || ''} ${staff.lastName || ''}`.trim()
    : 'Unassigned';
  const staffDesignation = staff?.designation || staff?.department?.name || null;

  const dateStr = formatAppointmentDate(appointment.startTime);
  const timeRange = formatAppointmentTimeRange(
    appointment.startTime,
    appointment.endTime
  );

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
      {/* Top Header: Status Icon + Appointment Info (Clicking opens details) + Status/Priority Badges */}
      <View style={styles.topRow}>
        <TouchableOpacity
          style={styles.headerLeftTouchable}
          onPress={() => {
            hapticFeedback.selection();
            onPress();
          }}
          activeOpacity={0.7}
        >
          {/* Status Icon Box 42x42 matching Users, Office Docs & Department */}
          <View
            style={[
              styles.iconBox,
              {
                backgroundColor: isDark
                  ? statusTheme.bgColorDark
                  : statusTheme.bgColorLight,
                borderColor: isDark
                  ? statusTheme.borderColorDark
                  : statusTheme.borderColorLight,
              },
            ]}
          >
            <Feather
              name={statusTheme.icon}
              size={18}
              color={statusTheme.color}
            />
          </View>

          <View style={styles.docInfoCol}>
            {/* Appointment Title & Chevron - clicking opens details */}
            <View style={styles.nameRow}>
              <Text
                style={[
                  styles.fullName,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
                numberOfLines={1}
              >
                {appointment.title}
              </Text>
              <Feather
                name="chevron-right"
                size={14}
                color={isDark ? '#6b7280' : '#94a3b8'}
                style={{ marginLeft: 3, marginTop: 2 }}
              />
            </View>

            {/* Counterparty / Client Row */}
            <Text
              style={[
                styles.partyText,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
              numberOfLines={1}
            >
              {appointment.client ? 'Client: ' : appointment.guestName ? 'Guest: ' : 'Party: '}
              <Text style={{ fontWeight: '600', color: isDark ? '#e2e8f0' : '#334155' }}>
                {partyName}
              </Text>
            </Text>

            {/* Staff / Designation Subtext */}
            <Text
              style={[
                styles.metaSubtext,
                { color: isDark ? '#d4d4d4' : '#475569' },
              ]}
              numberOfLines={1}
            >
              {staffFullName}
              {staffDesignation ? ` • ${staffDesignation}` : ''}
            </Text>
          </View>
        </TouchableOpacity>

        {/* Badges on Right: Status pill + Priority pill */}
        <View style={styles.badgesCol}>
          <View
            style={[
              styles.flowBadge,
              {
                backgroundColor: isDark
                  ? statusTheme.bgColorDark
                  : statusTheme.bgColorLight,
                borderColor: isDark
                  ? statusTheme.borderColorDark
                  : statusTheme.borderColorLight,
              },
            ]}
          >
            <Feather
              name={statusTheme.icon}
              size={9.5}
              color={statusTheme.color}
              style={{ marginRight: 3 }}
            />
            <Text style={[styles.flowBadgeText, { color: statusTheme.color }]}>
              {statusTheme.label}
            </Text>
          </View>

          {/* Priority Badge if High or Critical */}
          {(appointment.priority === 'HIGH' ||
            appointment.priority === 'CRITICAL') && (
            <View
              style={[
                styles.priorityBadge,
                {
                  backgroundColor: isDark
                    ? priorityTheme.bgColorDark
                    : priorityTheme.bgColorLight,
                  borderColor: isDark
                    ? priorityTheme.borderColorDark
                    : priorityTheme.borderColorLight,
                },
              ]}
            >
              <Feather
                name="alert-circle"
                size={9}
                color={priorityTheme.color}
                style={{ marginRight: 2 }}
              />
              <Text
                style={[
                  styles.priorityText,
                  { color: priorityTheme.color },
                ]}
              >
                {priorityTheme.label}
              </Text>
            </View>
          )}

          {/* Today tag if appointment is today */}
          {isToday && (
            <View
              style={[
                styles.todayBadge,
                {
                  backgroundColor: isDark
                    ? 'rgba(6, 182, 212, 0.15)'
                    : '#ecfeff',
                  borderColor: isDark
                    ? 'rgba(6, 182, 212, 0.35)'
                    : '#a5f3fc',
                },
              ]}
            >
              <Text style={styles.todayText}>TODAY</Text>
            </View>
          )}
        </View>
      </View>

      {/* Pill Tags Row (Clickable to open details as well) */}
      <TouchableOpacity
        style={styles.tagsRow}
        onPress={() => {
          hapticFeedback.selection();
          onPress();
        }}
        activeOpacity={0.8}
      >
        {/* Date & Time Pill */}
        <View
          style={[
            styles.tagPill,
            {
              backgroundColor: isDark ? '#1f1f1f' : '#f8fafc',
              borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
            },
          ]}
        >
          <Feather
            name="calendar"
            size={10.5}
            color={isDark ? '#8c8c8c' : '#64748b'}
            style={{ marginRight: 4 }}
          />
          <Text
            style={[
              styles.tagPillText,
              { color: isDark ? '#a3a3a3' : '#64748b' },
            ]}
          >
            {dateStr} • {timeRange}
          </Text>
        </View>

        {/* Appointment Type Pill */}
        <View
          style={[
            styles.tagPill,
            {
              backgroundColor: isDark
                ? 'rgba(99, 102, 241, 0.10)'
                : '#eef2ff',
              borderColor: isDark
                ? 'rgba(99, 102, 241, 0.25)'
                : '#c7d2fe',
            },
          ]}
        >
          <Feather
            name={typeTheme.icon}
            size={10.5}
            color="#6366f1"
            style={{ marginRight: 4 }}
          />
          <Text style={[styles.tagPillText, { color: '#6366f1' }]}>
            {typeTheme.label}
          </Text>
        </View>

        {/* Location or Virtual Pill */}
        {appointment.location ? (
          <View
            style={[
              styles.tagPill,
              {
                backgroundColor: isDark ? '#1f1f1f' : '#f8fafc',
                borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
              },
            ]}
          >
            <Feather
              name="map-pin"
              size={10.5}
              color={isDark ? '#8c8c8c' : '#64748b'}
              style={{ marginRight: 4 }}
            />
            <Text
              style={[
                styles.tagPillText,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
              numberOfLines={1}
            >
              {appointment.location}
            </Text>
          </View>
        ) : appointment.meetingLink ? (
          <View
            style={[
              styles.tagPill,
              {
                backgroundColor: isDark
                  ? 'rgba(16, 185, 129, 0.10)'
                  : '#ecfdf5',
                borderColor: isDark
                  ? 'rgba(16, 185, 129, 0.25)'
                  : '#a7f3d0',
              },
            ]}
          >
            <Feather
              name="video"
              size={10.5}
              color="#10b981"
              style={{ marginRight: 4 }}
            />
            <Text style={[styles.tagPillText, { color: '#10b981' }]}>
              Virtual Meet
            </Text>
          </View>
        ) : null}
      </TouchableOpacity>

      {/* Bottom Action Buttons Row: Edit and Delete only (matching AdminOfficeDocCard & AdminUserCard) */}
      <View
        style={[
          styles.actionRow,
          {
            borderTopColor: isDark ? '#1f1f1f' : '#f1f5f9',
          },
        ]}
      >
        {canEdit && onEdit && (
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => {
              hapticFeedback.selection();
              onEdit();
            }}
            activeOpacity={0.7}
          >
            <Feather name="edit-2" size={13} color={Brand.orange} />
            <Text style={[styles.actionBtnText, { color: Brand.orange }]}>
              Edit
            </Text>
          </TouchableOpacity>
        )}

        {canEdit && onEdit && canDelete && onDelete && (
          <View
            style={[
              styles.actionDivider,
              { backgroundColor: isDark ? '#262626' : '#e2e8f0' },
            ]}
          />
        )}

        {canDelete && onDelete && (
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => {
              hapticFeedback.selection();
              onDelete();
            }}
            activeOpacity={0.7}
          >
            <Feather name="trash-2" size={13} color="#ef4444" />
            <Text style={[styles.actionBtnText, { color: '#ef4444' }]}>
              Delete
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  headerLeftTouchable: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginRight: 8,
  },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  docInfoCol: {
    flex: 1,
    gap: 2,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  fullName: {
    fontSize: 14.5,
    fontWeight: '700',
    flexShrink: 1,
    letterSpacing: -0.2,
  },
  partyText: {
    fontSize: 12.5,
    marginTop: 1,
  },
  metaSubtext: {
    fontSize: 11.5,
    fontWeight: '500',
    marginTop: 1,
  },
  badgesCol: {
    alignItems: 'flex-end',
    gap: 4,
  },
  flowBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 6,
    borderWidth: 1,
  },
  flowBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  priorityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
    borderWidth: 1,
  },
  priorityText: {
    fontSize: 9.5,
    fontWeight: '700',
  },
  todayBadge: {
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 4,
    borderWidth: 1,
  },
  todayText: {
    fontSize: 8.5,
    fontWeight: '800',
    color: '#0891b2',
    letterSpacing: 0.3,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  tagPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 6,
    borderWidth: 1,
  },
  tagPillText: {
    fontSize: 11,
    fontWeight: '500',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    paddingTop: 10,
    marginTop: 2,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 4,
  },
  actionBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  actionDivider: {
    width: 1,
    height: 14,
  },
});
