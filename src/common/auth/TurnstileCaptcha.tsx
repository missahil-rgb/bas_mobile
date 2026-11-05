import React, { useState } from 'react';
import { View, StyleSheet, Text, ActivityIndicator } from 'react-native';
import { WebView } from 'react-native-webview';
import { TURNSTILE_SITE_KEY, TURNSTILE_DOMAIN } from '../../config/api';
import { Brand } from '../../constants/theme';
import { Feather } from '@expo/vector-icons';

interface TurnstileCaptchaProps {
  onSuccess: (token: string) => void;
  onError?: () => void;
  onExpire?: () => void;
}

export const TurnstileCaptcha: React.FC<TurnstileCaptchaProps> = ({
  onSuccess,
  onError,
  onExpire,
}) => {
  const [isVerified, setIsVerified] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  if (!TURNSTILE_SITE_KEY) {
    return null;
  }

  const htmlContent = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
        <script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script>
        <style>
          * { box-sizing: border-box; }
          body, html {
            margin: 0;
            padding: 0;
            background: #ffffff;
            display: flex;
            align-items: center;
            justify-content: center;
            height: 100%;
            overflow: hidden;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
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
          data-theme="light"
        ></div>
        <script>
          function post(data) {
            if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
              window.ReactNativeWebView.postMessage(JSON.stringify(data));
            }
          }
          function onSuccess(token) {
            post({ type: 'success', token: token });
          }
          function onError() {
            post({ type: 'error' });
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
        onSuccess(data.token);
      } else if (data.type === 'error') {
        setIsVerified(false);
        onError?.();
      } else if (data.type === 'expired') {
        setIsVerified(false);
        onExpire?.();
      }
    } catch (e) {
      console.warn('Failed to parse captcha message', e);
    }
  };

  return (
    <View style={styles.container}>
      {isVerified ? (
        <View style={styles.verifiedBox}>
          <Feather name="check-circle" size={18} color="#16a34a" />
          <Text style={styles.verifiedText}>Security verification complete</Text>
        </View>
      ) : (
        <View style={styles.webviewWrapper}>
          {isLoading && (
            <View style={styles.loadingOverlay}>
              <ActivityIndicator size="small" color={Brand.orange} />
              <Text style={styles.loadingText}>Loading verification...</Text>
            </View>
          )}
          <WebView
            originWhitelist={['*']}
            source={{ html: htmlContent, baseUrl: TURNSTILE_DOMAIN }}
            onMessage={handleMessage}
            onLoadEnd={() => setIsLoading(false)}
            javaScriptEnabled={true}
            domStorageEnabled={true}
            style={styles.webview}
            scrollEnabled={false}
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
    marginVertical: 10,
  },
  webviewWrapper: {
    width: 300,
    height: 72,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  webview: {
    width: 300,
    height: 72,
    backgroundColor: 'transparent',
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
    zIndex: 10,
  },
  loadingText: {
    fontSize: 12,
    color: Brand.slate,
    fontWeight: '500',
  },
  verifiedBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 16,
    backgroundColor: '#f0fdf4',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#bbf7d0',
  },
  verifiedText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#15803d',
  },
});

export default TurnstileCaptcha;
