// Breadcrumb: bas_mobile/src/components/staff/attendance/attendanceExportHelper.ts

import { Platform, Alert } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import {
  AttendanceRecord,
  AttendanceStatsSummary,
  formatTimeDisplay,
  calculateMinutesDuration,
  formatMinutesToHours,
} from './attendanceService';

export interface AttendanceExportMetadata {
  employeeName?: string;
  employeeDesignation?: string;
  periodLabel: string;
}

// -------------------------------------------------------------
// Pure Base64 Encoder (Safe across all JS runtimes)
// -------------------------------------------------------------
const BASE64_CHARS =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=';

export const encodeBase64 = (input: string): string => {
  try {
    if (typeof btoa === 'function') {
      return btoa(unescape(encodeURIComponent(input)));
    }
  } catch {}

  const utf8Bytes: number[] = [];
  for (let i = 0; i < input.length; i++) {
    let charcode = input.charCodeAt(i);
    if (charcode < 0x80) utf8Bytes.push(charcode);
    else if (charcode < 0x800) {
      utf8Bytes.push(0xc0 | (charcode >> 6), 0x80 | (charcode & 0x3f));
    } else if (charcode < 0xd800 || charcode >= 0xe000) {
      utf8Bytes.push(
        0xe0 | (charcode >> 12),
        0x80 | ((charcode >> 6) & 0x3f),
        0x80 | (charcode & 0x3f)
      );
    } else {
      i++;
      charcode =
        0x10000 + (((charcode & 0x3ff) << 10) | (input.charCodeAt(i) & 0x3ff));
      utf8Bytes.push(
        0xf0 | (charcode >> 18),
        0x80 | ((charcode >> 12) & 0x3f),
        0x80 | ((charcode >> 6) & 0x3f),
        0x80 | (charcode & 0x3f)
      );
    }
  }

  let output = '';
  let i = 0;
  while (i < utf8Bytes.length) {
    const chr1 = utf8Bytes[i++];
    const chr2 = i < utf8Bytes.length ? utf8Bytes[i++] : NaN;
    const chr3 = i < utf8Bytes.length ? utf8Bytes[i++] : NaN;

    const enc1 = chr1 >> 2;
    const enc2 = ((chr1 & 3) << 4) | (chr2 >> 4);
    let enc3 = ((chr2 & 15) << 2) | (chr3 >> 6);
    let enc4 = chr3 & 63;

    if (isNaN(chr2)) {
      enc3 = 64;
      enc4 = 64;
    } else if (isNaN(chr3)) {
      enc4 = 64;
    }

    output +=
      BASE64_CHARS.charAt(enc1) +
      BASE64_CHARS.charAt(enc2) +
      BASE64_CHARS.charAt(enc3) +
      BASE64_CHARS.charAt(enc4);
  }

  return output;
};

// -------------------------------------------------------------
// Universal File Downloader / Saver for React Native & Web
// -------------------------------------------------------------
export const downloadOrSaveFile = async (
  fileName: string,
  content: string,
  mimeType: string
): Promise<void> => {
  // 1. Web Platform
  if (Platform.OS === 'web') {
    try {
      const blob = new Blob([content], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      Alert.alert(
        'Download Started',
        `File "${fileName}" has been downloaded successfully.`
      );
    } catch (err: any) {
      Alert.alert('Download Error', err.message || 'Unable to download file.');
    }
    return;
  }

  // 2. Mobile Platforms (Android & iOS)
  const base64Data = encodeBase64(content);

  if (Platform.OS === 'android') {
    try {
      // Step A: Cache file locally
      const tempUri = `${FileSystem.cacheDirectory}${fileName}`;
      await FileSystem.writeAsStringAsync(tempUri, base64Data, {
        encoding: FileSystem.EncodingType.Base64,
      });

      // Step B: Ask user for destination directory using StorageAccessFramework
      const permissions =
        await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync();
      if (!permissions.granted) {
        Alert.alert(
          'Notice',
          'Download was cancelled because directory permission was not granted.'
        );
        return;
      }

      // Step C: Create and write to target file in user's chosen folder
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
    } catch (err: any) {
      Alert.alert('Save Failed', err.message || 'Could not save file.');
    }
  } else {
    // iOS Platform
    try {
      const docUri = `${FileSystem.documentDirectory}${fileName}`;
      await FileSystem.writeAsStringAsync(docUri, base64Data, {
        encoding: FileSystem.EncodingType.Base64,
      });
      Alert.alert('Download Complete', `"${fileName}" saved to your Documents folder.`);
    } catch (err: any) {
      Alert.alert('Save Failed', err.message || 'Could not save file to Documents.');
    }
  }
};

// -------------------------------------------------------------
// Excel (CSV with UTF-8 BOM) Generator
// -------------------------------------------------------------
export const generateAttendanceCsv = (
  records: AttendanceRecord[],
  stats: AttendanceStatsSummary,
  meta: AttendanceExportMetadata
): string => {
  const escapeCsv = (val: any): string => {
    const s = String(val ?? '').replace(/"/g, '""');
    return `"${s}"`;
  };

  const lines: string[] = [];

  // UTF-8 BOM for automatic Excel delimiter and encoding detection
  lines.push('\uFEFF');

  // Title Block
  lines.push(`${escapeCsv('FINWELL BAS - ATTENDANCE REPORT')}`);
  lines.push(
    `${escapeCsv('Employee')},${escapeCsv(meta.employeeName || 'Staff Member')}`
  );
  if (meta.employeeDesignation) {
    lines.push(
      `${escapeCsv('Designation')},${escapeCsv(meta.employeeDesignation)}`
    );
  }
  lines.push(`${escapeCsv('Period')},${escapeCsv(meta.periodLabel)}`);
  lines.push(
    `${escapeCsv('Exported Date')},${escapeCsv(new Date().toLocaleString())}`
  );
  lines.push('');

  // Summary Metrics Block
  lines.push(
    `${escapeCsv('SUMMARY METRICS')},${escapeCsv('')},${escapeCsv(
      ''
    )},${escapeCsv('')},${escapeCsv('')},${escapeCsv('')},${escapeCsv('')}`
  );
  lines.push(
    [
      escapeCsv('Total Records'),
      escapeCsv('Present'),
      escapeCsv('Late'),
      escapeCsv('Half Day'),
      escapeCsv('Absent'),
      escapeCsv('Total Working Hours'),
      escapeCsv('Avg Hours/Day'),
      escapeCsv('Punctuality'),
    ].join(',')
  );
  lines.push(
    [
      escapeCsv(stats.totalRecords),
      escapeCsv(stats.presentCount),
      escapeCsv(stats.lateCount),
      escapeCsv(stats.halfDayCount),
      escapeCsv(stats.absentCount),
      escapeCsv(
        stats.totalWorkingMinutes > 0
          ? `${(stats.totalWorkingMinutes / 60).toFixed(1)}h`
          : '0h'
      ),
      escapeCsv(
        stats.avgDailyMinutes > 0
          ? `${(stats.avgDailyMinutes / 60).toFixed(1)}h/day`
          : '0h/day'
      ),
      escapeCsv(`${stats.onTimeRate}%`),
    ].join(',')
  );
  lines.push('');

  // Attendance Records Table
  lines.push(
    [
      escapeCsv('#'),
      escapeCsv('Date'),
      escapeCsv('Day'),
      escapeCsv('Status'),
      escapeCsv('Punch In'),
      escapeCsv('Punch Out'),
      escapeCsv('Duration'),
      escapeCsv('Punch Mode'),
      escapeCsv('IP Address'),
      escapeCsv('Location Address'),
      escapeCsv('Remarks'),
    ].join(',')
  );

  records.forEach((record, idx) => {
    const d = new Date(record.date);
    const dateFormatted = !isNaN(d.getTime())
      ? d.toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'short',
          day: '2-digit',
        })
      : record.date;
    const dayOfWeek = !isNaN(d.getTime())
      ? d.toLocaleDateString('en-US', { weekday: 'short' })
      : '';

    const minutes = calculateMinutesDuration(
      record.checkInTime,
      record.checkOutTime,
      record.date
    );
    const durationStr = formatMinutesToHours(minutes);

    const isMissedCheckout =
      !!record.remarks?.includes('[System: Missed Checkout]') &&
      !record.checkOutTime;
    const isLeave =
      record.status === 'ON_LEAVE' || record.status === 'LEAVE';
    const isHoliday = record.status === 'HOLIDAY';
    const isWeekend =
      record.status === 'WEEKEND' || record.status === 'WEEK_OFF';

    let statusDisplay = record.status || 'UNKNOWN';
    if (isMissedCheckout) {
      statusDisplay = 'MISSED CHECKOUT';
    } else if (isLeave) {
      statusDisplay = 'ON LEAVE';
    } else if (isHoliday) {
      statusDisplay = 'HOLIDAY';
    } else if (isWeekend) {
      statusDisplay = 'WEEKEND';
    }

    let inTimeText = formatTimeDisplay(record.checkInTime);
    let outTimeText = formatTimeDisplay(record.checkOutTime);
    if (isLeave) {
      inTimeText = 'Leave Day';
      outTimeText = 'Leave Day';
    } else if (isHoliday) {
      inTimeText = 'Holiday';
      outTimeText = 'Holiday';
    } else if (isWeekend) {
      inTimeText = 'Weekend Off';
      outTimeText = 'Weekend Off';
    } else if (isMissedCheckout) {
      outTimeText = 'Missing (No Out-Punch)';
    }

    lines.push(
      [
        escapeCsv(idx + 1),
        escapeCsv(dateFormatted),
        escapeCsv(dayOfWeek),
        escapeCsv(statusDisplay),
        escapeCsv(inTimeText),
        escapeCsv(outTimeText),
        escapeCsv(durationStr),
        escapeCsv(record.markMode || 'IP_BASED'),
        escapeCsv(record.ipAddress || '-'),
        escapeCsv(record.address || '-'),
        escapeCsv(record.remarks || ''),
      ].join(',')
    );
  });

  return lines.join('\r\n');
};

// -------------------------------------------------------------
// Pure TypeScript Standard PDF (PDF 1.4) Generator
// -------------------------------------------------------------
export const generateAttendancePdf = (
  records: AttendanceRecord[],
  stats: AttendanceStatsSummary,
  meta: AttendanceExportMetadata
): string => {
  const sanitizeText = (txt: any): string => {
    return String(txt ?? '')
      .replace(/\\/g, '\\\\')
      .replace(/\(/g, '\\(')
      .replace(/\)/g, '\\)')
      .replace(/[^\x20-\x7E]/g, ' ')
      .trim();
  };

  const PAGE_WIDTH = 595.28;
  const PAGE_HEIGHT = 841.89;
  const MARGIN_LEFT = 36;
  const CONTENT_WIDTH = PAGE_WIDTH - MARGIN_LEFT * 2; // 523.28 pt

  interface PageData {
    stream: string;
  }

  const pages: PageData[] = [];

  // Rows per page configuration
  const ROWS_FIRST_PAGE = 22;
  const ROWS_SUBSEQUENT_PAGE = 30;

  // Split records across pages
  const recordPages: AttendanceRecord[][] = [];
  if (records.length === 0) {
    recordPages.push([]);
  } else {
    let cursor = 0;
    while (cursor < records.length) {
      const isFirst = recordPages.length === 0;
      const capacity = isFirst ? ROWS_FIRST_PAGE : ROWS_SUBSEQUENT_PAGE;
      recordPages.push(records.slice(cursor, cursor + capacity));
      cursor += capacity;
    }
  }

  const totalPagesCount = recordPages.length;

  recordPages.forEach((pageRecords, pageIdx) => {
    let stream = '';
    const isFirstPage = pageIdx === 0;
    let curY = PAGE_HEIGHT - 36;

    if (isFirstPage) {
      // 1. Top Brand Banner Bar
      stream += `0.97 0.45 0.11 rg\n`; // Orange Brand
      stream += `${MARGIN_LEFT} ${curY - 4} ${CONTENT_WIDTH} 4 re f\n`;
      curY -= 14;

      // 2. Title & Header Information
      stream += `BT /F2 16 Tf 0.08 0.11 0.17 rg ${MARGIN_LEFT} ${curY - 14} Td (${sanitizeText(
        'FINWELL BAS - ATTENDANCE REPORT'
      )}) Tj ET\n`;

      stream += `BT /F1 9 Tf 0.45 0.50 0.58 rg ${
        MARGIN_LEFT + 320
      } ${curY - 12} Td (${sanitizeText(
        `Generated: ${new Date().toLocaleDateString()}`
      )}) Tj ET\n`;
      curY -= 26;

      // 3. Employee & Range Subtitle
      const empLabel = `Staff: ${meta.employeeName || 'Employee'}${
        meta.employeeDesignation ? ` (${meta.employeeDesignation})` : ''
      } | Filter: ${meta.periodLabel}`;
      stream += `BT /F1 9.5 Tf 0.30 0.35 0.42 rg ${MARGIN_LEFT} ${curY - 10} Td (${sanitizeText(
        empLabel
      )}) Tj ET\n`;
      curY -= 20;

      // 4. Performance Summary Metric Box
      const summaryBoxH = 46;
      stream += `0.95 0.96 0.98 rg ${MARGIN_LEFT} ${curY - summaryBoxH} ${CONTENT_WIDTH} ${summaryBoxH} re f\n`;
      stream += `0.85 0.88 0.92 RG 0.5 w ${MARGIN_LEFT} ${curY - summaryBoxH} ${CONTENT_WIDTH} ${summaryBoxH} re S\n`;

      const summaryY = curY - 18;
      // Metrics text line 1
      const totalH =
        stats.totalWorkingMinutes > 0
          ? `${(stats.totalWorkingMinutes / 60).toFixed(1)}h`
          : '0h';
      const avgH =
        stats.avgDailyMinutes > 0
          ? `${(stats.avgDailyMinutes / 60).toFixed(1)}h/day`
          : '0h/day';

      const line1 = `Total: ${stats.totalRecords} | Present: ${stats.presentCount} | Late: ${stats.lateCount} | Half Day: ${stats.halfDayCount} | Absent: ${stats.absentCount}`;
      stream += `BT /F2 9.5 Tf 0.10 0.15 0.22 rg ${MARGIN_LEFT + 12} ${summaryY} Td (${sanitizeText(
        line1
      )}) Tj ET\n`;

      const line2 = `Total Work: ${totalH} | Avg Hours: ${avgH} | Punctuality: ${stats.onTimeRate}%`;
      stream += `BT /F2 9.5 Tf 0.95 0.40 0.08 rg ${MARGIN_LEFT + 12} ${summaryY - 16} Td (${sanitizeText(
        line2
      )}) Tj ET\n`;

      curY -= summaryBoxH + 16;
    } else {
      // Continuation Header
      curY -= 10;
      stream += `BT /F2 11 Tf 0.20 0.25 0.30 rg ${MARGIN_LEFT} ${curY - 10} Td (${sanitizeText(
        `Attendance Report - ${meta.employeeName || 'Staff'} (Cont.)`
      )}) Tj ET\n`;
      curY -= 24;
    }

    // 5. Table Header Row
    const TABLE_HEADER_H = 22;
    stream += `0.10 0.15 0.24 rg ${MARGIN_LEFT} ${curY - TABLE_HEADER_H} ${CONTENT_WIDTH} ${TABLE_HEADER_H} re f\n`;

    // Columns: [# (22), Date (76), Status (64), In (55), Out (55), Duration (60), Mode (80), Location (111)]
    const colX = [
      MARGIN_LEFT + 6, // #
      MARGIN_LEFT + 28, // Date
      MARGIN_LEFT + 104, // Status
      MARGIN_LEFT + 170, // In
      MARGIN_LEFT + 225, // Out
      MARGIN_LEFT + 280, // Duration
      MARGIN_LEFT + 342, // Mode
      MARGIN_LEFT + 424, // Location
    ];

    stream += `BT /F2 8.5 Tf 1 1 1 rg\n`;
    stream += `${colX[0]} ${curY - 15} Td (#) Tj\n`;
    stream += `${colX[1] - colX[0]} 0 Td (Date) Tj\n`;
    stream += `${colX[2] - colX[1]} 0 Td (Status) Tj\n`;
    stream += `${colX[3] - colX[2]} 0 Td (Punch In) Tj\n`;
    stream += `${colX[4] - colX[3]} 0 Td (Punch Out) Tj\n`;
    stream += `${colX[5] - colX[4]} 0 Td (Duration) Tj\n`;
    stream += `${colX[6] - colX[5]} 0 Td (Mode) Tj\n`;
    stream += `${colX[7] - colX[6]} 0 Td (Location/IP) Tj\n`;
    stream += `ET\n`;

    curY -= TABLE_HEADER_H;

    // 6. Data Rows
    const ROW_H = 21;
    const startRecordIdx = isFirstPage
      ? 0
      : ROWS_FIRST_PAGE + (pageIdx - 1) * ROWS_SUBSEQUENT_PAGE;

    pageRecords.forEach((item, rIdx) => {
      const overallIndex = startRecordIdx + rIdx + 1;
      const isAlt = rIdx % 2 === 1;

      // Row background
      if (isAlt) {
        stream += `0.97 0.98 0.99 rg ${MARGIN_LEFT} ${curY - ROW_H} ${CONTENT_WIDTH} ${ROW_H} re f\n`;
      }
      // Row bottom border
      stream += `0.90 0.92 0.95 RG 0.4 w ${MARGIN_LEFT} ${curY - ROW_H} ${CONTENT_WIDTH} 0.4 re S\n`;

      const d = new Date(item.date);
      const dateText = !isNaN(d.getTime())
        ? `${d.toLocaleDateString('en-US', { day: '2-digit', month: 'short' })} (${d.toLocaleDateString('en-US', { weekday: 'narrow' })})`
        : sanitizeText(item.date).substring(0, 10);

      const stUpper = (item.status || 'UNKNOWN').toUpperCase();
      const isMissedCheckout =
        !!item.remarks?.includes('[System: Missed Checkout]') &&
        !item.checkOutTime;
      const isLeave = stUpper === 'ON_LEAVE' || stUpper === 'LEAVE';
      const isHoliday = stUpper === 'HOLIDAY';
      const isWeekend = stUpper === 'WEEKEND' || stUpper === 'WEEK_OFF';

      let displayStatus = stUpper;
      if (isMissedCheckout) {
        displayStatus = 'MISSED OUT';
      } else if (isLeave) {
        displayStatus = 'LEAVE';
      } else if (isHoliday) {
        displayStatus = 'HOLIDAY';
      } else if (isWeekend) {
        displayStatus = 'WEEKEND';
      }

      let inTime = formatTimeDisplay(item.checkInTime);
      let outTime = formatTimeDisplay(item.checkOutTime);
      if (isLeave) {
        inTime = 'Leave';
        outTime = 'Leave';
      } else if (isHoliday) {
        inTime = 'Holiday';
        outTime = 'Holiday';
      } else if (isWeekend) {
        inTime = 'Weekend';
        outTime = 'Weekend';
      } else if (isMissedCheckout) {
        outTime = 'Missed';
      }

      const mins = calculateMinutesDuration(
        item.checkInTime,
        item.checkOutTime,
        item.date
      );
      const durationStr =
        isLeave
          ? 'Leave'
          : isHoliday
          ? 'Holiday'
          : isWeekend
          ? 'Weekend'
          : isMissedCheckout
          ? 'Missing'
          : formatMinutesToHours(mins);

      const modeText =
        item.markMode === 'IP_BASED'
          ? 'WiFi'
          : item.markMode === 'GEO_FENCE'
          ? 'Office GPS'
          : item.markMode === 'FIELD_LOCATION'
          ? 'Field'
          : item.markMode || '-';

      const locOrIp = sanitizeText(item.address || item.ipAddress || '-').substring(
        0,
        18
      );

      // Status color selection
      let stColor = '0.20 0.25 0.30';
      if (isMissedCheckout) {
        stColor = '0.85 0.15 0.15';
      } else if (
        stUpper === 'PRESENT' ||
        stUpper === 'COMPLETED' ||
        stUpper === 'ON_DUTY'
      ) {
        stColor = '0.06 0.60 0.40';
      } else if (stUpper === 'LATE') {
        stColor = '0.85 0.50 0.05';
      } else if (stUpper === 'HALF_DAY') {
        stColor = '0.45 0.25 0.80';
      } else if (isLeave) {
        stColor = '0.15 0.45 0.85';
      } else if (isHoliday) {
        stColor = '0.85 0.25 0.60';
      } else if (isWeekend) {
        stColor = '0.35 0.35 0.85';
      } else if (stUpper === 'ABSENT') {
        stColor = '0.85 0.15 0.15';
      }

      // Draw Row Text
      stream += `BT /F1 8 Tf 0.35 0.40 0.48 rg ${colX[0]} ${curY - 14} Td (${overallIndex}) Tj ET\n`;
      stream += `BT /F1 8 Tf 0.10 0.15 0.20 rg ${colX[1]} ${curY - 14} Td (${sanitizeText(
        dateText
      )}) Tj ET\n`;
      stream += `BT /F2 8 Tf ${stColor} rg ${colX[2]} ${curY - 14} Td (${sanitizeText(
        displayStatus
      )}) Tj ET\n`;
      stream += `BT /F1 8 Tf 0.25 0.30 0.38 rg ${colX[3]} ${curY - 14} Td (${sanitizeText(
        inTime
      )}) Tj ET\n`;
      stream += `BT /F1 8 Tf 0.25 0.30 0.38 rg ${colX[4]} ${curY - 14} Td (${sanitizeText(
        outTime
      )}) Tj ET\n`;
      stream += `BT /F2 8 Tf 0.10 0.55 0.40 rg ${colX[5]} ${curY - 14} Td (${sanitizeText(
        durationStr
      )}) Tj ET\n`;
      stream += `BT /F1 7.5 Tf 0.40 0.45 0.55 rg ${colX[6]} ${curY - 14} Td (${sanitizeText(
        modeText
      )}) Tj ET\n`;
      stream += `BT /F1 7.5 Tf 0.45 0.50 0.60 rg ${colX[7]} ${curY - 14} Td (${locOrIp}) Tj ET\n`;

      curY -= ROW_H;
    });

    // 7. Page Footer
    const footerY = 26;
    stream += `0.85 0.88 0.92 RG 0.5 w ${MARGIN_LEFT} ${footerY + 12} ${CONTENT_WIDTH} 0.5 re S\n`;
    stream += `BT /F1 7.5 Tf 0.50 0.55 0.62 rg ${MARGIN_LEFT} ${footerY} Td (${sanitizeText(
      'Finwell BAS • Confidential Employee Attendance Record'
    )}) Tj ET\n`;
    stream += `BT /F1 7.5 Tf 0.50 0.55 0.62 rg ${MARGIN_LEFT + 440} ${footerY} Td (${sanitizeText(
      `Page ${pageIdx + 1} of ${totalPagesCount}`
    )}) Tj ET\n`;

    pages.push({ stream: stream.trim() });
  });

  // -----------------------------------------------------------
  // Build PDF 1.4 Object Structure
  // -----------------------------------------------------------
  // Object 1: Catalog
  // Object 2: Pages
  // Object 3: Font F1 (Helvetica)
  // Object 4: Font F2 (Helvetica-Bold)
  // Object 5..(5 + totalPages - 1): Page Objects
  // Object (5 + totalPages)..(5 + 2*totalPages - 1): Content Stream Objects
  const FONT_F1_ID = 3;
  const FONT_F2_ID = 4;
  const firstPageObjId = 5;
  const firstContentObjId = 5 + totalPagesCount;

  const catalogObj = `<< /Type /Catalog /Pages 2 0 R >>`;

  const pageKidsRefs = [];
  for (let i = 0; i < totalPagesCount; i++) {
    pageKidsRefs.push(`${firstPageObjId + i} 0 R`);
  }
  const pagesParentObj = `<< /Type /Pages /Kids [${pageKidsRefs.join(
    ' '
  )}] /Count ${totalPagesCount} >>`;

  const fontF1Obj = `<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>`;
  const fontF2Obj = `<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>`;

  const pageObjects: string[] = [];
  const contentObjects: string[] = [];

  for (let i = 0; i < totalPagesCount; i++) {
    const pageObjId = firstPageObjId + i;
    const contentObjId = firstContentObjId + i;

    pageObjects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}] /Resources << /Font << /F1 ${FONT_F1_ID} 0 R /F2 ${FONT_F2_ID} 0 R >> >> /Contents ${contentObjId} 0 R >>`
    );

    const streamStr = pages[i].stream;
    const streamLen = streamStr.length;
    contentObjects.push(
      `<< /Length ${streamLen} >>\nstream\n${streamStr}\nendstream`
    );
  }

  const allObjs = [
    catalogObj,
    pagesParentObj,
    fontF1Obj,
    fontF2Obj,
    ...pageObjects,
    ...contentObjects,
  ];

  let pdfDoc = `%PDF-1.4\n`;
  const offsets: number[] = [];

  for (let i = 0; i < allObjs.length; i++) {
    offsets.push(pdfDoc.length);
    pdfDoc += `${i + 1} 0 obj\n${allObjs[i]}\nendobj\n`;
  }

  const startXrefPos = pdfDoc.length;
  pdfDoc += `xref\n0 ${allObjs.length + 1}\n0000000000 65535 f \n`;

  for (let i = 0; i < offsets.length; i++) {
    const offStr = String(offsets[i]).padStart(10, '0');
    pdfDoc += `${offStr} 00000 n \n`;
  }

  pdfDoc += `trailer\n<< /Size ${allObjs.length + 1} /Root 1 0 R >>\nstartxref\n${startXrefPos}\n%%EOF\n`;

  return pdfDoc;
};

