// Breadcrumb: bas_mobile/src/components/staff/memo/memoDownloadHelper.ts

import { Alert, Platform, Share } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import { getMimeTypeFromFileName } from '../../../utils/fileDownloadHelper';
import { buildFileUrl, getProductionFileUrl } from '../../../utils/fileHelper';
import { WorkMemo } from './memoService';

/**
 * Downloads a memo attachment file directly to the user's chosen folder on Android
 * (via StorageAccessFramework, matching Employee Directory), Documents + Share on iOS,
 * or browser download on Web.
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

  const primaryUrl = buildFileUrl(attachmentPath, apiUrl || undefined);
  const fallbackUrl = getProductionFileUrl(attachmentPath);
  const targetUrl = primaryUrl || fallbackUrl;

  if (!targetUrl) {
    Alert.alert('Download Error', 'Unable to build download URL.');
    return;
  }

  const rawName =
    customFileName ||
    attachmentPath.split('?')[0].split('/').pop()?.split('\\').pop() ||
    `document_${Date.now()}`;
  const safeFileName = rawName.replace(/[^a-zA-Z0-9._-]/g, '_');
  const mimeType = getMimeTypeFromFileName(safeFileName);

  try {
    if (Platform.OS === 'web') {
      if (typeof document !== 'undefined') {
        const link = document.createElement('a');
        link.href = targetUrl;
        link.download = safeFileName;
        link.target = '_blank';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        Alert.alert('Download Started', `Downloading "${safeFileName}".`);
      }
      return;
    }

    const downloadToLocal = async (destUri: string): Promise<string> => {
      if (!targetUrl.startsWith('http://') && !targetUrl.startsWith('https://')) {
        await FileSystem.copyAsync({ from: targetUrl, to: destUri });
        return destUri;
      }

      const headers: Record<string, string> | undefined = token
        ? { Authorization: `Bearer ${token}` }
        : undefined;
      const res = await FileSystem.downloadAsync(targetUrl, destUri, { headers });
      if (res.status === 200 || res.status === 304) {
        return res.uri;
      }

      if (fallbackUrl && fallbackUrl !== targetUrl) {
        const fbRes = await FileSystem.downloadAsync(fallbackUrl, destUri, {
          headers,
        });
        if (fbRes.status === 200 || fbRes.status === 304) {
          return fbRes.uri;
        }
      }

      throw new Error(`Server returned HTTP ${res.status}`);
    };

    if (Platform.OS === 'android') {
      const tempUri = `${FileSystem.cacheDirectory}${safeFileName}`;
      const localUri = await downloadToLocal(tempUri);
      const base64Data = await FileSystem.readAsStringAsync(localUri, {
        encoding: FileSystem.EncodingType.Base64,
      });

      const permissions =
        await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync();
      if (!permissions.granted) {
        Alert.alert(
          'Notice',
          'Download was cancelled because directory permission was not granted.'
        );
        return;
      }

      const createdFileUri =
        await FileSystem.StorageAccessFramework.createFileAsync(
          permissions.directoryUri,
          safeFileName,
          mimeType
        );

      await FileSystem.StorageAccessFramework.writeAsStringAsync(
        createdFileUri,
        base64Data,
        { encoding: FileSystem.EncodingType.Base64 }
      );

      Alert.alert(
        'Download Complete',
        `"${safeFileName}" has been saved successfully to your selected folder.`
      );
      return;
    }

    const docUri = `${FileSystem.documentDirectory}${safeFileName}`;
    await downloadToLocal(docUri);

    Alert.alert('Download Complete', `"${safeFileName}" is ready.`, [
      { text: 'OK', style: 'cancel' },
      {
        text: 'Share / Save to Files',
        onPress: () => {
          Share.share({ title: safeFileName, url: docUri }).catch(() => {});
        },
      },
    ]);
  } catch (err: any) {
    Alert.alert(
      'Download Failed',
      err?.message || 'Unable to download attachment.'
    );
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
