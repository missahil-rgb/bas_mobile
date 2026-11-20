// Breadcrumb: bas_mobile/src/components/staff/memo/memoDownloadHelper.ts

import { Platform, Alert, Linking } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import { buildFileUrl } from '../../../utils/fileHelper';
import { WorkMemo } from './memoService';

/**
 * Downloads a specific memo attachment file to the user's device.
 * Handles Web blob download, Android StorageAccessFramework folder picker, and iOS Document Directory.
 */
export const downloadMemoAttachment = async (
  attachmentPath: string,
  apiUrl?: string,
  token?: string,
  customFileName?: string
): Promise<void> => {
  if (!attachmentPath) {
    Alert.alert('Cannot Download', 'File path is not available.');
    return;
  }

  const fullUrl = buildFileUrl(attachmentPath, apiUrl);
  if (!fullUrl) {
    Alert.alert('Cannot Download', 'File URL is not available.');
    return;
  }

  const rawFileName =
    customFileName ||
    attachmentPath.split('/').pop()?.split('\\').pop() ||
    `Memo_Doc_${Date.now()}`;
  const fileName = rawFileName.replace(/[^a-zA-Z0-9._-]/g, '_');

  try {
    if (Platform.OS === 'web') {
      if (typeof document !== 'undefined') {
        const link = document.createElement('a');
        link.href = fullUrl;
        link.download = fileName;
        link.target = '_blank';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        Alert.alert('Download Started', `Downloading "${fileName}".`);
      } else {
        Linking.openURL(fullUrl);
      }
      return;
    }

    if (Platform.OS === 'android') {
      // Step 1: Download to temporary cache
      const tempUri = `${FileSystem.cacheDirectory}${fileName}`;
      const downloadRes = await FileSystem.downloadAsync(fullUrl, tempUri, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });

      if (downloadRes.status !== 200 && downloadRes.status !== 304) {
        Linking.openURL(fullUrl).catch(() => {
          Alert.alert(
            'Download Failed',
            `Server returned status ${downloadRes.status}`
          );
        });
        return;
      }

      // Step 2: Request folder location from user
      const permissions =
        await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync();
      if (!permissions.granted) {
        Alert.alert('Notice', 'Download cancelled: folder permission not granted.');
        return;
      }

      // Step 3: Read cached file as base64
      const base64Data = await FileSystem.readAsStringAsync(downloadRes.uri, {
        encoding: FileSystem.EncodingType.Base64,
      });

      // Step 4: MIME type detection
      const fileExt = fileName.split('.').pop()?.toLowerCase();
      let mimeType = 'application/octet-stream';
      if (fileExt === 'pdf') mimeType = 'application/pdf';
      else if (fileExt === 'png') mimeType = 'image/png';
      else if (fileExt === 'jpg' || fileExt === 'jpeg') mimeType = 'image/jpeg';
      else if (fileExt === 'docx')
        mimeType =
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
      else if (fileExt === 'doc') mimeType = 'application/msword';
      else if (fileExt === 'xlsx')
        mimeType =
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
      else if (fileExt === 'xls') mimeType = 'application/vnd.ms-excel';

      // Step 5: Create and write to target file
      const createdFileUri =
        await FileSystem.StorageAccessFramework.createFileAsync(
          permissions.directoryUri,
          fileName,
          mimeType
        );

      await FileSystem.StorageAccessFramework.writeAsStringAsync(
        createdFileUri,
        base64Data,
        {
          encoding: FileSystem.EncodingType.Base64,
        }
      );

      Alert.alert(
        'Download Complete',
        `"${fileName}" has been saved successfully to your selected folder.`
      );
    } else {
      // iOS
      const docUri = `${FileSystem.documentDirectory}${fileName}`;
      const downloadRes = await FileSystem.downloadAsync(fullUrl, docUri, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (downloadRes.status === 200 || downloadRes.status === 304) {
        Alert.alert(
          'Download Complete',
          `"${fileName}" saved to your Documents folder.`
        );
      } else {
        Linking.openURL(fullUrl).catch(() => {
          Alert.alert('Download Failed', 'Unable to download file.');
        });
      }
    }
  } catch (err: any) {
    console.error('Download error:', err);
    Linking.openURL(fullUrl).catch(() => {
      Alert.alert('Download Error', err.message || 'Unable to download file.');
    });
  }
};

/**
 * Downloads the document(s) uploaded while creating a memo.
 * If 1 document exists, downloads it directly.
 * If multiple documents exist, prompts the user to select one.
 * If none exist, alerts that no document was attached.
 */
export const downloadMemoDocument = async (
  memo: WorkMemo,
  apiUrl?: string,
  token?: string
): Promise<void> => {
  if (!memo.attachments || memo.attachments.length === 0) {
    Alert.alert(
      'No Document Attached',
      'No documents were uploaded while creating this memo.'
    );
    return;
  }

  if (memo.attachments.length === 1) {
    await downloadMemoAttachment(memo.attachments[0], apiUrl, token);
    return;
  }

  // If multiple attachments exist, show options dialog
  Alert.alert(
    'Download Document',
    `This memo has ${memo.attachments.length} attached documents. Select which one to download:`,
    [
      ...memo.attachments.map((file, idx) => {
        const name =
          file.split('/').pop()?.split('\\').pop() || `Attachment ${idx + 1}`;
        return {
          text: name,
          onPress: () => {
            downloadMemoAttachment(file, apiUrl, token, name);
          },
        };
      }),
      { text: 'Cancel', style: 'cancel' as const },
    ]
  );
};
