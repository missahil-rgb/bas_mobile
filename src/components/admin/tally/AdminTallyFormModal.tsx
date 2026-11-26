// Breadcrumb: bas_mobile/src/components/admin/tally/AdminTallyFormModal.tsx

import React, { useState, useEffect, useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Switch,
  ActivityIndicator,
  Platform,
  Animated,
  KeyboardAvoidingView,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { useKeyboardOffset } from '../../../hooks/useKeyboardOffset';
import { hapticFeedback } from '../../../utils/haptics';
import { copyTextToClipboard } from '../../../utils/clipboardHelper';
import {
  TallyClient,
  TallyConnection,
  adminTallyService,
} from './adminTallyService';

export interface AdminTallyFormModalProps {
  visible: boolean;
  editingConnection: TallyConnection | null;
  clients: TallyClient[];
  defaultClientId?: string;
  apiUrl: string;
  token: string | null;
  onClose: () => void;
  onSuccess: () => Promise<void> | void;
}

export const AdminTallyFormModal: React.FC<AdminTallyFormModalProps> = ({
  visible,
  editingConnection,
  clients,
  defaultClientId,
  apiUrl,
  token,
  onClose,
  onSuccess,
}) => {
  const { isDark } = useTheme();
  const isEditing = Boolean(editingConnection);

  const [step, setStep] = useState<'form' | 'token-success'>('form');
  const [selectedClientId, setSelectedClientId] = useState('');
  const [clientPickerOpen, setClientPickerOpen] = useState(false);
  const [clientSearch, setClientSearch] = useState('');
  const [companyInputs, setCompanyInputs] = useState<string[]>(['']);
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Generated token response state
  const [generatedToken, setGeneratedToken] = useState('');
  const [tokenCopied, setTokenCopied] = useState(false);

  const {
    translateY,
    panResponder,
    closeWithAnimation,
    handleBackdropPress,
    handleScroll,
    handleScrollEndDrag,
  } = useBottomSheetDismiss({ visible, onClose });

  const {
    keyboardHeight,
    androidPaddingBottom,
    scrollViewRef,
    handleContainerLayout,
    registerFieldY,
    handleFieldFocus,
  } = useKeyboardOffset(visible);

  useEffect(() => {
    if (visible) {
      setStep('form');
      setError(null);
      setClientPickerOpen(false);
      setClientSearch('');
      setGeneratedToken('');
      setTokenCopied(false);

      if (editingConnection) {
        setSelectedClientId(editingConnection.clientId || '');
        setCompanyInputs(
          editingConnection.companyNames?.length
            ? [...editingConnection.companyNames]
            : ['']
        );
        setIsActive(editingConnection.isActive !== false);
      } else {
        setSelectedClientId(defaultClientId || '');
        setCompanyInputs(['']);
        setIsActive(true);
      }
    }
  }, [visible, editingConnection, defaultClientId]);

  const selectedClientName = useMemo(() => {
    if (editingConnection?.client) {
      return adminTallyService.getClientDisplayName(editingConnection.client);
    }
    const found = clients.find((c) => c.id === selectedClientId);
    if (found) return adminTallyService.getClientDisplayName(found);
    if (selectedClientId) return `Client (${selectedClientId.slice(-6)})`;
    return '';
  }, [editingConnection, clients, selectedClientId]);

  const filteredClients = useMemo(() => {
    const q = clientSearch.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter((c) => {
      const name = adminTallyService.getClientDisplayName(c).toLowerCase();
      const email = (c.email || '').toLowerCase();
      return name.includes(q) || email.includes(q);
    });
  }, [clients, clientSearch]);

  const handleAddCompanyRow = () => {
    hapticFeedback.selection();
    setCompanyInputs((prev) => [...prev, '']);
  };

  const handleRemoveCompanyRow = (index: number) => {
    if (companyInputs.length <= 1) return;
    hapticFeedback.selection();
    setCompanyInputs((prev) => prev.filter((_, i) => i !== index));
  };

  const handleCompanyChange = (index: number, val: string) => {
    setCompanyInputs((prev) => prev.map((item, i) => (i === index ? val : item)));
  };

  const handleCopyGeneratedToken = async () => {
    if (!generatedToken) return;
    await copyTextToClipboard(generatedToken);
    setTokenCopied(true);
    setTimeout(() => setTokenCopied(false), 2500);
  };

  const handleSubmit = async () => {
    if (!apiUrl || !token || saving) return;

    const cleanedCompanies = companyInputs
      .map((c) => c.trim())
      .filter((c) => c.length > 0);

    if (!isEditing && !selectedClientId && !defaultClientId) {
      setError('Please select a Client entity.');
      return;
    }

    if (cleanedCompanies.length === 0) {
      setError('At least one Tally Company Name is required.');
      return;
    }

    // Check duplicate company names locally before calling API
    const seen = new Set<string>();
    const uniqueCompanies: string[] = [];
    for (const c of cleanedCompanies) {
      const lower = c.toLowerCase();
      if (seen.has(lower)) {
        setError(`Duplicate company name "${c}" in your entries.`);
        return;
      }
      seen.add(lower);
      uniqueCompanies.push(c);
    }

    setSaving(true);
    setError(null);
    try {
      if (isEditing && editingConnection) {
        await adminTallyService.updateConnection(
          apiUrl,
          token,
          editingConnection.id,
          {
            companyNames: uniqueCompanies,
            isActive,
          }
        );
        hapticFeedback.success();
        await onSuccess();
        closeWithAnimation();
      } else {
        const result = await adminTallyService.createConnection(apiUrl, token, {
          clientId: selectedClientId || defaultClientId,
          companyNames: uniqueCompanies,
          isActive,
        });
        hapticFeedback.success();
        setGeneratedToken(result.agentToken);
        setStep('token-success');
        await onSuccess();
      }
    } catch (err: any) {
      hapticFeedback.error();
      setError(err?.message || 'Failed to save Tally connection.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={closeWithAnimation}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        onLayout={handleContainerLayout}
        style={[
          styles.overlay,
          androidPaddingBottom > 0
            ? { paddingBottom: androidPaddingBottom }
            : null,
        ]}
      >
        <TouchableOpacity
          style={{ flex: 1, minHeight: 24 }}
          activeOpacity={1}
          onPress={handleBackdropPress}
        />

        <Animated.View
          style={[
            styles.sheetContainer,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
              maxHeight: keyboardHeight > 0 ? '94%' : '90%',
              transform: [{ translateY }],
            },
          ]}
        >
          {/* Drag Handle + Header */}
          <View {...panResponder.panHandlers} style={styles.dragArea}>
            <View
              style={[
                styles.dragBar,
                { backgroundColor: isDark ? '#404040' : '#cbd5e1' },
              ]}
            />
            <View
              style={[
                styles.headerRow,
                { borderBottomColor: isDark ? '#262626' : '#f1f5f9' },
              ]}
            >
              <View style={styles.headerLeft}>
                <View
                  style={[
                    styles.headerIconBox,
                    {
                      backgroundColor:
                        step === 'token-success'
                          ? isDark
                            ? 'rgba(16, 185, 129, 0.14)'
                            : '#ecfdf5'
                          : isDark
                          ? 'rgba(249, 115, 22, 0.14)'
                          : '#fff7ed',
                    },
                  ]}
                >
                  <Feather
                    name={step === 'token-success' ? 'check-circle' : 'server'}
                    size={18}
                    color={
                      step === 'token-success' ? '#10b981' : Brand.orange
                    }
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.headerTitle,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    {step === 'token-success'
                      ? 'Token Generated!'
                      : isEditing
                      ? 'Edit Tally Agent'
                      : 'New Tally Connection'}
                  </Text>
                  <Text
                    style={[
                      styles.headerSubtitle,
                      { color: isDark ? '#737373' : '#94a3b8' },
                    ]}
                  >
                    {step === 'token-success'
                      ? 'COPY AGENT CREDENTIAL FOR DESKTOP BRIDGE'
                      : 'REAL-TIME TALLY XML SYNCHRONIZATION'}
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                onPress={closeWithAnimation}
                style={[
                  styles.closeBtn,
                  { backgroundColor: isDark ? '#222222' : '#f1f5f9' },
                ]}
              >
                <Feather
                  name="x"
                  size={18}
                  color={isDark ? '#a3a3a3' : '#64748b'}
                />
              </TouchableOpacity>
            </View>
          </View>

          {step === 'token-success' ? (
            <ScrollView
              onScroll={handleScroll}
              onScrollEndDrag={handleScrollEndDrag}
              scrollEventThrottle={16}
              contentContainerStyle={styles.successContainer}
            >
              <View
                style={[
                  styles.successBadgeCircle,
                  {
                    backgroundColor: isDark
                      ? 'rgba(16, 185, 129, 0.14)'
                      : '#ecfdf5',
                  },
                ]}
              >
                <Feather name="shield" size={32} color="#10b981" />
              </View>

              <Text
                style={[
                  styles.successHeading,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                Agent Bridge Ready
              </Text>
              <Text
                style={[
                  styles.successSub,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                Copy this agent token and paste it into your BAS Tally Desktop
                Agent setup on the client machine.
              </Text>

              <View
                style={[
                  styles.generatedTokenCard,
                  {
                    backgroundColor: isDark ? '#0d0d0d' : '#f8fafc',
                    borderColor: isDark ? '#2a2a2a' : '#cbd5e1',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.generatedTokenLabel,
                    { color: isDark ? '#737373' : '#94a3b8' },
                  ]}
                >
                  AGENT TOKEN
                </Text>
                <Text
                  selectable
                  style={[
                    styles.generatedTokenText,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  {generatedToken}
                </Text>
              </View>

              <TouchableOpacity
                style={[
                  styles.copyFullBtn,
                  {
                    backgroundColor: tokenCopied ? '#10b981' : Brand.orange,
                  },
                ]}
                onPress={handleCopyGeneratedToken}
                activeOpacity={0.85}
              >
                <Feather
                  name={tokenCopied ? 'check' : 'copy'}
                  size={16}
                  color="#ffffff"
                />
                <Text style={styles.copyFullBtnText}>
                  {tokenCopied ? 'Copied to Clipboard!' : 'Copy Agent Token'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.doneBtn,
                  {
                    backgroundColor: isDark ? '#1e1e1e' : '#f1f5f9',
                    borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                  },
                ]}
                onPress={closeWithAnimation}
              >
                <Text
                  style={[
                    styles.doneBtnText,
                    { color: isDark ? '#e5e5e5' : '#334155' },
                  ]}
                >
                  Done
                </Text>
              </TouchableOpacity>
            </ScrollView>
          ) : (
            <>
              <ScrollView
                ref={scrollViewRef}
                onScroll={handleScroll}
                onScrollEndDrag={handleScrollEndDrag}
                scrollEventThrottle={16}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="interactive"
                automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}
                style={styles.modalScroll}
                contentContainerStyle={[
                  styles.scrollContent,
                  keyboardHeight > 0 ? { paddingBottom: 24 } : null,
                ]}
              >
              {error ? (
                <View
                  style={[
                    styles.errorBanner,
                    {
                      backgroundColor: isDark
                        ? 'rgba(239, 68, 68, 0.14)'
                        : '#fef2f2',
                      borderColor: isDark
                        ? 'rgba(239, 68, 68, 0.35)'
                        : '#fecaca',
                    },
                  ]}
                >
                  <Feather name="alert-circle" size={14} color="#ef4444" />
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              ) : null}

              {/* Client Selector (Locked in Edit Mode) */}
              <Text
                style={[
                  styles.fieldLabel,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                CLIENT ENTITY *
              </Text>

              <TouchableOpacity
                disabled={isEditing}
                activeOpacity={0.78}
                onPress={() => {
                  hapticFeedback.selection();
                  setClientPickerOpen((prev) => !prev);
                }}
                style={[
                  styles.pickerTrigger,
                  {
                    backgroundColor: isEditing
                      ? isDark
                        ? '#101010'
                        : '#f1f5f9'
                      : isDark
                      ? '#1a1a1a'
                      : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <View style={styles.pickerTriggerLeft}>
                  <Feather
                    name={isEditing ? 'lock' : 'briefcase'}
                    size={15}
                    color={
                      isEditing
                        ? isDark
                          ? '#737373'
                          : '#94a3b8'
                        : Brand.orange
                    }
                  />
                  <Text
                    style={[
                      styles.pickerTriggerText,
                      {
                        color: selectedClientName
                          ? isDark
                            ? '#ffffff'
                            : '#0f172a'
                          : isDark
                          ? '#525252'
                          : '#94a3b8',
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {selectedClientName || 'Select a Client Entity...'}
                  </Text>
                </View>
                {!isEditing ? (
                  <Feather
                    name={clientPickerOpen ? 'chevron-up' : 'chevron-down'}
                    size={16}
                    color={isDark ? '#737373' : '#64748b'}
                  />
                ) : null}
              </TouchableOpacity>

              {isEditing ? (
                <Text
                  style={[
                    styles.lockHint,
                    { color: isDark ? '#737373' : '#94a3b8' },
                  ]}
                >
                  Client mapping is locked once the agent token is issued.
                </Text>
              ) : null}

              {clientPickerOpen && !isEditing ? (
                <View
                  style={[
                    styles.pickerDropdown,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.dropdownSearchBox,
                      {
                        backgroundColor: isDark ? '#121212' : '#ffffff',
                        borderColor: isDark ? '#262626' : '#e2e8f0',
                      },
                    ]}
                  >
                    <Feather
                      name="search"
                      size={13}
                      color={isDark ? '#737373' : '#94a3b8'}
                    />
                    <TextInput
                      style={[
                        styles.dropdownSearchInput,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                      placeholder="Filter clients..."
                      placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                      value={clientSearch}
                      onChangeText={setClientSearch}
                      autoCapitalize="none"
                    />
                  </View>

                  <ScrollView
                    style={{ maxHeight: 170 }}
                    nestedScrollEnabled
                    keyboardShouldPersistTaps="handled"
                  >
                    {filteredClients.length === 0 ? (
                      <Text
                        style={[
                          styles.emptyDropdownText,
                          { color: isDark ? '#737373' : '#94a3b8' },
                        ]}
                      >
                        No matching clients available.
                      </Text>
                    ) : (
                      filteredClients.map((client) => {
                        const selected = client.id === selectedClientId;
                        const label =
                          adminTallyService.getClientDisplayName(client);
                        return (
                          <TouchableOpacity
                            key={client.id}
                            style={[
                              styles.clientRow,
                              {
                                backgroundColor: selected
                                  ? isDark
                                    ? 'rgba(249, 115, 22, 0.14)'
                                    : '#fff7ed'
                                  : 'transparent',
                                borderBottomColor: isDark
                                  ? '#242424'
                                  : '#eef2f6',
                              },
                            ]}
                            onPress={() => {
                              hapticFeedback.selection();
                              setSelectedClientId(client.id);
                              setClientPickerOpen(false);
                            }}
                          >
                            <View style={{ flex: 1 }}>
                              <Text
                                style={[
                                  styles.clientRowTitle,
                                  {
                                    color: selected
                                      ? Brand.orange
                                      : isDark
                                      ? '#ffffff'
                                      : '#0f172a',
                                  },
                                ]}
                                numberOfLines={1}
                              >
                                {label}
                              </Text>
                              {client.email ? (
                                <Text
                                  style={[
                                    styles.clientRowEmail,
                                    { color: isDark ? '#737373' : '#94a3b8' },
                                  ]}
                                  numberOfLines={1}
                                >
                                  {client.email}
                                </Text>
                              ) : null}
                            </View>
                            {selected ? (
                              <Feather
                                name="check"
                                size={15}
                                color={Brand.orange}
                              />
                            ) : null}
                          </TouchableOpacity>
                        );
                      })
                    )}
                  </ScrollView>
                </View>
              ) : null}

              {/* Dynamic Tally Company Names */}
              <View
                onLayout={(e) =>
                  registerFieldY('companies', e.nativeEvent.layout.y)
                }
              >
                <View style={styles.companyHeaderRow}>
                  <Text
                    style={[
                      styles.fieldLabel,
                      { color: isDark ? '#a3a3a3' : '#64748b', marginTop: 16 },
                    ]}
                  >
                    LINKED TALLY COMPANIES *
                  </Text>
                  <Text
                    style={[
                      styles.countHint,
                      { color: isDark ? '#737373' : '#94a3b8' },
                    ]}
                  >
                    Exact name inside Tally Prime / ERP 9
                  </Text>
                </View>

                <View style={{ gap: 8 }}>
                  {companyInputs.map((companyVal, index) => (
                    <View key={`comp-row-${index}`} style={styles.companyInputRow}>
                      <View
                        style={[
                          styles.inputBox,
                          {
                            flex: 1,
                            backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                            borderColor: isDark ? '#262626' : '#e2e8f0',
                          },
                        ]}
                      >
                        <Feather
                          name="layers"
                          size={14}
                          color={Brand.orange}
                          style={{ marginRight: 8 }}
                        />
                        <TextInput
                          style={[
                            styles.textInput,
                            { color: isDark ? '#ffffff' : '#0f172a' },
                          ]}
                          placeholder={`e.g. Acme Industries Pvt Ltd (${index + 1})`}
                          placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                          value={companyVal}
                          onChangeText={(txt) => handleCompanyChange(index, txt)}
                          onFocus={() => handleFieldFocus('companies')}
                        />
                      </View>

                      {companyInputs.length > 1 ? (
                        <TouchableOpacity
                          style={[
                            styles.removeRowBtn,
                            {
                              backgroundColor: isDark
                                ? 'rgba(239, 68, 68, 0.14)'
                                : '#fef2f2',
                              borderColor: isDark
                                ? 'rgba(239, 68, 68, 0.3)'
                                : '#fecaca',
                            },
                          ]}
                          onPress={() => handleRemoveCompanyRow(index)}
                        >
                          <Feather name="trash-2" size={14} color="#ef4444" />
                        </TouchableOpacity>
                      ) : null}
                    </View>
                  ))}
                </View>

                <TouchableOpacity
                  style={[
                    styles.addCompanyBtn,
                    {
                      backgroundColor: isDark
                        ? 'rgba(249, 115, 22, 0.12)'
                        : '#fff7ed',
                      borderColor: isDark
                        ? 'rgba(249, 115, 22, 0.3)'
                        : '#fed7aa',
                    },
                  ]}
                  onPress={handleAddCompanyRow}
                >
                  <Feather name="plus" size={14} color={Brand.orange} />
                  <Text
                    style={[styles.addCompanyBtnText, { color: Brand.orange }]}
                  >
                    Add Another Company
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Active Status Toggle */}
              <View
                style={[
                  styles.toggleCard,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <View style={{ flex: 1, paddingRight: 10 }}>
                  <Text
                    style={[
                      styles.toggleTitle,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    Active Connection Bridge
                  </Text>
                  <Text
                    style={[
                      styles.toggleSubtitle,
                      { color: isDark ? '#737373' : '#94a3b8' },
                    ]}
                  >
                    Allow desktop agent authentication and real-time sync.
                  </Text>
                </View>
                <Switch
                  value={isActive}
                  onValueChange={(v) => {
                    hapticFeedback.selection();
                    setIsActive(v);
                  }}
                  trackColor={{
                    false: isDark ? '#333333' : '#cbd5e1',
                    true: Brand.orange,
                  }}
                  thumbColor="#ffffff"
                />
              </View>
            </ScrollView>

              {/* Pinned Footer matching AdminIpModals & AdminLocationModal */}
              <View
                style={[
                  styles.footerRow,
                  {
                    borderTopColor: isDark ? '#262626' : '#f1f5f9',
                    backgroundColor: isDark ? '#141414' : '#ffffff',
                    paddingBottom:
                      keyboardHeight > 0
                        ? 12
                        : Platform.OS === 'ios'
                        ? 28
                        : 16,
                  },
                ]}
              >
                <TouchableOpacity
                  style={[
                    styles.cancelBtn,
                    {
                      backgroundColor: isDark ? '#222222' : '#f1f5f9',
                    },
                  ]}
                  onPress={closeWithAnimation}
                >
                  <Text
                    style={[
                      styles.cancelBtnText,
                      { color: isDark ? '#d4d4d4' : '#475569' },
                    ]}
                  >
                    Cancel
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.submitBtn, saving && { opacity: 0.7 }]}
                  onPress={handleSubmit}
                  disabled={saving}
                  activeOpacity={0.85}
                >
                  {saving ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <>
                      <Feather
                        name={isEditing ? 'check' : 'key'}
                        size={15}
                        color="#ffffff"
                      />
                      <Text style={styles.submitBtnText}>
                        {isEditing ? 'Save Changes' : 'Generate Token'}
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </>
          )}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderTopWidth: 1,
    maxHeight: '90%',
    flexShrink: 1,
    overflow: 'hidden',
  },
  modalScroll: {
    flexShrink: 1,
  },
  dragArea: {
    paddingTop: 10,
    flexShrink: 0,
  },
  dragBar: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  headerIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  headerSubtitle: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 12,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
  },
  errorText: {
    color: '#ef4444',
    fontSize: 12,
    fontWeight: '700',
    flex: 1,
  },
  fieldLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.6,
    marginBottom: 7,
  },
  pickerTrigger: {
    height: 46,
    borderRadius: 13,
    borderWidth: 1,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pickerTriggerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    flex: 1,
  },
  pickerTriggerText: {
    fontSize: 13.5,
    fontWeight: '700',
    flex: 1,
  },
  lockHint: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 5,
  },
  pickerDropdown: {
    marginTop: 8,
    borderRadius: 14,
    borderWidth: 1,
    padding: 8,
  },
  dropdownSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 10,
    marginBottom: 6,
  },
  dropdownSearchInput: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '600',
    paddingVertical: 0,
  },
  emptyDropdownText: {
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
    paddingVertical: 14,
  },
  clientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: 9,
    borderBottomWidth: 1,
  },
  clientRowTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  clientRowEmail: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 1,
  },
  companyHeaderRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 8,
  },
  countHint: {
    fontSize: 10.5,
    fontWeight: '600',
  },
  companyInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  inputBox: {
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  textInput: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '600',
    paddingVertical: 0,
  },
  removeRowBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addCompanyBtn: {
    marginTop: 10,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  addCompanyBtnText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#6366f1',
  },
  toggleCard: {
    marginTop: 16,
    borderRadius: 14,
    borderWidth: 1,
    padding: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  toggleTitle: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  toggleSubtitle: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 2,
  },
  footerRow: {
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 10,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderTopWidth: 1,
  },
  cancelBtn: {
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 12,
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Brand.orange,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
  },
  submitBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
  },
  successContainer: {
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: Platform.OS === 'ios' ? 30 : 20,
    alignItems: 'center',
  },
  successBadgeCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  successHeading: {
    fontSize: 19,
    fontWeight: '800',
    letterSpacing: -0.3,
    marginBottom: 6,
  },
  successSub: {
    fontSize: 12.5,
    lineHeight: 18,
    textAlign: 'center',
    maxWidth: 300,
    marginBottom: 18,
  },
  generatedTokenCard: {
    width: '100%',
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    marginBottom: 14,
  },
  generatedTokenLabel: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.7,
    marginBottom: 6,
  },
  generatedTokenText: {
    fontSize: 13.5,
    fontWeight: '800',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    lineHeight: 20,
  },
  copyFullBtn: {
    width: '100%',
    height: 46,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 10,
  },
  copyFullBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '800',
  },
  doneBtn: {
    width: '100%',
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneBtnText: {
    fontSize: 13.5,
    fontWeight: '800',
  },
});

