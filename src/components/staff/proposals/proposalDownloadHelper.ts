// Breadcrumb: bas_mobile/src/components/staff/proposals/proposalDownloadHelper.ts

import { Alert } from 'react-native';
import { downloadFileToDevice } from '../../../utils/fileDownloadHelper';
import { CrmProposalRequest } from '../../../services/crmProposalService';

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

  await downloadFileToDevice({
    urlOrPath: attachmentUrl,
    fileName: customFileName,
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
