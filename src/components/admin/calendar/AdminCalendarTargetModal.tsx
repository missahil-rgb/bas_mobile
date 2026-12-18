// Breadcrumb: bas_mobile/src/components/admin/calendar/AdminCalendarTargetModal.tsx

import React, { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  FlatList,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { hapticFeedback } from '../../../utils/haptics';
import {
  CalendarEmployeeOption,
  CalendarClientOption,
  getEmployeeDisplayName,
  getClientDisplayName,
} from './adminCalendarService';

export interface AdminCalendarTargetModalProps {
  visible: boolean;
  onClose: () => void;
  selectorTab: 'EMPLOYEE' | 'CLIENT';
  onChangeSelectorTab: (tab: 'EMPLOYEE' | 'CLIENT') => void;
  targetUserId: string | null;
  targetClientId: string | null;
  employees: CalendarEmployeeOption[];
  clients: CalendarClientOption[];
  onSelectSelf: () => void;
  onSelectEmployee: (emp: CalendarEmployeeOption) => void;
  onSelectClient: (client: CalendarClientOption) => void;
}

export const AdminCalendarTargetModal: React.FC<
  AdminCalendarTargetModalProps
> = ({
  visible,
  onClose,
  selectorTab,
  onChangeSelectorTab,
  targetUserId,
  targetClientId,
  employees,
  clients,
  onSelectSelf,
  onSelectEmployee,
  onSelectClient,
}) => {
  const { isDark } = useTheme();
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (visible) {
      setSearch('');
    }
  }, [visible, selectorTab]);

  const cardBg = isDark ? '#141414' : '#ffffff';
  const screenBg = isDark ? '#0a0a0a' : '#f8fafc';
  const inputBg = isDark ? '#1e1e1e' : '#f1f5f9';
  const borderColor = isDark ? '#262626' : '#e2e8f0';
  const textColor = isDark ? '#ffffff' : '#0f172a';
  const mutedColor = isDark ? '#a3a3a3' : '#64748b';

  const isSelfSelected = !targetUserId && !targetClientId;

  const filteredList = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (selectorTab === 'EMPLOYEE') {
      return employees.filter((emp) => {
        if (!q) return true;
        const name = getEmployeeDisplayName(emp).toLowerCase();
        const role = String(emp.designation || '').toLowerCase();
        return name.includes(q) || role.includes(q);
      });
    }
    return clients.filter((cli) => {
      if (!q) return true;
      const name = getClientDisplayName(cli).toLowerCase();
      const email = String(cli.email || '').toLowerCase();
      return name.includes(q) || email.includes(q);
    });
  }, [selectorTab, employees, clients, search]);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle={Platform.OS === 'ios' ? 'pageSheet' : 'fullScreen'}
      onRequestClose={onClose}
    >
      <SafeAreaView
        style={[styles.safeArea, { backgroundColor: screenBg }]}
        edges={['top', 'bottom']}
      >
        {/* Top Header */}
        <View
          style={[
            styles.header,
            { backgroundColor: cardBg, borderBottomColor: borderColor },
          ]}
        >
          <TouchableOpacity
            onPress={onClose}
            style={[
              styles.backBtn,
              { backgroundColor: isDark ? '#1f1f1f' : '#f1f5f9' },
            ]}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Feather
              name="arrow-left"
              size={18}
              color={isDark ? '#e5e5e5' : '#334155'}
            />
          </TouchableOpacity>
          <View style={styles.headerText}>
            <Text style={[styles.title, { color: textColor }]}>
              Viewing Calendar For
            </Text>
            <Text style={[styles.subtitle, { color: mutedColor }]}>
              Switch between Admin, Employees or Clients
            </Text>
          </View>
        </View>

        {/* Employees / Clients Text-Only Switcher */}
        <View style={[styles.tabRow, { borderBottomColor: borderColor }]}>
          <TouchableOpacity
            style={styles.tabBtn}
            onPress={() => {
              hapticFeedback.selection();
              onChangeSelectorTab('EMPLOYEE');
            }}
            activeOpacity={0.75}
          >
            <Text
              style={[
                styles.tabText,
                {
                  color:
                    selectorTab === 'EMPLOYEE' ? Brand.orange : mutedColor,
                  fontWeight: selectorTab === 'EMPLOYEE' ? '800' : '600',
                },
              ]}
            >
              Employees ({employees.length})
            </Text>
            {selectorTab === 'EMPLOYEE' && <View style={styles.tabUnderline} />}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.tabBtn}
            onPress={() => {
              hapticFeedback.selection();
              onChangeSelectorTab('CLIENT');
            }}
            activeOpacity={0.75}
          >
            <Text
              style={[
                styles.tabText,
                {
                  color: selectorTab === 'CLIENT' ? Brand.orange : mutedColor,
                  fontWeight: selectorTab === 'CLIENT' ? '800' : '600',
                },
              ]}
            >
              Clients ({clients.length})
            </Text>
            {selectorTab === 'CLIENT' && <View style={styles.tabUnderline} />}
          </TouchableOpacity>
        </View>

        {/* Search Input */}
        <View style={styles.searchWrap}>
          <View
            style={[
              styles.searchBox,
              { backgroundColor: cardBg, borderColor },
            ]}
          >
            <Feather name="search" size={16} color={mutedColor} />
            <TextInput
              style={[styles.searchInput, { color: textColor }]}
              placeholder={`Search ${selectorTab === 'EMPLOYEE' ? 'employee' : 'client'}...`}
              placeholderTextColor={mutedColor}
              value={search}
              onChangeText={setSearch}
              autoCapitalize="none"
            />
            {search.length > 0 && (
              <TouchableOpacity onPress={() => setSearch('')}>
                <Feather name="x" size={16} color={mutedColor} />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* List */}
        <FlatList
          data={filteredList as any[]}
          keyExtractor={(item) => item.id}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.listContent}
          ListHeaderComponent={
            <TouchableOpacity
              style={[
                styles.selfCard,
                {
                  backgroundColor: isSelfSelected
                    ? isDark
                      ? primaryAlpha(0.14)
                      : Brand.orangeBg
                    : cardBg,
                  borderColor: isSelfSelected ? Brand.orange : borderColor,
                },
              ]}
              onPress={() => {
                hapticFeedback.selection();
                onSelectSelf();
                onClose();
              }}
              activeOpacity={0.8}
            >
              <View
                style={[
                  styles.avatarCircle,
                  {
                    backgroundColor: isSelfSelected
                      ? Brand.orange
                      : isDark
                        ? '#262626'
                        : '#f1f5f9',
                  },
                ]}
              >
                <Feather
                  name="shield"
                  size={16}
                  color={isSelfSelected ? '#ffffff' : mutedColor}
                />
              </View>
              <View style={styles.rowTextWrap}>
                <Text
                  style={[
                    styles.rowTitle,
                    { color: isSelfSelected ? Brand.orange : textColor },
                  ]}
                >
                  My Calendar (Admin)
                </Text>
                <Text style={[styles.rowSub, { color: mutedColor }]}>
                  Default executive calendar & all admin tasks
                </Text>
              </View>
              {isSelfSelected && (
                <Feather name="check" size={18} color={Brand.orange} />
              )}
            </TouchableOpacity>
          }
          renderItem={({ item }) => {
            if (selectorTab === 'EMPLOYEE') {
              const emp = item as CalendarEmployeeOption;
              const value = emp.userId || emp.user?.id || emp.id;
              const selected = !targetClientId && targetUserId === value;
              const name = getEmployeeDisplayName(emp);
              const deptName =
                typeof emp.department === 'object'
                  ? emp.department?.name
                  : emp.department;
              const subtitle = [emp.designation, deptName]
                .filter(Boolean)
                .join(' • ');

              return (
                <TouchableOpacity
                  style={[
                    styles.rowCard,
                    {
                      backgroundColor: selected
                        ? isDark
                          ? primaryAlpha(0.14)
                          : Brand.orangeBg
                        : cardBg,
                      borderColor: selected ? Brand.orange : borderColor,
                    },
                  ]}
                  onPress={() => {
                    hapticFeedback.selection();
                    onSelectEmployee(emp);
                    onClose();
                  }}
                  activeOpacity={0.8}
                >
                  <View
                    style={[
                      styles.avatarCircle,
                      {
                        backgroundColor: selected ? Brand.orange : inputBg,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.avatarInitial,
                        { color: selected ? '#ffffff' : mutedColor },
                      ]}
                    >
                      {name.charAt(0).toUpperCase()}
                    </Text>
                  </View>
                  <View style={styles.rowTextWrap}>
                    <Text
                      style={[
                        styles.rowTitle,
                        { color: selected ? Brand.orange : textColor },
                      ]}
                      numberOfLines={1}
                    >
                      {name}
                    </Text>
                    {subtitle ? (
                      <Text
                        style={[styles.rowSub, { color: mutedColor }]}
                        numberOfLines={1}
                      >
                        {subtitle}
                      </Text>
                    ) : null}
                  </View>
                  {selected && (
                    <Feather name="check" size={18} color={Brand.orange} />
                  )}
                </TouchableOpacity>
              );
            }

            const cli = item as CalendarClientOption;
            const selected = targetClientId === cli.id;
            const name = getClientDisplayName(cli);
            const subtitle = cli.email || cli.phone || 'Client Account';

            return (
              <TouchableOpacity
                style={[
                  styles.rowCard,
                  {
                    backgroundColor: selected
                      ? isDark
                        ? primaryAlpha(0.14)
                        : Brand.orangeBg
                      : cardBg,
                    borderColor: selected ? Brand.orange : borderColor,
                  },
                ]}
                onPress={() => {
                  hapticFeedback.selection();
                  onSelectClient(cli);
                  onClose();
                }}
                activeOpacity={0.8}
              >
                <View
                  style={[
                    styles.avatarCircle,
                    { backgroundColor: selected ? Brand.orange : inputBg },
                  ]}
                >
                  <Text
                    style={[
                      styles.avatarInitial,
                      { color: selected ? '#ffffff' : mutedColor },
                    ]}
                  >
                    {name.charAt(0).toUpperCase()}
                  </Text>
                </View>
                <View style={styles.rowTextWrap}>
                  <Text
                    style={[
                      styles.rowTitle,
                      { color: selected ? Brand.orange : textColor },
                    ]}
                    numberOfLines={1}
                  >
                    {name}
                  </Text>
                  <Text
                    style={[styles.rowSub, { color: mutedColor }]}
                    numberOfLines={1}
                  >
                    {subtitle}
                  </Text>
                </View>
                {selected && (
                  <Feather name="check" size={18} color={Brand.orange} />
                )}
              </TouchableOpacity>
            );
          }}
          ListEmptyComponent={
            <View style={styles.emptyWrap}>
              <Feather name="search" size={26} color={mutedColor} />
              <Text style={[styles.emptyText, { color: mutedColor }]}>
                No {selectorTab === 'EMPLOYEE' ? 'employee' : 'client'} found
              </Text>
            </View>
          }
        />
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    gap: 12,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: { flex: 1 },
  title: { fontSize: 16, fontWeight: '800', letterSpacing: -0.2 },
  subtitle: { fontSize: 12, fontWeight: '500', marginTop: 1 },
  tabRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  tabBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    position: 'relative',
  },
  tabText: {
    fontSize: 13.5,
  },
  tabUnderline: {
    position: 'absolute',
    bottom: 0,
    left: 24,
    right: 24,
    height: 2.5,
    borderRadius: 2,
    backgroundColor: Brand.orange,
  },
  searchWrap: { paddingHorizontal: 16, paddingVertical: 12 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 44,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '500',
  },
  listContent: { paddingHorizontal: 16, paddingBottom: 28 },
  selfCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 14,
    borderWidth: 1.5,
    marginBottom: 12,
    gap: 12,
  },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 8,
    gap: 12,
  },
  avatarCircle: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    fontSize: 15,
    fontWeight: '800',
  },
  rowTextWrap: { flex: 1 },
  rowTitle: { fontSize: 13.5, fontWeight: '700' },
  rowSub: { fontSize: 11.5, fontWeight: '500', marginTop: 2 },
  emptyWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    gap: 10,
  },
  emptyText: { fontSize: 13, fontWeight: '600' },
});
