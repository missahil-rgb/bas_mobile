// Breadcrumb: bas_mobile/src/components/admin/attendance/adminAttendanceExportHelper.ts

import { AttendanceRecord, adminAttendanceService } from './adminAttendanceService';
import { downloadOrSaveFile } from '../../staff/attendance/attendanceExportHelper';

const csvEscape = (val: unknown): string => {
  const s = val == null ? '' : String(val);
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
};

const pdfEscape = (str: string): string => {
  return String(str || '')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
};

const formatDateStr = (raw?: string): string => {
  if (!raw) return '-';
  const d = new Date(raw);
  if (isNaN(d.getTime())) return raw;
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const formatTimeStr = (raw: string | null | undefined): string => {
  if (!raw) return '-';
  return adminAttendanceService.formatTime(raw);
};

export const exportAdminAttendanceCsv = async (
  records: AttendanceRecord[],
  dateLabel: string
): Promise<void> => {
  const stamp = new Date().toISOString().split('T')[0];
  const fileName = `Attendance_Records_${stamp}.csv`;

  const header = [
    'Date',
    'Employee Name',
    'Employee ID',
    'Status',
    'Check In',
    'Check Out',
    'Mode',
    'Remarks',
  ].join(',');

  const lines = records.map((r) =>
    [
      csvEscape(formatDateStr(r.date)),
      csvEscape(r.employee?.name || 'Staff'),
      csvEscape(r.employee?.employeeId || ''),
      csvEscape(r.status),
      csvEscape(formatTimeStr(r.checkInTime)),
      csvEscape(formatTimeStr(r.checkOutTime)),
      csvEscape(r.attendanceMode || 'MANUAL'),
      csvEscape(r.adminRemarks || r.remarks || ''),
    ].join(',')
  );

  const metaLine = `Attendance Records (${dateLabel}) - Total: ${records.length}`;
  const csv = [csvEscape(metaLine), header, ...lines].join('\n');
  await downloadOrSaveFile(fileName, csv, 'text/csv');
};

const buildAdminAttendancePdf = (
  records: AttendanceRecord[],
  dateLabel: string
): string => {
  const PAGE_W = 595;
  const PAGE_H = 842;
  const MARGIN_L = 32;
  const MARGIN_R = 32;
  const ROW_H = 19;
  const ROWS_PER_PAGE = 32;

  const chunks: AttendanceRecord[][] = [];
  for (let i = 0; i < records.length; i += ROWS_PER_PAGE) {
    chunks.push(records.slice(i, i + ROWS_PER_PAGE));
  }
  if (chunks.length === 0) chunks.push([]);

  const totalPages = chunks.length;
  const pages: { stream: string }[] = [];

  chunks.forEach((chunk, pageIdx) => {
    let stream = '';

    // Header banner
    stream += `0.98 0.45 0.09 rg ${MARGIN_L} ${PAGE_H - 54} ${PAGE_W - MARGIN_L - MARGIN_R} 28 re f\n`;
    stream += `BT /F2 12 Tf 1 1 1 rg ${MARGIN_L + 10} ${PAGE_H - 44} Td (${pdfEscape('Attendance Records Report')}) Tj ET\n`;
    stream += `BT /F1 8.5 Tf 0.25 0.28 0.35 rg ${MARGIN_L} ${PAGE_H - 70} Td (${pdfEscape(`Range: ${dateLabel}   |   Total Records: ${records.length}`)}) Tj ET\n`;

    // Table Header
    const headerY = PAGE_H - 94;
    stream += `0.94 0.95 0.97 rg ${MARGIN_L} ${headerY - 4} ${PAGE_W - MARGIN_L - MARGIN_R} 18 re f\n`;
    stream += `BT /F2 8 Tf 0.12 0.16 0.23 rg\n`;
    stream += `${MARGIN_L + 4} ${headerY + 1} Td (${pdfEscape('Date')}) Tj\n`;
    stream += `82 0 Td (${pdfEscape('Employee')}) Tj\n`;
    stream += `150 0 Td (${pdfEscape('Status')}) Tj\n`;
    stream += `74 0 Td (${pdfEscape('Check In')}) Tj\n`;
    stream += `68 0 Td (${pdfEscape('Check Out')}) Tj\n`;
    stream += `68 0 Td (${pdfEscape('Mode')}) Tj\n`;
    stream += `ET\n`;

    // Table Rows
    let curY = headerY - ROW_H;
    chunk.forEach((r, idx) => {
      if (idx % 2 === 1) {
        stream += `0.98 0.98 0.99 rg ${MARGIN_L} ${curY - 4} ${PAGE_W - MARGIN_L - MARGIN_R} ${ROW_H} re f\n`;
      }
      const empName = (r.employee?.name || 'Staff').slice(0, 26);
      stream += `BT /F1 7.8 Tf 0.15 0.18 0.24 rg\n`;
      stream += `${MARGIN_L + 4} ${curY + 2} Td (${pdfEscape(formatDateStr(r.date))}) Tj\n`;
      stream += `82 0 Td (${pdfEscape(empName)}) Tj\n`;
      stream += `150 0 Td (${pdfEscape(r.status || '-')}) Tj\n`;
      stream += `74 0 Td (${pdfEscape(formatTimeStr(r.checkInTime))}) Tj\n`;
      stream += `68 0 Td (${pdfEscape(formatTimeStr(r.checkOutTime))}) Tj\n`;
      stream += `68 0 Td (${pdfEscape(r.attendanceMode || 'MANUAL')}) Tj\n`;
      stream += `ET\n`;
      curY -= ROW_H;
    });

    // Footer
    stream += `BT /F1 7.5 Tf 0.50 0.55 0.62 rg ${MARGIN_L} 22 Td (${pdfEscape('Finwell BAS Mobile Portal - Attendance Records')}) Tj ET\n`;
    stream += `BT /F1 7.5 Tf 0.50 0.55 0.62 rg ${PAGE_W - MARGIN_R - 58} 22 Td (${pdfEscape(`Page ${pageIdx + 1} of ${totalPages}`)}) Tj ET\n`;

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

export const exportAdminAttendancePdf = async (
  records: AttendanceRecord[],
  dateLabel: string
): Promise<void> => {
  const stamp = new Date().toISOString().split('T')[0];
  const fileName = `Attendance_Records_${stamp}.pdf`;
  const pdf = buildAdminAttendancePdf(records, dateLabel);
  await downloadOrSaveFile(fileName, pdf, 'application/pdf');
};
