import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  Image,
  TextInput,
  TouchableOpacity,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  Platform,
  KeyboardAvoidingView,
  ScrollView,
  Modal,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Brand, primaryAlpha } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import {
  isTurnstileVerificationRequired,
  APP_NAME,
  COMPANY_NAME,
  COMPANY_FULL_NAME,
  COMPANY_CONTACT_EMAIL,
  extractHostname,
} from '../../config/api';
import { TurnstileCaptcha } from './TurnstileCaptcha';
import { WorkspaceSetupModal } from '../../components/workspace/WorkspaceSetupModal';

interface LoginFormProps {
  onLoginSuccess?: () => void;
}

export const LoginForm: React.FC<LoginFormProps> = ({ onLoginSuccess }) => {
  const { login, apiUrl, workspaceConfig, logoutReason, clearLogoutReason } = useAuth();
  const { theme, isDark } = useTheme();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [captchaToken, setCaptchaToken] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Turnstile verification requirement check (bypassed on local IP / intranet networks)
  const isVerificationRequired = isTurnstileVerificationRequired(apiUrl, workspaceConfig);
  const isSubmitDisabled = isLoading || (isVerificationRequired && !captchaToken);

  // Focus states
  const [isIdentifierFocused, setIsIdentifierFocused] = useState(false);
  const [isPasswordFocused, setIsPasswordFocused] = useState(false);

  // Explicit input refs so tapping anywhere on the container focuses the input
  const identifierInputRef = useRef<any>(null);
  const passwordInputRef = useRef<any>(null);

  // Settings modal for API server URL
  const [showSettings, setShowSettings] = useState(false);
  // Legal / Privacy policy modal
  const [legalDocType, setLegalDocType] = useState<'privacy' | 'terms' | null>(null);

  const handleSubmit = async () => {
    if (!identifier.trim()) {
      setError('Please enter your email or username');
      identifierInputRef.current?.focus();
      return;
    }

    if (!password) {
      setError('Please enter your password');
      passwordInputRef.current?.focus();
      return;
    }

    if (isVerificationRequired && !captchaToken) {
      setError('Please complete the verification captcha');
      return;
    }

    setIsLoading(true);
    setError(null);
    if (logoutReason) {
      clearLogoutReason();
    }

    try {
      const tokenToSend = isVerificationRequired ? captchaToken : 'LOCAL_DEV_BYPASS';
      await login(identifier.trim(), password, tokenToSend);
      onLoginSuccess?.();
    } catch (err: any) {
      setError(err.message || 'Login failed. Please check your credentials.');
      if (isVerificationRequired) {
        setCaptchaToken('');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.keyboardContainer, { backgroundColor: theme.background }]}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="always"
        showsVerticalScrollIndicator={false}
      >
        {/* Top Swiggy-Style Brand Header */}
        <View style={styles.topBar}>
          <View style={styles.brandBadge}>
            <View style={styles.brandIconSquare}>
              <Image
                source={require('../../../assets/images/bizzomation-mark.png')}
                style={styles.brandLogoImage}
                resizeMode="contain"
              />
            </View>
            <View>
              <Text style={[styles.brandLogoTitle, { color: theme.text }]}>{APP_NAME}</Text>
              <Text style={[styles.brandLogoSubtitle, { color: theme.textSecondary }]}>{COMPANY_NAME}</Text>
            </View>
          </View>

          {/* Workspace QR / Server Configuration button */}
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => setShowSettings(true)}
            style={[styles.apiPill, { backgroundColor: theme.cardAlt, borderColor: theme.border }]}
          >
            <Feather name="maximize" size={12} color={Brand.orange} />
            <Text style={[styles.apiPillText, { color: theme.textSecondary }]} numberOfLines={1}>
              {workspaceConfig?.companyName || extractHostname(apiUrl) || 'Server'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Hero Section (Swiggy Style Headline) */}
        <View style={styles.heroSection}>
          <View style={styles.headlineRow}>
            <Text style={[styles.headlineTitle, { color: theme.text }]}>Login</Text>
            <View style={styles.decorativeAccent} />
          </View>
          <Text style={[styles.headlineSubtitle, { color: theme.textSecondary }]}>
            Enter your details to access your workspace
          </Text>
          <View style={styles.orangeAccentLine} />
        </View>

        {/* Form Container */}
        <View style={styles.formContainer}>
          {/* Forced Logout Alert Banner */}
          {logoutReason && (
            <View
              style={[
                styles.logoutBanner,
                {
                  backgroundColor: isDark ? '#2a0e0e' : '#fef2f2',
                  borderColor: isDark ? '#7f1d1d' : '#fecaca',
                },
              ]}
            >
              <View style={styles.logoutBannerIconWrap}>
                <Feather name="shield-off" size={18} color="#ef4444" />
              </View>
              <View style={styles.logoutBannerContent}>
                <Text
                  style={[
                    styles.logoutBannerTitle,
                    { color: isDark ? '#fca5a5' : '#991b1b' },
                  ]}
                >
                  Session Terminated
                </Text>
                <Text
                  style={[
                    styles.logoutBannerText,
                    { color: isDark ? '#f87171' : '#b91c1c' },
                  ]}
                >
                  {logoutReason}
                </Text>
              </View>
              <TouchableOpacity
                onPress={clearLogoutReason}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                style={styles.logoutBannerClose}
              >
                <Feather
                  name="x"
                  size={16}
                  color={isDark ? '#fca5a5' : '#991b1b'}
                />
              </TouchableOpacity>
            </View>
          )}

          {/* Error Message Toast */}
          {error && (
            <View style={styles.errorBanner}>
              <Feather name="alert-circle" size={18} color="#ef4444" />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          {/* Identifier Input */}
          <View style={styles.inputGroup}>
            <Text
              style={[styles.inputLabel, { color: theme.textSecondary }]}
              onPress={() => identifierInputRef.current?.focus()}
            >
              EMAIL OR USERNAME
            </Text>
            <Pressable
              onPress={() => identifierInputRef.current?.focus()}
              style={[
                styles.inputWrapper,
                { backgroundColor: theme.card, borderColor: theme.border },
                isIdentifierFocused && [
                  styles.inputWrapperFocused,
                  { backgroundColor: isDark ? primaryAlpha(0.08) : Brand.orangeTint },
                ],
              ]}
            >
              <Feather
                name="user"
                size={18}
                color={isIdentifierFocused ? Brand.orange : theme.textMuted}
                style={styles.inputIcon}
              />
              <TextInput
                ref={identifierInputRef}
                style={[styles.input, { color: theme.text }]}
                placeholder="Enter your email or username"
                placeholderTextColor={theme.textMuted}
                value={identifier}
                onChangeText={(text) => {
                  setIdentifier(text);
                  if (error) setError(null);
                }}
                onFocus={() => setIsIdentifierFocused(true)}
                onBlur={() => setIsIdentifierFocused(false)}
                autoCapitalize="none"
                autoCorrect={false}
                editable={!isLoading}
                returnKeyType="next"
                onSubmitEditing={() => passwordInputRef.current?.focus()}
              />
              {identifier.length > 0 && (
                <TouchableOpacity
                  onPress={() => {
                    setIdentifier('');
                    identifierInputRef.current?.focus();
                  }}
                  style={styles.clearBtn}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <Feather name="x" size={14} color={theme.textMuted} />
                </TouchableOpacity>
              )}
            </Pressable>
          </View>

          {/* Password Input */}
          <View style={styles.inputGroup}>
            <View style={styles.passwordLabelRow}>
              <Text
                style={[styles.inputLabel, { color: theme.textSecondary }]}
                onPress={() => passwordInputRef.current?.focus()}
              >
                PASSWORD
              </Text>
            </View>
            <Pressable
              onPress={() => passwordInputRef.current?.focus()}
              style={[
                styles.inputWrapper,
                { backgroundColor: theme.card, borderColor: theme.border },
                isPasswordFocused && [
                  styles.inputWrapperFocused,
                  { backgroundColor: isDark ? primaryAlpha(0.08) : Brand.orangeTint },
                ],
              ]}
            >
              <Feather
                name="lock"
                size={18}
                color={isPasswordFocused ? Brand.orange : theme.textMuted}
                style={styles.inputIcon}
              />
              <TextInput
                ref={passwordInputRef}
                style={[styles.input, { color: theme.text, paddingRight: 36 }]}
                placeholder="Enter your password"
                placeholderTextColor={theme.textMuted}
                value={password}
                onChangeText={(text) => {
                  setPassword(text);
                  if (error) setError(null);
                }}
                onFocus={() => setIsPasswordFocused(true)}
                onBlur={() => setIsPasswordFocused(false)}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                editable={!isLoading}
                returnKeyType="go"
                onSubmitEditing={handleSubmit}
              />
              <TouchableOpacity
                onPress={() => setShowPassword(!showPassword)}
                style={styles.eyeBtn}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Feather
                  name={showPassword ? 'eye-off' : 'eye'}
                  size={18}
                  color={theme.textMuted}
                />
              </TouchableOpacity>
            </Pressable>
          </View>

          {/* Captcha Verification Widget (Only shown when verification is required, e.g. non-local IP) */}
          {isVerificationRequired && (
            <View style={styles.captchaContainer}>
              <TurnstileCaptcha
                onSuccess={(token) => {
                  setCaptchaToken(token);
                  if (error) setError(null);
                }}
                onError={() => {
                  setCaptchaToken('');
                  setError('Captcha verification failed. Please try again.');
                }}
                onExpire={() => {
                  setCaptchaToken('');
                }}
              />
            </View>
          )}

          {/* Primary Submit Button */}
          <TouchableOpacity
            activeOpacity={0.88}
            onPress={handleSubmit}
            disabled={isSubmitDisabled}
            style={[
              styles.loginBtn,
              isSubmitDisabled && styles.loginBtnDisabled,
            ]}
          >
            {isLoading ? (
              <ActivityIndicator color="#ffffff" size="small" />
            ) : (
              <Text style={styles.loginBtnText}>LOGIN</Text>
            )}
          </TouchableOpacity>

          {/* Security / Help Note */}
          <View style={styles.helpRow}>
            <Feather name="shield" size={13} color={Brand.slate} />
            <Text style={styles.helpText}>Secure enterprise authentication</Text>
          </View>
        </View>

        {/* Footer (Terms & Conditions) */}
        <View style={styles.footer}>
          <Text style={styles.termsText}>
            By continuing, you agree to our{' '}
            <Text style={styles.termsHighlight} onPress={() => setLegalDocType('terms')}>
              Terms of Service
            </Text>{' '}
            &{' '}
            <Text style={styles.termsHighlight} onPress={() => setLegalDocType('privacy')}>
              Privacy Policy
            </Text>
          </Text>
          <Text style={styles.copyrightText}>
            © {new Date().getFullYear()} {COMPANY_FULL_NAME.toUpperCase()}
          </Text>
        </View>

        {/* Workspace / QR Configuration Modal */}
        <WorkspaceSetupModal
          visible={showSettings}
          onClose={() => setShowSettings(false)}
          canDismiss={true}
        />

        {/* Privacy Policy & Terms Modal */}
        <Modal
          visible={legalDocType !== null}
          transparent
          animationType="fade"
          onRequestClose={() => setLegalDocType(null)}
        >
          <View style={styles.modalBackdrop}>
            <View style={[styles.modalContent, { backgroundColor: theme.card, borderColor: theme.border, borderWidth: 1 }]}>
              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { color: theme.text }]}>
                  {legalDocType === 'privacy' ? 'Privacy & Data Policy' : 'Terms of Service'}
                </Text>
                <TouchableOpacity onPress={() => setLegalDocType(null)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                  <Feather name="x" size={20} color={theme.textMuted} />
                </TouchableOpacity>
              </View>

              <ScrollView style={{ maxHeight: 320, marginBottom: 16 }} showsVerticalScrollIndicator={false}>
                {legalDocType === 'privacy' ? (
                  <Text style={[styles.modalSubtitle, { color: theme.textSecondary, lineHeight: 20, marginBottom: 0 }]}>
                    {APP_NAME} ({COMPANY_FULL_NAME}) is an enterprise workforce & client operations platform.{'\n\n'}
                    • Account Data: Used solely for role-based workspace authentication and session security.{'\n'}
                    • Location (Foreground Only): Accessed when marking attendance to verify office geo-fence or field check-in.{'\n'}
                    • Camera, Photos & Documents: Accessed only when you upload profile photos, receipts, KYC documents, or scan a workspace QR code.{'\n'}
                    • Microphone: Accessed only when recording voice messages in team chat.{'\n\n'}
                    For data access or account deletion inquiries, contact your workspace administrator or {COMPANY_CONTACT_EMAIL}.
                  </Text>
                ) : (
                  <Text style={[styles.modalSubtitle, { color: theme.textSecondary, lineHeight: 20, marginBottom: 0 }]}>
                    Access to {APP_NAME} is authorized exclusively for employees, administrators, and registered clients of {COMPANY_FULL_NAME}.{'\n\n'}
                    • Keep login credentials confidential and use your assigned organizational account.{'\n'}
                    • Attendance, task, approval, and document submissions are logged for company compliance and audit records.{'\n'}
                    • For workspace support, contact {COMPANY_CONTACT_EMAIL}.
                  </Text>
                )}
              </ScrollView>

              <View style={styles.modalActions}>
                <TouchableOpacity style={styles.modalSaveBtn} onPress={() => setLegalDocType(null)}>
                  <Text style={styles.modalSaveText}>Close</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  keyboardContainer: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: Platform.OS === 'ios' ? 60 : 44,
    paddingBottom: 28,
    justifyContent: 'space-between',
  },

  /* Top Bar */
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 28,
  },
  brandBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandIconSquare: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#f1f5f9',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 4,
      },
      android: {
        elevation: 2,
      },
      web: {
        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.06)',
      },
    }),
  },
  brandLogoImage: {
    width: '100%',
    height: '100%',
  },
  brandLogoTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Brand.navy,
    letterSpacing: -0.3,
  },
  brandLogoSubtitle: {
    fontSize: 10,
    fontWeight: '600',
    color: Brand.slate,
  },
  apiPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  apiPillDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#22c55e',
  },
  apiPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: Brand.slate,
  },

  /* Hero Section (Swiggy Style) */
  heroSection: {
    marginBottom: 26,
  },
  headlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headlineTitle: {
    fontSize: 32,
    fontWeight: '900',
    color: '#0f172a',
    letterSpacing: -0.5,
  },
  decorativeAccent: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Brand.orange,
    marginTop: 8,
  },
  headlineSubtitle: {
    fontSize: 14,
    color: Brand.slate,
    marginTop: 6,
    fontWeight: '500',
  },
  orangeAccentLine: {
    width: 44,
    height: 3,
    backgroundColor: Brand.orange,
    borderRadius: 2,
    marginTop: 14,
  },

  /* Form Container */
  formContainer: {
    flex: 1,
  },
  logoutBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderWidth: 1,
    padding: 14,
    borderRadius: 16,
    marginBottom: 18,
    gap: 12,
  },
  logoutBannerIconWrap: {
    marginTop: 2,
  },
  logoutBannerContent: {
    flex: 1,
  },
  logoutBannerTitle: {
    fontSize: 13,
    fontWeight: '800',
    marginBottom: 2,
    letterSpacing: -0.2,
  },
  logoutBannerText: {
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '500',
  },
  logoutBannerClose: {
    padding: 4,
    marginTop: -2,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fee2e2',
    padding: 14,
    borderRadius: 14,
    marginBottom: 18,
  },
  errorText: {
    color: '#dc2626',
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
  },
  inputGroup: {
    marginBottom: 18,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#334155',
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  passwordLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    borderRadius: 14,
    paddingHorizontal: 16,
    height: 54,
  },
  inputWrapperFocused: {
    borderColor: Brand.orange,
    backgroundColor: Brand.orangeTint,
    ...Platform.select({
      ios: {
        shadowColor: Brand.orange,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 6,
      },
      android: {
        elevation: 2,
      },
      web: {
        boxShadow: `0 0 0 3px ${primaryAlpha(0.12)}`,
      },
    }),
  },
  inputIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    color: '#0f172a',
    height: 50,
    paddingVertical: 8,
    paddingHorizontal: 0,
    ...Platform.select({
      web: {
        outlineStyle: 'none',
      } as any,
    }),
  },
  clearBtn: {
    padding: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  eyeBtn: {
    padding: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },

  /* Captcha Container */
  captchaContainer: {
    marginVertical: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* Swiggy Orange Login Button */
  loginBtn: {
    backgroundColor: Brand.orange,
    height: 54,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
    marginBottom: 16,
    ...Platform.select({
      ios: {
        shadowColor: Brand.orange,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.38,
        shadowRadius: 14,
      },
      android: {
        elevation: 6,
      },
      web: {
        boxShadow: `0 8px 24px ${primaryAlpha(0.38)}`,
      },
    }),
  },
  loginBtnDisabled: {
    opacity: 0.55,
  },
  loginBtnText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 1,
  },

  /* Help Row */
  helpRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 4,
  },
  helpText: {
    fontSize: 12,
    fontWeight: '600',
    color: Brand.slate,
  },

  /* Footer */
  footer: {
    marginTop: 28,
    alignItems: 'center',
  },
  termsText: {
    fontSize: 11,
    color: Brand.slate,
    textAlign: 'center',
    lineHeight: 16,
    marginBottom: 10,
  },
  termsHighlight: {
    color: Brand.orange,
    fontWeight: '700',
  },
  copyrightText: {
    fontSize: 10,
    fontWeight: '700',
    color: Brand.slateLight,
    letterSpacing: 0.8,
  },

  /* Modal */
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  modalContent: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 24,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0f172a',
  },
  modalSubtitle: {
    fontSize: 13,
    color: Brand.slate,
    marginBottom: 16,
  },
  modalInput: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: '#0f172a',
    marginBottom: 20,
    height: 48,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
  modalCancelBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
    backgroundColor: '#f1f5f9',
  },
  modalCancelText: {
    fontSize: 13,
    fontWeight: '600',
    color: Brand.slate,
  },
  modalSaveBtn: {
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 10,
    backgroundColor: Brand.orange,
  },
  modalSaveText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#ffffff',
  },
});

export default LoginForm;
