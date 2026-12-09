// Breadcrumb: bas_mobile/src/components/staff/payment/paymentReceiptPdfHelper.ts

import { Alert, Platform, Share } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import {
  COMPANY_ADDRESS,
  COMPANY_CONTACT_NUMBER,
  COMPANY_FULL_NAME,
} from '../../../config/api';
import { downloadFileToDevice } from '../../../utils/fileDownloadHelper';
import { AppWorkspaceConfig } from '../../../utils/storage';
import { PaymentLog } from './paymentService';

export interface PaymentPdfOptions {
  workspaceConfig?: AppWorkspaceConfig | null;
}

const BASE64_CHARS =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

const encodeBytesToBase64 = (bytes: Uint8Array): string => {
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
};

const stringToByteArray = (str: string): Uint8Array => {
  const bytes = new Uint8Array(str.length);
  for (let i = 0; i < str.length; i++) {
    bytes[i] = str.charCodeAt(i) & 0xff;
  }
  return bytes;
};

const resolveCompanyDetails = (options?: PaymentPdfOptions) => {
  const ws = options?.workspaceConfig;
  const fullName = (
    ws?.companyFullName ||
    ws?.companyName ||
    COMPANY_FULL_NAME ||
    'Finwell Growth Solutions Pvt. Ltd'
  ).trim();
  const address = (COMPANY_ADDRESS || '').trim();
  const contact = (ws?.supportPhone || COMPANY_CONTACT_NUMBER || '').trim();
  return { fullName, address, contact };
};

const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;
const MARGIN_X = 40;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN_X * 2;
const MID_Y = PAGE_HEIGHT / 2;

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const ONES = [
  '',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
  'Thirteen',
  'Fourteen',
  'Fifteen',
  'Sixteen',
  'Seventeen',
  'Eighteen',
  'Nineteen',
];

const TENS = [
  '',
  '',
  'Twenty',
  'Thirty',
  'Forty',
  'Fifty',
  'Sixty',
  'Seventy',
  'Eighty',
  'Ninety',
];

const sanitizePdfRaw = (txt?: any): string => {
  return String(txt ?? '')
    .replace(/₹/g, 'INR ')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
};

const escapePdfLiteral = (txt: string): string => {
  return txt
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
};

const cleanAndEscape = (txt?: any): string => {
  return escapePdfLiteral(sanitizePdfRaw(txt));
};

const convertLessThanThousand = (n: number): string => {
  if (n === 0) return '';
  if (n < 20) return ONES[n];
  if (n < 100) {
    const t = TENS[Math.floor(n / 10)];
    const o = ONES[n % 10];
    return o ? `${t} ${o}` : t;
  }
  const h = `${ONES[Math.floor(n / 100)]} Hundred`;
  const rem = n % 100;
  return rem ? `${h} ${convertLessThanThousand(rem)}` : h;
};

const convertIndianInteger = (num: number): string => {
  if (num === 0) return 'Zero';

  const parts: string[] = [];
  const crores = Math.floor(num / 10000000);
  const lakhs = Math.floor((num % 10000000) / 100000);
  const thousands = Math.floor((num % 100000) / 1000);
  const rest = num % 1000;

  if (crores > 0) parts.push(`${convertIndianInteger(crores)} Crore`);
  if (lakhs > 0) parts.push(`${convertLessThanThousand(lakhs)} Lakh`);
  if (thousands > 0) parts.push(`${convertLessThanThousand(thousands)} Thousand`);
  if (rest > 0) parts.push(convertLessThanThousand(rest));

  return parts.join(' ');
};

/**
 * Matches `to-words` en-IN currency output used in `bas_frontend` `PaymentPrintTemplate.tsx`.
 */
const numberToWordsInr = (amount: number): string => {
  if (isNaN(amount)) return '';
  const isNeg = amount < 0;
  const totalPaise = Math.round(Math.abs(amount) * 100);
  const rupees = Math.floor(totalPaise / 100);
  const paise = totalPaise % 100;

  const rupeeWord = rupees === 1 ? 'Rupee' : 'Rupees';
  let result = `${convertIndianInteger(rupees)} ${rupeeWord}`;

  if (paise > 0) {
    const paiseWord = paise === 1 ? 'Paisa' : 'Paise';
    result += ` And ${convertLessThanThousand(paise)} ${paiseWord}`;
  }

  result += ' Only';
  return isNeg ? `Minus ${result}` : result;
};

const formatTemplateDate = (dateString?: string): string => {
  if (!dateString) return '-';
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return String(dateString);
  const day = String(d.getDate()).padStart(2, '0');
  const month = SHORT_MONTHS[d.getMonth()] || 'Jan';
  return `${day} - ${month} - ${d.getFullYear()}`;
};

const formatTemplateAmount = (amount?: number | null): string => {
  const num = Number(amount || 0);
  const safeNum = isNaN(num) ? 0 : num;
  return `INR ${safeNum.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

const getReceivedByName = (payment: PaymentLog): string => {
  const user = payment.receivedBy;
  if (!user) return 'System';
  const empName = `${user.employee?.firstName || ''} ${user.employee?.lastName || ''}`.trim();
  return empName || user.username || 'System';
};

const approxCharWidth = (ch: string, fontSize: number, bold: boolean): number => {
  const factor = bold ? 1.06 : 1.0;
  if (ch === 'i' || ch === 'l' || ch === 'I' || ch === '.' || ch === ',' || ch === ':' || ch === ' ') {
    return fontSize * 0.28 * factor;
  }
  if (ch === 'm' || ch === 'w' || ch === 'M' || ch === 'W' || ch === '@' || ch === '%') {
    return fontSize * 0.78 * factor;
  }
  if (ch >= 'A' && ch <= 'Z') {
    return fontSize * 0.64 * factor;
  }
  if (ch >= '0' && ch <= '9') {
    return fontSize * 0.55 * factor;
  }
  return fontSize * 0.5 * factor;
};

const approxTextWidth = (text: string, fontSize: number, bold = false): number => {
  let w = 0;
  for (let i = 0; i < text.length; i++) {
    w += approxCharWidth(text[i], fontSize, bold);
  }
  return w;
};

const truncateToWidth = (
  text: string,
  maxWidth: number,
  fontSize: number,
  bold = false
): string => {
  const clean = sanitizePdfRaw(text);
  if (approxTextWidth(clean, fontSize, bold) <= maxWidth) return clean;
  let out = clean;
  while (out.length > 1 && approxTextWidth(`${out}...`, fontSize, bold) > maxWidth) {
    out = out.slice(0, -1);
  }
  return `${out.trimEnd()}...`;
};

const wrapLines = (
  text: string,
  maxWidth: number,
  fontSize: number,
  bold = false,
  maxLines = 2
): string[] => {
  const clean = sanitizePdfRaw(text);
  if (!clean) return [];

  const words = clean.split(' ');
  const lines: string[] = [];
  let current = '';

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const candidate = current ? `${current} ${word}` : word;
    if (approxTextWidth(candidate, fontSize, bold) <= maxWidth) {
      current = candidate;
    } else {
      if (current) {
        lines.push(current);
        current = word;
      } else {
        lines.push(truncateToWidth(word, maxWidth, fontSize, bold));
        current = '';
      }
      if (lines.length === maxLines) {
        // Append remaining text truncated into last line
        const remaining = [current, ...words.slice(i + 1)].filter(Boolean).join(' ');
        if (remaining) {
          lines[maxLines - 1] = truncateToWidth(
            `${lines[maxLines - 1]} ${remaining}`,
            maxWidth,
            fontSize,
            bold
          );
        }
        return lines;
      }
    }
  }

  if (current) {
    lines.push(truncateToWidth(current, maxWidth, fontSize, bold));
  }

  return lines.slice(0, maxLines);
};

const drawText = (
  font: 'F1' | 'F2' | 'F3',
  size: number,
  rgb: string,
  x: number,
  y: number,
  text: string
): string => {
  return `BT /${font} ${size} Tf ${rgb} rg ${x.toFixed(2)} ${y.toFixed(2)} Td (${cleanAndEscape(text)}) Tj ET\n`;
};

const drawRightAlignedText = (
  font: 'F1' | 'F2' | 'F3',
  size: number,
  rgb: string,
  rightX: number,
  y: number,
  text: string
): string => {
  const clean = sanitizePdfRaw(text);
  const w = approxTextWidth(clean, size, font === 'F2');
  return drawText(font, size, rgb, Math.max(MARGIN_X, rightX - w), y, clean);
};

const drawCenteredText = (
  font: 'F1' | 'F2' | 'F3',
  size: number,
  rgb: string,
  centerX: number,
  y: number,
  text: string
): string => {
  const clean = sanitizePdfRaw(text);
  const w = approxTextWidth(clean, size, font === 'F2');
  return drawText(font, size, rgb, centerX - w / 2, y, clean);
};

const roundedRectPath = (
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): string => {
  const rad = Math.min(r, w / 2, h / 2);
  const k = 0.55228475 * rad;
  const x0 = x;
  const x1 = x + w;
  const y0 = y;
  const y1 = y + h;

  return [
    `${(x0 + rad).toFixed(2)} ${y0.toFixed(2)} m`,
    `${(x1 - rad).toFixed(2)} ${y0.toFixed(2)} l`,
    `${(x1 - rad + k).toFixed(2)} ${y0.toFixed(2)} ${x1.toFixed(2)} ${(y0 + rad - k).toFixed(2)} ${x1.toFixed(2)} ${(y0 + rad).toFixed(2)} c`,
    `${x1.toFixed(2)} ${(y1 - rad).toFixed(2)} l`,
    `${x1.toFixed(2)} ${(y1 - rad + k).toFixed(2)} ${(x1 - rad + k).toFixed(2)} ${y1.toFixed(2)} ${(x1 - rad).toFixed(2)} ${y1.toFixed(2)} c`,
    `${(x0 + rad).toFixed(2)} ${y1.toFixed(2)} l`,
    `${(x0 + rad - k).toFixed(2)} ${y1.toFixed(2)} ${x0.toFixed(2)} ${(y1 - rad + k).toFixed(2)} ${x0.toFixed(2)} ${(y1 - rad).toFixed(2)} c`,
    `${x0.toFixed(2)} ${(y0 + rad).toFixed(2)} l`,
    `${x0.toFixed(2)} ${(y0 + rad - k).toFixed(2)} ${(x0 + rad - k).toFixed(2)} ${y0.toFixed(2)} ${(x0 + rad).toFixed(2)} ${y0.toFixed(2)} c`,
    'h',
  ].join(' ');
};

const drawHorizontalLine = (
  x1: number,
  x2: number,
  y: number,
  rgb: string,
  width: number
): string => {
  return `q ${rgb} RG ${width.toFixed(2)} w ${x1.toFixed(2)} ${y.toFixed(2)} m ${x2.toFixed(2)} ${y.toFixed(2)} l S Q\n`;
};

const drawMiniScissors = (cx: number, cy: number, flip = false): string => {
  const dir = flip ? -1 : 1;
  return (
    `q 0.58 0.64 0.72 RG 0.7 w\n` +
    // Top finger ring
    `${(cx - 2.6 * dir).toFixed(2)} ${(cy + 1.8).toFixed(2)} 1.5 1.5 re S\n` +
    // Bottom finger ring
    `${(cx - 2.6 * dir).toFixed(2)} ${(cy - 2.8).toFixed(2)} 1.5 1.5 re S\n` +
    // Scissor blades crossing at center
    `${(cx - 1.1 * dir).toFixed(2)} ${(cy + 2.1).toFixed(2)} m ${(cx + 3.2 * dir).toFixed(2)} ${(cy - 1.8).toFixed(2)} l S\n` +
    `${(cx - 1.1 * dir).toFixed(2)} ${(cy - 1.8).toFixed(2)} m ${(cx + 3.2 * dir).toFixed(2)} ${(cy + 2.1).toFixed(2)} l S\n` +
    `Q\n`
  );
};

const renderReceiptSection = (
  sectionTopY: number,
  sectionBottomY: number,
  copyTitle: 'Customer Copy' | 'Office Copy',
  payment: PaymentLog,
  companyDetails: { fullName: string; address: string; contact: string }
): string => {
  const isCancelled = (payment.status || '').toUpperCase() === 'CANCELLED';
  const clientData = payment.client;
  const clientName = [clientData?.firstName, clientData?.lastName]
    .filter(Boolean)
    .join(' ')
    .trim();
  const firmName = (clientData?.companyName || '').trim();
  const displayClient =
    clientName && firmName
      ? `${clientName} (${firmName})`
      : clientName || firmName || 'N/A';

  const rawPhone = sanitizePdfRaw(
    clientData?.contactNumber || clientData?.phoneNumber || ''
  );
  const formattedPhone = rawPhone
    ? rawPhone.startsWith('+')
      ? rawPhone
      : `+91 ${rawPhone}`
    : '';

  const amountValue = Number(payment.amount || 0);
  const amountText = formatTemplateAmount(amountValue);
  const amountWords = numberToWordsInr(amountValue);

  let s = '';

  // 0. Diagonal "CANCELLED" Watermark behind content when cancelled
  if (isCancelled) {
    const wmCx = PAGE_WIDTH / 2;
    const wmCy = (sectionTopY + sectionBottomY) / 2;
    s += `q 0.7071 0.7071 -0.7071 0.7071 ${wmCx.toFixed(2)} ${wmCy.toFixed(2)} cm\n`;
    s += `0.85 0.88 0.92 RG 1 w -112 -22 224 44 re S\n`;
    s += `BT /F2 30 Tf 0.88 0.90 0.94 rg -92 -10 Td (CANCELLED) Tj ET\n`;
    s += `Q\n`;
  }

  // 1. Header Section (Company Details Left | Payment Receipt & Copy Right)
  const rightEdge = MARGIN_X + CONTENT_WIDTH;
  const headerTopY = sectionTopY - 14;
  const leftMaxW = 305;

  const companyNameLines = wrapLines(
    companyDetails.fullName.toUpperCase(),
    leftMaxW,
    12.5,
    true,
    2
  );
  let leftY = headerTopY;
  for (const line of companyNameLines) {
    s += drawText('F2', 12.5, '0 0 0', MARGIN_X, leftY, line);
    leftY -= 14;
  }

  const addressLines = wrapLines(companyDetails.address, leftMaxW, 7.8, false, 2);
  for (const line of addressLines) {
    s += drawText('F1', 7.8, '0.20 0.25 0.33', MARGIN_X, leftY, line);
    leftY -= 10;
  }

  s += drawText(
    'F1',
    7.8,
    '0.20 0.25 0.33',
    MARGIN_X,
    leftY,
    `Mob: ${companyDetails.contact}`
  );
  const leftEndY = leftY;

  // Header Right Column
  let rightY = headerTopY;
  s += drawRightAlignedText('F2', 13.5, '0 0 0', rightEdge, rightY, 'PAYMENT RECEIPT');
  rightY -= 14;
  s += drawRightAlignedText(
    'F2',
    8.2,
    '0.28 0.33 0.41',
    rightEdge,
    rightY,
    copyTitle.toUpperCase()
  );
  rightY -= 13;

  const statusValue = isCancelled ? 'Cancelled' : 'Paid';
  const statusPrefix = 'Status: ';
  const statusValW = approxTextWidth(statusValue, 8.2, true);
  const statusPrefixW = approxTextWidth(statusPrefix, 8.2, true);
  const statusValX = rightEdge - statusValW;
  const statusPrefixX = statusValX - statusPrefixW;
  s += drawText('F2', 8.2, '0.12 0.16 0.23', statusPrefixX, rightY, statusPrefix);
  s += drawText(
    'F2',
    8.2,
    isCancelled ? '0.86 0.15 0.15' : '0.02 0.47 0.34',
    statusValX,
    rightY,
    statusValue
  );

  const headerBottomY = Math.min(leftEndY, rightY) - 10;
  s += drawHorizontalLine(MARGIN_X, rightEdge, headerBottomY, '0 0 0', 1.0);

  // 2. Receipt Info 2-Column Row (Received From | Receipt Metadata Table)
  const infoStartY = headerBottomY - 14;
  const leftColW = 242;
  const rightColX = MARGIN_X + 266;
  const rightColW = rightEdge - rightColX;

  let curLeftY = infoStartY;
  s += drawText('F2', 7.2, '0.39 0.45 0.55', MARGIN_X, curLeftY, 'RECEIVED FROM');
  curLeftY -= 13;

  const clientLines = wrapLines(displayClient, leftColW, 10.5, true, 2);
  for (const line of clientLines) {
    s += drawText('F2', 10.5, '0 0 0', MARGIN_X, curLeftY, line);
    curLeftY -= 13;
  }

  if (formattedPhone) {
    s += drawText('F1', 8.2, '0.20 0.25 0.33', MARGIN_X, curLeftY, formattedPhone);
    curLeftY -= 11;
  }

  // Metadata 4-Row Table
  const tableRows: { label: string; value: string }[] = [
    { label: 'Receipt No', value: payment.receiptNo || '-' },
    { label: 'Date', value: formatTemplateDate(payment.createdAt) },
    {
      label: 'Payment Mode',
      value: (payment.modeOfPayment || 'N/A').toUpperCase(),
    },
    { label: 'Received To', value: payment.receivingAccount || 'N/A' },
  ];

  let curTableY = infoStartY;
  const rowStep = 14.5;
  tableRows.forEach((row, idx) => {
    if (idx > 0) {
      s += drawHorizontalLine(
        rightColX,
        rightEdge,
        curTableY + 9.5,
        '0.92 0.94 0.96',
        0.5
      );
    }
    s += drawText('F2', 8.2, '0.28 0.33 0.41', rightColX, curTableY, row.label);
    const valStr = truncateToWidth(row.value, rightColW * 0.62, 8.2, true);
    s += drawRightAlignedText('F2', 8.2, '0 0 0', rightEdge, curTableY, valStr);
    curTableY -= rowStep;
  });

  const infoBottomY = Math.min(curLeftY, curTableY + 6) - 10;
  s += drawHorizontalLine(
    MARGIN_X,
    rightEdge,
    infoBottomY,
    '0.80 0.84 0.88',
    0.75
  );

  // 3. Amount Received, In Words, Purpose & Remarks
  let bodyY = infoBottomY - 14;
  const sigTopLimitY = sectionBottomY + 46;

  s += drawText('F2', 7.2, '0.39 0.45 0.55', MARGIN_X, bodyY, 'AMOUNT RECEIVED');
  bodyY -= 20;
  s += drawText('F2', 18.5, '0 0 0', MARGIN_X, bodyY, amountText);
  bodyY -= 12;

  // "In Words:" rounded slate box
  const wordsPrefix = 'In Words: ';
  const wordsPrefixW = approxTextWidth(wordsPrefix, 8.2, false);
  const wordsLines = wrapLines(
    amountWords,
    CONTENT_WIDTH - 20 - wordsPrefixW,
    8.2,
    true,
    2
  );
  const inWordsLineCount = Math.max(1, wordsLines.length);
  const inWordsBoxH = inWordsLineCount === 1 ? 21 : 32;
  const inWordsBoxY = bodyY - inWordsBoxH;

  s += `q 0.97 0.98 0.99 rg 0.88 0.91 0.94 RG 0.7 w ${roundedRectPath(
    MARGIN_X,
    inWordsBoxY,
    CONTENT_WIDTH,
    inWordsBoxH,
    5
  )} B Q\n`;

  const firstWordBaselineY = inWordsBoxY + inWordsBoxH - 13.5;
  s += drawText('F1', 8.2, '0.39 0.45 0.55', MARGIN_X + 10, firstWordBaselineY, wordsPrefix);
  if (wordsLines[0]) {
    s += drawText(
      'F2',
      8.2,
      '0.12 0.16 0.23',
      MARGIN_X + 10 + wordsPrefixW + 2,
      firstWordBaselineY,
      wordsLines[0]
    );
  }
  if (wordsLines[1]) {
    s += drawText(
      'F2',
      8.2,
      '0.12 0.16 0.23',
      MARGIN_X + 10 + wordsPrefixW + 2,
      firstWordBaselineY - 11,
      wordsLines[1]
    );
  }

  bodyY = inWordsBoxY - 12;

  // Payment Purpose
  if (payment.purpose && bodyY > sigTopLimitY + 12) {
    s += drawText('F2', 6.8, '0.39 0.45 0.55', MARGIN_X, bodyY, 'PAYMENT PURPOSE');
    bodyY -= 11;
    const purposeLines = wrapLines(payment.purpose, CONTENT_WIDTH, 8.2, true, 2);
    for (const line of purposeLines) {
      if (bodyY < sigTopLimitY) break;
      s += drawText('F2', 8.2, '0 0 0', MARGIN_X, bodyY, line);
      bodyY -= 10.5;
    }
    bodyY -= 4;
  }

  // Remarks
  if (payment.remark && bodyY > sigTopLimitY + 12) {
    s += drawText('F2', 6.8, '0.39 0.45 0.55', MARGIN_X, bodyY, 'REMARKS');
    bodyY -= 10.5;
    const remarkLines = wrapLines(payment.remark, CONTENT_WIDTH, 7.8, false, 2);
    for (const line of remarkLines) {
      if (bodyY < sigTopLimitY) break;
      s += drawText('F3', 7.8, '0.28 0.33 0.41', MARGIN_X, bodyY, line);
      bodyY -= 10;
    }
  }

  // 4. Signatures Footer (Client Signature | Authorized Signatory)
  const sigLabelY = sectionBottomY + 10;
  const sigLineY = sigLabelY + 11;
  const sigWidth = 115;

  const leftSigStart = MARGIN_X;
  const leftSigCenter = leftSigStart + sigWidth / 2;
  s += drawHorizontalLine(leftSigStart, leftSigStart + sigWidth, sigLineY, '0 0 0', 0.8);
  s += drawCenteredText(
    'F2',
    7.2,
    '0.28 0.33 0.41',
    leftSigCenter,
    sigLabelY,
    'CLIENT SIGNATURE'
  );

  const rightSigStart = rightEdge - sigWidth;
  const rightSigCenter = rightSigStart + sigWidth / 2;
  const receiverDisplay = truncateToWidth(getReceivedByName(payment), sigWidth + 10, 8.2, true);
  s += drawCenteredText(
    'F2',
    8.2,
    '0.06 0.09 0.16',
    rightSigCenter,
    sigLineY + 6,
    receiverDisplay
  );
  s += drawHorizontalLine(rightSigStart, rightEdge, sigLineY, '0 0 0', 0.8);
  s += drawCenteredText(
    'F2',
    7.2,
    '0.28 0.33 0.41',
    rightSigCenter,
    sigLabelY,
    'AUTHORIZED SIGNATORY'
  );

  return s;
};

/**
 * Generates an A4 Portrait `%PDF-1.4` receipt matching `bas_frontend` `PaymentPrintTemplate.tsx`:
 * Top half = Customer Copy, dashed Fold/Cut Here divider, Bottom half = Office Copy.
 */
export const generatePaymentReceiptPdf = (
  payment: PaymentLog,
  options?: PaymentPdfOptions
): string => {
  const companyDetails = resolveCompanyDetails(options);
  let stream = '';

  // Top Copy: Customer Copy
  stream += renderReceiptSection(
    PAGE_HEIGHT - 12,
    MID_Y + 14,
    'Customer Copy',
    payment,
    companyDetails
  );

  // Center Dashed Fold / Cut Divider & Pill Badge
  stream += `q 0.80 0.84 0.88 RG 1.2 w [4 3] 0 d 0 ${MID_Y.toFixed(2)} m ${PAGE_WIDTH.toFixed(2)} ${MID_Y.toFixed(2)} l S Q\n`;

  const pillW = 116;
  const pillH = 15;
  const pillX = (PAGE_WIDTH - pillW) / 2;
  const pillY = MID_Y - pillH / 2;
  stream += `q 1 1 1 rg 0.88 0.91 0.94 RG 0.7 w ${roundedRectPath(
    pillX,
    pillY,
    pillW,
    pillH,
    7.5
  )} B Q\n`;

  stream += drawMiniScissors(pillX + 13, MID_Y, false);
  stream += drawCenteredText(
    'F2',
    6.5,
    '0.39 0.45 0.55',
    PAGE_WIDTH / 2,
    MID_Y - 2.3,
    'FOLD / CUT HERE'
  );
  stream += drawMiniScissors(pillX + pillW - 13, MID_Y, true);

  // Bottom Copy: Office Copy
  stream += renderReceiptSection(
    MID_Y - 14,
    12,
    'Office Copy',
    payment,
    companyDetails
  );

  // Assemble PDF 1.4 objects (F1 Regular, F2 Bold, F3 Oblique)
  const FONT_F1_ID = 3;
  const FONT_F2_ID = 4;
  const FONT_F3_ID = 5;
  const PAGE_OBJ_ID = 6;
  const CONTENT_OBJ_ID = 7;

  const catalogObj = `<< /Type /Catalog /Pages 2 0 R >>`;
  const pagesParentObj = `<< /Type /Pages /Kids [${PAGE_OBJ_ID} 0 R] /Count 1 >>`;
  const fontF1Obj = `<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>`;
  const fontF2Obj = `<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>`;
  const fontF3Obj = `<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Oblique /Encoding /WinAnsiEncoding >>`;
  const pageObj = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}] /Resources << /Font << /F1 ${FONT_F1_ID} 0 R /F2 ${FONT_F2_ID} 0 R /F3 ${FONT_F3_ID} 0 R >> >> /Contents ${CONTENT_OBJ_ID} 0 R >>`;

  const streamStr = stream.trim();
  const contentObj = `<< /Length ${streamStr.length} >>\nstream\n${streamStr}\nendstream`;

  const allObjs = [
    catalogObj,
    pagesParentObj,
    fontF1Obj,
    fontF2Obj,
    fontF3Obj,
    pageObj,
    contentObj,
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

export const generatePaymentReceiptPdfBytes = (
  payment: PaymentLog,
  options?: PaymentPdfOptions
): Uint8Array => {
  return stringToByteArray(generatePaymentReceiptPdf(payment, options));
};

export const formatPaymentPrintShareText = (
  payment: PaymentLog,
  options?: PaymentPdfOptions
): string => {
  const companyDetails = resolveCompanyDetails(options);
  const isCancelled = (payment.status || '').toUpperCase() === 'CANCELLED';
  const clientData = payment.client;
  const clientName = [clientData?.firstName, clientData?.lastName]
    .filter(Boolean)
    .join(' ')
    .trim();
  const firmName = (clientData?.companyName || '').trim();
  const displayClient =
    clientName && firmName
      ? `${clientName} (${firmName})`
      : clientName || firmName || 'N/A';

  const rawPhone = sanitizePdfRaw(
    clientData?.contactNumber || clientData?.phoneNumber || ''
  );
  const formattedPhone = rawPhone
    ? rawPhone.startsWith('+')
      ? rawPhone
      : `+91 ${rawPhone}`
    : '';

  const amountValue = Number(payment.amount || 0);
  const formattedAmt = `₹${(isNaN(amountValue) ? 0 : amountValue).toLocaleString(
    'en-IN',
    {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }
  )}`;
  const amountWords = numberToWordsInr(amountValue);

  const lines: string[] = [
    companyDetails.fullName.toUpperCase(),
    companyDetails.address,
    companyDetails.contact ? `Mob: ${companyDetails.contact}` : '',
    '================================',
    'PAYMENT RECEIPT • CUSTOMER COPY',
    `Status: ${isCancelled ? 'Cancelled' : 'Paid'}`,
    '--------------------------------',
    'RECEIVED FROM',
    displayClient,
    formattedPhone,
    '--------------------------------',
    `Receipt No: ${payment.receiptNo || '-'}`,
    `Date: ${formatTemplateDate(payment.createdAt)}`,
    `Payment Mode: ${(payment.modeOfPayment || 'N/A').toUpperCase()}`,
    `Received To: ${payment.receivingAccount || 'N/A'}`,
    '--------------------------------',
    `AMOUNT RECEIVED: ${formattedAmt}`,
    amountWords ? `In Words: ${amountWords}` : '',
    payment.purpose ? `Payment Purpose: ${payment.purpose}` : '',
    payment.remark ? `Remarks: ${payment.remark}` : '',
    '--------------------------------',
    `Authorized Signatory: ${getReceivedByName(payment)}`,
  ];

  return lines.filter(Boolean).join('\n');
};

export const downloadPaymentReceipt = async (
  payment: PaymentLog,
  options?: PaymentPdfOptions
): Promise<boolean> => {
  const cleanReceiptNo = (payment.receiptNo || 'Receipt').replace(/[^a-zA-Z0-9_-]/g, '_');
  const fileName = `Receipt-${cleanReceiptNo}.pdf`;
  const pdfBytes = generatePaymentReceiptPdfBytes(payment, options);

  if (Platform.OS === 'web') {
    if (typeof document !== 'undefined' && typeof Blob !== 'undefined') {
      const blob = new Blob([pdfBytes.slice().buffer], {
        type: 'application/pdf',
      });
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = fileName;
      link.target = '_blank';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      if (typeof window !== 'undefined') {
        window.open(blobUrl, '_blank');
      }
      setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);
      Alert.alert('Download Started', `Downloading "${fileName}".`);
      return true;
    }
    return false;
  }

  const tempUri = `${FileSystem.cacheDirectory}${fileName}`;
  const base64Pdf = encodeBytesToBase64(pdfBytes);
  await FileSystem.writeAsStringAsync(tempUri, base64Pdf, {
    encoding: FileSystem.EncodingType.Base64,
  });

  return await downloadFileToDevice({
    urlOrPath: tempUri,
    fileName,
    mimeType: 'application/pdf',
    showSuccessAlert: true,
    openAfterDownload: true,
  });
};

export const sharePaymentReceipt = async (
  payment: PaymentLog,
  options?: PaymentPdfOptions
): Promise<void> => {
  const cleanReceiptNo = (payment.receiptNo || 'Receipt').replace(/[^a-zA-Z0-9_-]/g, '_');
  const fileName = `Receipt-${cleanReceiptNo}.pdf`;
  const title = `Payment Receipt ${payment.receiptNo || ''}`.trim();
  const printFormattedText = formatPaymentPrintShareText(payment, options);
  const pdfBytes = generatePaymentReceiptPdfBytes(payment, options);

  if (Platform.OS === 'web') {
    if (
      typeof navigator !== 'undefined' &&
      typeof navigator.share === 'function' &&
      typeof File !== 'undefined'
    ) {
      const pdfFile = new File([pdfBytes.slice().buffer], fileName, {
        type: 'application/pdf',
      });
      if (
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [pdfFile] })
      ) {
        await navigator.share({
          title,
          files: [pdfFile],
        });
        return;
      }
    }
    await Share.share({
      title,
      message: printFormattedText,
    });
    return;
  }

  const tempUri = `${FileSystem.cacheDirectory}${fileName}`;
  const base64Pdf = encodeBytesToBase64(pdfBytes);
  await FileSystem.writeAsStringAsync(tempUri, base64Pdf, {
    encoding: FileSystem.EncodingType.Base64,
  });

  if (Platform.OS === 'ios') {
    await Share.share({
      title,
      url: tempUri,
    });
    return;
  }

  await Share.share(
    {
      title,
      message: printFormattedText,
    },
    { dialogTitle: title }
  );
};
