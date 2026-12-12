// Breadcrumb: bas_mobile/src/components/admin/grievance/AdminGrievanceCard.tsx

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import {
  AdminGrievance,
  adminGrievanceService,
} from './adminGrievanceService';
import { hapticFeedback } from '../../../utils/haptics';

export interface AdminGrievanceCardProps {
  grievance: AdminGrievance;
  onPress: () => void;
  onUpdateStatus?: () => void;
  onAssignHandler?: () => void;
}

export const AdminGrievanceCard: React.FC<AdminGrievanceCardProps> = ({
  grievance,
  onPress,
  onUpdateStatus,
  onAssignHandler,
}) => {
  const { isDark } = useTheme();

  const statusTheme = adminGrievanceService.getStatusTheme(grievance.status);
  const priorityTheme = adminGrievanceService.getPriorityTheme(grievance.priority);
  const categoryTheme = adminGrievanceService.getCategoryTheme(grievance.category);
  const relativeDate = adminGrievanceService.getRelativeTime(grievance.createdAt);

  const employeeName = grievance.employee
    ? `${grievance.employee.firstName || ''} ${grievance.employee.lastName || ''}`.trim()
    : grievance.contactName || 'Staff Member';

  const employeeId = grievance.employee?.employeeId;
  const department = grievance.employee?.department || grievance.employee?.designation;
  const initial = (employeeName || 'S').charAt(0).toUpperCase();

  const ticketRef = grievance.referenceId || `#TK-${grievance.id.slice(0, 6).toUpperCase()}`;
  const commentsCount = grievance.commentsCount ?? (grievance.comments ? grievance.comments.length : 0);
  const attachmentsCount = grievance.attachments?.length || 0;

  const handlerName = grievance.handler
    ? grievance.handler.employee
      ? `${grievance.handler.employee.firstName || ''} ${grievance.handler.employee.lastName || ''}`.trim()
      : grievance.handler.firstName
      ? `${grievance.handler.firstName || ''} ${grievance.handler.lastName || ''}`.trim()
      : grievance.handler.username || 'Assigned Officer'
    : 'Unassigned';

  const previewSnippet = grievance.cleanDescription || grievance.description || '';

  return (
    <TouchableOpacity
      style={[
        styles.card,
        {
          backgroundColor: isDark ? '#141414' : '#ffffff',
          borderColor: isDark ? '#262626' : '#e2e8f0',
        },
      ]}
      onPress={onPress}
      activeOpacity={0.78}
    >
      {/* Top Row: Submitter Avatar + Name/Ticket Ref + Status Badge */}
      <View style={styles.topRow}>
        <View style={styles.nameSection}>
          <View
            style={[
              styles.avatarBox,
              {
                backgroundColor: isDark
                  ? primaryAlpha(0.15)
                  : Brand.orangeBg,
              },
            ]}
          >
            <Text style={styles.avatarText}>{initial}</Text>
          </View>

          <View style={styles.nameWrapper}>
            <Text
              style={[
                styles.candidateName,
                { color: isDark ? '#ffffff' : '#0f172a' },
              ]}
              numberOfLines={1}
            >
              {employeeName}
            </Text>

            <View style={styles.subtitleRow}>
              <Text
                style={[
                  styles.ticketRefText,
                  { color: isDark ? '#a5b4fc' : '#4f46e5' },
                ]}
              >
                {ticketRef}
              </Text>
              {Boolean(department || employeeId) && (
                <>
                  <Text style={[styles.dot, { color: isDark ? '#525252' : '#cbd5e1' }]}>•</Text>
                  <Text
                    style={[
                      styles.deptText,
                      { color: isDark ? '#737373' : '#94a3b8' },
                    ]}
                    numberOfLines={1}
                  >
                    {department || employeeId}
                  </Text>
                </>
              )}
            </View>
          </View>
        </View>

        {/* Status Badge */}
        <View
          style={[
            styles.statusBadge,
            {
              backgroundColor: isDark ? statusTheme.darkBg : statusTheme.bg,
              borderColor: isDark ? statusTheme.darkBorder : statusTheme.border,
            },
          ]}
        >
          <Feather
            name={statusTheme.icon as any}
            size={10}
            color={statusTheme.color}
            style={{ marginRight: 3 }}
          />
          <Text style={[styles.statusText, { color: statusTheme.color }]}>
            {statusTheme.label}
          </Text>
        </View>
      </View>

      {/* Handler Pill matching Referral "Referred by" Pill */}
      <View
        style={[
          styles.referrerRow,
          {
            backgroundColor: isDark ? '#1c1917' : '#f8fafc',
            borderColor: isDark ? '#292524' : '#e2e8f0',
          },
        ]}
      >
        <Feather name="shield" size={11} color={Brand.orange} />
        <Text
          style={[
            styles.referrerText,
            { color: isDark ? '#a8a29e' : '#64748b' },
          ]}
          numberOfLines={1}
        >
          Handler:{' '}
          <Text
            style={[
              styles.referrerName,
              { color: isDark ? '#f5f5f4' : '#0f172a' },
            ]}
          >
            {handlerName}
          </Text>
        </Text>

        {/* Priority tag on right of handler row */}
        <View
          style={[
            styles.priorityTag,
            {
              backgroundColor: priorityTheme.bg,
              borderColor: priorityTheme.border,
            },
          ]}
        >
          <View style={[styles.priorityDot, { backgroundColor: priorityTheme.dot }]} />
          <Text style={[styles.priorityText, { color: priorityTheme.color }]}>
            {priorityTheme.label}
          </Text>
        </View>
      </View>

      {/* Notes / Title & Description Snippet */}
      <Text
        style={[
          styles.notesSnippet,
          { color: isDark ? '#a3a3a3' : '#64748b' },
        ]}
        numberOfLines={2}
      >
        "{grievance.title}: {previewSnippet}"
      </Text>

      {/* Bottom Meta Bar: Category + Attachment/Comments + Action Buttons */}
      <View
        style={[
          styles.bottomMetaRow,
          {
            borderTopColor: isDark
              ? 'rgba(255, 255, 255, 0.06)'
              : 'rgba(0, 0, 0, 0.05)',
          },
        ]}
      >
        <View style={styles.contactDetails}>
          {/* Category Pill */}
          <View style={styles.contactPill}>
            <Feather
              name={categoryTheme.icon as any}
              size={11}
              color={categoryTheme.color}
            />
            <Text
              style={[
                styles.contactText,
                { color: categoryTheme.color },
              ]}
              numberOfLines={1}
            >
              {categoryTheme.label}
            </Text>
          </View>

          {/* Attachment Pill if any */}
          {attachmentsCount > 0 && (
            <View style={styles.resumePill}>
              <Feather name="paperclip" size={11} color="#6366f1" />
              <Text style={styles.resumeText}>
                {attachmentsCount} File{attachmentsCount > 1 ? 's' : ''}
              </Text>
            </View>
          )}

          {/* Comments count */}
          <View style={styles.commentsPill}>
            <Feather name="message-square" size={10} color={isDark ? '#737373' : '#94a3b8'} />
            <Text style={[styles.commentsCountText, { color: isDark ? '#737373' : '#94a3b8' }]}>
              {commentsCount}
            </Text>
          </View>

          {/* Relative Date */}
          <View style={styles.dateMeta}>
            <Feather
              name="clock"
              size={11}
              color={isDark ? '#737373' : '#94a3b8'}
            />
            <Text
              style={[
                styles.dateText,
                { color: isDark ? '#737373' : '#94a3b8' },
              ]}
            >
              {relativeDate}
            </Text>
          </View>
        </View>

        {/* Admin Quick Action Button Group: Eye (Dossier) & Status */}
        <View style={styles.actionButtonGroup}>
          <TouchableOpacity
            style={[
              styles.iconBtn,
              { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
            ]}
            onPress={() => {
              hapticFeedback.selection();
              onPress();
            }}
            activeOpacity={0.7}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Feather
              name="eye"
              size={12}
              color={isDark ? '#d4d4d4' : '#475569'}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.statusBtn,
              { backgroundColor: Brand.orange },
            ]}
            onPress={() => {
              hapticFeedback.selection();
              if (onUpdateStatus) onUpdateStatus();
              else onPress();
            }}
            activeOpacity={0.82}
          >
            <Feather name="edit-2" size={10} color="#ffffff" style={{ marginRight: 4 }} />
            <Text style={styles.statusBtnText}>Status</Text>
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginBottom: 10,
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  nameSection: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 10,
  },
  avatarBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  avatarText: {
    fontSize: 15,
    fontWeight: '800',
    color: Brand.orange,
  },
  nameWrapper: {
    flex: 1,
  },
  candidateName: {
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  subtitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
    gap: 4,
  },
  ticketRefText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  dot: {
    fontSize: 10,
  },
  deptText: {
    fontSize: 11,
    flex: 1,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '700',
  },
  referrerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 8,
    gap: 6,
  },
  referrerText: {
    fontSize: 11,
    flex: 1,
  },
  referrerName: {
    fontWeight: '700',
  },
  priorityTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  priorityDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  priorityText: {
    fontSize: 9,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  notesSnippet: {
    fontSize: 12,
    fontStyle: 'italic',
    lineHeight: 16,
    marginBottom: 10,
  },
  bottomMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: 1,
  },
  contactDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    flex: 1,
  },
  contactPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  contactText: {
    fontSize: 11,
    fontWeight: '600',
  },
  resumePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(99, 102, 241, 0.12)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    gap: 3,
  },
  resumeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#6366f1',
  },
  commentsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  commentsCountText: {
    fontSize: 11,
    fontWeight: '600',
  },
  dateMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  dateText: {
    fontSize: 11,
  },
  actionButtonGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginLeft: 6,
  },
  iconBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  statusBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#ffffff',
  },
});
