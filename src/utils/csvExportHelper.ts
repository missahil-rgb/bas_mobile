// Breadcrumb: bas_mobile/src/utils/csvExportHelper.ts

import { Alert, Platform, Share } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import {
  downloadFileToDevice,
  openLocalFileWithDevice,
} from './fileDownloadHelper';
import { encodeBase64 } from '../components/staff/attendance/attendanceExportHelper';

export const csvEscape = (val: unknown): string => {
  if (val === null || val === undefined || val === '') return '';
  const s = String(val);
  if (
    s.includes(',') ||
    s.includes('"') ||
    s.includes('\n') ||
    s.includes('\r')
  ) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
};

export const forceExcelText = (val: unknown): string => {
  if (val === null || val === undefined) return '';
  const s = String(val).trim();
  if (!s) return '';
  return `="${s}"`;
};

export const formatCsvDate = (dateString?: string | null): string => {
  if (!dateString) return '';
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return String(dateString);
  const day = String(d.getDate()).padStart(2, '0');
  const month = d.toLocaleString('en-GB', { month: 'short' });
  const year = d.getFullYear();
  return `${day}-${month}-${year}`;
};

const ensureUtf8Bom = (csv: string): string =>
  csv.startsWith('\uFEFF') ? csv : `\uFEFF${csv}`;

const triggerWebCsvDownload = (csv: string, fileName: string): boolean => {
  if (typeof document === 'undefined' || typeof Blob === 'undefined') {
    return false;
  }
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.target = '_blank';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  return true;
};

const writeTempCsvBase64 = async (
  csv: string,
  fileName: string,
  useDocumentDir = false
): Promise<string> => {
  const baseDir = useDocumentDir
    ? FileSystem.documentDirectory
    : FileSystem.cacheDirectory;
  const fileUri = `${baseDir}${fileName}`;
  await FileSystem.writeAsStringAsync(fileUri, encodeBase64(csv), {
    encoding: FileSystem.EncodingType.Base64,
  });
  return fileUri;
};

export const exportCsvFile = async ({
  csvContent,
  fileName,
}: {
  csvContent: string;
  fileName: string;
}): Promise<boolean> => {
  const csv = ensureUtf8Bom(csvContent);

  if (Platform.OS === 'web') {
    if (triggerWebCsvDownload(csv, fileName)) {
      Alert.alert('Export Complete', `Downloaded "${fileName}".`);
      return true;
    }
  }

  const tempUri = await writeTempCsvBase64(csv, fileName);
  return downloadFileToDevice({
    urlOrPath: tempUri,
    fileName,
    mimeType: 'text/csv',
    showSuccessAlert: true,
  });
};

export const shareOrOpenCsvFile = async ({
  csvContent,
  fileName,
}: {
  csvContent: string;
  fileName: string;
}): Promise<void> => {
  const csv = ensureUtf8Bom(csvContent);

  if (Platform.OS === 'web') {
    if (typeof File !== 'undefined' && typeof navigator !== 'undefined') {
      const csvFile = new File([csv], fileName, {
        type: 'text/csv;charset=utf-8;',
      });
      if (
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [csvFile] })
      ) {
        await navigator.share({
          title: fileName,
          files: [csvFile],
        });
        return;
      }
    }
    if (triggerWebCsvDownload(csv, fileName)) {
      Alert.alert('Export Complete', `Downloaded "${fileName}".`);
    }
    return;
  }

  if (Platform.OS === 'ios') {
    const docUri = await writeTempCsvBase64(csv, fileName, true);
    await Share.share({
      title: fileName,
      url: docUri,
    });
    return;
  }

  const tempUri = await writeTempCsvBase64(csv, fileName);
  await openLocalFileWithDevice(tempUri, { fileName });
};
