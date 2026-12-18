// Breadcrumb: bas_mobile/src/components/admin/payroll/salaryStructurePdfHelper.ts
// Generates an A4 Salary Structure Annexure PDF matching bas_frontend StructureDocument.tsx
// and prompts the user where to save (StorageAccessFramework on Android, Share/Files on iOS).

import { Alert, Platform, Share } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import {
  COMPANY_ADDRESS,
  COMPANY_FULL_NAME,
} from '../../../config/api';
import { AppWorkspaceConfig } from '../../../utils/storage';
import { SalaryMaster } from './adminPayrollService';

const PAGE_W = 595.28; // A4 width in pt
const PAGE_H = 841.89; // A4 height in pt

const BASE64_CHARS =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function encodeBytesToBase64(bytes: Uint8Array): string {
  let out = '';
  const len = bytes.length;
  for (let i = 0; i < len; i += 3) {
    const b0 = bytes[i];
    const b1 = i + 1 < len ? bytes[i + 1] : 0;
    const b2 = i + 2 < len ? bytes[i + 2] : 0;
    out += BASE64_CHARS[b0 >> 2];
    out += BASE64_CHARS[((b0 & 3) << 4) | (b1 >> 4)];
    out += i + 1 < len ? BASE64_CHARS[((b1 & 15) << 2) | (b2 >> 6)] : '=';
    out += i + 2 < len ? BASE64_CHARS[b2 & 63] : '=';
  }
  return out;
}

function stringToByteArray(str: string): Uint8Array {
  const bytes = new Uint8Array(str.length);
  for (let i = 0; i < str.length; i++) {
    bytes[i] = str.charCodeAt(i) & 0xff;
  }
  return bytes;
}

function sanitizePdfText(raw: unknown): string {
  if (raw === null || raw === undefined) return '';
  let s = String(raw)
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u2022/g, '-')
    .replace(/\u20B9/g, 'Rs. ')
    .replace(/\u00A0/g, ' ');
  s = s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
  let clean = '';
  for (let i = 0; i < s.length; i++) {
    const code = s.charCodeAt(i);
    if (code === 10 || (code >= 32 && code <= 126)) {
      clean += s[i];
    } else if (code > 126) {
      clean += ' ';
    }
  }
  return clean;
}

function escapePdfLiteral(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function estimateTextWidth(text: string, fontSize: number, isBold = false): number {
  const factor = isBold ? 0.56 : 0.51;
  return text.length * fontSize * factor;
}

function truncateText(text: string, maxWidth: number, fontSize: number, isBold = false): string {
  const clean = sanitizePdfText(text).replace(/\n/g, ' ').trim();
  if (!clean) return '';
  if (estimateTextWidth(clean, fontSize, isBold) <= maxWidth) return clean;
  let cut = clean;
  while (cut.length > 3 && estimateTextWidth(`${cut}...`, fontSize, isBold) > maxWidth) {
    cut = cut.slice(0, -1);
  }
  return `${cut}...`;
}

function wrapText(text: string, maxWidth: number, fontSize: number, maxLines = 2, isBold = false): string[] {
  const clean = sanitizePdfText(text).replace(/\n/g, ' ').trim();
  if (!clean) return [];
  const words = clean.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    const cand = current ? `${current} ${w}` : w;
    if (estimateTextWidth(cand, fontSize, isBold) <= maxWidth) {
      current = cand;
    } else {
      if (current) lines.push(current);
      current = w;
      if (lines.length >= maxLines) break;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  return lines.slice(0, maxLines);
}

function formatInr(amount?: number | null): string {
  const rounded = Math.round(Number(amount || 0));
  const sign = rounded < 0 ? '-' : '';
  return `${sign}Rs. ${Math.abs(rounded).toLocaleString('en-IN')}`;
}

function formatDateDisplay(val?: string | null): string {
  if (!val) return '-';
  const d = new Date(val);
  if (isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('en-IN');
}

function toPdfY(topY: number): number {
  return PAGE_H - topY;
}

function buildStructurePdfBytes(
  structure: SalaryMaster,
  workspaceConfig?: AppWorkspaceConfig | null
): Uint8Array {
  const cmds: string[] = [];
  const marginX = 44;
  const contentW = PAGE_W - marginX * 2;

  const companyName =
    workspaceConfig?.companyFullName || COMPANY_FULL_NAME || 'Company';
  const companyAddr =
    (workspaceConfig as any)?.companyAddress || COMPANY_ADDRESS || '';

  const fillRect = (x: number, topY: number, w: number, h: number, rgb: string) => {
    cmds.push(`${rgb} rg`);
    cmds.push(`${x.toFixed(2)} ${(PAGE_H - topY - h).toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f`);
  };

  const strokeRect = (x: number, topY: number, w: number, h: number, rgb: string, lw = 0.75) => {
    cmds.push(`${lw} w ${rgb} RG`);
    cmds.push(`${x.toFixed(2)} ${(PAGE_H - topY - h).toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re S`);
  };

  const drawLine = (x1: number, topY1: number, x2: number, topY2: number, rgb: string, lw = 1) => {
    cmds.push(`${lw} w ${rgb} RG`);
    cmds.push(`${x1.toFixed(2)} ${toPdfY(topY1).toFixed(2)} m ${x2.toFixed(2)} ${toPdfY(topY2).toFixed(2)} l S`);
  };

  const drawText = (
    text: string,
    x: number,
    topY: number,
    size: number,
    rgb: string,
    bold = false,
    align: 'left' | 'right' | 'center' = 'left'
  ) => {
    const safe = sanitizePdfText(text);
    if (!safe) return;
    let drawX = x;
    const w = estimateTextWidth(safe, size, bold);
    if (align === 'right') drawX = x - w;
    else if (align === 'center') drawX = x - w / 2;

    cmds.push('BT');
    cmds.push(`/${bold ? 'F2' : 'F1'} ${size} Tf`);
    cmds.push(`${rgb} rg`);
    cmds.push(`1 0 0 1 ${drawX.toFixed(2)} ${toPdfY(topY).toFixed(2)} Tm`);
    cmds.push(`(${escapePdfLiteral(safe)}) Tj`);
    cmds.push('ET');
  };

  let curY = 48;

  // 1. Header (matches StructureDocument.tsx)
  drawText('SALARY STRUCTURE', marginX, curY + 18, 22, '0.059 0.090 0.165', true, 'left');
  drawText('Confidential Annexure', marginX, curY + 34, 10, '0.392 0.455 0.545', true, 'left');

  drawText(truncateText(companyName, 240, 12, true), marginX + contentW, curY + 14, 12, '0.118 0.161 0.231', true, 'right');
  const addrLines = wrapText(companyAddr, 240, 8.5, 2, false);
  addrLines.forEach((line, idx) => {
    drawText(line, marginX + contentW, curY + 28 + idx * 11, 8.5, '0.392 0.455 0.545', false, 'right');
  });

  curY += 56;
  drawLine(marginX, curY, marginX + contentW, curY, '0.059 0.090 0.165', 1.75);
  curY += 20;

  // 2. Employee Info Box
  const infoBoxH = 92;
  fillRect(marginX, curY, contentW, infoBoxH, '0.973 0.980 0.988');
  strokeRect(marginX, curY, contentW, infoBoxH, '0.886 0.910 0.941', 0.8);

  const empName =
    `${structure.employee?.firstName || ''} ${structure.employee?.lastName || ''}`.trim() ||
    'Employee';
  const empIdRaw = String(structure.employeeId || structure.employee?.id || 'N/A');
  const empIdShort = empIdRaw.slice(-6).toUpperCase();
  const effDate = formatDateDisplay(structure.effectiveFrom);
  const designation =
    (structure.employee as any)?.designation ||
    structure.employee?.departmentName ||
    'N/A';

  const pad = 16;
  drawText('EMPLOYEE NAME', marginX + pad, curY + 20, 7.5, '0.580 0.639 0.722', true, 'left');
  drawText(truncateText(empName, 240, 12.5, true), marginX + pad, curY + 35, 12.5, '0.059 0.090 0.165', true, 'left');

  drawText('EMPLOYEE ID', marginX + contentW - pad, curY + 20, 7.5, '0.580 0.639 0.722', true, 'right');
  drawText(empIdShort, marginX + contentW - pad, curY + 35, 10.5, '0.059 0.090 0.165', true, 'right');

  drawText('EFFECTIVE DATE', marginX + pad, curY + 62, 7.5, '0.580 0.639 0.722', true, 'left');
  drawText(effDate, marginX + pad, curY + 76, 10.5, '0.059 0.090 0.165', true, 'left');

  drawText('DESIGNATION', marginX + contentW - pad, curY + 62, 7.5, '0.580 0.639 0.722', true, 'right');
  drawText(truncateText(designation, 220, 10.5, true), marginX + contentW - pad, curY + 76, 10.5, '0.059 0.090 0.165', true, 'right');

  curY += infoBoxH + 18;

  // 3. Financial Summary (Annual CTC + Monthly Gross)
  const cardGap = 16;
  const cardW = (contentW - cardGap) / 2;
  const cardH = 56;

  fillRect(marginX, curY, cardW, cardH, '0.925 0.992 0.961');
  strokeRect(marginX, curY, cardW, cardH, '0.820 0.980 0.898', 0.8);
  drawText('ANNUAL CTC', marginX + cardW / 2, curY + 20, 8.5, '0.020 0.588 0.412', true, 'center');
  drawText(formatInr(structure.ctc), marginX + cardW / 2, curY + 42, 16, '0.024 0.373 0.275', true, 'center');

  const card2X = marginX + cardW + cardGap;
  fillRect(card2X, curY, cardW, cardH, '0.937 0.965 1.000');
  strokeRect(card2X, curY, cardW, cardH, '0.859 0.918 0.996', 0.8);
  drawText('MONTHLY GROSS', card2X + cardW / 2, curY + 20, 8.5, '0.145 0.388 0.922', true, 'center');
  drawText(formatInr(structure.monthlyGross), card2X + cardW / 2, curY + 42, 16, '0.118 0.251 0.686', true, 'center');

  curY += cardH + 24;

  // 4. Monthly Breakdown Table
  drawText('MONTHLY BREAKDOWN', marginX, curY + 10, 10.5, '0.059 0.090 0.165', true, 'left');
  curY += 16;
  drawLine(marginX, curY, marginX + contentW, curY, '0.886 0.910 0.941', 0.8);
  curY += 8;

  // Table header
  const thH = 24;
  fillRect(marginX, curY, contentW, thH, '0.945 0.961 0.976');
  drawText('COMPONENT', marginX + 12, curY + 15, 8, '0.392 0.455 0.545', true, 'left');
  drawText('AMOUNT (Rs.)', marginX + contentW - 12, curY + 15, 8, '0.392 0.455 0.545', true, 'right');
  curY += thH;

  const details = Array.isArray(structure.details) ? structure.details : [];
  const earnings = details.filter((d) => d.component?.type === 'EARNING');
  const deductions = details.filter((d) => d.component?.type === 'DEDUCTION');
  const totalEarnings = earnings.reduce((sum, item) => sum + Number(item.amount || 0), 0);

  const rowH = 24;
  earnings.forEach((item) => {
    if (curY + rowH > PAGE_H - 95) return;
    drawText(truncateText(item.component?.name || 'Earning', 330, 10, false), marginX + 12, curY + 16, 10, '0.200 0.255 0.333', false, 'left');
    drawText(formatInr(item.amount), marginX + contentW - 12, curY + 16, 10, '0.059 0.090 0.165', true, 'right');
    curY += rowH;
    drawLine(marginX, curY, marginX + contentW, curY, '0.945 0.961 0.976', 0.6);
  });

  if (deductions.length > 0) {
    curY += 8;
    deductions.forEach((item) => {
      if (curY + rowH > PAGE_H - 95) return;
      drawText(truncateText(`${item.component?.name || 'Deduction'} (Deduction)`, 330, 10, false), marginX + 12, curY + 16, 10, '0.200 0.255 0.333', false, 'left');
      drawText(`- ${formatInr(item.amount)}`, marginX + contentW - 12, curY + 16, 10, '0.863 0.149 0.149', true, 'right');
      curY += rowH;
      drawLine(marginX, curY, marginX + contentW, curY, '0.945 0.961 0.976', 0.6);
    });
  }

  // Total Monthly Gross row
  curY += 4;
  drawLine(marginX, curY, marginX + contentW, curY, '0.059 0.090 0.165', 1.5);
  drawText('Total Monthly Gross', marginX + 12, curY + 20, 10.5, '0.059 0.090 0.165', true, 'left');
  drawText(formatInr(totalEarnings || structure.monthlyGross), marginX + contentW - 12, curY + 20, 11, '0.059 0.090 0.165', true, 'right');

  // 5. Footer
  const footerY = PAGE_H - 54;
  drawLine(marginX, footerY - 12, marginX + contentW, footerY - 12, '0.886 0.910 0.941', 0.8);
  drawText(
    truncateText(
      `This document serves as an annexure to the employment contract. Generated by ${companyName}.`,
      contentW,
      8,
      false
    ),
    PAGE_W / 2,
    footerY + 4,
    8,
    '0.580 0.639 0.722',
    false,
    'center'
  );

  // Assemble PDF
  const streamContent = cmds.join('\n');
  const objects: string[] = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n`,
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n',
    `6 0 obj\n<< /Length ${streamContent.length} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }

  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return stringToByteArray(pdf);
}

export async function downloadSalaryStructurePdf(
  structure: SalaryMaster,
  options?: { workspaceConfig?: AppWorkspaceConfig | null }
): Promise<boolean> {
  try {
    const empName = `${structure.employee?.firstName || 'Employee'}`.replace(/[^a-zA-Z0-9_-]/g, '_');
    const fileName = `Salary_Structure_${empName}.pdf`;
    const pdfBytes = buildStructurePdfBytes(structure, options?.workspaceConfig);

    if (Platform.OS === 'web') {
      if (typeof document !== 'undefined' && typeof Blob !== 'undefined') {
        const blob = new Blob([pdfBytes.slice().buffer], { type: 'application/pdf' });
        const blobUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = blobUrl;
        link.download = fileName;
        link.target = '_blank';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
        Alert.alert('Download Started', `Downloading "${fileName}".`);
        return true;
      }
      return false;
    }

    const base64Pdf = encodeBytesToBase64(pdfBytes);

    if (Platform.OS === 'android') {
      const permissions =
        await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync();
      if (!permissions.granted) {
        Alert.alert(
          'Notice',
          'Download was cancelled because directory permission was not granted.'
        );
        return false;
      }

      const createdFileUri =
        await FileSystem.StorageAccessFramework.createFileAsync(
          permissions.directoryUri,
          fileName,
          'application/pdf'
        );

      await FileSystem.StorageAccessFramework.writeAsStringAsync(
        createdFileUri,
        base64Pdf,
        { encoding: FileSystem.EncodingType.Base64 }
      );

      Alert.alert(
        'Download Complete',
        `"${fileName}" has been saved successfully to your selected folder.`
      );
      return true;
    }

    const docUri = `${FileSystem.documentDirectory}${fileName}`;
    await FileSystem.writeAsStringAsync(docUri, base64Pdf, {
      encoding: FileSystem.EncodingType.Base64,
    });
    Alert.alert('Download Complete', `"${fileName}" is ready.`, [
      { text: 'OK', style: 'cancel' },
      {
        text: 'Share / Save to Files',
        onPress: () => {
          Share.share({ title: fileName, url: docUri }).catch(() => {});
        },
      },
    ]);
    return true;
  } catch (err: any) {
    Alert.alert('Download Failed', err?.message || 'Unable to generate salary structure PDF.');
    return false;
  }
}
