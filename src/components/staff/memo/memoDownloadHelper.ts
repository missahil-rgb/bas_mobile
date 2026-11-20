// Breadcrumb: bas_mobile/src/components/staff/memo/memoDownloadHelper.ts

import { Alert } from 'react-native';
import { downloadFileToDevice } from '../../../utils/fileDownloadHelper';
import { WorkMemo } from './memoService';

/**
 * Downloads a specific memo attachment file to the user's device inside the Bizzomation folder.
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

  await downloadFileToDevice({
    urlOrPath: attachmentPath,
    fileName: customFileName,
    apiUrl,
    token,
  });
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
