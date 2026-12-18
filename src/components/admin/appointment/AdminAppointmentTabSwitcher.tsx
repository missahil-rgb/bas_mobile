// Breadcrumb: bas_mobile/src/components/admin/appointment/AdminAppointmentTabSwitcher.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { hapticFeedback } from '../../../utils/haptics';

export type AppointmentViewTab = 'SCHEDULED' | 'REQUESTS';

export interface AdminAppointmentTabSwitcherProps {
  activeTab: AppointmentViewTab;
  onTabChange: (tab: AppointmentViewTab) => void;
  confirmedCount?: number;
  pendingRequestsCount?: number;
}

export const AdminAppointmentTabSwitcher: React.FC<AdminAppointmentTabSwitcherProps> = ({
  activeTab,
  onTabChange,
  confirmedCount,
  pendingRequestsCount = 0,
}) => {
  const { isDark } = useTheme();

  return (
    <View style={styles.container}>
      {/* Text-Only Tabs Row (No card box wrapper) */}
      <View style={styles.tabsRow}>
        {/* Confirmed Appointments Tab */}
        <TouchableOpacity
          style={styles.textTab}
          onPress={() => {
            hapticFeedback.selection();
            onTabChange('SCHEDULED');
          }}
          activeOpacity={0.7}
        >
          <View style={styles.tabContent}>
            <Feather
              name="calendar"
              size={14}
              color={
                activeTab === 'SCHEDULED'
                  ? Brand.orange
                  : isDark
                  ? '#8c8c8c'
                  : '#64748b'
              }
              style={{ marginRight: 6 }}
            />
            <Text
              style={[
                styles.tabText,
                activeTab === 'SCHEDULED'
                  ? [styles.tabTextActive, { color: isDark ? '#ffffff' : '#0f172a' }]
                  : { color: isDark ? '#8c8c8c' : '#64748b' },
              ]}
            >
              Confirmed Appointments
            </Text>
            {typeof confirmedCount === 'number' && confirmedCount > 0 ? (
              <View
                style={[
                  styles.badge,
                  {
                    backgroundColor:
                      activeTab === 'SCHEDULED'
                        ? isDark
                          ? primaryAlpha(0.2)
                          : Brand.orangeBg
                        : isDark
                        ? '#222222'
                        : '#f1f5f9',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.badgeText,
                    {
                      color:
                        activeTab === 'SCHEDULED'
                          ? Brand.orange
                          : isDark
                          ? '#8c8c8c'
                          : '#64748b',
                    },
                  ]}
                >
                  {confirmedCount}
                </Text>
              </View>
            ) : null}
          </View>

          {/* Underline indicator for active tab */}
          {activeTab === 'SCHEDULED' ? (
            <View
              style={[styles.activeUnderline, { backgroundColor: Brand.orange }]}
            />
          ) : (
            <View style={styles.inactiveUnderline} />
          )}
        </TouchableOpacity>

        {/* Client Requests Tab */}
        <TouchableOpacity
          style={styles.textTab}
          onPress={() => {
            hapticFeedback.selection();
            onTabChange('REQUESTS');
          }}
          activeOpacity={0.7}
        >
          <View style={styles.tabContent}>
            <Feather
              name="inbox"
              size={14}
              color={
                activeTab === 'REQUESTS'
                  ? Brand.orange
                  : isDark
                  ? '#8c8c8c'
                  : '#64748b'
              }
              style={{ marginRight: 6 }}
            />
            <Text
              style={[
                styles.tabText,
                activeTab === 'REQUESTS'
                  ? [styles.tabTextActive, { color: isDark ? '#ffffff' : '#0f172a' }]
                  : { color: isDark ? '#8c8c8c' : '#64748b' },
              ]}
            >
              Client Requests
            </Text>

            {pendingRequestsCount > 0 ? (
              <View
                style={[
                  styles.badge,
                  {
                    backgroundColor:
                      activeTab === 'REQUESTS'
                        ? isDark
                          ? primaryAlpha(0.2)
                          : Brand.orangeBg
                        : isDark
                        ? '#222222'
                        : '#f1f5f9',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.badgeText,
                    {
                      color:
                        activeTab === 'REQUESTS'
                          ? Brand.orange
                          : isDark
                          ? '#8c8c8c'
                          : '#64748b',
                    },
                  ]}
                >
                  {pendingRequestsCount}
                </Text>
              </View>
            ) : null}
          </View>

          {/* Underline indicator for active tab */}
          {activeTab === 'REQUESTS' ? (
            <View
              style={[styles.activeUnderline, { backgroundColor: Brand.orange }]}
            />
          ) : (
            <View style={styles.inactiveUnderline} />
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 2,
  },
  tabsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
  },
  textTab: {
    paddingVertical: 6,
    alignItems: 'center',
  },
  tabContent: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  tabText: {
    fontSize: 13.5,
    fontWeight: '600',
    letterSpacing: -0.1,
  },
  tabTextActive: {
    fontWeight: '800',
  },
  badge: {
    marginLeft: 6,
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 8,
  },
  badgeText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  activeUnderline: {
    height: 2.5,
    width: '100%',
    borderRadius: 1.5,
  },
  inactiveUnderline: {
    height: 2.5,
    width: '100%',
    backgroundColor: 'transparent',
  },
});
