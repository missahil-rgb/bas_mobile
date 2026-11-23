// Breadcrumb: bas_mobile/src/components/staff/proposals/proposalDownloadHelper.ts

import { Alert } from 'react-native';
import { downloadFileToDevice } from '../../../utils/fileDownloadHelper';
import { CrmProposalRequest } from '../../../services/crmProposalService';

/**
 * Normalizes proposal attachment paths.
 * If backend saved `/uploads/filename.ext` without folder prefix,
 * resolves it to `/uploads/documents/filename.ext` where proposal multer files reside.
 */
export const normalizeProposalAttachmentUrl = (url?: string): string => {
  if (!url) return '';
  const clean = url.trim().replace(/\\/g, '/');
  const match = clean.match(/^\/?uploads\/([^/]+)$/i);
  if (match) {
    return `/uploads/documents/${match[1]}`;
  }
  return clean;
};

/**
 * Downloads a specific proposal attachment to the user's device inside the Bizzomation folder.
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

  const resolvedUrl = normalizeProposalAttachmentUrl(attachmentUrl);

  // Preserve the real extension from the uploaded file
  let resolvedFileName = customFileName;
  if (resolvedFileName) {
    const originalFile = resolvedUrl.split('?')[0].split('/').pop()?.split('\\').pop() || '';
    const ext = originalFile.includes('.') ? `.${originalFile.split('.').pop()}` : '';
    if (ext && !resolvedFileName.endsWith(ext)) {
      resolvedFileName = `${resolvedFileName}${ext}`;
    }
  }

  await downloadFileToDevice({
    urlOrPath: resolvedUrl,
    fileName: resolvedFileName,
    apiUrl,
    token,
  });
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
  const rawUrl =
    proposal.attachmentUrl ||
    (proposal as any).attachment ||
    (proposal as any).documentUrl ||
    (proposal as any).fileUrl;

  if (!rawUrl) {
    Alert.alert(
      'No Document Uploaded',
      'No proposal document has been uploaded yet for this request.'
    );
    return;
  }

  const resolvedUrl = normalizeProposalAttachmentUrl(rawUrl);
  const originalFile = resolvedUrl.split('?')[0].split('/').pop()?.split('\\').pop() || '';
  const ext = originalFile.includes('.') ? `.${originalFile.split('.').pop()}` : '';
  const defaultName = `Proposal_${proposal.requestNo || proposal.id.slice(-6)}${ext}`;
  await downloadProposalAttachment(resolvedUrl, apiUrl, token, defaultName);
};
