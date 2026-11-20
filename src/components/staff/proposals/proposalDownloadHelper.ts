// Breadcrumb: bas_mobile/src/components/staff/proposals/proposalDownloadHelper.ts

import { Platform, Alert, Linking } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import { buildFileUrl } from '../../../utils/fileHelper';
import { CrmProposalRequest } from '../../../services/crmProposalService';

/**
 * Downloads a specific proposal attachment to the user's device.
 * Handles Web blob download, Android StorageAccessFramework folder picker, and iOS Document Directory.
 */
export const downloadProposalAttachment = async (
  attachmentUrl: string,
  apiUrl?: string,
  token?: string,
  customFileName?: string
): Promise<void> => {
  if (!attachmentUrl) {
    Alert.alert('Cannot Download', 'File path is not available.');
    return;
  }

  const fullUrl = buildFileUrl(attachmentUrl, apiUrl);
  if (!fullUrl) {
    Alert.alert('Cannot Download', 'File URL is not available.');
    return;
  }

  const rawFileName =
    customFileName ||
    attachmentUrl.split('/').pop()?.split('\\').pop() ||
    `Proposal_Doc_${Date.now()}`;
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
 * Downloads the proposal document that was uploaded while submitting the proposal.
 * If no document was uploaded yet, shows an alert notifying the user.
 */
export const downloadProposalDocument = async (
  proposal: CrmProposalRequest,
  apiUrl?: string,
  token?: string
): Promise<void> => {
  if (!proposal.attachmentUrl) {
    Alert.alert(
      'No Document Uploaded',
      'No proposal document has been uploaded yet for this request.'
    );
    return;
  }

  const defaultName = `Proposal_${proposal.requestNo || proposal.id.slice(-6)}`;
  await downloadProposalAttachment(proposal.attachmentUrl, apiUrl, token, defaultName);
};
