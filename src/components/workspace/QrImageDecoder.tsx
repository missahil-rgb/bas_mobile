// Breadcrumb: bas_mobile/src/components/workspace/QrImageDecoder.tsx

import React, { useRef, useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import { WebView } from 'react-native-webview';

interface QrImageDecoderProps {
  imageBase64: string | null;
  onDecoded: (data: string) => void;
  onError: (error: string) => void;
}

const DECODER_HTML = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>QR Decoder</title>
</head>
<body style="margin:0;padding:0;background:#fff;">
  <canvas id="qr-canvas" style="display:none;"></canvas>
  <script>
    window.decodeQr = async function(base64Data) {
      try {
        if (!base64Data) {
          window.ReactNativeWebView.postMessage(JSON.stringify({ success: false, error: 'Empty image data' }));
          return;
        }

        const img = new Image();
        img.crossOrigin = 'anonymous';

        img.onload = async function() {
          try {
            // 1. Try Native Browser BarcodeDetector (Chrome/Android WebView & Safari 17+)
            if ('BarcodeDetector' in window) {
              try {
                const detector = new BarcodeDetector({ formats: ['qr_code'] });
                const barcodes = await detector.detect(img);
                if (barcodes && barcodes.length > 0 && barcodes[0].rawValue) {
                  window.ReactNativeWebView.postMessage(JSON.stringify({
                    success: true,
                    text: barcodes[0].rawValue
                  }));
                  return;
                }
              } catch (detErr) {
                console.warn('BarcodeDetector error, checking fallback', detErr);
              }
            }

            // 2. Fallback using Canvas & jsQR if available
            const canvas = document.getElementById('qr-canvas');
            const ctx = canvas.getContext('2d');
            canvas.width = img.naturalWidth || img.width;
            canvas.height = img.naturalHeight || img.height;
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

            if (window.jsQR) {
              const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
              const code = window.jsQR(imageData.data, imageData.width, imageData.height);
              if (code && code.data) {
                window.ReactNativeWebView.postMessage(JSON.stringify({
                  success: true,
                  text: code.data
                }));
                return;
              }
            }

            // If neither succeeded
            window.ReactNativeWebView.postMessage(JSON.stringify({
              success: false,
              error: 'No QR code could be found in the selected image. Please ensure the image clearly shows the configuration QR code.'
            }));
          } catch (processErr) {
            window.ReactNativeWebView.postMessage(JSON.stringify({
              success: false,
              error: processErr.message || 'Failed to process QR image'
            }));
          }
        };

        img.onerror = function() {
          window.ReactNativeWebView.postMessage(JSON.stringify({
            success: false,
            error: 'Failed to load selected image for decoding'
          }));
        };

        const prefix = base64Data.startsWith('data:') ? '' : 'data:image/png;base64,';
        img.src = prefix + base64Data;
      } catch (err) {
        window.ReactNativeWebView.postMessage(JSON.stringify({
          success: false,
          error: err.message || 'Unknown decoder error'
        }));
      }
    };
  </script>
  <!-- Load jsQR as fallback if online -->
  <script src="https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.min.js"></script>
</body>
</html>
`;

export const QrImageDecoder: React.FC<QrImageDecoderProps> = ({
  imageBase64,
  onDecoded,
  onError,
}) => {
  const webViewRef = useRef<any>(null);
  const isLoadedRef = useRef(false);
  const WebViewAny = WebView as any;

  const runDecode = (base64: string) => {
    if (!webViewRef.current || !isLoadedRef.current) return;
    const safeData = JSON.stringify(base64);
    webViewRef.current.injectJavaScript(`
      if (window.decodeQr) {
        window.decodeQr(${safeData});
      }
      true;
    `);
  };

  useEffect(() => {
    if (imageBase64 && isLoadedRef.current) {
      runDecode(imageBase64);
    }
  }, [imageBase64]);

  const handleMessage = (event: any) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.success && data.text) {
        onDecoded(data.text);
      } else {
        onError(data.error || 'Could not detect QR code in this image');
      }
    } catch {
      onError('Failed to parse decoder output');
    }
  };

  return (
    <View style={styles.hiddenContainer} pointerEvents="none">
      <WebViewAny
        ref={webViewRef}
        originWhitelist={['*']}
        source={{ html: DECODER_HTML }}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        onLoadEnd={() => {
          isLoadedRef.current = true;
          if (imageBase64) {
            runDecode(imageBase64);
          }
        }}
        onMessage={handleMessage}
        style={styles.hiddenWebView}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  hiddenContainer: {
    width: 0,
    height: 0,
    opacity: 0,
    position: 'absolute',
    top: -9999,
    left: -9999,
  },
  hiddenWebView: {
    width: 1,
    height: 1,
    opacity: 0,
  },
});
