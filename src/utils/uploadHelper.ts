import { Platform } from 'react-native';
import { storage } from './storage';
import { decodeJwt } from './jwt';
import { refreshAccessToken } from '../services/authService';

export interface FileAttachment {
  uri: string;
  name: string;
  type?: string;
  size?: number;
}

export interface UploadMultipartOptions {
  url: string;
  method?: 'POST' | 'PATCH' | 'PUT';
  token?: string | null;
  fileFieldName?: string;
  file?: FileAttachment | null;
  files?: FileAttachment[] | null;
  fields?: Record<string, string | number | boolean | null | undefined>;
}

/**
 * Robust cross-platform multipart file uploader for React Native & Web.
 *
 * Uses XMLHttpRequest directly instead of global fetch to completely avoid
 * Expo 52+ WinterCG fetch's "Unsupported FormDataPart implementation" error
 * when appending { uri, name, type } on native platforms (Android & iOS).
 */
export function uploadMultipart<T = any>(options: UploadMultipartOptions, _retried = false): Promise<T> {
  const {
    url,
    token,
    fileFieldName = 'file',
    file,
    fields = {},
  } = options;

  return new Promise(async (resolve, reject) => {
    try {
      let activeToken = token || (await storage.getToken());
      if (activeToken && !_retried) {
        const decoded = decodeJwt(activeToken);
        if (decoded?.exp && decoded.exp * 1000 - Date.now() < 10_000) {
          const fresh = await refreshAccessToken();
          if (fresh) activeToken = fresh;
        }
      }

      const formData = new FormData();

      // Append text fields
      Object.entries(fields).forEach(([key, val]) => {
        if (val !== undefined && val !== null && val !== '') {
          formData.append(key, String(val));
        }
      });

      // Append file(s)
      const allFilesToUpload: FileAttachment[] = [];
      if (options.files && options.files.length > 0) {
        allFilesToUpload.push(...options.files);
      } else if (file) {
        allFilesToUpload.push(file);
      }

      for (const f of allFilesToUpload) {
        if (Platform.OS === 'web') {
          try {
            const resBlob = await fetch(f.uri);
            const rawBlob = await resBlob.blob();
            const blob =
              f.type && f.type !== rawBlob.type
                ? new Blob([rawBlob], { type: f.type })
                : rawBlob;
            formData.append(fileFieldName, blob, f.name);
          } catch {
            formData.append(fileFieldName, {
              uri: f.uri,
              name: f.name,
              type: f.type || 'application/octet-stream',
            } as any);
          }
        } else {
          formData.append(fileFieldName, {
            uri: f.uri,
            name: f.name,
            type: f.type || 'application/octet-stream',
          } as any);
        }
      }

      const method = options.method || 'POST';
      const xhr = new XMLHttpRequest();
      xhr.open(method, url);

      if (activeToken) {
        xhr.setRequestHeader('Authorization', `Bearer ${activeToken}`);
      }
      xhr.setRequestHeader('x-client-platform', 'mobile');

      // Do NOT set Content-Type header so the networking layer
      // can automatically inject multipart boundary information.

      xhr.onload = async () => {
        if (xhr.status === 401 && !_retried) {
          const fresh = await refreshAccessToken();
          if (fresh) {
            try {
              const retried = await uploadMultipart<T>({ ...options, token: fresh }, true);
              resolve(retried);
              return;
            } catch (retryErr) {
              reject(retryErr);
              return;
            }
          }
        }

        let resJson: any = null;
        try {
          resJson = JSON.parse(xhr.responseText);
        } catch {
          resJson = { message: xhr.responseText || `HTTP ${xhr.status}` };
        }

        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(resJson);
        } else {
          const errMsg =
            resJson?.error ||
            resJson?.message ||
            (resJson?.errors && Array.isArray(resJson.errors) ? resJson.errors.join(', ') : null) ||
            `Upload failed (Status ${xhr.status})`;
          const err: any = new Error(errMsg);
          err.status = xhr.status;
          err.data = resJson;
          reject(err);
        }
      };

      xhr.onerror = () => {
        reject(new Error('Network error during file upload. Please check your connection.'));
      };

      xhr.ontimeout = () => {
        reject(new Error('Upload request timed out. Please try again.'));
      };

      xhr.send(formData);
    } catch (err) {
      reject(err);
    }
  });
}

