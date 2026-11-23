// Breadcrumb: bas_mobile/src/utils/fileDownloadHelper.ts

import { Platform, Alert, Linking } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { buildFileUrl } from './fileHelper';

export const BIZZOMATION_FOLDER_NAME = 'Bizzomation';
const STORAGE_KEY_SAF_FOLDER = '@bizzomation_saf_folder_uri';

export interface DownloadFileOptions {
  urlOrPath: string;
  fileName?: string;
  apiUrl?: string | null;
  token?: string | null;
  mimeType?: string;
  showSuccessAlert?: boolean;
}

/**
 * Maps common file extensions to standard MIME types.
 */
export const getMimeTypeFromFileName = (fileName: string): string => {
  const ext = fileName.split('.').pop()?.toLowerCase();
  switch (ext) {
    case 'pdf':
      return 'application/pdf';
    case 'png':
      return 'image/png';
    case 'jpg':
    case 'jpeg':
      return 'image/jpeg';
    case 'webp':
      return 'image/webp';
    case 'gif':
      return 'image/gif';
    case 'doc':
      return 'application/msword';
    case 'docx':
      return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    case 'xls':
      return 'application/vnd.ms-excel';
    case 'xlsx':
      return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    case 'csv':
      return 'text/csv';
    case 'txt':
      return 'text/plain';
    case 'json':
      return 'application/json';
    case 'zip':
      return 'application/zip';
    case 'html':
      return 'text/html';
    default:
      return 'application/octet-stream';
  }
};

/**
 * Helper to ensure the "Bizzomation" directory exists on Android via StorageAccessFramework.
 * Tries the cached directory URI first. If unavailable, asks user to grant permission
 * (defaulting to the Download directory) and automatically creates/locates the "Bizzomation" folder inside it.
 */
async function getOrCreateBizzomationFolderSAF(): Promise<string | null> {
  // 1. Try previously saved Bizzomation folder URI
  try {
    const cachedUri = await AsyncStorage.getItem(STORAGE_KEY_SAF_FOLDER);
    if (cachedUri) {
      // Test if directory is still accessible
      await FileSystem.StorageAccessFramework.readDirectoryAsync(cachedUri);
      return cachedUri;
    }
  } catch {
    // Permission revoked or directory moved, clear cache
    await AsyncStorage.removeItem(STORAGE_KEY_SAF_FOLDER).catch(() => {});
  }

  // 2. Request directory permissions from user
  try {
    const permissions =
      await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync();

    if (!permissions.granted) {
      return null;
    }

    const baseDirectoryUri = permissions.directoryUri;
    let bizzomationFolderUri = baseDirectoryUri;

    // 3. Check if baseDirectoryUri is already the Bizzomation folder or contains it
    const decodedBase = decodeURIComponent(baseDirectoryUri);
    if (
      decodedBase.endsWith(`/${BIZZOMATION_FOLDER_NAME}`) ||
      decodedBase.endsWith(`%2F${BIZZOMATION_FOLDER_NAME}`) ||
      decodedBase.endsWith(`:${BIZZOMATION_FOLDER_NAME}`)
    ) {
      bizzomationFolderUri = baseDirectoryUri;
    } else {
      // Look for existing "Bizzomation" child directory or create it
      try {
        const childUris =
          await FileSystem.StorageAccessFramework.readDirectoryAsync(baseDirectoryUri);
        const existing = childUris.find((u) => {
          const dec = decodeURIComponent(u);
          return (
            dec.endsWith(`/${BIZZOMATION_FOLDER_NAME}`) ||
            dec.endsWith(`%2F${BIZZOMATION_FOLDER_NAME}`) ||
            dec.endsWith(`:${BIZZOMATION_FOLDER_NAME}`)
          );
        });

        if (existing) {
          bizzomationFolderUri = existing;
        } else {
          // Create the "Bizzomation" directory inside internal storage
          bizzomationFolderUri =
            await FileSystem.StorageAccessFramework.makeDirectoryAsync(
              baseDirectoryUri,
              BIZZOMATION_FOLDER_NAME
            );
        }
      } catch (e) {
        console.warn('Could not make Bizzomation subfolder, using selected directory:', e);
        bizzomationFolderUri = baseDirectoryUri;
      }
    }

    // 4. Save for future automatic downloads
    await AsyncStorage.setItem(STORAGE_KEY_SAF_FOLDER, bizzomationFolderUri).catch(
      () => {}
    );
    return bizzomationFolderUri;
  } catch (safErr) {
    console.warn('SAF directory permission request failed:', safErr);
    return null;
  }
}

/**
 * Universal file download utility for the mobile application.
 * Downloads documents directly to the device's storage:
 * - Web: triggers browser download anchor
 * - Android: saves into the "Bizzomation" folder in internal storage via StorageAccessFramework
 * - iOS: saves into the "Bizzomation" folder in documentDirectory
 */
export const downloadFileToDevice = async ({
  urlOrPath,
  fileName,
  apiUrl,
  token,
  mimeType,
  showSuccessAlert = true,
}: DownloadFileOptions): Promise<boolean> => {
  if (!urlOrPath) {
    Alert.alert('Download Error', 'No document file URL available to download.');
    return false;
  }

  const fullUrl = buildFileUrl(urlOrPath, apiUrl || undefined);
  if (!fullUrl) {
    Alert.alert('Download Error', 'Unable to build download URL.');
    return false;
  }

  // Determine a safe filename
  const rawFileName =
    fileName ||
    urlOrPath.split('?')[0].split('/').pop()?.split('\\').pop() ||
    `document_${Date.now()}`;
  const safeFileName = rawFileName.replace(/[^a-zA-Z0-9._-]/g, '_');
  const resolvedMime = mimeType || getMimeTypeFromFileName(safeFileName);

  try {
    // 1. Web Platform
    if (Platform.OS === 'web') {
      if (typeof document !== 'undefined') {
        const link = document.createElement('a');
        link.href = fullUrl;
        link.download = safeFileName;
        link.target = '_blank';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        if (showSuccessAlert) {
          Alert.alert('Download Started', `Downloading "${safeFileName}".`);
        }
        return true;
      }
      Linking.openURL(fullUrl);
      return true;
    }

    // 2. Android Platform: Download to cache, then save into "Bizzomation" internal storage folder
    if (Platform.OS === 'android') {
      let sourceFileUri = fullUrl;

      // If remote web URL, download to cache first
      if (fullUrl.startsWith('http://') || fullUrl.startsWith('https://')) {
        const tempUri = `${FileSystem.cacheDirectory}${safeFileName}`;
        const downloadRes = await FileSystem.downloadAsync(fullUrl, tempUri, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });

        if (downloadRes.status !== 200 && downloadRes.status !== 304) {
          // Automatic recovery: if 404 and URL is /uploads/filename, try /uploads/documents/filename
          if (downloadRes.status === 404 && fullUrl.includes('/uploads/') && !fullUrl.includes('/uploads/documents/')) {
            const fallbackUrl = fullUrl.replace('/uploads/', '/uploads/documents/');
            const fallbackRes = await FileSystem.downloadAsync(fallbackUrl, tempUri, {
              headers: token ? { Authorization: `Bearer ${token}` } : {},
            });
            if (fallbackRes.status === 200 || fallbackRes.status === 304) {
              sourceFileUri = fallbackRes.uri;
            } else {
              throw new Error(`Server returned HTTP ${downloadRes.status}`);
            }
          } else {
            throw new Error(`Server returned HTTP ${downloadRes.status}`);
          }
        } else {
          sourceFileUri = downloadRes.uri;
        }
      }

      // Step B: Get or create the "Bizzomation" folder in device internal storage
      let bizzomationFolderUri = await getOrCreateBizzomationFolderSAF();
      if (!bizzomationFolderUri) {
        // Fallback: open via system browser / download manager if it's an http/https URL
        if (fullUrl.startsWith('http://') || fullUrl.startsWith('https://')) {
          try {
            await Linking.openURL(fullUrl);
            return true;
          } catch {
            Alert.alert(
              'Download Cancelled',
              'Folder permission is required to save downloads.'
            );
            return false;
          }
        } else {
          Alert.alert(
            'Download Cancelled',
            'Folder permission is required to save downloads.'
          );
          return false;
        }
      }

      // Step C: Read cached file as Base64
      const base64Data = await FileSystem.readAsStringAsync(sourceFileUri, {
        encoding: FileSystem.EncodingType.Base64,
      });

      // Step D: Create file inside "Bizzomation" folder & write content
      let createdFileUri: string;
      try {
        createdFileUri = await FileSystem.StorageAccessFramework.createFileAsync(
          bizzomationFolderUri,
          safeFileName,
          resolvedMime
        );
      } catch (err) {
        // If cached folder URI became invalid, clear cache and prompt once more
        await AsyncStorage.removeItem(STORAGE_KEY_SAF_FOLDER).catch(() => {});
        bizzomationFolderUri = await getOrCreateBizzomationFolderSAF();
        if (!bizzomationFolderUri) {
          throw err;
        }
        createdFileUri = await FileSystem.StorageAccessFramework.createFileAsync(
          bizzomationFolderUri,
          safeFileName,
          resolvedMime
        );
      }

      await FileSystem.StorageAccessFramework.writeAsStringAsync(
        createdFileUri,
        base64Data,
        {
          encoding: FileSystem.EncodingType.Base64,
        }
      );

      if (showSuccessAlert) {
        Alert.alert(
          'Download Complete',
          `"${safeFileName}" has been saved to your "Bizzomation" folder in internal storage.`
        );
      }
      return true;
    }

    // 3. iOS Platform: Save into Bizzomation folder in documentDirectory
    const bizzomationIosDir = `${FileSystem.documentDirectory}${BIZZOMATION_FOLDER_NAME}/`;
    const dirInfo = await FileSystem.getInfoAsync(bizzomationIosDir);
    if (!dirInfo.exists) {
      await FileSystem.makeDirectoryAsync(bizzomationIosDir, { intermediates: true });
    }

    const docUri = `${bizzomationIosDir}${safeFileName}`;
    let iosSourceUri = fullUrl;
    if (fullUrl.startsWith('http://') || fullUrl.startsWith('https://')) {
      const downloadRes = await FileSystem.downloadAsync(fullUrl, docUri, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });

      if (downloadRes.status !== 200 && downloadRes.status !== 304) {
        if (downloadRes.status === 404 && fullUrl.includes('/uploads/') && !fullUrl.includes('/uploads/documents/')) {
          const fallbackUrl = fullUrl.replace('/uploads/', '/uploads/documents/');
          const fallbackRes = await FileSystem.downloadAsync(fallbackUrl, docUri, {
            headers: token ? { Authorization: `Bearer ${token}` } : {},
          });
          if (fallbackRes.status !== 200 && fallbackRes.status !== 304) {
            throw new Error(`Server returned HTTP ${downloadRes.status}`);
          }
        } else {
          throw new Error(`Server returned HTTP ${downloadRes.status}`);
        }
      }
    } else {
      await FileSystem.copyAsync({ from: fullUrl, to: docUri });
    }

    if (showSuccessAlert) {
      Alert.alert(
        'Download Complete',
        `"${safeFileName}" saved to "Bizzomation" folder in Documents.`
      );
    }
    return true;
  } catch (err: any) {
    console.error('downloadFileToDevice error:', err);
    if (fullUrl && (fullUrl.startsWith('http://') || fullUrl.startsWith('https://'))) {
      Linking.openURL(fullUrl).catch(() => {
        Alert.alert(
          'Download Error',
          err.message || 'Unable to download file to device.'
        );
      });
    } else {
      Alert.alert(
        'Download Error',
        err.message || 'Unable to download file to device.'
      );
    }
    return false;
  }
};

const STORAGE_KEY_FOLDER_SAF_FALLBACK = '@bizzomation_saf_folder_uri';
