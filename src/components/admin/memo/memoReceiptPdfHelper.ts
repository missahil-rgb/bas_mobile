// Breadcrumb: bas_mobile/src/components/admin/memo/memoReceiptPdfHelper.ts
// Generates a single-page A4 Work Memo PDF matching the Portal View & Print format
// (ORIGINAL COPY top half + dashed scissor cut line + OFFICE COPY bottom half).

import { Alert, Platform, Share } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import {
  COMPANY_ADDRESS,
  COMPANY_CONTACT_NUMBER,
  COMPANY_FULL_NAME,
} from '../../../config/api';
import { AppWorkspaceConfig } from '../../../utils/storage';
import { AdminMemoRecord } from './adminMemoService';

const PAGE_W = 595.28; // A4 width in pt (210mm)
const PAGE_H = 841.89; // A4 height in pt (297mm)
const HALF_H = PAGE_H / 2;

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
    .replace(/\u20B9/g, 'Rs.')
    .replace(/\u00A0/g, ' ');

  // Normalize accents and strip anything outside printable ASCII (keep \n)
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

/**
 * Estimates Helvetica glyph width in pt so wrapping and right/center alignment
 * stay clean without overflowing PDF layout boxes.
 */
function estimateCharWidth(ch: string, isBold: boolean): number {
  const scale = isBold ? 1.06 : 1.0;
  if ('ijlI.,:;\'!| '.includes(ch)) return 0.28 * scale;
  if ('ftr-()[]{}/\\"`'.includes(ch)) return 0.34 * scale;
  if ('mwMW@#%&QGO'.includes(ch)) return 0.78 * scale;
  if (ch >= 'A' && ch <= 'Z') return 0.68 * scale;
  if (ch >= '0' && ch <= '9') return 0.56 * scale;
  return 0.53 * scale;
}

function estimateTextWidth(
  text: string,
  fontSize: number,
  isBold = false
): number {
  let sum = 0;
  for (let i = 0; i < text.length; i++) {
    sum += estimateCharWidth(text[i], isBold);
  }
  return sum * fontSize;
}

function truncateTextToWidth(
  text: string,
  maxWidth: number,
  fontSize: number,
  isBold = false
): string {
  const clean = sanitizePdfText(text).replace(/\n+/g, ' ').trim();
  if (!clean) return '';
  if (estimateTextWidth(clean, fontSize, isBold) <= maxWidth) return clean;
  const ellipsisW = estimateTextWidth('...', fontSize, isBold);
  let out = '';
  let accW = 0;
  for (let i = 0; i < clean.length; i++) {
    const cw = estimateCharWidth(clean[i], isBold) * fontSize;
    if (accW + cw + ellipsisW > maxWidth) {
      return `${out.trimEnd()}...`;
    }
    out += clean[i];
    accW += cw;
  }
  return out;
}

function wrapTextToLines(
  text: string,
  maxWidth: number,
  fontSize: number,
  maxLines: number,
  isBold = false
): string[] {
  const clean = sanitizePdfText(text).trim();
  if (!clean) return [''];

  const paragraphs = clean.split('\n');
  const lines: string[] = [];

  for (let pIdx = 0; pIdx < paragraphs.length; pIdx++) {
    const para = paragraphs[pIdx].trim();
    if (!para) {
      if (lines.length < maxLines) lines.push('');
      continue;
    }

    const words = para.split(/\s+/);
    let currentLine = '';

    for (let wIdx = 0; wIdx < words.length; wIdx++) {
      let word = words[wIdx];
      // Hard-split single huge tokens if wider than maxWidth
      while (estimateTextWidth(word, fontSize, isBold) > maxWidth && word.length > 3) {
        let cut = 1;
        while (
          cut < word.length &&
          estimateTextWidth(word.slice(0, cut + 1), fontSize, isBold) <= maxWidth
        ) {
          cut++;
        }
        const chunk = word.slice(0, cut);
        if (currentLine) {
          lines.push(currentLine);
          currentLine = '';
          if (lines.length >= maxLines) break;
        }
        lines.push(chunk);
        word = word.slice(cut);
        if (lines.length >= maxLines) break;
      }
      if (lines.length >= maxLines) break;

      const candidate = currentLine ? `${currentLine} ${word}` : word;
      if (estimateTextWidth(candidate, fontSize, isBold) <= maxWidth) {
        currentLine = candidate;
      } else {
        if (currentLine) {
          lines.push(currentLine);
          if (lines.length >= maxLines) break;
        }
        currentLine = word;
      }
    }

    if (lines.length >= maxLines) {
      lines[maxLines - 1] = truncateTextToWidth(
        `${lines[maxLines - 1]} ...`,
        maxWidth,
        fontSize,
        isBold
      );
      return lines.slice(0, maxLines);
    }

    if (currentLine) {
      lines.push(currentLine);
    }

    if (lines.length >= maxLines && pIdx < paragraphs.length - 1) {
      lines[maxLines - 1] = truncateTextToWidth(
        `${lines[maxLines - 1]} ...`,
        maxWidth,
        fontSize,
        isBold
      );
      return lines.slice(0, maxLines);
    }
  }

  return lines.slice(0, maxLines);
}

const getStaffName = (staffObj: any): string => {
  if (!staffObj) return '-';
  const fullName = `${staffObj.firstName || ''} ${staffObj.lastName || ''}`.trim();
  return fullName || staffObj.firstName || staffObj.name || '-';
};

const getClientName = (client: any, memo: AdminMemoRecord): string => {
  if (!client) return memo.clientName || memo.firmName || 'N/A';
  const fullName = `${client.firstName || ''} ${client.lastName || ''}`.trim();
  return (
    fullName ||
    client.companyName ||
    client.name ||
    client.displayId ||
    memo.clientName ||
    'N/A'
  );
};

const getClientContactLine = (client: any, memo: AdminMemoRecord): string => {
  const phone =
    client?.phoneNumber ||
    client?.alternatePhoneNumber ||
    client?.phone ||
    client?.contactNumber ||
    memo.clientContact ||
    '-';
  const email =
    client?.emailId || client?.alternateEmailId || client?.email || '-';
  return `${phone} | ${email}`;
};

const formatDateGB = (dateString?: string | null): string => {
  if (!dateString) return '-';
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const formatInrDigits = (amount?: number | null): string => {
  const rounded = Math.round(Number(amount || 0));
  return rounded.toLocaleString('en-IN');
};

type Rgb = [number, number, number];

const SLATE_900: Rgb = [0.059, 0.09, 0.165]; // #0f172a
const SLATE_800: Rgb = [0.118, 0.161, 0.231]; // #1e293b
const SLATE_700: Rgb = [0.2, 0.255, 0.333]; // #334155
const SLATE_600: Rgb = [0.278, 0.333, 0.412]; // #475569
const SLATE_500: Rgb = [0.392, 0.455, 0.545]; // #64748b
const SLATE_400: Rgb = [0.58, 0.639, 0.722]; // #94a3b8
const SLATE_300: Rgb = [0.796, 0.835, 0.882]; // #cbd5e1
const SLATE_200: Rgb = [0.886, 0.91, 0.941]; // #e2e8f0
const SLATE_100: Rgb = [0.945, 0.961, 0.976]; // #f1f5f9
const SLATE_50: Rgb = [0.973, 0.98, 0.988]; // #f8fafc
const WHITE: Rgb = [1, 1, 1];
const YELLOW_50: Rgb = [0.996, 0.988, 0.91]; // #fefce8
const YELLOW_100: Rgb = [0.996, 0.976, 0.765]; // #fef9c3
const EMERALD_600: Rgb = [0.02, 0.588, 0.412]; // #059669

class PdfStreamBuilder {
  private ops: string[] = [];

  private fmt(n: number): string {
    return n.toFixed(2);
  }

  private rgbFill(c: Rgb): string {
    return `${c[0].toFixed(3)} ${c[1].toFixed(3)} ${c[2].toFixed(3)} rg`;
  }

  private rgbStroke(c: Rgb): string {
    return `${c[0].toFixed(3)} ${c[1].toFixed(3)} ${c[2].toFixed(3)} RG`;
  }

  roundedRect(
    x: number,
    yBottom: number,
    w: number,
    h: number,
    r: number,
    opts: { fill?: Rgb; stroke?: Rgb; lineWidth?: number }
  ) {
    const k = 0.5522847498;
    const kr = r * k;
    const x0 = x;
    const y0 = yBottom;
    const x1 = x + w;
    const y1 = yBottom + h;

    const path = [
      `${this.fmt(x0 + r)} ${this.fmt(y0)} m`,
      `${this.fmt(x1 - r)} ${this.fmt(y0)} l`,
      `${this.fmt(x1 - r + kr)} ${this.fmt(y0)} ${this.fmt(x1)} ${this.fmt(y0 + r - kr)} ${this.fmt(x1)} ${this.fmt(y0 + r)} c`,
      `${this.fmt(x1)} ${this.fmt(y1 - r)} l`,
      `${this.fmt(x1)} ${this.fmt(y1 - r + kr)} ${this.fmt(x1 - r + kr)} ${this.fmt(y1)} ${this.fmt(x1 - r)} ${this.fmt(y1)} c`,
      `${this.fmt(x0 + r)} ${this.fmt(y1)} l`,
      `${this.fmt(x0 + r - kr)} ${this.fmt(y1)} ${this.fmt(x0)} ${this.fmt(y1 - r + kr)} ${this.fmt(x0)} ${this.fmt(y1 - r)} c`,
      `${this.fmt(x0)} ${this.fmt(y0 + r)} l`,
      `${this.fmt(x0)} ${this.fmt(y0 + r - kr)} ${this.fmt(x0 + r - kr)} ${this.fmt(y0)} ${this.fmt(x0 + r)} ${this.fmt(y0)} c`,
    ].join('\n');

    this.ops.push('q');
    if (opts.fill) this.ops.push(this.rgbFill(opts.fill));
    if (opts.stroke) {
      this.ops.push(this.rgbStroke(opts.stroke));
      this.ops.push(`${(opts.lineWidth ?? 0.6).toFixed(2)} w`);
    }
    this.ops.push(path);
    if (opts.fill && opts.stroke) this.ops.push('B');
    else if (opts.fill) this.ops.push('f');
    else if (opts.stroke) this.ops.push('S');
    this.ops.push('Q');
  }

  line(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    stroke: Rgb,
    lineWidth = 0.6,
    dash?: [number, number]
  ) {
    this.ops.push('q');
    this.ops.push(this.rgbStroke(stroke));
    this.ops.push(`${lineWidth.toFixed(2)} w`);
    if (dash) {
      this.ops.push(`[${dash[0]} ${dash[1]}] 0 d`);
    }
    this.ops.push(`${this.fmt(x1)} ${this.fmt(y1)} m ${this.fmt(x2)} ${this.fmt(y2)} l S`);
    this.ops.push('Q');
  }

  text(
    rawText: string,
    x: number,
    y: number,
    opts: {
      size: number;
      font?: 'regular' | 'bold' | 'oblique';
      color?: Rgb;
      align?: 'left' | 'right' | 'center';
    }
  ) {
    const clean = sanitizePdfText(rawText);
    if (!clean) return;
    const font = opts.font || 'regular';
    const fontKey = font === 'bold' ? '/F2' : font === 'oblique' ? '/F3' : '/F1';
    const isBold = font === 'bold';

    let drawX = x;
    if (opts.align === 'right') {
      drawX = x - estimateTextWidth(clean, opts.size, isBold);
    } else if (opts.align === 'center') {
      drawX = x - estimateTextWidth(clean, opts.size, isBold) / 2;
    }

    this.ops.push('BT');
    this.ops.push(`${fontKey} ${opts.size.toFixed(2)} Tf`);
    this.ops.push(this.rgbFill(opts.color || SLATE_900));
    this.ops.push(`1 0 0 1 ${this.fmt(drawX)} ${this.fmt(y)} Tm`);
    this.ops.push(`(${escapePdfLiteral(clean)}) Tj`);
    this.ops.push('ET');
  }

  /**
   * Draws a crisp vector Indian Rupee (₹) glyph anchored at baseline (x, y)
   * so currency amounts always render cleanly regardless of system PDF font tables.
   */
  rupeeGlyph(x: number, y: number, fontSize: number, color: Rgb) {
    const w = fontSize * 0.48;
    const h = fontSize * 0.72;
    const sw = Math.max(0.55, fontSize * 0.085);

    const topY = y + h;
    const midY = y + h * 0.64;
    const legTopY = y + h * 0.34;
    const rightCurveX = x + w * 0.76;

    this.ops.push('q');
    this.ops.push(this.rgbStroke(color));
    this.ops.push(`${sw.toFixed(2)} w 1 J 1 j`);
    // Top bar
    this.ops.push(`${this.fmt(x)} ${this.fmt(topY)} m ${this.fmt(x + w)} ${this.fmt(topY)} l S`);
    // Middle bar
    this.ops.push(`${this.fmt(x)} ${this.fmt(midY)} m ${this.fmt(x + w)} ${this.fmt(midY)} l S`);
    // Curved neck + bottom hook + diagonal leg
    this.ops.push(
      `${this.fmt(x + w * 0.12)} ${this.fmt(topY)} m ` +
        `${this.fmt(rightCurveX)} ${this.fmt(topY)} ${this.fmt(rightCurveX)} ${this.fmt(legTopY)} ${this.fmt(x + w * 0.08)} ${this.fmt(legTopY)} c ` +
        `${this.fmt(x + w * 0.85)} ${this.fmt(y)} l S`
    );
    this.ops.push('Q');
  }

  /**
   * Draws a compact vector scissors emblem on the center cut line (matching FiScissors).
   */
  scissorsIcon(cx: number, cy: number) {
    this.roundedRect(cx - 12, cy - 6, 24, 12, 3, { fill: WHITE });
    this.ops.push('q');
    this.ops.push(this.rgbStroke(SLATE_400));
    this.ops.push('0.75 w 1 J 1 j');
    // Blades crossing left-to-right
    this.ops.push(
      `${this.fmt(cx - 6)} ${this.fmt(cy + 2.4)} m ${this.fmt(cx + 4)} ${this.fmt(cy - 2.6)} l S`
    );
    this.ops.push(
      `${this.fmt(cx - 6)} ${this.fmt(cy - 2.4)} m ${this.fmt(cx + 4)} ${this.fmt(cy + 2.6)} l S`
    );
    // Two handle loops on the right
    const loop = (lx: number, ly: number, r: number) => {
      const k = 0.5523 * r;
      this.ops.push(
        `${this.fmt(lx + r)} ${this.fmt(ly)} m ` +
          `${this.fmt(lx + r)} ${this.fmt(ly + k)} ${this.fmt(lx + k)} ${this.fmt(ly + r)} ${this.fmt(lx)} ${this.fmt(ly + r)} c ` +
          `${this.fmt(lx - k)} ${this.fmt(ly + r)} ${this.fmt(lx - r)} ${this.fmt(ly + k)} ${this.fmt(lx - r)} ${this.fmt(ly)} c ` +
          `${this.fmt(lx - r)} ${this.fmt(ly - k)} ${this.fmt(lx - k)} ${this.fmt(ly - r)} ${this.fmt(lx)} ${this.fmt(ly - r)} c ` +
          `${this.fmt(lx + k)} ${this.fmt(ly - r)} ${this.fmt(lx + r)} ${this.fmt(ly - k)} ${this.fmt(lx + r)} ${this.fmt(ly)} c S`
      );
    };
    loop(cx + 5.6, cy + 2.8, 1.9);
    loop(cx + 5.6, cy - 2.8, 1.9);
    this.ops.push('Q');
  }

  build(): string {
    return this.ops.join('\n');
  }
}

export interface BuildMemoReceiptOptions {
  workspaceConfig?: AppWorkspaceConfig | null;
  hideFinancials?: boolean;
}

function drawMemoSection(
  b: PdfStreamBuilder,
  memo: AdminMemoRecord,
  copyTitle: 'ORIGINAL COPY' | 'OFFICE COPY',
  sectionTopY: number,
  branding: {
    companyFullName: string;
    companyMetaLine: string;
  },
  hideFinancials: boolean
) {
  const padX = 20;
  const padTop = 16;
  const padBottom = 14;
  const leftX = padX;
  const rightX = PAGE_W - padX;
  const contentW = rightX - leftX;
  const sectionBottomY = sectionTopY - HALF_H;

  // Background white canvas for this half
  b.roundedRect(0, sectionBottomY, PAGE_W, HALF_H, 0, { fill: WHITE });

  let cursorY = sectionTopY - padTop;

  // 1. HEADER
  const companyLines = wrapTextToLines(
    branding.companyFullName.toUpperCase(),
    340,
    12,
    2,
    true
  );
  const metaLines = wrapTextToLines(branding.companyMetaLine, 340, 7, 2, false);

  let leftHeaderY = cursorY - 10;
  for (const line of companyLines) {
    b.text(line, leftX, leftHeaderY, {
      size: 12,
      font: 'bold',
      color: SLATE_900,
    });
    leftHeaderY -= 13;
  }
  for (const line of metaLines) {
    b.text(line, leftX, leftHeaderY, {
      size: 7,
      font: 'regular',
      color: SLATE_500,
    });
    leftHeaderY -= 8.5;
  }

  // Right header: WORK MEMO + COPY PILL + #memoNo
  b.text('WORK MEMO', rightX, cursorY - 11, {
    size: 14,
    font: 'bold',
    color: SLATE_300,
    align: 'right',
  });

  const pillTextW = estimateTextWidth(copyTitle, 6.8, true);
  const pillW = pillTextW + 14;
  const pillH = 12;
  const pillYBottom = cursorY - 27;
  b.roundedRect(rightX - pillW, pillYBottom, pillW, pillH, 6, {
    stroke: SLATE_200,
    lineWidth: 0.7,
  });
  b.text(copyTitle, rightX - pillW / 2, pillYBottom + 3.6, {
    size: 6.8,
    font: 'bold',
    color: SLATE_500,
    align: 'center',
  });

  b.text(`#${memo.memoNo || '-'}`, rightX, cursorY - 39, {
    size: 8.8,
    font: 'bold',
    color: SLATE_900,
    align: 'right',
  });

  const headerDividerY = Math.min(leftHeaderY + 1, cursorY - 44);
  b.line(leftX, headerDividerY, rightX, headerDividerY, SLATE_900, 1.0);

  // 2. INFO GRID (Client Details + Job Info)
  const gridTop = headerDividerY - 7;
  const colGap = 12;
  const colW = (contentW - colGap) / 2;
  const rightColX = leftX + colW + colGap;
  const infoBoxH = 62;
  const infoBoxBottom = gridTop - infoBoxH;

  // Client Details Box
  b.roundedRect(leftX, infoBoxBottom, colW, infoBoxH, 4, {
    fill: SLATE_50,
    stroke: SLATE_200,
    lineWidth: 0.6,
  });
  const client = memo.client as any;
  const clientName = getClientName(client, memo);
  const firmName = (memo.firmName || client?.companyName || '').trim();
  const hasSeparateFirm = Boolean(firmName && firmName !== clientName);
  const displayClientId =
    client?.displayId || client?.clientId || client?.id || memo.clientId || 'N/A';
  const fileNo =
    client?.fileNo || memo.fileNo || memo.metadata?.fileNo || 'N/A';
  const contactLine = getClientContactLine(client, memo);

  let cy = gridTop - 10;
  b.text('CLIENT DETAILS', leftX + 8, cy, {
    size: 6.5,
    font: 'bold',
    color: SLATE_400,
  });
  cy -= 12;
  b.text(truncateTextToWidth(clientName, colW - 16, 9.5, true), leftX + 8, cy, {
    size: 9.5,
    font: 'bold',
    color: SLATE_800,
  });
  if (hasSeparateFirm) {
    cy -= 9.5;
    b.text(
      truncateTextToWidth(firmName.toUpperCase(), colW - 16, 7.2, true),
      leftX + 8,
      cy,
      {
        size: 7.2,
        font: 'bold',
        color: SLATE_500,
      }
    );
  }
  cy -= hasSeparateFirm ? 11 : 14;
  b.text('ID:', leftX + 8, cy, {
    size: 7.2,
    font: 'bold',
    color: SLATE_600,
  });
  b.text(
    truncateTextToWidth(String(displayClientId), colW * 0.45, 7.2, false),
    leftX + 20,
    cy,
    {
      size: 7.2,
      font: 'regular',
      color: SLATE_600,
    }
  );

  const fileLabel = `File No: ${fileNo}`;
  b.text(truncateTextToWidth(fileLabel, colW * 0.45, 7.2, false), leftX + colW - 8, cy, {
    size: 7.2,
    font: 'regular',
    color: SLATE_600,
    align: 'right',
  });

  cy -= 10;
  b.text('Contact:', leftX + 8, cy, {
    size: 7.2,
    font: 'bold',
    color: SLATE_600,
  });
  b.text(
    truncateTextToWidth(contactLine, colW - 48, 7.2, false),
    leftX + 40,
    cy,
    {
      size: 7.2,
      font: 'regular',
      color: SLATE_600,
    }
  );

  // Job Info Box
  b.roundedRect(rightColX, infoBoxBottom, colW, infoBoxH, 4, {
    fill: SLATE_50,
    stroke: SLATE_200,
    lineWidth: 0.6,
  });
  let jy = gridTop - 10;
  b.text('JOB INFO', rightColX + 8, jy, {
    size: 6.5,
    font: 'bold',
    color: SLATE_400,
  });
  const jobRows: [string, string][] = [
    ['Created:', formatDateGB(memo.createdAt)],
    ['Target:', formatDateGB(memo.dueDate)],
    ['Dept:', memo.department?.name || '-'],
  ];
  jy -= 13;
  const valColX = rightColX + colW * 0.45;
  for (const [label, val] of jobRows) {
    b.text(label, rightColX + 8, jy, {
      size: 7.5,
      font: 'regular',
      color: SLATE_500,
    });
    b.text(
      truncateTextToWidth(val, colW - (valColX - rightColX) - 8, 7.5, true),
      valColX,
      jy,
      {
        size: 7.5,
        font: 'bold',
        color: SLATE_800,
      }
    );
    jy -= 13;
  }

  // 3. TEAM ALLOCATION
  const teamTop = infoBoxBottom - 7;
  const teamH = 56;
  const teamBottom = teamTop - teamH;
  b.roundedRect(leftX, teamBottom, contentW, teamH, 4, {
    fill: SLATE_50,
    stroke: SLATE_200,
    lineWidth: 0.6,
  });
  b.text('TEAM ALLOCATION', leftX + 8, teamTop - 10, {
    size: 6.5,
    font: 'bold',
    color: SLATE_400,
  });
  b.line(leftX + 8, teamTop - 13.5, rightX - 8, teamTop - 13.5, SLATE_200, 0.5);

  const halfTeamW = (contentW - 24) / 2;
  const teamCol2X = leftX + 8 + halfTeamW + 8;

  const drawStaffCell = (
    cx: number,
    cyTop: number,
    role: string,
    personName: string
  ) => {
    b.text(role, cx, cyTop, {
      size: 6.2,
      font: 'bold',
      color: SLATE_400,
    });
    b.text(truncateTextToWidth(personName, halfTeamW, 8.2, true), cx, cyTop - 9.5, {
      size: 8.2,
      font: 'bold',
      color: SLATE_900,
    });
  };

  drawStaffCell(
    leftX + 8,
    teamTop - 22,
    'PRIMARY IN-CHARGE',
    getStaffName(memo.primaryInCharge)
  );
  drawStaffCell(
    teamCol2X,
    teamTop - 22,
    'SECONDARY IN-CHARGE',
    getStaffName(memo.secondaryInCharge)
  );
  drawStaffCell(
    leftX + 8,
    teamTop - 41,
    'CRM',
    getStaffName(memo.assignedCrm)
  );
  drawStaffCell(
    teamCol2X,
    teamTop - 41,
    'PC',
    getStaffName(memo.assignedPc)
  );

  // 4. ANCHORED BOTTOM FOOTER: SIGNATURES + FINANCIALS & SPECIAL INSTRUCTIONS
  const sigBaseY = sectionBottomY + padBottom;
  const sigWidth = 82;

  b.line(leftX, sigBaseY + 10, leftX + sigWidth, sigBaseY + 10, SLATE_300, 0.6);
  b.text('CLIENT SIGN', leftX + sigWidth / 2, sigBaseY + 2, {
    size: 6,
    font: 'bold',
    color: SLATE_400,
    align: 'center',
  });

  b.text(
    `Generated on ${new Date().toLocaleDateString()}`,
    PAGE_W / 2,
    sigBaseY + 4,
    {
      size: 6.8,
      font: 'oblique',
      color: SLATE_400,
      align: 'center',
    }
  );

  b.line(rightX - sigWidth, sigBaseY + 10, rightX, sigBaseY + 10, SLATE_300, 0.6);
  b.text('AUTH SIGN', rightX - sigWidth / 2, sigBaseY + 2, {
    size: 6,
    font: 'bold',
    color: SLATE_400,
    align: 'center',
  });

  // Financials & Special Instructions block above signatures
  const finRowBottom = sigBaseY + 20;
  const finRowHeight = 48;
  const finRowTop = finRowBottom + finRowHeight;
  const finBlockW = hideFinancials ? 0 : 162;
  const specW = hideFinancials ? contentW : contentW - finBlockW - 14;

  b.text('SPECIAL INSTRUCTIONS', leftX, finRowTop - 4, {
    size: 6.5,
    font: 'bold',
    color: SLATE_400,
  });
  const specBoxTop = finRowTop - 9;
  const specBoxH = specBoxTop - finRowBottom;
  b.roundedRect(leftX, finRowBottom, specW, specBoxH, 4, {
    fill: YELLOW_50,
    stroke: YELLOW_100,
    lineWidth: 0.6,
  });

  const specialLines = wrapTextToLines(
    memo.specialNotes || 'None',
    specW - 12,
    7.4,
    3,
    false
  );
  let sy = specBoxTop - 10;
  for (const sLine of specialLines) {
    b.text(sLine, leftX + 6, sy, {
      size: 7.4,
      font: 'oblique',
      color: SLATE_700,
    });
    sy -= 9.5;
  }

  if (!hideFinancials) {
    const finX = rightX - finBlockW;
    const tentativeFees = Number(memo.tentativeFees || 0);
    const advance = Number(memo.advance || 0);
    const balance = tentativeFees - advance;
    const mode = (memo.paymentMode || 'CASH').toUpperCase();

    const drawMoneyRight = (
      valStr: string,
      y: number,
      size: number,
      color: Rgb,
      prefix = ''
    ) => {
      const digitsW = estimateTextWidth(valStr, size, true);
      const rupeeW = size * 0.56;
      const prefixW = prefix ? estimateTextWidth(prefix, size, true) : 0;
      const totalW = prefixW + rupeeW + digitsW;
      const startX = rightX - totalW;

      if (prefix) {
        b.text(prefix, startX, y, { size, font: 'bold', color });
      }
      b.rupeeGlyph(startX + prefixW, y, size, color);
      b.text(valStr, rightX, y, {
        size,
        font: 'bold',
        color,
        align: 'right',
      });
    };

    const row1Y = finRowTop - 8;
    b.text('Tentative Fees', finX, row1Y, {
      size: 7.8,
      font: 'regular',
      color: SLATE_500,
    });
    drawMoneyRight(formatInrDigits(tentativeFees), row1Y, 8, SLATE_900);
    b.line(finX, row1Y - 4, rightX, row1Y - 4, SLATE_100, 0.5);

    const row2Y = row1Y - 14;
    b.text(truncateTextToWidth(`Advance (${mode})`, finBlockW - 65, 7.8), finX, row2Y, {
      size: 7.8,
      font: 'regular',
      color: SLATE_500,
    });
    drawMoneyRight(formatInrDigits(advance), row2Y, 8, EMERALD_600, '-');
    b.line(finX, row2Y - 4, rightX, row2Y - 4, SLATE_100, 0.5);

    const dividerTopY = row2Y - 6;
    b.line(finX, dividerTopY, rightX, dividerTopY, SLATE_900, 0.9);

    const row3Y = dividerTopY - 11;
    b.text('Balance Due', finX, row3Y, {
      size: 9,
      font: 'bold',
      color: SLATE_900,
    });
    drawMoneyRight(formatInrDigits(balance), row3Y, 9, SLATE_900);
  }

  // 5. SCOPE OF WORK (flexes to fill all remaining vertical space)
  const scopeTop = teamBottom - 7;
  const scopeBottom = finRowTop + 8;
  const scopeH = Math.max(48, scopeTop - scopeBottom);

  b.roundedRect(leftX, scopeBottom, contentW, scopeH, 4, {
    fill: WHITE,
    stroke: SLATE_200,
    lineWidth: 0.6,
  });

  b.text('SCOPE OF WORK', rightX - 8, scopeTop - 11, {
    size: 6.5,
    font: 'bold',
    color: SLATE_300,
    align: 'right',
  });

  b.text(
    truncateTextToWidth(memo.workType || 'Work Memo', contentW - 88, 10, true),
    leftX + 10,
    scopeTop - 15,
    {
      size: 10,
      font: 'bold',
      color: SLATE_800,
    }
  );

  const descAreaTop = scopeTop - 28;
  const descAvailH = Math.max(12, descAreaTop - (scopeBottom + 6));
  const descLineH = 10.5;
  const maxDescLines = Math.max(1, Math.floor(descAvailH / descLineH));
  const descLines = wrapTextToLines(
    memo.description || 'No detailed description provided.',
    contentW - 20,
    8,
    maxDescLines,
    false
  );

  let dy = descAreaTop;
  for (const dLine of descLines) {
    if (dLine) {
      b.text(dLine, leftX + 10, dy, {
        size: 8,
        font: 'regular',
        color: SLATE_600,
      });
    }
    dy -= descLineH;
  }
}

export function buildMemoReceiptPdfBytes(
  memo: AdminMemoRecord,
  options?: BuildMemoReceiptOptions
): Uint8Array {
  const ws = options?.workspaceConfig;
  const companyFullName = (
    ws?.companyFullName ||
    ws?.companyName ||
    COMPANY_FULL_NAME ||
    'Bizzomation'
  ).trim();
  const address = (COMPANY_ADDRESS || '').trim();
  const contact = (ws?.supportPhone || COMPANY_CONTACT_NUMBER || '').trim();
  const companyMetaLine = [address, contact].filter(Boolean).join(' | ');

  const streamBuilder = new PdfStreamBuilder();

  // Top half: ORIGINAL COPY
  drawMemoSection(
    streamBuilder,
    memo,
    'ORIGINAL COPY',
    PAGE_H,
    { companyFullName, companyMetaLine },
    Boolean(options?.hideFinancials)
  );

  // Dashed cut line + scissors emblem at exact vertical midpoint
  streamBuilder.line(0, HALF_H, PAGE_W, HALF_H, SLATE_300, 0.75, [4, 4]);
  streamBuilder.scissorsIcon(PAGE_W / 2, HALF_H);

  // Bottom half: OFFICE COPY
  drawMemoSection(
    streamBuilder,
    memo,
    'OFFICE COPY',
    HALF_H,
    { companyFullName, companyMetaLine },
    Boolean(options?.hideFinancials)
  );

  const contentStream = streamBuilder.build();

  // Assemble deterministic PDF 1.4 structure with exact byte offsets
  const objects: string[] = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W.toFixed(2)} ${PAGE_H.toFixed(2)}] /Resources << /Font << /F1 4 0 R /F2 5 0 R /F3 6 0 R >> >> /Contents 7 0 R >>\nendobj\n`,
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n',
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj\n',
    '6 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Oblique /Encoding /WinAnsiEncoding >>\nendobj\n',
    `7 0 obj\n<< /Length ${contentStream.length} >>\nstream\n${contentStream}\nendstream\nendobj\n`,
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

/**
 * Generates and downloads a Work Memo Receipt PDF matching the Portal View & Print format
 * (ORIGINAL COPY + OFFICE COPY on A4 portrait).
 */
export async function downloadMemoReceiptPdf(
  memo: AdminMemoRecord,
  options?: BuildMemoReceiptOptions
): Promise<boolean> {
  try {
    const rawNo = (memo.memoNo || memo.id || 'Doc').replace(/[^a-zA-Z0-9_-]/g, '_');
    const fileName = `Memo_${rawNo}_Receipt.pdf`;
    const pdfBytes = buildMemoReceiptPdfBytes(memo, options);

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
        {
          encoding: FileSystem.EncodingType.Base64,
        }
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
    Alert.alert(
      'Download Failed',
      err?.message || 'Unable to generate memo receipt PDF.'
    );
    return false;
  }
}
