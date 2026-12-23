// Breadcrumb: bas_mobile/src/components/admin/tally-suite/TallyUiPrimitives.tsx

import React, { useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  KeyboardAvoidingView,
  LayoutAnimation,
  Modal,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  UIManager,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { hapticFeedback } from '../../../utils/haptics';
import { DateRangeCalendar } from '../../common/DateRangeCalendar';
import { formatDateIn, formatDateTimeIn } from './tallySuiteUtils';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

/* -------------------------------------------------------------------------- */
/* 1. TALLY TOP NAVBAR + ADMIN HEADER CARD (Matches bas_mobile UI)            */
/* -------------------------------------------------------------------------- */

interface TallyHeaderBarProps {
  title: string;
  subtitle?: string;
  onBack: () => void;
  companies: string[];
  selectedCompany: string;
  onSelectCompany?: (c: string) => void;
  allowAllOption?: boolean;
  isAgentOnline?: boolean | null;
  lastSyncTimestamp?: string | Date | null;
  isSyncing?: boolean;
  onSync?: () => void;
  syncLabel?: string;
  isExporting?: boolean;
  onExport?: () => void;
  extraAction?: React.ReactNode;
  compactNavbarOnly?: boolean;
  badgeLabel?: string;
}

export const TallyHeaderBar: React.FC<TallyHeaderBarProps> = ({
  title,
  subtitle,
  onBack,
  companies,
  selectedCompany,
  onSelectCompany,
  allowAllOption = false,
  isAgentOnline,
  lastSyncTimestamp,
  isSyncing,
  onSync,
  syncLabel = 'Sync',
  isExporting,
  onExport,
  extraAction,
  compactNavbarOnly = false,
  badgeLabel = 'Tally Finance',
}) => {
  const { theme, isDark } = useTheme();
  const [companyModal, setCompanyModal] = useState(false);

  const agentColor =
    isAgentOnline === true ? '#10B981' : isAgentOnline === false ? '#ef4444' : theme.textMuted;
  const agentText =
    isAgentOnline === true ? 'Tally Live' : isAgentOnline === false ? 'Offline' : 'Checking';

  const companyOptions = allowAllOption ? ['ALL', ...companies] : companies;

  const cardBg = isDark ? '#141414' : '#ffffff';
  const cardBorder = isDark ? '#262626' : '#e2e8f0';
  const titleColor = isDark ? '#ffffff' : '#0f172a';
  const subColor = isDark ? '#a3a3a3' : '#64748b';
  const subtleBg = isDark ? '#1c1c1e' : '#f8fafc';

  return (
    <View style={styles.headerOuter}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
      {/* Sticky Top Navbar matching Admin Portal screens */}
      <View
        style={[
          styles.topNavbar,
          {
            backgroundColor: isDark ? '#0a0a0a' : '#ffffff',
            borderBottomColor: cardBorder,
          },
        ]}
      >
        <TouchableOpacity
          onPress={() => {
            hapticFeedback.selection();
            onBack();
          }}
          style={styles.backBtn}
          activeOpacity={0.7}
        >
          <Feather name="chevron-left" size={20} color={theme.text} />
          <Text style={[styles.backBtnText, { color: subColor }]}>Back</Text>
        </TouchableOpacity>

        <Text style={[styles.navTitle, { color: titleColor }]} numberOfLines={1}>
          {title}
        </Text>

        <View style={styles.headerActions}>
          {extraAction}
          {onExport && (
            <TouchableOpacity
              onPress={onExport}
              disabled={isExporting}
              style={[styles.circleBtn, { backgroundColor: subtleBg, borderColor: cardBorder }]}
              activeOpacity={0.75}
            >
              {isExporting ? (
                <ActivityIndicator size="small" color={Brand.orange} />
              ) : (
                <Feather name="download" size={15} color={titleColor} />
              )}
            </TouchableOpacity>
          )}
          {onSync && (
            <TouchableOpacity
              onPress={onSync}
              disabled={isSyncing}
              style={[
                styles.syncPillBtn,
                { backgroundColor: Brand.orange, opacity: isSyncing ? 0.75 : 1 },
              ]}
              activeOpacity={0.8}
            >
              {isSyncing ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Feather name="refresh-cw" size={12} color="#ffffff" />
              )}
              <Text style={styles.syncPillText}>{isSyncing ? 'Syncing' : syncLabel}</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Rounded Header Summary Card matching AdminTallyHeaderCard */}
      {!compactNavbarOnly && (
        <View
          style={[
            styles.summaryCard,
            {
              backgroundColor: cardBg,
              borderColor: cardBorder,
            },
          ]}
        >
          <View style={styles.cardTopMeta}>
            {isAgentOnline !== undefined ? (
              <View
                style={[
                  styles.statusBadge,
                  {
                    backgroundColor: `${agentColor}18`,
                    borderColor: `${agentColor}40`,
                  },
                ]}
              >
                <View style={[styles.statusDot, { backgroundColor: agentColor }]} />
                <Text style={[styles.statusText, { color: agentColor }]}>{agentText}</Text>
              </View>
            ) : (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                <Feather name="layers" size={12} color={Brand.orange} />
                <Text style={{ fontSize: 11, fontWeight: '700', color: Brand.orange }}>
                  {badgeLabel}
                </Text>
              </View>
            )}

          <Text style={[styles.headerSub, { color: subColor }]} numberOfLines={1}>
            {subtitle ||
              (lastSyncTimestamp
                ? `Synced: ${formatDateTimeIn(lastSyncTimestamp)}`
                : 'Synced Workspace')}
          </Text>
        </View>

        {onSelectCompany && (
          <TouchableOpacity
            onPress={() => setCompanyModal(true)}
            style={[
              styles.companyBtn,
              { backgroundColor: subtleBg, borderColor: cardBorder },
            ]}
            activeOpacity={0.75}
          >
            <View
              style={[
                styles.companyIconBox,
                { backgroundColor: isDark ? primaryAlpha(0.15) : Brand.orangeBg },
              ]}
            >
              <Feather name="briefcase" size={13} color={Brand.orange} />
            </View>
            <Text style={[styles.companyBtnText, { color: titleColor }]} numberOfLines={1}>
              {selectedCompany === 'ALL'
                ? 'All Tally Companies'
                : selectedCompany ||
                  (companyOptions.length > 0 ? 'Select Tally Company' : 'No Tally Company Found')}
            </Text>
            <View style={styles.companyCountPill}>
              <Text style={{ fontSize: 10, fontWeight: '700', color: Brand.orange }}>
                {companies.length}
              </Text>
            </View>
            <Feather name="chevron-down" size={15} color={subColor} />
          </TouchableOpacity>
        )}
        </View>
      )}

      <Modal
        visible={companyModal}
        transparent
        animationType="fade"
        onRequestClose={() => setCompanyModal(false)}
      >
        <TouchableWithoutFeedback onPress={() => setCompanyModal(false)}>
          <View style={styles.pickerOverlay}>
            <TouchableWithoutFeedback>
              <View
                style={[
                  styles.pickerCard,
                  { backgroundColor: cardBg, borderColor: cardBorder },
                ]}
              >
                <View style={[styles.pickerHead, { borderBottomColor: cardBorder }]}>
                  <Text style={[styles.pickerTitle, { color: titleColor }]}>
                    Select Tally Company
                  </Text>
                  <TouchableOpacity onPress={() => setCompanyModal(false)}>
                    <Feather name="x" size={19} color={subColor} />
                  </TouchableOpacity>
                </View>
                <ScrollView style={{ maxHeight: 350 }}>
                  {companyOptions.length === 0 ? (
                    <View style={{ paddingVertical: 28, paddingHorizontal: 18, alignItems: 'center', gap: 6 }}>
                      <Feather name="briefcase" size={22} color={Brand.orange} />
                      <Text style={{ fontSize: 13.5, fontWeight: '700', color: titleColor, textAlign: 'center' }}>
                        No Tally Companies Found
                      </Text>
                      <Text style={{ fontSize: 11.5, color: subColor, textAlign: 'center' }}>
                        Open a company in your desktop Tally Agent or run a live sync first.
                      </Text>
                    </View>
                  ) : (
                    companyOptions.map((c, idx) => {
                      const selected = c === selectedCompany;
                      return (
                        <TouchableOpacity
                          key={`${c}-${idx}`}
                          onPress={() => {
                            onSelectCompany?.(c);
                            setCompanyModal(false);
                          }}
                          style={[
                            styles.pickerItem,
                            {
                              backgroundColor: selected
                                ? isDark
                                  ? primaryAlpha(0.14)
                                  : Brand.orangeBg
                                : 'transparent',
                              borderBottomColor: cardBorder,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.pickerItemText,
                              { color: selected ? Brand.orange : titleColor },
                            ]}
                          >
                            {c === 'ALL' ? 'All Tally Companies' : c}
                          </Text>
                          {selected && <Feather name="check" size={16} color={Brand.orange} />}
                        </TouchableOpacity>
                      );
                    })
                  )}
                </ScrollView>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </View>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. DATE RANGE BAR                                                          */
/* -------------------------------------------------------------------------- */

interface TallyDateRangeBarProps {
  fromDate: string;
  toDate: string;
  label?: string;
  onApply: (from: string, to: string) => void;
}

export const TallyDateRangeBar: React.FC<TallyDateRangeBarProps> = ({
  fromDate,
  toDate,
  label,
  onApply,
}) => {
  const { isDark } = useTheme();
  const [open, setOpen] = useState(false);

  return (
    <>
      <TouchableOpacity
        onPress={() => setOpen(true)}
        style={[
          styles.dateBar,
          {
            backgroundColor: isDark ? '#141414' : '#ffffff',
            borderColor: isDark ? '#262626' : '#e2e8f0',
          },
        ]}
        activeOpacity={0.75}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, flex: 1 }}>
          <Feather name="calendar" size={14} color={Brand.orange} />
          <Text
            style={[styles.dateText, { color: isDark ? '#ffffff' : '#0f172a' }]}
            numberOfLines={1}
          >
            {fromDate && toDate
              ? `${formatDateIn(fromDate)}  →  ${formatDateIn(toDate)}`
              : 'Select Financial Period'}
          </Text>
        </View>
        {!!label && (
          <View
            style={[
              styles.fyBadge,
              { backgroundColor: isDark ? primaryAlpha(0.16) : Brand.orangeBg },
            ]}
          >
            <Text style={styles.fyBadgeText}>{label}</Text>
          </View>
        )}
        <Feather name="sliders" size={13} color={isDark ? '#a3a3a3' : '#64748b'} />
      </TouchableOpacity>

      <DateRangeCalendar
        visible={open}
        onClose={() => setOpen(false)}
        startDate={fromDate}
        endDate={toDate}
        title="Financial Period"
        onApply={(r) => {
          onApply(r.startDate, r.endDate);
          setOpen(false);
        }}
      />
    </>
  );
};

/* -------------------------------------------------------------------------- */
/* 3. SEGMENTED HORIZONTAL TABS (Matches AdminGrievanceFilterBar pills)       */
/* -------------------------------------------------------------------------- */

export interface TallyTabItem<T extends string = string> {
  key: T;
  label: string;
  badge?: string | number;
  icon?: keyof typeof Feather.glyphMap;
}

export function TallySegmentedTabs<T extends string>({
  tabs,
  activeTab,
  onChange,
}: {
  tabs: TallyTabItem<T>[];
  activeTab: T;
  onChange: (key: T) => void;
}) {
  const { isDark } = useTheme();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.tabsRow}
    >
      {tabs.map((t) => {
        const active = t.key === activeTab;
        return (
          <TouchableOpacity
            key={t.key}
            onPress={() => {
              hapticFeedback.selection();
              LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
              onChange(t.key);
            }}
            style={[
              styles.tabPill,
              {
                backgroundColor: active ? Brand.orange : isDark ? '#141414' : '#ffffff',
                borderColor: active ? Brand.orange : isDark ? '#262626' : '#e2e8f0',
              },
            ]}
            activeOpacity={0.75}
          >
            {t.icon && (
              <Feather
                name={t.icon}
                size={13}
                color={active ? '#ffffff' : isDark ? '#a3a3a3' : '#64748b'}
              />
            )}
            <Text
              style={[
                styles.tabPillText,
                { color: active ? '#ffffff' : isDark ? '#e5e5e5' : '#334155' },
              ]}
            >
              {t.label}
            </Text>
            {t.badge !== undefined && t.badge !== '' && (
              <View
                style={[
                  styles.tabCount,
                  {
                    backgroundColor: active
                      ? 'rgba(255,255,255,0.22)'
                      : isDark
                        ? '#262626'
                        : '#f1f5f9',
                  },
                ]}
              >
                <Text
                  style={{
                    fontSize: 10,
                    fontWeight: '800',
                    color: active ? '#ffffff' : isDark ? '#a3a3a3' : '#64748b',
                  }}
                >
                  {t.badge}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. KPI 2-COL GRID (Matches AdminTallyCard & AdminGrievanceHeaderCard)      */
/* -------------------------------------------------------------------------- */

export interface TallyKpiItem {
  title: string;
  value: string;
  subtitle?: string;
  badge?: string;
  tone?: 'gold' | 'emerald' | 'rose' | 'blue' | 'purple' | 'amber' | 'neutral';
  icon?: keyof typeof Feather.glyphMap;
}

const TONE_COLOR: Record<NonNullable<TallyKpiItem['tone']>, string> = {
  gold: Brand.orange,
  emerald: '#10b981',
  rose: '#ef4444',
  blue: '#3b82f6',
  purple: '#8b5cf6',
  amber: '#f59e0b',
  neutral: '#64748b',
};

export const TallyKpiGrid: React.FC<{ items: TallyKpiItem[] }> = ({ items }) => {
  const { isDark } = useTheme();
  return (
    <View style={styles.kpiGrid}>
      {items.map((item, idx) => {
        const accent = TONE_COLOR[item.tone || 'gold'];
        return (
          <View
            key={`${item.title}-${idx}`}
            style={[
              styles.kpiCard,
              {
                backgroundColor: isDark ? '#141414' : '#ffffff',
                borderColor: isDark ? '#262626' : '#e2e8f0',
              },
            ]}
          >
            <View style={styles.kpiTop}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, flex: 1 }}>
                <View style={[styles.kpiDot, { backgroundColor: accent }]} />
                <Text
                  style={[styles.kpiTitle, { color: isDark ? '#a3a3a3' : '#64748b' }]}
                  numberOfLines={1}
                >
                  {item.title}
                </Text>
              </View>
              {item.icon && (
                <View style={[styles.kpiIcon, { backgroundColor: `${accent}1A` }]}>
                  <Feather name={item.icon} size={12} color={accent} />
                </View>
              )}
            </View>
            <Text
              style={[styles.kpiVal, { color: isDark ? '#ffffff' : '#0f172a' }]}
              numberOfLines={1}
            >
              {item.value}
            </Text>
            {(item.subtitle || item.badge) && (
              <View style={styles.kpiBot}>
                {!!item.subtitle && (
                  <Text style={[styles.kpiSub, { color: accent }]} numberOfLines={1}>
                    {item.subtitle}
                  </Text>
                )}
                {!!item.badge && (
                  <View style={[styles.kpiBadge, { backgroundColor: `${accent}1A` }]}>
                    <Text style={[styles.kpiBadgeText, { color: accent }]}>{item.badge}</Text>
                  </View>
                )}
              </View>
            )}
          </View>
        );
      })}
    </View>
  );
};

/* -------------------------------------------------------------------------- */
/* 5. PROGRESS BAR & BOTTOM SHEET                                             */
/* -------------------------------------------------------------------------- */

export const TallyProgressBar: React.FC<{
  pct: number;
  color?: string;
  height?: number;
}> = ({ pct, color = Brand.orange, height = 6 }) => {
  const { isDark } = useTheme();
  const clamped = Math.min(100, Math.max(0, Number(pct || 0)));
  return (
    <View
      style={[
        styles.track,
        { height, backgroundColor: isDark ? '#262626' : '#f1f5f9' },
      ]}
    >
      <View style={[styles.fill, { width: `${clamped}%`, backgroundColor: color }]} />
    </View>
  );
};

export const TallyBottomSheet: React.FC<{
  visible: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
}> = ({ visible, onClose, title, subtitle, headerRight, children, footer }) => {
  const { isDark } = useTheme();
  const { translateY, panResponder, handleBackdropPress, backdropOpacity } =
    useBottomSheetDismiss({ visible, onClose });

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.sheetOverlay}
      >
        <TouchableWithoutFeedback onPress={handleBackdropPress}>
          <Animated.View
            style={[StyleSheet.absoluteFill, styles.sheetBackdrop, { opacity: backdropOpacity }]}
          />
        </TouchableWithoutFeedback>

        <Animated.View
          style={[
            styles.sheetCard,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
              transform: [{ translateY }],
            },
          ]}
        >
          <View {...panResponder.panHandlers} style={styles.sheetHandleArea}>
            <View
              style={[
                styles.sheetHandle,
                { backgroundColor: isDark ? '#333333' : '#cbd5e1' },
              ]}
            />
            <View style={styles.sheetHeadRow}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text
                  style={[styles.sheetTitle, { color: isDark ? '#ffffff' : '#0f172a' }]}
                  numberOfLines={1}
                >
                  {title}
                </Text>
                {!!subtitle && (
                  <Text
                    style={[styles.sheetSub, { color: isDark ? '#a3a3a3' : '#64748b' }]}
                    numberOfLines={1}
                  >
                    {subtitle}
                  </Text>
                )}
              </View>
              {headerRight}
              <TouchableOpacity onPress={onClose} style={{ marginLeft: 8 }}>
                <Feather name="x" size={20} color={isDark ? '#a3a3a3' : '#64748b'} />
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView style={{ maxHeight: 540 }} showsVerticalScrollIndicator={false}>
            {children}
          </ScrollView>

          {footer && <View style={{ paddingTop: 12 }}>{footer}</View>}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

/* -------------------------------------------------------------------------- */
/* 6. EMPTY & ACCESS DENIED STATES (Matches Grievances emptyBox)              */
/* -------------------------------------------------------------------------- */

export const TallyEmptyState: React.FC<{
  icon?: keyof typeof Feather.glyphMap;
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
}> = ({ icon = 'inbox', title, subtitle, actionLabel, onAction }) => {
  const { isDark } = useTheme();
  return (
    <View
      style={[
        styles.emptyBox,
        {
          backgroundColor: isDark ? '#141414' : '#ffffff',
          borderColor: isDark ? '#262626' : '#e2e8f0',
        },
      ]}
    >
      <View
        style={[
          styles.emptyIconCircle,
          { backgroundColor: isDark ? primaryAlpha(0.12) : Brand.orangeBg },
        ]}
      >
        <Feather name={icon} size={26} color={Brand.orange} />
      </View>
      <Text style={[styles.emptyTitle, { color: isDark ? '#ffffff' : '#0f172a' }]}>
        {title}
      </Text>
      {!!subtitle && (
        <Text style={[styles.emptySub, { color: isDark ? '#8c8c8c' : '#64748b' }]}>
          {subtitle}
        </Text>
      )}
      {actionLabel && onAction && (
        <TouchableOpacity
          onPress={onAction}
          style={[styles.emptyBtn, { backgroundColor: Brand.orange }]}
          activeOpacity={0.8}
        >
          <Text style={styles.emptyBtnText}>{actionLabel}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

export const TallyAccessDenied: React.FC<{
  capability: string;
  onBack: () => void;
}> = ({ capability, onBack }) => {
  const { isDark } = useTheme();
  return (
    <View style={styles.deniedBox}>
      <Feather name="lock" size={38} color={Brand.orange} />
      <Text style={[styles.deniedTitle, { color: isDark ? '#ffffff' : '#0f172a' }]}>
        Access Restricted
      </Text>
      <Text style={[styles.deniedSub, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
        Missing capability permission (`{capability}`). Contact your administrator.
      </Text>
      <TouchableOpacity
        onPress={onBack}
        style={[styles.emptyBtn, { backgroundColor: Brand.orange }]}
      >
        <Text style={styles.emptyBtnText}>Go Back</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  headerOuter: {
    gap: 10,
  },
  topNavbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    height: 52,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    minWidth: 64,
  },
  backBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },
  navTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 16.5,
    fontWeight: '800',
    letterSpacing: -0.2,
    paddingHorizontal: 6,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 6,
    minWidth: 64,
  },
  circleBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  syncPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    height: 32,
    borderRadius: 16,
  },
  syncPillText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#ffffff',
  },
  summaryCard: {
    marginHorizontal: 16,
    marginTop: 2,
    borderRadius: 18,
    borderWidth: 1,
    padding: 13,
    gap: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  cardTopMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    borderWidth: 1,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  headerSub: {
    fontSize: 11,
    fontWeight: '500',
    flex: 1,
    textAlign: 'right',
  },
  companyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 40,
    paddingHorizontal: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  companyIconBox: {
    width: 26,
    height: 26,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  companyBtnText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '700',
  },
  companyCountPill: {
    backgroundColor: primaryAlpha(0.14),
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
  },
  pickerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.58)',
    justifyContent: 'center',
    paddingHorizontal: 22,
  },
  pickerCard: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
  pickerHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  pickerTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  pickerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  pickerItemText: {
    fontSize: 13.5,
    fontWeight: '600',
    flex: 1,
    paddingRight: 8,
  },
  dateBar: {
    marginHorizontal: 16,
    marginTop: 8,
    height: 40,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dateText: {
    fontSize: 12,
    fontWeight: '700',
  },
  fyBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 8,
  },
  fyBadgeText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: Brand.orange,
  },
  tabsRow: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
  },
  tabPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  tabPillText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  tabCount: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 8,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
  },
  kpiCard: {
    width: '48.5%',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    gap: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  kpiTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  kpiDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  kpiTitle: {
    fontSize: 11,
    fontWeight: '600',
    flex: 1,
  },
  kpiIcon: {
    width: 22,
    height: 22,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiVal: {
    fontSize: 17,
    fontWeight: '800',
  },
  kpiBot: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  kpiSub: {
    fontSize: 10.5,
    fontWeight: '700',
    flex: 1,
  },
  kpiBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 6,
  },
  kpiBadgeText: {
    fontSize: 9.5,
    fontWeight: '800',
  },
  track: {
    width: '100%',
    borderRadius: 4,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 4,
  },
  sheetOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheetBackdrop: {
    backgroundColor: 'rgba(0,0,0,0.58)',
  },
  sheetCard: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    paddingHorizontal: 18,
    paddingBottom: 24,
  },
  sheetHandleArea: {
    paddingTop: 10,
    paddingBottom: 12,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 12,
  },
  sheetHeadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sheetTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  sheetSub: {
    fontSize: 12,
    marginTop: 2,
  },
  emptyBox: {
    marginHorizontal: 16,
    marginTop: 10,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 42,
    paddingHorizontal: 26,
    gap: 8,
  },
  emptyIconCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
  },
  emptySub: {
    fontSize: 12.5,
    textAlign: 'center',
  },
  emptyBtn: {
    marginTop: 8,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
  },
  emptyBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#ffffff',
  },
  deniedBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    gap: 10,
  },
  deniedTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  deniedSub: {
    fontSize: 13,
    textAlign: 'center',
  },
});
