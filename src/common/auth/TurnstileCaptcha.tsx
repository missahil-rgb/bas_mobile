import React, { useState, useEffect, useRef } from 'react';
import { View, StyleSheet, Text, ActivityIndicator, TouchableOpacity, Platform } from 'react-native';
import { WebView } from 'react-native-webview';
import { TURNSTILE_SITE_KEY, TURNSTILE_DOMAIN } from '../../config/api';
import { Brand } from '../../constants/theme';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../hooks/useTheme';

interface TurnstileCaptchaProps {
  onSuccess: (token: string) => void;
  onError?: (errCode?: string) => void;
  onExpire?: () => void;
}

export const TurnstileCaptcha: React.FC<TurnstileCaptchaProps> = ({
  onSuccess,
  onError,
  onExpire,
}) => {
  const { isDark, theme } = useTheme();
  const [isVerified, setIsVerified] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const webViewRef = useRef<any>(null);

  useEffect(() => {
    // Reset states on remount / reload
    setIsLoading(true);
    setHasError(false);
    setErrorCode(null);

    // Safeguard: Ensure loading overlay dismisses after 3s so the widget is visible
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 3000);

    return () => clearTimeout(timer);
  }, [reloadKey]);

  if (!TURNSTILE_SITE_KEY) {
    return null;
  }

  const themeMode = isDark ? 'dark' : 'light';

  const htmlContent = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
        <title>Turnstile Verification</title>
        <script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script>
        <style>
          * { box-sizing: border-box; }
          body, html {
            margin: 0;
            padding: 0;
            background: transparent;
            display: flex;
            align-items: center;
            justify-content: center;
            height: 100%;
            width: 100%;
            overflow: hidden;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
          }
          .cf-turnstile {
            margin: 0 auto;
          }
        </style>
      </head>
      <body>
        <div 
          class="cf-turnstile" 
          data-sitekey="${TURNSTILE_SITE_KEY}" 
          data-callback="onSuccess" 
          data-error-callback="onError" 
          data-expired-callback="onExpired"
          data-theme="${themeMode}"
          data-size="normal"
        ></div>
        <script>
          function post(data) {
            try {
              if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
                window.ReactNativeWebView.postMessage(JSON.stringify(data));
              } else if (window.parent && window.parent.postMessage) {
                window.parent.postMessage(JSON.stringify(data), '*');
              }
            } catch (e) {}
          }
          function onSuccess(token) {
            post({ type: 'success', token: token });
          }
          function onError(code) {
            post({ type: 'error', code: code || 'challenge_failed' });
          }
          function onExpired() {
            post({ type: 'expired' });
          }
        </script>
      </body>
    </html>
  `;

  const handleMessage = (event: any) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === 'success' && data.token) {
        setIsVerified(true);
        setIsLoading(false);
        setHasError(false);
        onSuccess(data.token);
      } else if (data.type === 'error') {
        setIsVerified(false);
        setIsLoading(false);
        setHasError(true);
        setErrorCode(data.code || 'Verification failed');
        onError?.(data.code);
      } else if (data.type === 'expired') {
        setIsVerified(false);
        onExpire?.();
      }
    } catch (e) {
      console.warn('Failed to parse captcha message', e);
    }
  };

  const handleRetry = () => {
    setIsVerified(false);
    setHasError(false);
    setErrorCode(null);
    setIsLoading(true);
    setReloadKey((prev) => prev + 1);
  };

  return (
    <View style={styles.container}>
      {isVerified ? (
        <View style={styles.verifiedBox}>
          <Feather name="check-circle" size={16} color={isDark ? '#34d399' : '#16a34a'} />
          <Text style={[styles.verifiedText, { color: isDark ? '#a7f3d0' : '#15803d' }]}>
            Security verification complete
          </Text>
        </View>
      ) : hasError ? (
        <View style={styles.errorBox}>
          <Feather name="alert-triangle" size={16} color="#ef4444" />
          <Text style={[styles.errorText, { color: isDark ? '#fca5a5' : '#b91c1c' }]}>
            Captcha failed {errorCode ? `(${errorCode})` : ''}
          </Text>
          <TouchableOpacity onPress={handleRetry} style={styles.retryBtn} activeOpacity={0.7}>
            <Feather name="refresh-cw" size={14} color="#ffffff" />
            <Text style={styles.retryBtnText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.webviewWrapper}>
          {isLoading && (
            <View style={styles.loadingOverlay}>
              <ActivityIndicator size="small" color={Brand.orange} />
              <Text style={[styles.loadingText, { color: theme.textSecondary }]}>
                Loading security verification...
              </Text>
            </View>
          )}
          <WebView
            key={`turnstile-${reloadKey}`}
            ref={webViewRef}
            originWhitelist={['*']}
            source={{ html: htmlContent, baseUrl: TURNSTILE_DOMAIN }}
            onMessage={handleMessage}
            onLoadEnd={() => setIsLoading(false)}
            javaScriptEnabled={true}
            domStorageEnabled={true}
            thirdPartyCookiesEnabled={true}
            sharedCookiesEnabled={true}
            mixedContentMode="always"
            scalesPageToFit={false}
            scrollEnabled={false}
            showsVerticalScrollIndicator={false}
            showsHorizontalScrollIndicator={false}
            containerStyle={styles.webviewContainer}
            style={styles.webview}
          />
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 6,
  },
  webviewWrapper: {
    width: 304,
    height: 70,
    backgroundColor: 'transparent',
    overflow: 'hidden',
  },
  webviewContainer: {
    backgroundColor: 'transparent',
  },
  webview: {
    width: 304,
    height: 70,
    backgroundColor: 'transparent',
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
    zIndex: 10,
  },
  loadingText: {
    fontSize: 12,
    fontWeight: '500',
  },
  verifiedBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 8,
    backgroundColor: 'transparent',
  },
  verifiedText: {
    fontSize: 13,
    fontWeight: '600',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 8,
    backgroundColor: 'transparent',
  },
  errorText: {
    fontSize: 12,
    fontWeight: '600',
    flexShrink: 1,
  },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Brand.orange,
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 8,
    marginLeft: 4,
  },
  retryBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
});

export default TurnstileCaptcha;
