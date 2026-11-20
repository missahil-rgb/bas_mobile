// Breadcrumb: bas_mobile/src/components/staff/payment/paymentReceiptPdfHelper.ts

import { PaymentLog, paymentService } from './paymentService';
import { downloadOrSaveFile } from '../attendance/attendanceExportHelper';

const sanitizeText = (txt?: any): string => {
  return String(txt ?? '')
    .replace(/₹/g, 'INR ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
    .replace(/[^\x20-\x7E]/g, ' ')
    .trim();
};

export const generatePaymentReceiptPdf = (payment: PaymentLog): string => {
  const PAGE_WIDTH = 595.28;
  const PAGE_HEIGHT = 841.89;
  const MARGIN_LEFT = 40;
  const CONTENT_WIDTH = PAGE_WIDTH - MARGIN_LEFT * 2; // 515.28 pt

  const isCancelled = payment.status === 'CANCELLED';
  const mode = (payment.modeOfPayment || 'OTHER').toUpperCase();

  const clientObj = payment.client;
  const personName = `${clientObj?.firstName || ''} ${clientObj?.lastName || ''}`.trim();
  const companyName = clientObj?.companyName || '';
  const clientDisplay = companyName || personName || 'Valued Client';
  const phone = clientObj?.phoneNumber || '-';
  const email = clientObj?.emailId || '-';

  const receiverName =
    payment.receivedBy?.employee
      ? `${payment.receivedBy.employee.firstName || ''} ${payment.receivedBy.employee.lastName || ''}`.trim()
      : payment.receivedBy?.username || 'Staff';

  let curY = PAGE_HEIGHT - 40;
  let stream = '';

  // 1. Top Decorative Brand Bar
  stream += `0.97 0.45 0.11 rg\n`; // Brand Orange
  stream += `${MARGIN_LEFT} ${curY - 4} ${CONTENT_WIDTH} 4 re f\n`;
  curY -= 16;

  // 2. Company Name & Title
  stream += `BT /F2 16 Tf 0.08 0.11 0.17 rg ${MARGIN_LEFT} ${curY - 14} Td (${sanitizeText('FINWELL GROWTH PRIVATE LIMITED')}) Tj ET\n`;
  stream += `BT /F2 10 Tf 0.97 0.45 0.11 rg ${MARGIN_LEFT + 360} ${curY - 12} Td (${sanitizeText('PAYMENT RECEIPT')}) Tj ET\n`;
  curY -= 24;

  // Subtitle info
  stream += `BT /F1 9 Tf 0.40 0.45 0.55 rg ${MARGIN_LEFT} ${curY - 10} Td (${sanitizeText('Official Computer-Generated Acknowledgment')}) Tj ET\n`;
  stream += `BT /F1 9 Tf 0.40 0.45 0.55 rg ${MARGIN_LEFT + 340} ${curY - 10} Td (${sanitizeText(`Date: ${paymentService.formatDate(payment.createdAt)}`)}) Tj ET\n`;
  curY -= 20;

  // Horizontal divider
  stream += `0.85 0.88 0.92 RG 0.8 w ${MARGIN_LEFT} ${curY} ${CONTENT_WIDTH} 0 re S\n`;
  curY -= 16;

  // 3. Receipt No & Status Pill Banner
  const statusBoxH = 28;
  if (isCancelled) {
    stream += `0.99 0.95 0.95 rg ${MARGIN_LEFT} ${curY - statusBoxH} ${CONTENT_WIDTH} ${statusBoxH} re f\n`;
    stream += `0.93 0.65 0.65 RG 0.8 w ${MARGIN_LEFT} ${curY - statusBoxH} ${CONTENT_WIDTH} ${statusBoxH} re S\n`;
    stream += `BT /F2 10 Tf 0.85 0.15 0.15 rg ${MARGIN_LEFT + 12} ${curY - 18} Td (${sanitizeText(`RECEIPT NO: ${payment.receiptNo}    [STATUS: CANCELLED]`)}) Tj ET\n`;
  } else {
    stream += `0.93 0.98 0.95 rg ${MARGIN_LEFT} ${curY - statusBoxH} ${CONTENT_WIDTH} ${statusBoxH} re f\n`;
    stream += `0.65 0.90 0.75 RG 0.8 w ${MARGIN_LEFT} ${curY - statusBoxH} ${CONTENT_WIDTH} ${statusBoxH} re S\n`;
    stream += `BT /F2 10 Tf 0.05 0.60 0.35 rg ${MARGIN_LEFT + 12} ${curY - 18} Td (${sanitizeText(`RECEIPT NO: ${payment.receiptNo}    [STATUS: COMPLETED]`)}) Tj ET\n`;
  }
  curY -= statusBoxH + 16;

  // 4. Amount Highlight Box
  const amountBoxH = 68;
  stream += `0.97 0.98 0.99 rg ${MARGIN_LEFT} ${curY - amountBoxH} ${CONTENT_WIDTH} ${amountBoxH} re f\n`;
  stream += `0.85 0.88 0.92 RG 1 w ${MARGIN_LEFT} ${curY - amountBoxH} ${CONTENT_WIDTH} ${amountBoxH} re S\n`;

  stream += `BT /F1 9.5 Tf 0.40 0.45 0.55 rg ${MARGIN_LEFT + 16} ${curY - 20} Td (${sanitizeText('TOTAL AMOUNT RECEIVED')}) Tj ET\n`;
  const amtStr = `INR ${Number(payment.amount || 0).toLocaleString('en-IN')}`;
  stream += `BT /F2 20 Tf 0.05 0.60 0.35 rg ${MARGIN_LEFT + 16} ${curY - 48} Td (${sanitizeText(amtStr)}) Tj ET\n`;

  const metaRight = `Payment Mode: ${mode}  |  Account: ${payment.receivingAccount || 'Cash in Hand'}`;
  stream += `BT /F2 9 Tf 0.25 0.30 0.40 rg ${MARGIN_LEFT + 220} ${curY - 42} Td (${sanitizeText(metaRight)}) Tj ET\n`;
  curY -= amountBoxH + 20;

  // 5. Client Information Section
  stream += `BT /F2 11 Tf 0.10 0.15 0.22 rg ${MARGIN_LEFT} ${curY - 12} Td (${sanitizeText('CLIENT DETAILS')}) Tj ET\n`;
  curY -= 18;

  const clientBoxH = 80;
  stream += `0.98 0.98 0.99 rg ${MARGIN_LEFT} ${curY - clientBoxH} ${CONTENT_WIDTH} ${clientBoxH} re f\n`;
  stream += `0.88 0.90 0.94 RG 0.5 w ${MARGIN_LEFT} ${curY - clientBoxH} ${CONTENT_WIDTH} ${clientBoxH} re S\n`;

  let clientY = curY - 20;
  stream += `BT /F2 9.5 Tf 0.30 0.35 0.45 rg ${MARGIN_LEFT + 16} ${clientY} Td (${sanitizeText('Client / Firm:')}) Tj ET\n`;
  stream += `BT /F1 9.5 Tf 0.10 0.15 0.22 rg ${MARGIN_LEFT + 110} ${clientY} Td (${sanitizeText(clientDisplay)}) Tj ET\n`;
  clientY -= 18;

  if (personName && companyName) {
    stream += `BT /F2 9.5 Tf 0.30 0.35 0.45 rg ${MARGIN_LEFT + 16} ${clientY} Td (${sanitizeText('Contact Person:')}) Tj ET\n`;
    stream += `BT /F1 9.5 Tf 0.10 0.15 0.22 rg ${MARGIN_LEFT + 110} ${clientY} Td (${sanitizeText(personName)}) Tj ET\n`;
    clientY -= 18;
  }

  stream += `BT /F2 9.5 Tf 0.30 0.35 0.45 rg ${MARGIN_LEFT + 16} ${clientY} Td (${sanitizeText('Phone Number:')}) Tj ET\n`;
  stream += `BT /F1 9.5 Tf 0.10 0.15 0.22 rg ${MARGIN_LEFT + 110} ${clientY} Td (${sanitizeText(phone)}) Tj ET\n`;
  clientY -= 18;

  stream += `BT /F2 9.5 Tf 0.30 0.35 0.45 rg ${MARGIN_LEFT + 16} ${clientY} Td (${sanitizeText('Email Address:')}) Tj ET\n`;
  stream += `BT /F1 9.5 Tf 0.10 0.15 0.22 rg ${MARGIN_LEFT + 110} ${clientY} Td (${sanitizeText(email)}) Tj ET\n`;

  curY -= clientBoxH + 20;

  // 6. Payment & Transaction Ledger
  stream += `BT /F2 11 Tf 0.10 0.15 0.22 rg ${MARGIN_LEFT} ${curY - 12} Td (${sanitizeText('TRANSACTION DETAILS')}) Tj ET\n`;
  curY -= 18;

  const txnBoxH = 92;
  stream += `0.98 0.98 0.99 rg ${MARGIN_LEFT} ${curY - txnBoxH} ${CONTENT_WIDTH} ${txnBoxH} re f\n`;
  stream += `0.88 0.90 0.94 RG 0.5 w ${MARGIN_LEFT} ${curY - txnBoxH} ${CONTENT_WIDTH} ${txnBoxH} re S\n`;

  let txnY = curY - 20;
  stream += `BT /F2 9.5 Tf 0.30 0.35 0.45 rg ${MARGIN_LEFT + 16} ${txnY} Td (${sanitizeText('Purpose / Service:')}) Tj ET\n`;
  stream += `BT /F1 9.5 Tf 0.10 0.15 0.22 rg ${MARGIN_LEFT + 130} ${txnY} Td (${sanitizeText(payment.purpose || 'General Payment')}) Tj ET\n`;
  txnY -= 18;

  stream += `BT /F2 9.5 Tf 0.30 0.35 0.45 rg ${MARGIN_LEFT + 16} ${txnY} Td (${sanitizeText('Receiving Account:')}) Tj ET\n`;
  stream += `BT /F1 9.5 Tf 0.10 0.15 0.22 rg ${MARGIN_LEFT + 130} ${txnY} Td (${sanitizeText(payment.receivingAccount || 'Cash in Hand')}) Tj ET\n`;
  txnY -= 18;

  stream += `BT /F2 9.5 Tf 0.30 0.35 0.45 rg ${MARGIN_LEFT + 16} ${txnY} Td (${sanitizeText('Logged / Received By:')}) Tj ET\n`;
  stream += `BT /F1 9.5 Tf 0.10 0.15 0.22 rg ${MARGIN_LEFT + 130} ${txnY} Td (${sanitizeText(receiverName)}) Tj ET\n`;
  txnY -= 18;

  stream += `BT /F2 9.5 Tf 0.30 0.35 0.45 rg ${MARGIN_LEFT + 16} ${txnY} Td (${sanitizeText('Remarks / Notes:')}) Tj ET\n`;
  stream += `BT /F1 9.5 Tf 0.10 0.15 0.22 rg ${MARGIN_LEFT + 130} ${txnY} Td (${sanitizeText(payment.remark || '-')}) Tj ET\n`;

  curY -= txnBoxH + 20;

  // 7. Cancellation info if applicable
  if (isCancelled && payment.cancellationReason) {
    const cancelH = 34;
    stream += `0.99 0.94 0.94 rg ${MARGIN_LEFT} ${curY - cancelH} ${CONTENT_WIDTH} ${cancelH} re f\n`;
    stream += `0.90 0.50 0.50 RG 0.5 w ${MARGIN_LEFT} ${curY - cancelH} ${CONTENT_WIDTH} ${cancelH} re S\n`;
    stream += `BT /F2 9 Tf 0.75 0.10 0.10 rg ${MARGIN_LEFT + 12} ${curY - 14} Td (${sanitizeText('Cancellation Reason:')}) Tj ET\n`;
    stream += `BT /F1 9 Tf 0.65 0.10 0.10 rg ${MARGIN_LEFT + 120} ${curY - 14} Td (${sanitizeText(payment.cancellationReason)}) Tj ET\n`;
    curY -= cancelH + 16;
  }

  // 8. Footer Section
  const footerY = 48;
  stream += `0.85 0.88 0.92 RG 0.5 w ${MARGIN_LEFT} ${footerY + 14} ${CONTENT_WIDTH} 0.5 re S\n`;
  stream += `BT /F1 8 Tf 0.45 0.50 0.60 rg ${MARGIN_LEFT} ${footerY} Td (${sanitizeText('Finwell BAS - Official Financial Receipt - Computer Generated')}) Tj ET\n`;
  stream += `BT /F1 8 Tf 0.45 0.50 0.60 rg ${MARGIN_LEFT + 320} ${footerY} Td (${sanitizeText(`Generated: ${new Date().toLocaleString('en-IN')}`)}) Tj ET\n`;

  // Assemble PDF 1.4 objects
  const FONT_F1_ID = 3;
  const FONT_F2_ID = 4;
  const PAGE_OBJ_ID = 5;
  const CONTENT_OBJ_ID = 6;

  const catalogObj = `<< /Type /Catalog /Pages 2 0 R >>`;
  const pagesParentObj = `<< /Type /Pages /Kids [${PAGE_OBJ_ID} 0 R] /Count 1 >>`;
  const fontF1Obj = `<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>`;
  const fontF2Obj = `<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>`;
  const pageObj = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}] /Resources << /Font << /F1 ${FONT_F1_ID} 0 R /F2 ${FONT_F2_ID} 0 R >> >> /Contents ${CONTENT_OBJ_ID} 0 R >>`;

  const streamStr = stream.trim();
  const contentObj = `<< /Length ${streamStr.length} >>\nstream\n${streamStr}\nendstream`;

  const allObjs = [catalogObj, pagesParentObj, fontF1Obj, fontF2Obj, pageObj, contentObj];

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

export const downloadPaymentReceipt = async (payment: PaymentLog): Promise<void> => {
  const cleanReceiptNo = (payment.receiptNo || 'RCP').replace(/[^a-zA-Z0-9_-]/g, '_');
  const fileName = `Receipt_${cleanReceiptNo}.pdf`;
  const pdfContent = generatePaymentReceiptPdf(payment);
  await downloadOrSaveFile(fileName, pdfContent, 'application/pdf');
};
