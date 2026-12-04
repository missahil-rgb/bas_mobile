// Breadcrumb: bas_mobile/src/components/admin/employees/employeeDirectoryExportHelper.ts

import { Alert, Platform, Share } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import { AdminEmployee } from '../../../services/adminEmployeeService';
import {
  downloadOrSaveFile,
  encodeBase64,
} from '../../staff/attendance/attendanceExportHelper';

export interface EmployeeExportMeta {
  tabLabel: string;
  departmentLabel: string;
  genderLabel: string;
  dateLabel: string;
  activeCount: number;
  inactiveCount: number;
}

const getEmpDeptName = (dept: unknown): string => {
  if (!dept) return '';
  if (typeof dept === 'object' && dept !== null) {
    return String((dept as { name?: unknown }).name || '');
  }
  if (typeof dept === 'string') return dept;
  return '';
};

const formatDateShort = (raw?: string): string => {
  if (!raw) return '-';
  const clean = String(raw).split('T')[0];
  try {
    const d = new Date(clean);
    if (isNaN(d.getTime())) return clean;
    return d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return clean;
  }
};

const saveAndShareDirectoryFile = async (
  fileName: string,
  content: string,
  mimeType: string
): Promise<void> => {
  if (Platform.OS !== 'ios') {
    await downloadOrSaveFile(fileName, content, mimeType);
    return;
  }

  const base64Data = encodeBase64(content);
  const docUri = `${FileSystem.documentDirectory}${fileName}`;
  await FileSystem.writeAsStringAsync(docUri, base64Data, {
    encoding: FileSystem.EncodingType.Base64,
  });

  Alert.alert(
    'Download Complete',
    `"${fileName}" is ready.`,
    [
      { text: 'OK', style: 'cancel' },
      {
        text: 'Share / Save to Files',
        onPress: () => {
          Share.share({ title: fileName, url: docUri }).catch(() => {});
        },
      },
    ]
  );
};

// -------------------------------------------------------------
// 1. Excel (UTF-8 BOM CSV) Export
// -------------------------------------------------------------
const buildEmployeeExcelCsv = (
  employees: AdminEmployee[],
  meta: EmployeeExportMeta
): string => {
  const esc = (val: unknown): string => {
    const s = String(val ?? '').replace(/"/g, '""');
    return `"${s}"`;
  };

  const lines: string[] = [];
  lines.push('\uFEFF');
  lines.push(esc('FINWELL BAS - EMPLOYEE DIRECTORY'));
  lines.push(`${esc('Tab')},${esc(meta.tabLabel)}`);
  lines.push(`${esc('Department')},${esc(meta.departmentLabel)}`);
  lines.push(`${esc('Gender')},${esc(meta.genderLabel)}`);
  lines.push(`${esc('Join Date')},${esc(meta.dateLabel)}`);
  lines.push(`${esc('Total Exported')},${esc(employees.length)}`);
  lines.push(`${esc('Exported At')},${esc(new Date().toLocaleString('en-IN'))}`);
  lines.push('');

  lines.push(
    [
      '#',
      'First Name',
      'Last Name',
      'Email',
      'Phone',
      'Department',
      'Designation',
      'Gender',
      'Joining Date',
      'Date of Birth',
      'Status',
    ]
      .map(esc)
      .join(',')
  );

  employees.forEach((emp, idx) => {
    const deptName = getEmpDeptName(emp.department) || 'General';
    const email = emp.email || emp.user?.email || '';
    const joinDate = emp.dateOfJoining ? emp.dateOfJoining.split('T')[0] : '';
    const dob = emp.dateOfBirth ? emp.dateOfBirth.split('T')[0] : '';

    lines.push(
      [
        idx + 1,
        emp.firstName || '',
        emp.lastName || '',
        email,
        emp.phoneNumber || '',
        deptName,
        emp.designation || '',
        emp.gender || '',
        joinDate,
        dob,
        emp.status || 'ACTIVE',
      ]
        .map(esc)
        .join(',')
    );
  });

  return lines.join('\n');
};

// -------------------------------------------------------------
// 2. Formatted A4 PDF 1.4 Export
// -------------------------------------------------------------
const sanitizePdfText = (txt?: unknown): string =>
  String(txt ?? '')
    .replace(/₹/g, 'INR ')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');

const buildEmployeeDirectoryPdf = (
  employees: AdminEmployee[],
  meta: EmployeeExportMeta
): string => {
  const PAGE_W = 595.28;
  const PAGE_H = 841.89;
  const MARGIN_L = 32;
  const MARGIN_R = 32;
  const CONTENT_W = PAGE_W - MARGIN_L - MARGIN_R;

  const ROWS_FIRST_PAGE = 22;
  const ROWS_NEXT_PAGE = 30;

  const chunks: AdminEmployee[][] = [];
  if (employees.length === 0) {
    chunks.push([]);
  } else {
    chunks.push(employees.slice(0, ROWS_FIRST_PAGE));
    let cursor = ROWS_FIRST_PAGE;
    while (cursor < employees.length) {
      chunks.push(employees.slice(cursor, cursor + ROWS_NEXT_PAGE));
      cursor += ROWS_NEXT_PAGE;
    }
  }

  const totalPages = chunks.length;
  const pages: { stream: string }[] = [];

  chunks.forEach((pageRows, pageIdx) => {
    const isFirst = pageIdx === 0;
    let stream = '';
    let curY = PAGE_H - 36;

    if (isFirst) {
      stream += `0.98 0.98 0.99 rg ${MARGIN_L} ${curY - 46} ${CONTENT_W} 46 re f\n`;
      stream += `0.976 0.451 0.086 rg ${MARGIN_L} ${curY - 48} ${CONTENT_W} 2.5 re f\n`;

      stream += `BT /F2 15 Tf 0.06 0.09 0.16 rg ${MARGIN_L + 10} ${curY - 20} Td (FINWELL BAS) Tj ET\n`;
      stream += `BT /F2 11 Tf 0.976 0.451 0.086 rg ${MARGIN_L + 10} ${curY - 36} Td (Employee Directory Report) Tj ET\n`;

      const genStr = sanitizePdfText(`Generated: ${new Date().toLocaleDateString('en-IN')}`);
      stream += `BT /F1 8 Tf 0.40 0.45 0.53 rg ${PAGE_W - MARGIN_R - 140} ${curY - 20} Td (${genStr}) Tj ET\n`;
      const filterStr = sanitizePdfText(`${meta.tabLabel} | ${meta.departmentLabel}`);
      stream += `BT /F2 8 Tf 0.20 0.25 0.33 rg ${PAGE_W - MARGIN_R - 180} ${curY - 36} Td (${filterStr.slice(0, 38)}) Tj ET\n`;

      curY -= 60;

      // Summary Row
      const boxGap = 8;
      const boxW = (CONTENT_W - boxGap * 2) / 3;
      const boxH = 38;
      const summaryItems = [
        { label: 'EXPORTED STAFF', val: String(employees.length), r: '0.976 0.451 0.086' },
        { label: 'ACTIVE STAFF', val: String(meta.activeCount), r: '0.06 0.72 0.50' },
        { label: 'INACTIVE STAFF', val: String(meta.inactiveCount), r: '0.93 0.26 0.26' },
      ];

      summaryItems.forEach((item, idx) => {
        const bx = MARGIN_L + idx * (boxW + boxGap);
        stream += `0.97 0.98 0.99 rg ${bx} ${curY - boxH} ${boxW} ${boxH} re f\n`;
        stream += `0.88 0.91 0.94 RG 0.6 w ${bx} ${curY - boxH} ${boxW} ${boxH} re S\n`;
        stream += `BT /F2 7 Tf 0.45 0.50 0.58 rg ${bx + 10} ${curY - 14} Td (${item.label}) Tj ET\n`;
        stream += `BT /F2 13 Tf ${item.r} rg ${bx + 10} ${curY - 30} Td (${item.val}) Tj ET\n`;
      });

      curY -= boxH + 14;
    } else {
      stream += `BT /F2 10 Tf 0.976 0.451 0.086 rg ${MARGIN_L} ${curY - 10} Td (FINWELL BAS - EMPLOYEE DIRECTORY (Cont.)) Tj ET\n`;
      stream += `BT /F1 8 Tf 0.45 0.50 0.58 rg ${PAGE_W - MARGIN_R - 60} ${curY - 10} Td (Page ${pageIdx + 1}/${totalPages}) Tj ET\n`;
      curY -= 24;
    }

    // Table Header
    const HEADER_H = 22;
    stream += `0.12 0.16 0.23 rg ${MARGIN_L} ${curY - HEADER_H} ${CONTENT_W} ${HEADER_H} re f\n`;

    const colX = [
      MARGIN_L + 6,   // #
      MARGIN_L + 26,  // Name
      MARGIN_L + 144, // Department
      MARGIN_L + 240, // Designation
      MARGIN_L + 332, // Gender
      MARGIN_L + 388, // Join Date
      MARGIN_L + 452, // Contact
      MARGIN_L + 502, // Status
    ];

    stream += `BT /F2 8 Tf 1 1 1 rg\n`;
    stream += `${colX[0]} ${curY - 14} Td (#) Tj\n`;
    stream += `${colX[1] - colX[0]} 0 Td (Employee Name) Tj\n`;
    stream += `${colX[2] - colX[1]} 0 Td (Department) Tj\n`;
    stream += `${colX[3] - colX[2]} 0 Td (Role) Tj\n`;
    stream += `${colX[4] - colX[3]} 0 Td (Gender) Tj\n`;
    stream += `${colX[5] - colX[4]} 0 Td (Joined) Tj\n`;
    stream += `${colX[6] - colX[5]} 0 Td (Phone) Tj\n`;
    stream += `${colX[7] - colX[6]} 0 Td (Status) Tj\n`;
    stream += `ET\n`;

    curY -= HEADER_H;

    const ROW_H = 21;
    const baseIndex = isFirst ? 0 : ROWS_FIRST_PAGE + (pageIdx - 1) * ROWS_NEXT_PAGE;

    if (pageRows.length === 0) {
      stream += `BT /F1 9 Tf 0.45 0.50 0.58 rg ${MARGIN_L + 12} ${curY - 22} Td (No matching employee records for current filters.) Tj ET\n`;
    } else {
      pageRows.forEach((emp, rIdx) => {
        if (rIdx % 2 === 1) {
          stream += `0.97 0.98 0.99 rg ${MARGIN_L} ${curY - ROW_H} ${CONTENT_W} ${ROW_H} re f\n`;
        }
        stream += `0.90 0.92 0.95 RG 0.4 w ${MARGIN_L} ${curY - ROW_H} ${CONTENT_W} 0.4 re S\n`;

        const idxText = String(baseIndex + rIdx + 1);
        const fullName = sanitizePdfText(
          `${emp.firstName || ''} ${emp.lastName || ''}`.trim() || emp.name || 'Staff'
        ).slice(0, 22);
        const deptName = sanitizePdfText(getEmpDeptName(emp.department) || 'General').slice(0, 17);
        const roleName = sanitizePdfText(emp.designation || 'Staff').slice(0, 17);
        const genderText = sanitizePdfText(emp.gender || '-').slice(0, 9);
        const joinedText = sanitizePdfText(formatDateShort(emp.dateOfJoining)).slice(0, 12);
        const phoneText = sanitizePdfText(emp.phoneNumber || '-').slice(0, 11);
        const statusUpper = String(emp.status || 'ACTIVE').toUpperCase();
        const statusColor = statusUpper === 'ACTIVE' ? '0.06 0.65 0.42' : '0.85 0.15 0.15';

        const textY = curY - 14;
        stream += `BT /F1 7.8 Tf 0.20 0.25 0.33 rg\n`;
        stream += `${colX[0]} ${textY} Td (${idxText}) Tj\n`;
        stream += `${colX[1] - colX[0]} 0 Td (${fullName}) Tj\n`;
        stream += `${colX[2] - colX[1]} 0 Td (${deptName}) Tj\n`;
        stream += `${colX[3] - colX[2]} 0 Td (${roleName}) Tj\n`;
        stream += `${colX[4] - colX[3]} 0 Td (${genderText}) Tj\n`;
        stream += `${colX[5] - colX[4]} 0 Td (${joinedText}) Tj\n`;
        stream += `${colX[6] - colX[5]} 0 Td (${phoneText}) Tj\n`;
        stream += `ET\n`;
        stream += `BT /F2 7.5 Tf ${statusColor} rg ${colX[7]} ${textY} Td (${statusUpper}) Tj ET\n`;

        curY -= ROW_H;
      });
    }

    // Footer
    stream += `BT /F1 7.5 Tf 0.50 0.55 0.62 rg ${MARGIN_L} 22 Td (Finwell BAS Mobile Portal - Employee Directory) Tj ET\n`;
    stream += `BT /F1 7.5 Tf 0.50 0.55 0.62 rg ${PAGE_W - MARGIN_R - 55} 22 Td (Page ${pageIdx + 1} of ${totalPages}) Tj ET\n`;

    pages.push({ stream: stream.trim() });
  });

  const FONT_F1_ID = 3;
  const FONT_F2_ID = 4;
  const firstPageId = 5;
  const firstContentId = 5 + totalPages;

  const catalogObj = `<< /Type /Catalog /Pages 2 0 R >>`;
  const kids = Array.from({ length: totalPages }, (_, i) => `${firstPageId + i} 0 R`).join(' ');
  const pagesObj = `<< /Type /Pages /Kids [${kids}] /Count ${totalPages} >>`;
  const f1Obj = `<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>`;
  const f2Obj = `<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>`;

  const pageObjs: string[] = [];
  const contentObjs: string[] = [];

  for (let i = 0; i < totalPages; i++) {
    const contentId = firstContentId + i;
    pageObjs.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /Font << /F1 ${FONT_F1_ID} 0 R /F2 ${FONT_F2_ID} 0 R >> >> /Contents ${contentId} 0 R >>`
    );
    const body = pages[i].stream;
    contentObjs.push(`<< /Length ${body.length} >>\nstream\n${body}\nendstream`);
  }

  const allObjs = [catalogObj, pagesObj, f1Obj, f2Obj, ...pageObjs, ...contentObjs];
  let pdf = `%PDF-1.4\n`;
  const offsets: number[] = [];

  for (let i = 0; i < allObjs.length; i++) {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${allObjs[i]}\nendobj\n`;
  }

  const xrefPos = pdf.length;
  pdf += `xref\n0 ${allObjs.length + 1}\n0000000000 65535 f \n`;
  offsets.forEach((off) => {
    pdf += `${String(off).padStart(10, '0')} 00000 n \n`;
  });
  pdf += `trailer\n<< /Size ${allObjs.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;

  return pdf;
};

export const exportEmployeeDirectoryExcel = async (
  employees: AdminEmployee[],
  meta: EmployeeExportMeta
): Promise<void> => {
  const stamp = new Date().toISOString().split('T')[0];
  const fileName = `Employee_Directory_${stamp}.csv`;
  const csv = buildEmployeeExcelCsv(employees, meta);
  await saveAndShareDirectoryFile(fileName, csv, 'text/csv');
};

export const exportEmployeeDirectoryPdf = async (
  employees: AdminEmployee[],
  meta: EmployeeExportMeta
): Promise<void> => {
  const stamp = new Date().toISOString().split('T')[0];
  const fileName = `Employee_Directory_${stamp}.pdf`;
  const pdf = buildEmployeeDirectoryPdf(employees, meta);
  await saveAndShareDirectoryFile(fileName, pdf, 'application/pdf');
};
