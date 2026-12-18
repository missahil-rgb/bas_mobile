// Breadcrumb: bas_mobile/src/components/staff/leads/LeadConvertModal.tsx

import React, { useState, useEffect, useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
  Platform,
  Animated,
  FlatList,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { CrmLead, crmLeadService } from '../../../services/crmLeadService';
import { Calendar } from '../../common/Calendar';

export interface LeadConvertModalProps {
  visible: boolean;
  onClose: () => void;
  lead: CrmLead | null;
  apiUrl: string;
  token: string;
  currentUserEmployeeId?: string;
  onSuccess: () => void;
}

interface QuestionItem {
  id: string;
  name: string;
  type?: 'TEXT' | 'PERCENTAGE' | 'DROPDOWN' | 'MULTI';
  options?: string;
  isActive?: boolean;
}

interface PipelineItem {
  id: string;
  name: string;
  isActive?: boolean;
}

interface StageItem {
  id: string;
  name: string;
  pipelineId?: string;
}

const CLIENT_TYPE_OPTIONS = [
  {
    value: 'NBD',
    label: 'New Business Development',
    desc: 'Total new client bringing in a brand new task or project.',
  },
  {
    value: 'CRR-CRR',
    label: 'Current Recurring / Repeat',
    desc: 'Existing client returning for old, recurring, or similar work.',
  },
  {
    value: 'CRR-NBD',
    label: 'Current Recurring & NBD',
    desc: 'Existing client engaging for a completely new task or project expansion.',
  },
];

const LEGAL_ENTITY_OPTIONS = [
  { value: 'INDIVIDUAL', label: 'INDIVIDUAL' },
  { value: 'PROPRIETORSHIP', label: 'PROPRIETORSHIP' },
  { value: 'HUF', label: 'HUF' },
  { value: 'PARTNERSHIP_FIRM', label: 'PARTNERSHIP FIRM' },
  { value: 'LLP', label: 'LLP' },
  { value: 'PVT_LTD', label: 'PVT LTD' },
  { value: 'PUBLIC_LTD', label: 'PUBLIC LTD' },
  { value: 'TRUST', label: 'TRUST' },
  { value: 'SOCIETY', label: 'SOCIETY' },
  { value: 'OTHER', label: 'OTHER' },
];

export const LeadConvertModal: React.FC<LeadConvertModalProps> = ({
  visible,
  onClose,
  lead,
  apiUrl,
  token,
  currentUserEmployeeId,
  onSuccess,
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

  // Step state
  const [step, setStep] = useState<1 | 2>(1);
  const [submitting, setSubmitting] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const [showStep2Errors, setShowStep2Errors] = useState(false);

  // Step 1 State: Deal Type, Legal Entity, Medium, Questions & Remark
  const [clientType, setClientType] = useState<string>('');
  const [legalEntityType, setLegalEntityType] = useState<string>('INDIVIDUAL');
  const [medium, setMedium] = useState<'CALL' | 'TEXT' | ''>('');
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [remark, setRemark] = useState('');
  const [conversionNotes, setConversionNotes] = useState('');

  // Step 2 State: Entity Generation & Opportunity details
  const [accountName, setAccountName] = useState('');
  const [contactFirstName, setContactFirstName] = useState('');
  const [contactLastName, setContactLastName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhoneNumber, setContactPhoneNumber] = useState('');
  const [opportunityTitle, setOpportunityTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [expectedCloseDate, setExpectedCloseDate] = useState('');
  const [pipelineId, setPipelineId] = useState('');
  const [stageId, setStageId] = useState('');
  const [pipelines, setPipelines] = useState<PipelineItem[]>([]);
  const [stages, setStages] = useState<StageItem[]>([]);
  const [loadingPipelines, setLoadingPipelines] = useState(false);
  const [loadingStages, setLoadingStages] = useState(false);

  // Pickers & Calendar Overlays
  type PickerMode =
    | 'legalEntity'
    | 'pipeline'
    | 'stage'
    | { type: 'questionDropdown'; questionId: string; title: string; options: string[] }
    | null;

  const [activePicker, setActivePicker] = useState<PickerMode>(null);
  const [pickerSearch, setPickerSearch] = useState('');
  const [showCalendar, setShowCalendar] = useState(false);

  // Reset and initialize data on modal open
  useEffect(() => {
    if (visible && lead) {
      setStep(1);
      setShowErrors(false);
      setShowStep2Errors(false);
      setClientType('');
      setLegalEntityType('INDIVIDUAL');
      setMedium('');
      setAnswers({});
      setRemark('');
      setConversionNotes('');
      setActivePicker(null);
      setShowCalendar(false);

      // Initialize form fields
      setAccountName(lead.companyName || lead.name || '');
      setContactFirstName(lead.name || '');
      setContactLastName('');
      setContactEmail(lead.emailId || '');
      setContactPhoneNumber(lead.phoneNumber || '');
      setOpportunityTitle(`${lead.companyName || lead.name || 'Deal'} - New Deal`);
      setAmount('');
      setExpectedCloseDate('');
      setPipelineId('');
      setStageId('');

      // Fetch pre-conversion questions
      if (apiUrl && token) {
        setLoadingQuestions(true);
        crmLeadService
          .fetchPreConversionQuestions(apiUrl, token)
          .then((res) => {
            if (Array.isArray(res)) {
              setQuestions(res.filter((q) => q.isActive !== false));
            }
          })
          .catch(() => {})
          .finally(() => setLoadingQuestions(false));

        // Fetch pipelines
        setLoadingPipelines(true);
        crmLeadService
          .fetchPipelines(apiUrl, token)
          .then((pList) => {
            if (Array.isArray(pList) && pList.length > 0) {
              const activePipelines = pList.filter((p) => p.isActive !== false);
              setPipelines(activePipelines);
              if (activePipelines.length > 0) {
                const firstP = activePipelines[0];
                setPipelineId(firstP.id);
                // Fetch stages for first pipeline
                fetchStagesForPipeline(firstP.id);
              }
            }
          })
          .catch(() => {})
          .finally(() => setLoadingPipelines(false));
      }
    }
  }, [visible, lead, apiUrl, token]);

  const fetchStagesForPipeline = async (pId: string) => {
    if (!apiUrl || !token || !pId) return;
    setLoadingStages(true);
    try {
      const sList = await crmLeadService.fetchStages(apiUrl, token, pId);
      if (Array.isArray(sList)) {
        setStages(sList);
        if (sList.length > 0) {
          setStageId(sList[0].id);
        } else {
          setStageId('');
        }
      }
    } catch {
      setStages([]);
      setStageId('');
    } finally {
      setLoadingStages(false);
    }
  };

  const handlePipelineSelect = (selectedId: string) => {
    setPipelineId(selectedId);
    fetchStagesForPipeline(selectedId);
    setActivePicker(null);
  };

  if (!lead) return null;

  // Step 1 computations
  const totalQuestions = questions.length;
  const answeredCount = questions.filter((q) => (answers[q.id] || '').trim().length > 0).length;
  const answerPercentage = totalQuestions === 0 ? 100 : (answeredCount / totalQuestions) * 100;
  const requiresRemarkForAnswers = answerPercentage < 80;
  const isMissingInfo = !lead.companyName || !lead.phoneNumber;

  // Checkbox multi answer toggle
  const handleMultiCheckboxChange = (qId: string, option: string) => {
    const current = answers[qId]
      ? answers[qId].split(', ').map((s) => s.trim()).filter(Boolean)
      : [];
    let updated: string[];
    if (current.includes(option)) {
      updated = current.filter((o) => o !== option);
    } else {
      updated = [...current, option];
    }
    setAnswers({ ...answers, [qId]: updated.join(', ') });
  };

  // Step 1 -> Step 2 validation
  const handleNextStep = () => {
    setShowErrors(true);

    if (!clientType) {
      Alert.alert('Validation Error', 'Please select a Deal / Client Type.');
      return;
    }
    if (!legalEntityType) {
      Alert.alert('Validation Error', 'Please select a Legal Entity Type.');
      return;
    }
    if (!medium) {
      Alert.alert('Validation Error', 'Please select a Medium of Connection.');
      return;
    }

    if (requiresRemarkForAnswers && !remark.trim()) {
      Alert.alert(
        'Remark Required',
        `You answered less than 80% of the qualification questions (${Math.round(
          answerPercentage
        )}%). A remark is required to proceed.`
      );
      return;
    }

    // Build conversion notes summary
    let formattedNotes = `\n--- PRE-CONVERSION ATTEMPT ---\nClient Type: ${clientType}\nLegal Entity: ${legalEntityType}\nMedium: ${medium}\n`;
    formattedNotes += `Questions Answered: ${answeredCount}/${totalQuestions} (${Math.round(
      answerPercentage
    )}%)\n\n`;

    questions.forEach((q) => {
      formattedNotes += `Q: ${q.name}\nA: ${answers[q.id] || 'Not answered'}\n\n`;
    });

    if (remark.trim()) {
      formattedNotes += `General Remark: ${remark.trim()}\n`;
    }

    setConversionNotes(formattedNotes);
    setShowErrors(false);
    setStep(2);
  };

  // Final submit conversion
  const handleFinalSubmit = async () => {
    setShowStep2Errors(true);

    if (!opportunityTitle.trim()) {
      Alert.alert('Validation Error', 'Please enter an Opportunity Title.');
      return;
    }

    if (!lead.companyName && !accountName.trim()) {
      Alert.alert('Validation Error', 'Please enter an Account / Company Name.');
      return;
    }

    if (!lead.phoneNumber && !contactPhoneNumber.trim()) {
      Alert.alert('Validation Error', 'Please enter a Contact Phone Number.');
      return;
    }

    if (pipelines.length > 0 && !pipelineId) {
      Alert.alert('Validation Error', 'Please select a Pipeline.');
      return;
    }

    if (stages.length > 0 && !stageId) {
      Alert.alert('Validation Error', 'Please select a Stage.');
      return;
    }

    setSubmitting(true);
    try {
      const payload: any = {
        createAccount: true,
        createContact: true,
        createOpportunity: true,
        accountName: accountName.trim() || lead.companyName || lead.name,
        contactFirstName: contactFirstName.trim() || lead.name,
        contactLastName: contactLastName.trim() || undefined,
        contactEmail: contactEmail.trim() || undefined,
        contactPhoneNumber: contactPhoneNumber.trim() || lead.phoneNumber,
        opportunityTitle: opportunityTitle.trim(),
        amount: amount ? Number(amount) : undefined,
        expectedCloseDate: expectedCloseDate ? new Date(expectedCloseDate).toISOString() : undefined,
        pipelineId: pipelineId || undefined,
        stageId: stageId || undefined,
        clientType,
        legalEntityType,
        conversionNotes,
        ownerEmployeeId: lead.ownerEmployeeId || currentUserEmployeeId || undefined,
      };

      await crmLeadService.convertLead(apiUrl, token, lead.id, payload);
      Alert.alert('Success', 'Lead successfully converted into Opportunity!');
      onSuccess();
      closeWithAnimation();
    } catch (err: any) {
      Alert.alert('Conversion Failed', err.message || 'Failed to convert lead.');
    } finally {
      setSubmitting(false);
    }
  };

  // Selected names for buttons
  const selectedPipelineName =
    pipelines.find((p) => p.id === pipelineId)?.name || (loadingPipelines ? 'Loading...' : 'Select Pipeline');
  const selectedStageName =
    stages.find((s) => s.id === stageId)?.name || (loadingStages ? 'Loading...' : 'Select Stage');

  return (
    <Modal
      visible={visible}
      animationType="none"
      transparent
      onRequestClose={() => {
        if (showCalendar) setShowCalendar(false);
        else if (activePicker) setActivePicker(null);
        else closeWithAnimation();
      }}
    >
      <View style={styles.overlay}>
        <TouchableOpacity
          style={styles.dismissArea}
          activeOpacity={1}
          onPress={() => {
            if (showCalendar) setShowCalendar(false);
            else if (activePicker) setActivePicker(null);
            else handleBackdropPress();
          }}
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
          <View style={[styles.handle, { backgroundColor: isDark ? '#333333' : '#cbd5e1' }]} />

          {/* Modal Header */}
          <View style={[styles.headerRow, { borderBottomColor: isDark ? '#262626' : '#f1f5f9' }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
              <View
                style={[
                  styles.iconBox,
                  { backgroundColor: isDark ? primaryAlpha(0.15) : Brand.orangeBg },
                ]}
              >
                <Feather name="trending-up" size={17} color={Brand.orange} />
              </View>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text style={[styles.title, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                    Convert Lead
                  </Text>
                  <View
                    style={[
                      styles.stepPill,
                      { backgroundColor: isDark ? '#1f1f1f' : '#f1f5f9', borderColor: isDark ? '#333333' : '#e2e8f0' },
                    ]}
                  >
                    <Text style={[styles.stepPillText, { color: Brand.orange }]}>
                      Step {step} of 2
                    </Text>
                  </View>
                </View>
                <Text
                  style={[styles.subtitle, { color: isDark ? '#a3a3a3' : '#64748b' }]}
                  numberOfLines={1}
                >
                  Converting: <Text style={{ fontWeight: '700' }}>{lead.name}</Text>
                </Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={closeWithAnimation}
              style={[styles.closeBtn, { backgroundColor: isDark ? '#1e1e1e' : '#f1f5f9' }]}
            >
              <Feather name="x" size={16} color={isDark ? '#d4d4d4' : '#64748b'} />
            </TouchableOpacity>
          </View>

          {/* Body */}
          <ScrollView
            showsVerticalScrollIndicator={false}
            style={styles.body}
            contentContainerStyle={styles.bodyContent}
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
          >
            {/* ========================================================= */}
            {/* STEP 1: CONTACT VERIFICATION & CLIENT TYPE                */}
            {/* ========================================================= */}
            {step === 1 && (
              <View style={styles.stepContainer}>
                {/* 1. Deal / Client Type */}
                <View style={styles.formGroup}>
                  <Text
                    style={[
                      styles.label,
                      { color: showErrors && !clientType ? '#ef4444' : isDark ? '#d4d4d4' : '#334155' },
                    ]}
                  >
                    DEAL / CLIENT TYPE *
                  </Text>

                  <View style={styles.clientTypeCards}>
                    {CLIENT_TYPE_OPTIONS.map((opt) => {
                      const isSelected = clientType === opt.value;
                      return (
                        <TouchableOpacity
                          key={opt.value}
                          activeOpacity={0.75}
                          onPress={() => setClientType(opt.value)}
                          style={[
                            styles.clientTypeCard,
                            {
                              backgroundColor: isSelected
                                ? isDark
                                  ? primaryAlpha(0.12)
                                  : Brand.orangeBg
                                : isDark
                                ? '#181818'
                                : '#f8fafc',
                              borderColor: isSelected
                                ? Brand.orange
                                : showErrors && !clientType
                                ? '#ef4444'
                                : isDark
                                ? '#2e2e2e'
                                : '#e2e8f0',
                            },
                          ]}
                        >
                          <View style={styles.clientTypeCardTop}>
                            <View
                              style={[
                                styles.badgeBox,
                                {
                                  backgroundColor: isSelected
                                    ? Brand.orange
                                    : isDark
                                    ? '#262626'
                                    : '#e2e8f0',
                                },
                              ]}
                            >
                              <Text
                                style={[
                                  styles.badgeText,
                                  { color: isSelected ? '#ffffff' : isDark ? '#a3a3a3' : '#475569' },
                                ]}
                              >
                                {opt.value}
                              </Text>
                            </View>

                            <Text
                              style={[
                                styles.clientTypeTitle,
                                { color: isSelected ? Brand.orange : isDark ? '#ffffff' : '#0f172a' },
                              ]}
                            >
                              {opt.label}
                            </Text>

                            {isSelected && (
                              <Feather name="check-circle" size={16} color={Brand.orange} style={{ marginLeft: 'auto' }} />
                            )}
                          </View>

                          <Text
                            style={[
                              styles.clientTypeDesc,
                              { color: isDark ? '#888888' : '#64748b' },
                            ]}
                          >
                            {opt.desc}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>

                {/* 2. Legal Entity Type */}
                <View style={styles.formGroup}>
                  <Text
                    style={[
                      styles.label,
                      { color: showErrors && !legalEntityType ? '#ef4444' : isDark ? '#d4d4d4' : '#334155' },
                    ]}
                  >
                    LEGAL ENTITY TYPE *
                  </Text>
                  <TouchableOpacity
                    activeOpacity={0.7}
                    onPress={() => {
                      setPickerSearch('');
                      setActivePicker('legalEntity');
                    }}
                    style={[
                      styles.selectButton,
                      {
                        backgroundColor: isDark ? '#181818' : '#f8fafc',
                        borderColor: showErrors && !legalEntityType ? '#ef4444' : isDark ? '#2e2e2e' : '#e2e8f0',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.selectButtonText,
                        { color: isDark ? '#ffffff' : '#0f172a', fontWeight: '700' },
                      ]}
                    >
                      {legalEntityType || 'Select Entity Type...'}
                    </Text>
                    <Feather name="chevron-down" size={16} color={isDark ? '#a3a3a3' : '#64748b'} />
                  </TouchableOpacity>
                </View>

                {/* 3. Medium of Connection */}
                <View style={styles.formGroup}>
                  <Text
                    style={[
                      styles.label,
                      { color: showErrors && !medium ? '#ef4444' : isDark ? '#d4d4d4' : '#334155' },
                    ]}
                  >
                    MEDIUM OF CONNECTION *
                  </Text>
                  <View style={styles.mediumRow}>
                    <TouchableOpacity
                      activeOpacity={0.75}
                      onPress={() => setMedium('CALL')}
                      style={[
                        styles.mediumCard,
                        {
                          backgroundColor:
                            medium === 'CALL'
                              ? isDark
                                ? 'rgba(59, 130, 246, 0.15)'
                                : '#eff6ff'
                              : isDark
                              ? '#181818'
                              : '#f8fafc',
                          borderColor:
                            medium === 'CALL'
                              ? '#3b82f6'
                              : showErrors && !medium
                              ? '#ef4444'
                              : isDark
                              ? '#2e2e2e'
                              : '#e2e8f0',
                        },
                      ]}
                    >
                      <Feather
                        name="phone"
                        size={18}
                        color={medium === 'CALL' ? '#3b82f6' : isDark ? '#a3a3a3' : '#64748b'}
                      />
                      <Text
                        style={[
                          styles.mediumCardText,
                          {
                            color: medium === 'CALL' ? '#3b82f6' : isDark ? '#ffffff' : '#0f172a',
                            fontWeight: medium === 'CALL' ? '700' : '500',
                          },
                        ]}
                      >
                        Call
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      activeOpacity={0.75}
                      onPress={() => setMedium('TEXT')}
                      style={[
                        styles.mediumCard,
                        {
                          backgroundColor:
                            medium === 'TEXT'
                              ? isDark
                                ? 'rgba(59, 130, 246, 0.15)'
                                : '#eff6ff'
                              : isDark
                              ? '#181818'
                              : '#f8fafc',
                          borderColor:
                            medium === 'TEXT'
                              ? '#3b82f6'
                              : showErrors && !medium
                              ? '#ef4444'
                              : isDark
                              ? '#2e2e2e'
                              : '#e2e8f0',
                        },
                      ]}
                    >
                      <Feather
                        name="message-square"
                        size={18}
                        color={medium === 'TEXT' ? '#3b82f6' : isDark ? '#a3a3a3' : '#64748b'}
                      />
                      <Text
                        style={[
                          styles.mediumCardText,
                          {
                            color: medium === 'TEXT' ? '#3b82f6' : isDark ? '#ffffff' : '#0f172a',
                            fontWeight: medium === 'TEXT' ? '700' : '500',
                          },
                        ]}
                      >
                        Text
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* 4. Pre-Conversion Qualification Questions (Shown when Medium selected) */}
                {(medium === 'CALL' || medium === 'TEXT') && (
                  <View style={styles.questionsContainer}>
                    {/* Qualification Notice - only shown if questions exist */}
                    {questions.length > 0 && (
                      <View
                        style={[
                          styles.noticeBox,
                          {
                            backgroundColor: isDark ? 'rgba(99, 102, 241, 0.12)' : '#eef2ff',
                            borderColor: isDark ? 'rgba(99, 102, 241, 0.25)' : '#c7d2fe',
                          },
                        ]}
                      >
                        <Feather name="info" size={15} color="#6366f1" style={{ marginTop: 2 }} />
                        <Text
                          style={[
                            styles.noticeText,
                            { color: isDark ? '#c7d2fe' : '#3730a3' },
                          ]}
                        >
                          Verify qualification by answering the following questions. You must answer at
                          least 80% to proceed without a mandatory remark.
                        </Text>
                      </View>
                    )}

                    {/* Progress pill */}
                    {totalQuestions > 0 && (
                      <View style={styles.progressRow}>
                        <Text style={[styles.progressText, { color: isDark ? '#94a3b8' : '#64748b' }]}>
                          Progress: {answeredCount} / {totalQuestions} answered ({Math.round(answerPercentage)}%)
                        </Text>
                        <View
                          style={[
                            styles.progressBadge,
                            {
                              backgroundColor: requiresRemarkForAnswers
                                ? isDark
                                  ? 'rgba(239, 68, 68, 0.15)'
                                  : '#fee2e2'
                                : isDark
                                ? 'rgba(16, 185, 129, 0.15)'
                                : '#dcfce7',
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.progressBadgeText,
                              { color: requiresRemarkForAnswers ? '#ef4444' : '#10b981' },
                            ]}
                          >
                            {requiresRemarkForAnswers ? 'Remark Required' : 'Passed (≥ 80%)'}
                          </Text>
                        </View>
                      </View>
                    )}

                    {loadingQuestions ? (
                      <View style={{ paddingVertical: 20, alignItems: 'center' }}>
                        <ActivityIndicator size="small" color={Brand.orange} />
                        <Text style={[styles.loadingText, { color: isDark ? '#737373' : '#94a3b8' }]}>
                          Loading qualification questions...
                        </Text>
                      </View>
                    ) : (
                      questions.map((q, idx) => (
                        <View key={q.id} style={styles.questionItem}>
                          <Text
                            style={[
                              styles.questionTitle,
                              { color: isDark ? '#ffffff' : '#0f172a' },
                            ]}
                          >
                            {idx + 1}. {q.name}
                          </Text>

                          {/* TEXT */}
                          {(!q.type || q.type === 'TEXT') && (
                            <TextInput
                              style={[
                                styles.textInput,
                                {
                                  backgroundColor: isDark ? '#181818' : '#f8fafc',
                                  borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                                  color: isDark ? '#ffffff' : '#0f172a',
                                },
                              ]}
                              placeholder="Enter answer..."
                              placeholderTextColor={isDark ? '#64748b' : '#94a3b8'}
                              value={answers[q.id] || ''}
                              onChangeText={(val) => setAnswers({ ...answers, [q.id]: val })}
                            />
                          )}

                          {/* PERCENTAGE */}
                          {q.type === 'PERCENTAGE' && (
                            <TextInput
                              style={[
                                styles.textInput,
                                {
                                  backgroundColor: isDark ? '#181818' : '#f8fafc',
                                  borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                                  color: isDark ? '#ffffff' : '#0f172a',
                                },
                              ]}
                              placeholder="Enter percentage (0-100)..."
                              placeholderTextColor={isDark ? '#64748b' : '#94a3b8'}
                              keyboardType="numeric"
                              value={answers[q.id] || ''}
                              onChangeText={(val) => setAnswers({ ...answers, [q.id]: val })}
                            />
                          )}

                          {/* DROPDOWN */}
                          {q.type === 'DROPDOWN' && (
                            <TouchableOpacity
                              activeOpacity={0.7}
                              onPress={() => {
                                const opts = (q.options || '')
                                  .split(',')
                                  .map((s) => s.trim())
                                  .filter(Boolean);
                                setActivePicker({
                                  type: 'questionDropdown',
                                  questionId: q.id,
                                  title: q.name,
                                  options: opts,
                                });
                              }}
                              style={[
                                styles.selectButton,
                                {
                                  backgroundColor: isDark ? '#181818' : '#f8fafc',
                                  borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                                },
                              ]}
                            >
                              <Text
                                style={[
                                  styles.selectButtonText,
                                  {
                                    color: answers[q.id]
                                      ? isDark
                                        ? '#ffffff'
                                        : '#0f172a'
                                      : isDark
                                      ? '#64748b'
                                      : '#94a3b8',
                                  },
                                ]}
                              >
                                {answers[q.id] || 'Select an option...'}
                              </Text>
                              <Feather name="chevron-down" size={16} color={isDark ? '#a3a3a3' : '#64748b'} />
                            </TouchableOpacity>
                          )}

                          {/* MULTI CHECKBOX */}
                          {q.type === 'MULTI' && (
                            <View style={styles.multiChipsContainer}>
                              {(q.options || '')
                                .split(',')
                                .map((s) => s.trim())
                                .filter(Boolean)
                                .map((opt) => {
                                  const isChecked = (answers[q.id] || '')
                                    .split(', ')
                                    .includes(opt);
                                  return (
                                    <TouchableOpacity
                                      key={opt}
                                      activeOpacity={0.7}
                                      onPress={() => handleMultiCheckboxChange(q.id, opt)}
                                      style={[
                                        styles.multiChip,
                                        {
                                          backgroundColor: isChecked
                                            ? isDark
                                              ? 'rgba(59, 130, 246, 0.18)'
                                              : '#eff6ff'
                                            : isDark
                                            ? '#1a1a1a'
                                            : '#f8fafc',
                                          borderColor: isChecked
                                            ? '#3b82f6'
                                            : isDark
                                            ? '#2e2e2e'
                                            : '#e2e8f0',
                                        },
                                      ]}
                                    >
                                      <Feather
                                        name={isChecked ? 'check-square' : 'square'}
                                        size={13}
                                        color={isChecked ? '#3b82f6' : isDark ? '#737373' : '#94a3b8'}
                                      />
                                      <Text
                                        style={[
                                          styles.multiChipText,
                                          {
                                            color: isChecked
                                              ? '#3b82f6'
                                              : isDark
                                              ? '#d4d4d4'
                                              : '#334155',
                                            fontWeight: isChecked ? '700' : '500',
                                          },
                                        ]}
                                      >
                                        {opt}
                                      </Text>
                                    </TouchableOpacity>
                                  );
                                })}
                            </View>
                          )}
                        </View>
                      ))
                    )}

                    {/* Remarks Input */}
                    {(requiresRemarkForAnswers || remark.length > 0 || showErrors || questions.length === 0) && (
                      <View style={styles.formGroup}>
                        <Text
                          style={[
                            styles.label,
                            {
                              color:
                                showErrors && requiresRemarkForAnswers && !remark.trim()
                                  ? '#ef4444'
                                  : requiresRemarkForAnswers
                                  ? '#ef4444'
                                  : isDark
                                  ? '#d4d4d4'
                                  : '#334155',
                            },
                          ]}
                        >
                          {requiresRemarkForAnswers
                            ? 'REQUIRED REMARK (< 80% ANSWERED) *'
                            : 'ADDITIONAL REMARK (OPTIONAL)'}
                        </Text>
                        <TextInput
                          style={[
                            styles.textArea,
                            {
                              backgroundColor: isDark ? '#181818' : '#f8fafc',
                              borderColor:
                                showErrors && requiresRemarkForAnswers && !remark.trim()
                                  ? '#ef4444'
                                  : isDark
                                  ? '#2e2e2e'
                                  : '#e2e8f0',
                              color: isDark ? '#ffffff' : '#0f172a',
                            },
                          ]}
                          placeholder="Explain why questions were skipped or provide handover notes..."
                          placeholderTextColor={isDark ? '#64748b' : '#94a3b8'}
                          multiline
                          numberOfLines={3}
                          value={remark}
                          onChangeText={setRemark}
                        />
                      </View>
                    )}
                  </View>
                )}
              </View>
            )}

            {/* ========================================================= */}
            {/* STEP 2: ENTITY GENERATION (ACCOUNT, CONTACT, OPPORTUNITY) */}
            {/* ========================================================= */}
            {step === 2 && (
              <View style={styles.stepContainer}>
                {/* 1. AUTO-GENERATION BANNER */}
                <View
                  style={[
                    styles.autoGenBanner,
                    {
                      backgroundColor: isDark ? 'rgba(59, 130, 246, 0.1)' : '#eff6ff',
                      borderColor: isDark ? 'rgba(59, 130, 246, 0.25)' : '#bfdbfe',
                    },
                  ]}
                >
                  <View style={styles.autoGenHeader}>
                    <View style={styles.iconCluster}>
                      <View style={[styles.clusterCircle, { backgroundColor: '#3b82f6', zIndex: 3 }]}>
                        <Feather name="briefcase" size={12} color="#ffffff" />
                      </View>
                      <View
                        style={[
                          styles.clusterCircle,
                          { backgroundColor: '#10b981', zIndex: 2, marginLeft: -8 },
                        ]}
                      >
                        <Feather name="user" size={12} color="#ffffff" />
                      </View>
                      <View
                        style={[
                          styles.clusterCircle,
                          { backgroundColor: Brand.orange, zIndex: 1, marginLeft: -8 },
                        ]}
                      >
                        <Feather name="target" size={12} color="#ffffff" />
                      </View>
                    </View>

                    <View style={styles.defaultBadge}>
                      <Feather name="check" size={10} color="#10b981" />
                      <Text style={styles.defaultBadgeText}>Default</Text>
                    </View>
                  </View>

                  <Text style={[styles.autoGenTitle, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                    Account, Contact & Opportunity
                  </Text>
                  <Text style={[styles.autoGenSub, { color: isDark ? '#94a3b8' : '#64748b' }]}>
                    Records will be automatically generated from the lead details.
                  </Text>
                </View>

                {/* 2. MISSING INFORMATION BLOCK */}
                {isMissingInfo && (
                  <View
                    style={[
                      styles.missingInfoCard,
                      {
                        backgroundColor: isDark ? 'rgba(245, 158, 11, 0.1)' : '#fffbeb',
                        borderColor: isDark ? 'rgba(245, 158, 11, 0.25)' : '#fde68a',
                      },
                    ]}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                      <Feather name="alert-circle" size={15} color="#f59e0b" />
                      <Text style={[styles.missingInfoTitle, { color: isDark ? '#fbbf24' : '#b45309' }]}>
                        Missing Information
                      </Text>
                    </View>
                    <Text style={[styles.missingInfoDesc, { color: isDark ? '#fcd34d' : '#92400e' }]}>
                      Please provide the missing details below to properly generate the Account and Contact
                      records.
                    </Text>

                    {!lead.companyName && (
                      <View style={styles.missingFormGroup}>
                        <Text style={[styles.missingLabel, { color: isDark ? '#fcd34d' : '#92400e' }]}>
                          Company / Account Name *
                        </Text>
                        <TextInput
                          style={[
                            styles.missingInput,
                            {
                              backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                              borderColor:
                                showStep2Errors && !accountName.trim()
                                  ? '#ef4444'
                                  : isDark
                                  ? '#333333'
                                  : '#fde68a',
                              color: isDark ? '#ffffff' : '#0f172a',
                            },
                          ]}
                          placeholder="e.g. Acme Corp"
                          placeholderTextColor={isDark ? '#64748b' : '#94a3b8'}
                          value={accountName}
                          onChangeText={setAccountName}
                        />
                      </View>
                    )}

                    {!lead.emailId && (
                      <View style={styles.missingFormGroup}>
                        <Text style={[styles.missingLabel, { color: isDark ? '#fcd34d' : '#92400e' }]}>
                          Contact Email (Optional)
                        </Text>
                        <TextInput
                          style={[
                            styles.missingInput,
                            {
                              backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                              borderColor: isDark ? '#333333' : '#fde68a',
                              color: isDark ? '#ffffff' : '#0f172a',
                            },
                          ]}
                          placeholder="e.g. contact@client.com"
                          placeholderTextColor={isDark ? '#64748b' : '#94a3b8'}
                          keyboardType="email-address"
                          value={contactEmail}
                          onChangeText={setContactEmail}
                        />
                      </View>
                    )}

                    {!lead.phoneNumber && (
                      <View style={styles.missingFormGroup}>
                        <Text style={[styles.missingLabel, { color: isDark ? '#fcd34d' : '#92400e' }]}>
                          Contact Phone *
                        </Text>
                        <TextInput
                          style={[
                            styles.missingInput,
                            {
                              backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                              borderColor:
                                showStep2Errors && !contactPhoneNumber.trim()
                                  ? '#ef4444'
                                  : isDark
                                  ? '#333333'
                                  : '#fde68a',
                              color: isDark ? '#ffffff' : '#0f172a',
                            },
                          ]}
                          placeholder="e.g. 9876543210"
                          placeholderTextColor={isDark ? '#64748b' : '#94a3b8'}
                          keyboardType="phone-pad"
                          value={contactPhoneNumber}
                          onChangeText={setContactPhoneNumber}
                        />
                      </View>
                    )}
                  </View>
                )}

                {/* 3. OPPORTUNITY DETAILS */}
                <View
                  style={[
                    styles.opportunityCard,
                    {
                      backgroundColor: isDark ? '#161616' : '#f8fafc',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                >
                  <View style={styles.opportunityHeader}>
                    <Feather name="target" size={15} color={Brand.orange} />
                    <Text style={[styles.opportunityHeaderText, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                      Opportunity Details
                    </Text>
                  </View>

                  {/* Title */}
                  <View style={styles.formGroup}>
                    <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                      OPPORTUNITY TITLE *
                    </Text>
                    <TextInput
                      style={[
                        styles.textInput,
                        {
                          backgroundColor: isDark ? '#1f1f1f' : '#ffffff',
                          borderColor:
                            showStep2Errors && !opportunityTitle.trim()
                              ? '#ef4444'
                              : isDark
                              ? '#333333'
                              : '#e2e8f0',
                          color: isDark ? '#ffffff' : '#0f172a',
                        },
                      ]}
                      placeholder="e.g. Annual Audit Deal"
                      placeholderTextColor={isDark ? '#64748b' : '#94a3b8'}
                      value={opportunityTitle}
                      onChangeText={setOpportunityTitle}
                    />
                  </View>

                  {/* Pipeline & Stage */}
                  <View style={styles.twoColRow}>
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[
                          styles.label,
                          {
                            color:
                              showStep2Errors && pipelines.length > 0 && !pipelineId
                                ? '#ef4444'
                                : isDark
                                ? '#d4d4d4'
                                : '#334155',
                          },
                        ]}
                      >
                        PIPELINE *
                      </Text>
                      <TouchableOpacity
                        activeOpacity={0.7}
                        onPress={() => {
                          setPickerSearch('');
                          setActivePicker('pipeline');
                        }}
                        style={[
                          styles.selectButton,
                          {
                            backgroundColor: isDark ? '#1f1f1f' : '#ffffff',
                            borderColor:
                              showStep2Errors && pipelines.length > 0 && !pipelineId
                                ? '#ef4444'
                                : isDark
                                ? '#333333'
                                : '#e2e8f0',
                          },
                        ]}
                      >
                        <Text
                          style={[styles.selectButtonText, { color: isDark ? '#ffffff' : '#0f172a' }]}
                          numberOfLines={1}
                        >
                          {selectedPipelineName}
                        </Text>
                        <Feather name="chevron-down" size={14} color={isDark ? '#a3a3a3' : '#64748b'} />
                      </TouchableOpacity>
                    </View>

                    <View style={{ flex: 1 }}>
                      <Text
                        style={[
                          styles.label,
                          {
                            color:
                              showStep2Errors && stages.length > 0 && !stageId
                                ? '#ef4444'
                                : isDark
                                ? '#d4d4d4'
                                : '#334155',
                          },
                        ]}
                      >
                        STAGE *
                      </Text>
                      <TouchableOpacity
                        activeOpacity={0.7}
                        onPress={() => {
                          setPickerSearch('');
                          setActivePicker('stage');
                        }}
                        style={[
                          styles.selectButton,
                          {
                            backgroundColor: isDark ? '#1f1f1f' : '#ffffff',
                            borderColor:
                              showStep2Errors && stages.length > 0 && !stageId
                                ? '#ef4444'
                                : isDark
                                ? '#333333'
                                : '#e2e8f0',
                          },
                        ]}
                      >
                        <Text
                          style={[styles.selectButtonText, { color: isDark ? '#ffffff' : '#0f172a' }]}
                          numberOfLines={1}
                        >
                          {selectedStageName}
                        </Text>
                        <Feather name="chevron-down" size={14} color={isDark ? '#a3a3a3' : '#64748b'} />
                      </TouchableOpacity>
                    </View>
                  </View>

                  {/* Estimated Amount & Expected Close Date */}
                  <View style={styles.twoColRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                        ESTIMATED AMOUNT (₹)
                      </Text>
                      <TextInput
                        style={[
                          styles.textInput,
                          {
                            backgroundColor: isDark ? '#1f1f1f' : '#ffffff',
                            borderColor: isDark ? '#333333' : '#e2e8f0',
                            color: isDark ? '#ffffff' : '#0f172a',
                          },
                        ]}
                        placeholder="0.00"
                        placeholderTextColor={isDark ? '#64748b' : '#94a3b8'}
                        keyboardType="numeric"
                        value={amount}
                        onChangeText={setAmount}
                      />
                    </View>

                    <View style={{ flex: 1 }}>
                      <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                        EXPECTED CLOSE DATE
                      </Text>
                      <TouchableOpacity
                        activeOpacity={0.7}
                        onPress={() => setShowCalendar(true)}
                        style={[
                          styles.selectButton,
                          {
                            backgroundColor: isDark ? '#1f1f1f' : '#ffffff',
                            borderColor: isDark ? '#333333' : '#e2e8f0',
                          },
                        ]}
                      >
                        <Feather
                          name="calendar"
                          size={13}
                          color={expectedCloseDate ? Brand.orange : isDark ? '#a3a3a3' : '#64748b'}
                          style={{ marginRight: 6 }}
                        />
                        <Text
                          style={[
                            styles.selectButtonText,
                            {
                              color: expectedCloseDate
                                ? isDark
                                  ? '#ffffff'
                                  : '#0f172a'
                                : isDark
                                ? '#64748b'
                                : '#94a3b8',
                            },
                          ]}
                          numberOfLines={1}
                        >
                          {expectedCloseDate || 'Select Date...'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              </View>
            )}
          </ScrollView>

          {/* Action Footer */}
          <View style={[styles.footer, { borderTopColor: isDark ? '#262626' : '#f1f5f9' }]}>
            {step === 1 ? (
              <>
                <TouchableOpacity
                  style={[styles.cancelBtn, { borderColor: isDark ? '#333333' : '#cbd5e1' }]}
                  onPress={closeWithAnimation}
                  disabled={submitting}
                >
                  <Text style={[styles.cancelBtnText, { color: isDark ? '#d4d4d4' : '#475569' }]}>
                    Cancel
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.submitBtn, { backgroundColor: Brand.orange }]}
                  onPress={handleNextStep}
                  activeOpacity={0.8}
                >
                  <Text style={styles.submitBtnText}>Continue</Text>
                  <Feather name="arrow-right" size={15} color="#ffffff" style={{ marginLeft: 4 }} />
                </TouchableOpacity>
              </>
            ) : (
              <>
                <TouchableOpacity
                  style={[styles.cancelBtn, { borderColor: isDark ? '#333333' : '#cbd5e1' }]}
                  onPress={() => setStep(1)}
                  disabled={submitting}
                >
                  <Feather name="arrow-left" size={14} color={isDark ? '#d4d4d4' : '#475569'} style={{ marginRight: 4 }} />
                  <Text style={[styles.cancelBtnText, { color: isDark ? '#d4d4d4' : '#475569' }]}>
                    Back
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.submitBtn, { backgroundColor: '#10b981' }]}
                  onPress={handleFinalSubmit}
                  disabled={submitting}
                  activeOpacity={0.8}
                >
                  {submitting ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <>
                      <Feather name="check-circle" size={15} color="#ffffff" style={{ marginRight: 4 }} />
                      <Text style={styles.submitBtnText}>Finalize Conversion</Text>
                    </>
                  )}
                </TouchableOpacity>
              </>
            )}
          </View>

          {/* ========================================================= */}
          {/* SEARCHABLE PICKER OVERLAY (Legal Entity / Pipeline / Stage) */}
          {/* ========================================================= */}
          {activePicker && (
            <View
              style={[
                styles.pickerContainer,
                { backgroundColor: isDark ? '#121212' : '#ffffff' },
              ]}
            >
              {/* Header */}
              <View
                style={[
                  styles.pickerHeader,
                  { borderBottomColor: isDark ? '#262626' : '#f1f5f9' },
                ]}
              >
                <TouchableOpacity
                  onPress={() => {
                    setActivePicker(null);
                    setPickerSearch('');
                  }}
                  style={styles.pickerBackBtn}
                >
                  <Feather name="arrow-left" size={18} color={isDark ? '#ffffff' : '#0f172a'} />
                </TouchableOpacity>
                <View style={{ flex: 1, marginLeft: 8 }}>
                  <Text style={[styles.pickerHeaderTitle, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                    {activePicker === 'legalEntity'
                      ? 'Select Legal Entity'
                      : activePicker === 'pipeline'
                      ? 'Select Pipeline'
                      : activePicker === 'stage'
                      ? 'Select Stage'
                      : typeof activePicker === 'object'
                      ? activePicker.title
                      : 'Select Option'}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => {
                    setActivePicker(null);
                    setPickerSearch('');
                  }}
                  style={styles.pickerCloseBtn}
                >
                  <Feather name="x" size={16} color={isDark ? '#a3a3a3' : '#64748b'} />
                </TouchableOpacity>
              </View>

              {/* Search Bar (if more than 5 options) */}
              <View style={[styles.pickerSearchBar, { borderBottomColor: isDark ? '#262626' : '#f1f5f9' }]}>
                <Feather name="search" size={14} color={isDark ? '#737373' : '#94a3b8'} style={{ marginRight: 8 }} />
                <TextInput
                  style={[styles.pickerSearchInput, { color: isDark ? '#ffffff' : '#0f172a' }]}
                  placeholder="Type to filter..."
                  placeholderTextColor={isDark ? '#64748b' : '#94a3b8'}
                  value={pickerSearch}
                  onChangeText={setPickerSearch}
                  autoFocus
                />
                {pickerSearch.length > 0 && (
                  <TouchableOpacity onPress={() => setPickerSearch('')}>
                    <Feather name="x-circle" size={14} color={isDark ? '#737373' : '#94a3b8'} />
                  </TouchableOpacity>
                )}
              </View>

              {/* Options List */}
              <FlatList
                keyboardShouldPersistTaps="handled"
                data={(() => {
                  const q = pickerSearch.toLowerCase().trim();
                  if (activePicker === 'legalEntity') {
                    return LEGAL_ENTITY_OPTIONS.filter((o) => o.label.toLowerCase().includes(q));
                  }
                  if (activePicker === 'pipeline') {
                    return pipelines.filter((p) => p.name.toLowerCase().includes(q));
                  }
                  if (activePicker === 'stage') {
                    return stages.filter((s) => s.name.toLowerCase().includes(q));
                  }
                  if (typeof activePicker === 'object' && activePicker?.type === 'questionDropdown') {
                    return activePicker.options
                      .filter((o) => o.toLowerCase().includes(q))
                      .map((o) => ({ id: o, name: o }));
                  }
                  return [];
                })()}
                keyExtractor={(item: any) => item.id || item.value}
                renderItem={({ item }: any) => {
                  const val = item.value || item.id || item.name;
                  const label = item.label || item.name;
                  const isSelected =
                    activePicker === 'legalEntity'
                      ? legalEntityType === val
                      : activePicker === 'pipeline'
                      ? pipelineId === val
                      : activePicker === 'stage'
                      ? stageId === val
                      : typeof activePicker === 'object' && activePicker?.type === 'questionDropdown'
                      ? answers[activePicker.questionId] === val
                      : false;

                  return (
                    <TouchableOpacity
                      activeOpacity={0.7}
                      style={[
                        styles.pickerItemRow,
                        {
                          backgroundColor: isSelected
                            ? isDark
                              ? primaryAlpha(0.12)
                              : Brand.orangeBg
                            : 'transparent',
                          borderBottomColor: isDark ? '#1f1f1f' : '#f8fafc',
                        },
                      ]}
                      onPress={() => {
                        if (activePicker === 'legalEntity') {
                          setLegalEntityType(val);
                          setActivePicker(null);
                        } else if (activePicker === 'pipeline') {
                          handlePipelineSelect(val);
                        } else if (activePicker === 'stage') {
                          setStageId(val);
                          setActivePicker(null);
                        } else if (
                          typeof activePicker === 'object' &&
                          activePicker?.type === 'questionDropdown'
                        ) {
                          setAnswers({ ...answers, [activePicker.questionId]: val });
                          setActivePicker(null);
                        }
                        setPickerSearch('');
                      }}
                    >
                      <Text
                        style={[
                          styles.pickerItemText,
                          {
                            color: isSelected ? Brand.orange : isDark ? '#ffffff' : '#0f172a',
                            fontWeight: isSelected ? '700' : '500',
                          },
                        ]}
                      >
                        {label}
                      </Text>
                      {isSelected && <Feather name="check" size={16} color={Brand.orange} />}
                    </TouchableOpacity>
                  );
                }}
                ListEmptyComponent={
                  <View style={{ padding: 24, alignItems: 'center' }}>
                    <Text style={{ color: isDark ? '#737373' : '#94a3b8', fontSize: 13 }}>
                      No matching options found.
                    </Text>
                  </View>
                }
              />
            </View>
          )}

          {/* ========================================================= */}
          {/* INTERACTIVE CALENDAR OVERLAY                              */}
          {/* ========================================================= */}
          {showCalendar && (
            <View style={styles.calendarOverlayBackdrop}>
              <TouchableOpacity
                style={styles.calendarOverlayDismiss}
                activeOpacity={1}
                onPress={() => setShowCalendar(false)}
              />
              <View
                style={[
                  styles.calendarModalCard,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                    borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                  },
                ]}
              >
                <Calendar
                  selectedDate={expectedCloseDate || new Date().toISOString().split('T')[0]}
                  onSelectDate={(dt) => {
                    setExpectedCloseDate(dt);
                    setShowCalendar(false);
                  }}
                  onClose={() => setShowCalendar(false)}
                  title="Expected Close Date"
                />
              </View>
            </View>
          )}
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
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderWidth: 1,
    borderBottomWidth: 0,
    maxHeight: '92%',
    paddingBottom: Platform.OS === 'ios' ? 24 : 14,
    overflow: 'hidden',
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
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  iconBox: {
    width: 34,
    height: 34,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  stepPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 5,
    borderWidth: 1,
  },
  stepPillText: {
    fontSize: 10,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 11.5,
    marginTop: 1,
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    paddingHorizontal: 18,
  },
  bodyContent: {
    paddingVertical: 14,
  },
  stepContainer: {
    gap: 16,
  },
  formGroup: {
    gap: 6,
  },
  label: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  textInput: {
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 13,
  },
  textArea: {
    minHeight: 70,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
    textAlignVertical: 'top',
  },
  selectButton: {
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectButtonText: {
    fontSize: 12.5,
    flex: 1,
  },
  clientTypeCards: {
    gap: 8,
  },
  clientTypeCard: {
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  clientTypeCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  badgeBox: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  clientTypeTitle: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  clientTypeDesc: {
    fontSize: 11,
    lineHeight: 15,
    marginLeft: 2,
  },
  mediumRow: {
    flexDirection: 'row',
    gap: 10,
  },
  mediumCard: {
    flex: 1,
    height: 52,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  mediumCardText: {
    fontSize: 13,
  },
  questionsContainer: {
    marginTop: 6,
    gap: 12,
  },
  noticeBox: {
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'flex-start',
  },
  noticeText: {
    flex: 1,
    fontSize: 11.5,
    lineHeight: 16,
    fontWeight: '500',
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  progressText: {
    fontSize: 11,
    fontWeight: '600',
  },
  progressBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
  },
  progressBadgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  loadingText: {
    fontSize: 12,
    marginTop: 6,
  },
  questionItem: {
    gap: 6,
    marginBottom: 4,
  },
  questionTitle: {
    fontSize: 12,
    fontWeight: '700',
  },
  multiChipsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  multiChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  multiChipText: {
    fontSize: 11.5,
  },
  autoGenBanner: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 4,
  },
  autoGenHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  iconCluster: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  clusterCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    borderColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  defaultBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 5,
  },
  defaultBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#10b981',
  },
  autoGenTitle: {
    fontSize: 13,
    fontWeight: '800',
  },
  autoGenSub: {
    fontSize: 11,
    lineHeight: 15,
  },
  missingInfoCard: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
  },
  missingInfoTitle: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  missingInfoDesc: {
    fontSize: 11,
    lineHeight: 15,
  },
  missingFormGroup: {
    gap: 4,
  },
  missingLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
  missingInput: {
    height: 38,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 10,
    fontSize: 12.5,
  },
  opportunityCard: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 12,
  },
  opportunityHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingBottom: 4,
  },
  opportunityHeaderText: {
    fontSize: 13,
    fontWeight: '800',
  },
  twoColRow: {
    flexDirection: 'row',
    gap: 10,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 18,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  cancelBtn: {
    flex: 1,
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  submitBtn: {
    flex: 2,
    height: 42,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  pickerContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 100,
  },
  pickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  pickerBackBtn: {
    padding: 4,
  },
  pickerHeaderTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  pickerCloseBtn: {
    padding: 4,
  },
  pickerSearchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  pickerSearchInput: {
    flex: 1,
    fontSize: 13,
    paddingVertical: 4,
  },
  pickerItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  pickerItemText: {
    fontSize: 13,
  },
  calendarOverlayBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
    backgroundColor: 'rgba(0,0,0,0.5)',
    zIndex: 120,
  },
  calendarOverlayDismiss: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  calendarModalCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 18,
    borderWidth: 1,
    padding: 10,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 8,
  },
});
