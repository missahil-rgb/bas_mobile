import React, { useState, useRef, useMemo } from 'react';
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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient as SvgLinearGradient, Stop, Path } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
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

function getContrastingTextColor(hex: string): string {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return '#ffffff';
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  // Relative perceptual luminance
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.68 ? '#111827' : '#ffffff';
}

export const LoginForm: React.FC<LoginFormProps> = ({ onLoginSuccess }) => {
  const { login, apiUrl, workspaceConfig, logoutReason, clearLogoutReason } = useAuth();
  const { theme, isDark } = useTheme();
  const insets = useSafeAreaInsets();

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

  const buttonTextColor = useMemo(() => getContrastingTextColor(Brand.orange), []);

  const surfaceBg = isDark ? theme.background : '#fcfbf9';
  const pillBg = isDark ? theme.card : '#ffffff';
  const pillBorder = isDark ? theme.border : 'rgba(15, 23, 42, 0.06)';
  const serverLabel = workspaceConfig?.companyName || extractHostname(apiUrl) || 'Server';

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
    <View style={[styles.root, { backgroundColor: surfaceBg }]}>
      {/* Top-Left Multi-Layered Wavy Backdrop */}
      <View style={styles.topWaveContainer} pointerEvents="none">
        <Svg width="100%" height="100%" viewBox="0 0 400 245" preserveAspectRatio="none">
          <Defs>
            <SvgLinearGradient id="topWaveBack" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={Brand.lightOrange} stopOpacity={isDark ? '0.14' : '0.16'} />
              <Stop offset="1" stopColor={Brand.orange} stopOpacity={isDark ? '0.02' : '0.03'} />
            </SvgLinearGradient>
            <SvgLinearGradient id="topWaveMid" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={Brand.orange} stopOpacity={isDark ? '0.24' : '0.28'} />
              <Stop offset="1" stopColor={Brand.lightOrange} stopOpacity={isDark ? '0.06' : '0.09'} />
            </SvgLinearGradient>
            <SvgLinearGradient id="topWaveFront" x1="0" y1="0" x2="0.9" y2="0.9">
              <Stop offset="0" stopColor={Brand.orange} stopOpacity={isDark ? '0.52' : '0.58'} />
              <Stop offset="1" stopColor={Brand.lightOrange} stopOpacity={isDark ? '0.22' : '0.28'} />
            </SvgLinearGradient>
          </Defs>

          {/* Back soft organic wave */}
          <Path
            d="M 0 0 L 310 0 C 275 68, 212 96, 146 132 C 80 168, 36 205, 0 240 Z"
            fill="url(#topWaveBack)"
          />
          {/* Middle translucent wave */}
          <Path
            d="M 0 0 L 235 0 C 202 58, 152 84, 98 118 C 46 150, 20 176, 0 206 Z"
            fill="url(#topWaveMid)"
          />
          {/* Front subtle primary wave */}
          <Path
            d="M 0 0 L 170 0 C 142 50, 102 74, 62 102 C 26 126, 12 146, 0 172 Z"
            fill="url(#topWaveFront)"
          />
        </Svg>
      </View>

      {/* Bottom-Right Subtle Layered Wavy Accent */}
      <View style={styles.bottomWaveContainer} pointerEvents="none">
        <Svg width="100%" height="100%" viewBox="0 0 400 155" preserveAspectRatio="none">
          <Defs>
            <SvgLinearGradient id="bottomWaveBack" x1="1" y1="1" x2="0" y2="0">
              <Stop offset="0" stopColor={Brand.lightOrange} stopOpacity={isDark ? '0.12' : '0.14'} />
              <Stop offset="1" stopColor={Brand.orange} stopOpacity="0.02" />
            </SvgLinearGradient>
            <SvgLinearGradient id="bottomWaveFront" x1="1" y1="1" x2="0.1" y2="0.1">
              <Stop offset="0" stopColor={Brand.orange} stopOpacity={isDark ? '0.42' : '0.46'} />
              <Stop offset="1" stopColor={Brand.lightOrange} stopOpacity={isDark ? '0.14' : '0.18'} />
            </SvgLinearGradient>
          </Defs>

          <Path
            d="M 400 155 L 185 155 C 245 134, 298 106, 336 68 C 366 38, 385 18, 400 4 Z"
            fill="url(#bottomWaveBack)"
          />
          <Path
            d="M 400 155 L 270 155 C 312 138, 344 114, 370 82 C 385 64, 394 48, 400 34 Z"
            fill="url(#bottomWaveFront)"
          />
        </Svg>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardContainer}
      >
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingTop: Math.max(insets.top + 14, Platform.OS === 'ios' ? 58 : 40),
              paddingBottom: Math.max(insets.bottom + 18, 26),
            },
          ]}
          keyboardShouldPersistTaps="always"
          showsVerticalScrollIndicator={false}
        >
          {/* Top Bar: App Identity + Workspace Server Pill */}
          <View style={styles.topBar}>
            <View
              style={[
                styles.brandGlassPill,
                {
                  backgroundColor: isDark ? 'rgba(19, 19, 23, 0.85)' : 'rgba(255, 255, 255, 0.92)',
                  borderColor: pillBorder,
                },
              ]}
            >
              <View style={styles.brandIconCircle}>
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

            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => setShowSettings(true)}
              style={[
                styles.apiPill,
                {
                  backgroundColor: isDark ? 'rgba(19, 19, 23, 0.85)' : 'rgba(255, 255, 255, 0.92)',
                  borderColor: pillBorder,
                },
              ]}
            >
              <View style={styles.apiPillDot} />
              <Text style={[styles.apiPillText, { color: theme.textSecondary }]} numberOfLines={1}>
                {serverLabel}
              </Text>
              <Feather name="chevron-down" size={12} color={Brand.orange} />
            </TouchableOpacity>
          </View>

          {/* Centered Industry-Standard Main Auth Block */}
          <View style={styles.centerAuthBlock}>
            {/* Editorial Two-Tone Hero Headline (Reference Style) */}
            <View style={styles.heroSection}>
              <Text style={[styles.headlineTitle, { color: theme.text }]}>Access Your</Text>
              <Text style={[styles.headlineTitle, { color: theme.text }]}>
                <Text style={{ color: Brand.orange }}>Smart </Text>Workspace
              </Text>
              <Text style={[styles.headlineSubtitle, { color: theme.textSecondary }]}>
                Sign in to manage attendance, tasks &amp; operations
              </Text>
            </View>

            {/* Main Login Form */}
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

            {/* Error Message Banner */}
            {error && (
              <View
                style={[
                  styles.errorBanner,
                  {
                    backgroundColor: isDark ? 'rgba(239, 68, 68, 0.12)' : '#fef2f2',
                    borderColor: isDark ? 'rgba(239, 68, 68, 0.3)' : '#fee2e2',
                  },
                ]}
              >
                <Feather name="alert-circle" size={18} color="#ef4444" />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}

            {/* Pill Input 1: Email or Username */}
            <Pressable
              onPress={() => identifierInputRef.current?.focus()}
              style={[
                styles.pillInputWrapper,
                {
                  backgroundColor: pillBg,
                  borderColor: isIdentifierFocused ? Brand.orange : pillBorder,
                },
                isIdentifierFocused && styles.pillInputFocused,
              ]}
            >
              <View
                style={[
                  styles.inputLeadingIconWrap,
                  {
                    backgroundColor: isIdentifierFocused
                      ? primaryAlpha(0.14)
                      : isDark
                      ? 'rgba(255, 255, 255, 0.05)'
                      : '#f8fafc',
                  },
                ]}
              >
                <Feather
                  name="user"
                  size={16}
                  color={isIdentifierFocused ? Brand.orange : theme.text}
                />
              </View>

              <TextInput
                ref={identifierInputRef}
                style={[styles.input, { color: theme.text }]}
                placeholder="Email or Username"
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
                  style={styles.trailingIconBtn}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <Feather name="x-circle" size={16} color={theme.textMuted} />
                </TouchableOpacity>
              )}
            </Pressable>

            {/* Pill Input 2: Password */}
            <Pressable
              onPress={() => passwordInputRef.current?.focus()}
              style={[
                styles.pillInputWrapper,
                {
                  backgroundColor: pillBg,
                  borderColor: isPasswordFocused ? Brand.orange : pillBorder,
                },
                isPasswordFocused && styles.pillInputFocused,
              ]}
            >
              <View
                style={[
                  styles.inputLeadingIconWrap,
                  {
                    backgroundColor: isPasswordFocused
                      ? primaryAlpha(0.14)
                      : isDark
                      ? 'rgba(255, 255, 255, 0.05)'
                      : '#f8fafc',
                  },
                ]}
              >
                <Feather
                  name="lock"
                  size={16}
                  color={isPasswordFocused ? Brand.orange : theme.text}
                />
              </View>

              <TextInput
                ref={passwordInputRef}
                style={[styles.input, { color: theme.text }]}
                placeholder="Password"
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
                style={styles.trailingIconBtn}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Feather
                  name={showPassword ? 'eye-off' : 'eye'}
                  size={17}
                  color={theme.textMuted}
                />
              </TouchableOpacity>
            </Pressable>

            {/* Captcha Verification Widget (Only shown when verification is required) */}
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

            {/* Primary Pill Gradient Submit Button with Arrow */}
            <TouchableOpacity
              activeOpacity={0.88}
              onPress={handleSubmit}
              disabled={isSubmitDisabled}
              style={[
                styles.loginBtnShadowWrap,
                {
                  shadowColor: Brand.orange,
                },
                isSubmitDisabled && styles.loginBtnDisabled,
              ]}
            >
              <LinearGradient
                colors={[Brand.lightOrange, Brand.orange, Brand.darkOrange]}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={styles.loginBtnGradient}
              >
                {isLoading ? (
                  <ActivityIndicator color={buttonTextColor} size="small" />
                ) : (
                  <View style={styles.loginBtnInner}>
                    <Text style={[styles.loginBtnText, { color: buttonTextColor }]}>
                      Login
                    </Text>
                    <Feather name="arrow-right" size={18} color={buttonTextColor} />
                  </View>
                )}
              </LinearGradient>
            </TouchableOpacity>

            {/* Centered Divider */}
            <View style={styles.dividerRow}>
              <View style={[styles.dividerLine, { backgroundColor: isDark ? theme.border : '#e5e7eb' }]} />
              <Text style={[styles.dividerText, { color: theme.textSecondary }]}>
                workspace options
              </Text>
              <View style={[styles.dividerLine, { backgroundColor: isDark ? theme.border : '#e5e7eb' }]} />
            </View>

            {/* Secondary Pill Card (Workspace QR / Server) */}
            <TouchableOpacity
              activeOpacity={0.78}
              onPress={() => setShowSettings(true)}
              style={[
                styles.secondaryPillBtn,
                {
                  backgroundColor: pillBg,
                  borderColor: pillBorder,
                },
              ]}
            >
              <Feather name="maximize" size={16} color={Brand.orange} />
              <Text style={[styles.secondaryPillBtnText, { color: theme.text }]}>
                Scan Workspace QR / Server
              </Text>
            </TouchableOpacity>
          </View>
          </View>

          {/* Footer (Terms & Privacy Policy) */}
          <View style={styles.footer}>
            <Text style={[styles.termsText, { color: theme.textSecondary }]}>
              By continuing, you agree to our{' '}
              <Text style={styles.termsHighlight} onPress={() => setLegalDocType('terms')}>
                Terms of Service
              </Text>{' '}
              &amp;{' '}
              <Text style={styles.termsHighlight} onPress={() => setLegalDocType('privacy')}>
                Privacy Policy
              </Text>
            </Text>
            <Text style={[styles.copyrightText, { color: theme.textMuted }]}>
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
                      {APP_NAME} ({COMPANY_FULL_NAME}) is an enterprise workforce &amp; client operations platform.{'\n\n'}
                      • Account Data: Used solely for role-based workspace authentication and session security.{'\n'}
                      • Location (Foreground Only): Accessed when marking attendance to verify office geo-fence or field check-in.{'\n'}
                      • Camera, Photos &amp; Documents: Accessed only when you upload profile photos, receipts, KYC documents, or scan a workspace QR code.{'\n'}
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
                  <TouchableOpacity
                    style={[styles.modalSaveBtn, { backgroundColor: Brand.orange }]}
                    onPress={() => setLegalDocType(null)}
                  >
                    <Text style={[styles.modalSaveText, { color: buttonTextColor }]}>Close</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </Modal>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    position: 'relative',
  },
  topWaveContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 245,
    zIndex: 0,
  },
  bottomWaveContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 155,
    zIndex: 0,
  },
  keyboardContainer: {
    flex: 1,
    zIndex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 26,
    justifyContent: 'space-between',
  },

  /* Top Bar */
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  brandGlassPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingVertical: 6,
    paddingLeft: 7,
    paddingRight: 13,
    borderRadius: 24,
    borderWidth: 1,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.06,
        shadowRadius: 10,
      },
      android: {
        elevation: 2,
      },
      web: {
        boxShadow: '0 4px 12px rgba(0, 0, 0, 0.05)',
      },
    }),
  },
  brandIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  brandLogoImage: {
    width: '82%',
    height: '82%',
  },
  brandLogoTitle: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  brandLogoSubtitle: {
    fontSize: 9.5,
    fontWeight: '600',
  },
  apiPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    maxWidth: 145,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
      },
      android: {
        elevation: 1,
      },
    }),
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
    flexShrink: 1,
  },

  /* Center Auth Block (Vertically Balanced) */
  centerAuthBlock: {
    flex: 1,
    justifyContent: 'center',
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
    paddingVertical: 12,
  },

  /* Hero Editorial Headline */
  heroSection: {
    marginBottom: 24,
    paddingHorizontal: 2,
  },
  headlineTitle: {
    fontSize: 33,
    fontWeight: '900',
    lineHeight: 39,
    letterSpacing: -0.7,
  },
  headlineSubtitle: {
    fontSize: 14,
    marginTop: 8,
    fontWeight: '500',
    lineHeight: 20,
  },

  /* Form Container */
  formContainer: {
    width: '100%',
  },
  logoutBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderWidth: 1,
    padding: 14,
    borderRadius: 18,
    marginBottom: 16,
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
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 18,
    marginBottom: 16,
  },
  errorText: {
    color: '#ef4444',
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
  },

  /* Soft Elevated Pill Inputs */
  pillInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.2,
    borderRadius: 28,
    paddingHorizontal: 10,
    height: 56,
    marginBottom: 15,
    ...Platform.select({
      ios: {
        shadowColor: '#0f172a',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.06,
        shadowRadius: 14,
      },
      android: {
        elevation: 3,
      },
      web: {
        boxShadow: '0 6px 18px rgba(15, 23, 42, 0.06)',
      },
    }),
  },
  pillInputFocused: {
    ...Platform.select({
      ios: {
        shadowColor: Brand.orange,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.2,
        shadowRadius: 14,
      },
      android: {
        elevation: 4,
      },
      web: {
        boxShadow: `0 0 0 3px ${primaryAlpha(0.14)}`,
      },
    }),
  },
  inputLeadingIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  input: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    height: 50,
    paddingVertical: 8,
    paddingRight: 6,
    ...Platform.select({
      web: {
        outlineStyle: 'none',
      } as any,
    }),
  },
  trailingIconBtn: {
    padding: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },

  /* Captcha Container */
  captchaContainer: {
    marginVertical: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* Gradient Pill Login Button */
  loginBtnShadowWrap: {
    borderRadius: 30,
    marginTop: 8,
    marginBottom: 22,
    ...Platform.select({
      ios: {
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.34,
        shadowRadius: 16,
      },
      android: {
        elevation: 7,
      },
      web: {
        boxShadow: `0 10px 26px ${primaryAlpha(0.35)}`,
      },
    }),
  },
  loginBtnGradient: {
    height: 56,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  loginBtnDisabled: {
    opacity: 0.58,
  },
  loginBtnInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  loginBtnText: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.4,
  },

  /* Divider */
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  dividerLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
  },
  dividerText: {
    fontSize: 12,
    fontWeight: '600',
  },

  /* Secondary Pill Option */
  secondaryPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    height: 50,
    borderRadius: 25,
    borderWidth: 1,
    paddingHorizontal: 20,
    ...Platform.select({
      ios: {
        shadowColor: '#0f172a',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
      },
      android: {
        elevation: 1,
      },
      web: {
        boxShadow: '0 3px 10px rgba(15, 23, 42, 0.04)',
      },
    }),
  },
  secondaryPillBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },

  /* Footer */
  footer: {
    marginTop: 16,
    alignItems: 'center',
  },
  termsText: {
    fontSize: 11.5,
    textAlign: 'center',
    lineHeight: 17,
    marginBottom: 8,
  },
  termsHighlight: {
    color: Brand.orange,
    fontWeight: '700',
  },
  copyrightText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
  },

  /* Legal Modal */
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
  },
  modalSubtitle: {
    fontSize: 13,
    marginBottom: 16,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
  modalSaveBtn: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 12,
  },
  modalSaveText: {
    fontSize: 13,
    fontWeight: '700',
  },
});

export default LoginForm;
