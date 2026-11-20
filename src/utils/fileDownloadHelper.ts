// Breadcrumb: bas_mobile/src/utils/fileDownloadHelper.ts

import { Platform, Alert, Linking } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import { buildFileUrl } from './fileHelper';

export interface DownloadFileOptions {
  urlOrPath: string;
  fileName?: string;
  apiUrl?: string;
  token?: string;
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
 * Universal file download utility for the mobile application.
 * Downloads documents directly to the device's storage:
 * - Web: triggers browser download anchor
 * - Android: saves via StorageAccessFramework to user-selected directory (Downloads)
 * - iOS: saves to documentDirectory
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

  const fullUrl = buildFileUrl(urlOrPath, apiUrl);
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

    // 2. Android Platform
    if (Platform.OS === 'android') {
      // Step A: Download file to temporary cache
      const tempUri = `${FileSystem.cacheDirectory}${safeFileName}`;
      const downloadRes = await FileSystem.downloadAsync(fullUrl, tempUri, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });

      if (downloadRes.status !== 200 && downloadRes.status !== 304) {
        throw new Error(`Server returned HTTP ${downloadRes.status}`);
      }

      // Step B: Prompt user to choose folder (e.g. Downloads)
      const permissions =
        await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync();
      if (!permissions.granted) {
        Alert.alert('Download Cancelled', 'Folder permission not granted.');
        return false;
      }

      // Step C: Read cached file as Base64
      const base64Data = await FileSystem.readAsStringAsync(downloadRes.uri, {
        encoding: FileSystem.EncodingType.Base64,
      });

      // Step D: Create file in target directory & write content
      const createdFileUri =
        await FileSystem.StorageAccessFramework.createFileAsync(
          permissions.directoryUri,
          safeFileName,
          resolvedMime
        );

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
          `"${safeFileName}" has been saved to your selected folder.`
        );
      }
      return true;
    }

    // 3. iOS Platform
    const docUri = `${FileSystem.documentDirectory}${safeFileName}`;
    const downloadRes = await FileSystem.downloadAsync(fullUrl, docUri, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });

    if (downloadRes.status === 200 || downloadRes.status === 304) {
      if (showSuccessAlert) {
        Alert.alert(
          'Download Complete',
          `"${safeFileName}" saved to your Documents folder.`
        );
      }
      return true;
    } else {
      throw new Error(`Server returned HTTP ${downloadRes.status}`);
    }
  } catch (err: any) {
    console.error('downloadFileToDevice error:', err);
    Linking.openURL(fullUrl).catch(() => {
      Alert.alert(
        'Download Error',
        err.message || 'Unable to download file to device.'
      );
    });
    return false;
  }
};
