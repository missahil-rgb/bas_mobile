// Breadcrumb: bas_mobile/src/components/staff/opportunities/OpportunityHistoryModal.tsx

import React from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Platform,
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { CrmOpportunity } from '../../../services/crmOpportunityService';

interface OpportunityHistoryModalProps {
  visible: boolean;
  onClose: () => void;
  opportunity: CrmOpportunity | null;
  events: any[];
  loading: boolean;
}

export const OpportunityHistoryModal: React.FC<OpportunityHistoryModalProps> = ({
  visible,
  onClose,
  opportunity,
  events,
  loading,
}) => {
  const { isDark } = useTheme();

  const {
    translateY,
    panResponder,
    closeWithAnimation,
    handleBackdropPress,
    handleScroll,
    handleScrollEndDrag,
  } = useBottomSheetDismiss({
    visible,
    onClose,
  });

  if (!visible && !opportunity) return null;

  return (
    <Modal
      visible={visible}
      animationType="none"
      transparent
      onRequestClose={closeWithAnimation}
    >
      <View style={styles.overlay}>
        <TouchableOpacity
          style={styles.dismissArea}
          activeOpacity={1}
          onPress={handleBackdropPress}
        />

        <Animated.View
          style={[
            styles.sheet,
            {
              backgroundColor: isDark ? '#121212' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
              transform: [{ translateY }],
            },
          ]}
          {...panResponder.panHandlers}
        >
          {/* Top Sheet Handle */}
          <View
            style={[
              styles.handle,
              { backgroundColor: isDark ? '#333333' : '#cbd5e1' },
            ]}
          />

          {/* Header Row */}
          <View
            style={[
              styles.headerRow,
              { borderBottomColor: isDark ? '#262626' : '#f1f5f9' },
            ]}
          >
            <View style={{ flex: 1, paddingRight: 10 }}>
              <View style={styles.headerTitleRow}>
                <View style={styles.iconCircle}>
                  <Feather name="clock" size={15} color="#6366f1" />
                </View>
                <Text
                  style={[
                    styles.headerTitle,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                  numberOfLines={1}
                >
                  Transfer & Activity History
                </Text>
              </View>
              {opportunity?.title ? (
                <Text
                  style={[
                    styles.dealSubTitle,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                  numberOfLines={1}
                >
                  {opportunity.title}
                </Text>
              ) : null}
            </View>

            <TouchableOpacity
              onPress={closeWithAnimation}
              style={[
                styles.closeIconBtn,
                { backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9' },
              ]}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather
                name="x"
                size={16}
                color={isDark ? '#a3a3a3' : '#64748b'}
              />
            </TouchableOpacity>
          </View>

          {/* Timeline Events Content */}
          <ScrollView
            style={styles.scrollArea}
            contentContainerStyle={styles.scrollContent}
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
            showsVerticalScrollIndicator={false}
          >
            {loading ? (
              <View style={styles.loadingBox}>
                <ActivityIndicator size="small" color="#6366f1" />
                <Text
                  style={[
                    styles.loadingText,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                >
                  Loading timeline history...
                </Text>
              </View>
            ) : events.length === 0 ? (
              <View style={styles.emptyBox}>
                <Feather
                  name="clock"
                  size={28}
                  color={isDark ? '#333333' : '#cbd5e1'}
                  style={{ marginBottom: 8 }}
                />
                <Text
                  style={[
                    styles.emptyTitle,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                >
                  No history recorded yet
                </Text>
                <Text
                  style={[
                    styles.emptySub,
                    { color: isDark ? '#737373' : '#94a3b8' },
                  ]}
                >
                  Stage transfers, activities, and follow-ups will be tracked
                  here.
                </Text>
              </View>
            ) : (
              <View style={styles.timelineList}>
                {events.map((ev, idx) => {
                  const isLast = idx === events.length - 1;
                  const dateStr = ev.createdAt
                    ? new Date(ev.createdAt).toLocaleString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })
                    : '';

                  return (
                    <View key={ev.id || String(idx)} style={styles.timelineItem}>
                      {/* Vertical line connector */}
                      {!isLast && (
                        <View
                          style={[
                            styles.verticalLine,
                            {
                              backgroundColor: isDark
                                ? '#262626'
                                : '#e2e8f0',
                            },
                          ]}
                        />
                      )}

                      {/* Bullet Dot */}
                      <View
                        style={[
                          styles.bulletDot,
                          {
                            backgroundColor: '#6366f1',
                            borderColor: isDark ? '#121212' : '#ffffff',
                          },
                        ]}
                      />

                      {/* Event Details Card */}
                      <View
                        style={[
                          styles.eventCard,
                          {
                            backgroundColor: isDark ? '#181818' : '#f8fafc',
                            borderColor: isDark ? '#262626' : '#f1f5f9',
                          },
                        ]}
                      >
                        <View style={styles.eventCardHeader}>
                          <Text
                            style={[
                              styles.eventTitle,
                              { color: isDark ? '#ffffff' : '#0f172a' },
                            ]}
                          >
                            {ev.title || 'Timeline Event'}
                          </Text>
                          {dateStr ? (
                            <Text
                              style={[
                                styles.eventDate,
                                { color: isDark ? '#737373' : '#94a3b8' },
                              ]}
                            >
                              {dateStr}
                            </Text>
                          ) : null}
                        </View>

                        {ev.description ? (
                          <Text
                            style={[
                              styles.eventDesc,
                              { color: isDark ? '#d4d4d4' : '#475569' },
                            ]}
                          >
                            {ev.description}
                          </Text>
                        ) : null}

                        {ev.performedByName ? (
                          <View style={styles.performerRow}>
                            <Feather
                              name="user"
                              size={10}
                              color={isDark ? '#a3a3a3' : '#64748b'}
                            />
                            <Text
                              style={[
                                styles.performerText,
                                { color: isDark ? '#a3a3a3' : '#64748b' },
                              ]}
                            >
                              By {ev.performedByName}
                            </Text>
                          </View>
                        ) : null}
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </ScrollView>

          {/* Footer Action */}
          <View
            style={[
              styles.footer,
              { borderTopColor: isDark ? '#262626' : '#f1f5f9' },
            ]}
          >
            <TouchableOpacity
              style={[
                styles.closeFooterBtn,
                { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
              ]}
              onPress={closeWithAnimation}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.closeFooterBtnText,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                Close
              </Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  dismissArea: {
    flex: 1,
  },
  sheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
    borderBottomWidth: 0,
    maxHeight: '85%',
    paddingBottom: Platform.OS === 'ios' ? 24 : 14,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: 8,
    marginBottom: 4,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(99, 102, 241, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  dealSubTitle: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
    paddingLeft: 36,
  },
  closeIconBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollArea: {
    flexShrink: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  loadingBox: {
    paddingVertical: 40,
    alignItems: 'center',
    gap: 10,
  },
  loadingText: {
    fontSize: 12.5,
    fontWeight: '500',
  },
  emptyBox: {
    paddingVertical: 40,
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 4,
  },
  emptySub: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 16,
  },
  timelineList: {
    paddingLeft: 4,
  },
  timelineItem: {
    position: 'relative',
    paddingLeft: 22,
    paddingBottom: 16,
  },
  verticalLine: {
    position: 'absolute',
    left: 4,
    top: 10,
    bottom: -6,
    width: 2,
  },
  bulletDot: {
    position: 'absolute',
    left: 0,
    top: 4,
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 2,
    zIndex: 1,
  },
  eventCard: {
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  eventCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  eventTitle: {
    fontSize: 13,
    fontWeight: '700',
    flex: 1,
    paddingRight: 8,
  },
  eventDate: {
    fontSize: 10.5,
    fontWeight: '600',
  },
  eventDesc: {
    fontSize: 12,
    lineHeight: 17,
  },
  performerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 6,
  },
  performerText: {
    fontSize: 10.5,
    fontWeight: '500',
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  closeFooterBtn: {
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeFooterBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
});
