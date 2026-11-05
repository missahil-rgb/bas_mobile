import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Brand } from '../../constants/theme';
import { COMPANY_NAME, APP_NAME } from '../../config/api';
import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../hooks/useTheme';
import { useNotifications } from '../../context/NotificationContext';
import { AdminSidebarModal } from './AdminSidebarModal';

interface AdminHeaderProps {
  title?: string;
  subtitle?: string;
  pendingCount?: number;
}

export const AdminHeader: React.FC<AdminHeaderProps> = ({
  title,
  subtitle,
  pendingCount = 4,
}) => {
  const { user, isAdministrator, switchPortal, portal } = useAuth();
  const { unreadCount, openNotificationModal } = useNotifications();
  const { theme, isDark } = useTheme();
  const router = useRouter();
  const [sidebarVisible, setSidebarVisible] = useState(false);

  const adminName = user?.firstName ? `${user.firstName}` : user?.username || 'Administrator';

  return (
    <>
      <View
        style={[
          styles.container,
          {
            backgroundColor: theme.headerBg,
            borderBottomColor: theme.headerBorder,
          },
        ]}
      >
        <View style={styles.leftRow}>
          {/* Hamburger Menu to open Admin Sidemenu Bar */}
          <TouchableOpacity
            style={[styles.menuBtn, { backgroundColor: theme.cardAlt, borderColor: theme.border }]}
            onPress={() => setSidebarVisible(true)}
            activeOpacity={0.7}
          >
            <Feather name="menu" size={20} color={Brand.orange} />
          </TouchableOpacity>

          <View>
            <View style={styles.titleRow}>
              <Text style={[styles.title, { color: theme.text }]}>
                {title || `Welcome, ${adminName}`}
              </Text>
              <View
                style={[
                  styles.badge,
                  { backgroundColor: isDark ? 'rgba(249,115,22,0.2)' : '#fff7ed' },
                ]}
              >
                <Text style={[styles.badgeText, { color: Brand.orange }]}>ADMIN</Text>
              </View>
            </View>
            <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
              {subtitle || `${COMPANY_NAME} ${APP_NAME} Management`}
            </Text>
          </View>
        </View>

        <View style={styles.rightActionsRow}>
          {/* Portal Switcher Button */}
          {isAdministrator && (
            <TouchableOpacity
              style={[
                styles.actionBtn,
                {
                  backgroundColor: isDark
                    ? 'rgba(249,115,22,0.15)'
                    : '#fff7ed',
                  borderColor: isDark
                    ? 'rgba(249,115,22,0.35)'
                    : '#fed7aa',
                },
              ]}
              onPress={async () => {
                const targetPortal = portal === 'staff' ? 'admin' : 'staff';
                await switchPortal(targetPortal);
                router.replace(`/${targetPortal}` as any);
              }}
              activeOpacity={0.7}
              accessibilityLabel="Switch to Staff Portal"
            >
              <Feather name="repeat" size={17} color={Brand.orange} />
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={[
              styles.actionBtn,
              {
                backgroundColor: theme.cardAlt,
                borderColor: theme.border,
              },
            ]}
            onPress={openNotificationModal}
            activeOpacity={0.7}
            accessibilityLabel="Notifications"
          >
            <Feather name="bell" size={18} color={theme.text} />
            {unreadCount > 0 ? (
              <View style={styles.alertDot}>
                <Text style={styles.alertCount}>
                  {unreadCount > 99 ? '99+' : unreadCount}
                </Text>
              </View>
            ) : null}
          </TouchableOpacity>
        </View>
      </View>

      {/* Admin Full Sidebar Drawer Modal */}
      <AdminSidebarModal
        visible={sidebarVisible}
        onClose={() => setSidebarVisible(false)}
      />
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
  },
  leftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  menuBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  badge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  badgeText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  subtitle: {
    fontSize: 11,
    marginTop: 2,
    fontWeight: '500',
  },
  rightActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  actionBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  alertDot: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: Brand.orange,
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  alertCount: {
    color: '#ffffff',
    fontSize: 9,
    fontWeight: '800',
  },
});
