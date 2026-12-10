import PDFDocument from 'pdfkit';
import QRCode from 'qrcode';

/**
 * Strip control characters and normalize whitespace before rendering text into PDFs.
 */
export function sanitizePdfText(value, maxLength = 200) {
  if (value === null || value === undefined) return '';
  const cleaned = String(value)
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (cleaned.length <= maxLength) return cleaned;
  return `${cleaned.slice(0, Math.max(0, maxLength - 3)).trim()}...`;
}

export function formatPdfDuration(totalSeconds = 0) {
  const secs = Math.max(0, Math.round(Number(totalSeconds) || 0));
  const hours = Math.floor(secs / 3600);
  const mins = Math.floor((secs % 3600) / 60);
  if (hours > 0 && mins > 0) return `${hours}h ${mins}m`;
  if (hours > 0) return `${hours}h`;
  if (mins > 0) return `${mins}m`;
  return `${secs}s`;
}

export function formatPdfDate(dateValue) {
  const date = dateValue ? new Date(dateValue) : new Date();
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

function collectPdfBuffer(doc) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    doc.end();
  });
}

export async function generateCertificatePdf({
  certificateNumber,
  studentName,
  courseTitle,
  attributionText,
  issuedAt,
  totalDurationSeconds,
  verifyUrl,
}) {
  const safeCertNo = sanitizePdfText(certificateNumber, 64);
  const safeStudent = sanitizePdfText(studentName, 90) || 'Learner';
  const safeCourse = sanitizePdfText(courseTitle, 140) || 'Course';
  const safeAttribution = sanitizePdfText(attributionText, 120);
  const safeVerifyUrl = sanitizePdfText(verifyUrl, 240);
  const formattedDate = formatPdfDate(issuedAt);
  const formattedDuration = formatPdfDuration(totalDurationSeconds);

  const qrBuffer = await QRCode.toBuffer(safeVerifyUrl || safeCertNo, {
    type: 'png',
    width: 140,
    margin: 1,
    color: { dark: '#1E3A8A', light: '#FFFFFF' },
  });

  // A4 Landscape: 841.89 x 595.28 pt
  const doc = new PDFDocument({
    size: 'A4',
    layout: 'landscape',
    margin: 0,
    info: {
      Title: `Learnify Certificate - ${safeCourse}`,
      Author: 'Learnify Platform',
    },
  });

  const pageWidth = doc.page.width;
  const pageHeight = doc.page.height;

  // White background & thin blue double border
  doc.rect(0, 0, pageWidth, pageHeight).fill('#FFFFFF');
  doc.lineWidth(2.5).strokeColor('#2563EB').rect(24, 24, pageWidth - 48, pageHeight - 48).stroke();
  doc.lineWidth(0.75).strokeColor('#BFDBFE').rect(32, 32, pageWidth - 64, pageHeight - 64).stroke();

  // Top Learnify logo badge + wordmark
  const logoCenterX = pageWidth / 2 - 42;
  doc.roundedRect(logoCenterX, 50, 22, 22, 5).fill('#2563EB');
  doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(13).text('L', logoCenterX, 55, {
    width: 22,
    align: 'center',
  });
  doc.fillColor('#2563EB').font('Helvetica-Bold').fontSize(18).text('Learnify', logoCenterX + 28, 53, {
    lineBreak: false,
  });

  // Main title
  doc.fillColor('#111827').font('Helvetica-Bold').fontSize(28).text('Certificate of Completion', 60, 96, {
    width: pageWidth - 120,
    align: 'center',
  });

  // Subtitle
  doc.fillColor('#4B5563').font('Helvetica').fontSize(12).text('This is to certify that', 60, 146, {
    width: pageWidth - 120,
    align: 'center',
  });

  // Student name (shrinks for long names so it stays on one page)
  const studentFontSize = safeStudent.length > 42 ? 20 : safeStudent.length > 28 ? 25 : 30;
  doc.fillColor('#1E3A8A').font('Helvetica-Bold').fontSize(studentFontSize).text(safeStudent, 70, 174, {
    width: pageWidth - 140,
    align: 'center',
  });

  // Blue accent divider
  doc.lineWidth(1.5).strokeColor('#93C5FD').moveTo(pageWidth / 2 - 120, 224).lineTo(pageWidth / 2 + 120, 224).stroke();

  doc.fillColor('#4B5563').font('Helvetica').fontSize(12).text('has successfully completed', 60, 242, {
    width: pageWidth - 120,
    align: 'center',
  });

  // Course title (shrinks/wraps cleanly)
  const courseFontSize = safeCourse.length > 70 ? 15 : safeCourse.length > 45 ? 18 : 21;
  doc.fillColor('#111827').font('Helvetica-Bold').fontSize(courseFontSize).text(safeCourse, 80, 270, {
    width: pageWidth - 160,
    align: 'center',
  });

  if (safeAttribution) {
    doc.fillColor('#4B5563').font('Helvetica').fontSize(11).text(safeAttribution, 80, 326, {
      width: pageWidth - 160,
      align: 'center',
    });
  }

  // Metadata row: Completion Date | Total Duration | Certificate ID
  const metaY = 374;
  const colWidth = 210;
  const startX = (pageWidth - colWidth * 3) / 2;

  const metaItems = [
    { label: 'COMPLETION DATE', value: formattedDate },
    { label: 'TOTAL DURATION', value: formattedDuration },
    { label: 'CERTIFICATE ID', value: safeCertNo },
  ];

  metaItems.forEach((item, idx) => {
    const x = startX + idx * colWidth;
    doc.fillColor('#6B7280').font('Helvetica-Bold').fontSize(8.5).text(item.label, x, metaY, {
      width: colWidth,
      align: 'center',
    });
    doc.fillColor('#111827').font('Helvetica-Bold').fontSize(11).text(item.value, x, metaY + 14, {
      width: colWidth,
      align: 'center',
    });
  });

  // Signature (bottom-left) & QR code (bottom-right)
  doc.lineWidth(1).strokeColor('#9CA3AF').moveTo(90, 492).lineTo(270, 492).stroke();
  doc.fillColor('#111827').font('Helvetica-Bold').fontSize(11).text('Learnify Platform', 90, 498, {
    width: 180,
    align: 'center',
  });
  doc.fillColor('#6B7280').font('Helvetica').fontSize(8.5).text('Authorized Platform Signature', 90, 514, {
    width: 180,
    align: 'center',
  });

  doc.image(qrBuffer, pageWidth - 164, 444, { fit: [74, 74] });

  // Footer verification link
  doc.fillColor('#6B7280').font('Helvetica').fontSize(9).text(`Verify at ${safeVerifyUrl}`, 60, 540, {
    width: pageWidth - 120,
    align: 'center',
  });

  return collectPdfBuffer(doc);
}

export async function generateReceiptPdf({
  receiptNumber,
  paymentDate,
  studentName,
  studentEmail,
  courseTitle,
  amount,
  paymentMethod,
  status,
  orderId,
}) {
  const safeReceiptNo = sanitizePdfText(receiptNumber, 64);
  const safeStudentName = sanitizePdfText(studentName, 90) || 'Learner';
  const safeStudentEmail = sanitizePdfText(studentEmail, 120);
  const safeCourseTitle = sanitizePdfText(courseTitle, 140) || 'Course';
  const safeMethod = sanitizePdfText(paymentMethod, 60) || 'Demo / test payment';
  const safeStatus = sanitizePdfText(status, 30) || 'paid';
  const safeOrderId = sanitizePdfText(orderId, 80);
  const formattedDate = formatPdfDate(paymentDate);
  const formattedAmount = `INR ${Number(amount || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

  // A4 Portrait: 595.28 x 841.89 pt
  const doc = new PDFDocument({
    size: 'A4',
    layout: 'portrait',
    margin: 0,
    info: {
      Title: `Learnify Receipt - ${safeReceiptNo}`,
      Author: 'Learnify Platform',
    },
  });

  const pageWidth = doc.page.width;
  const pageHeight = doc.page.height;

  doc.rect(0, 0, pageWidth, pageHeight).fill('#FFFFFF');
  doc.rect(0, 0, pageWidth, 88).fill('#2563EB');

  // Header logo + title
  doc.roundedRect(48, 28, 28, 28, 6).fill('#FFFFFF');
  doc.fillColor('#2563EB').font('Helvetica-Bold').fontSize(16).text('L', 48, 35, {
    width: 28,
    align: 'center',
  });
  doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(20).text('Learnify', 86, 33, {
    lineBreak: false,
  });
  doc.fillColor('#DBEAFE').font('Helvetica-Bold').fontSize(12).text('PAYMENT RECEIPT', pageWidth - 220, 38, {
    width: 172,
    align: 'right',
  });

  // Receipt summary box
  doc.roundedRect(48, 118, pageWidth - 96, 84, 8).fill('#F8FAFC');
  doc.lineWidth(1).strokeColor('#E2E8F0').roundedRect(48, 118, pageWidth - 96, 84, 8).stroke();

  doc.fillColor('#64748B').font('Helvetica-Bold').fontSize(9).text('RECEIPT NUMBER', 68, 136);
  doc.fillColor('#0F172A').font('Helvetica-Bold').fontSize(13).text(safeReceiptNo, 68, 152);
  if (safeOrderId) {
    doc.fillColor('#64748B').font('Helvetica').fontSize(8.5).text(`Ref: ${safeOrderId}`, 68, 174);
  }

  doc.fillColor('#64748B').font('Helvetica-Bold').fontSize(9).text('PAYMENT DATE', pageWidth - 230, 136, {
    width: 162,
    align: 'right',
  });
  doc.fillColor('#0F172A').font('Helvetica-Bold').fontSize(12).text(formattedDate, pageWidth - 230, 152, {
    width: 162,
    align: 'right',
  });

  // Billed to
  doc.fillColor('#64748B').font('Helvetica-Bold').fontSize(9.5).text('BILLED TO', 48, 232);
  doc.fillColor('#111827').font('Helvetica-Bold').fontSize(13).text(safeStudentName, 48, 250);
  if (safeStudentEmail) {
    doc.fillColor('#4B5563').font('Helvetica').fontSize(10.5).text(safeStudentEmail, 48, 270);
  }

  // Details table
  const tableTop = 314;
  doc.rect(48, tableTop, pageWidth - 96, 34).fill('#EFF6FF');
  doc.fillColor('#1E3A8A').font('Helvetica-Bold').fontSize(9.5).text('ITEM / COURSE', 64, tableTop + 12);
  doc.text('AMOUNT', pageWidth - 180, tableTop + 12, { width: 116, align: 'right' });

  doc.lineWidth(1).strokeColor('#E5E7EB').rect(48, tableTop + 34, pageWidth - 96, 60).stroke();
  doc.fillColor('#111827').font('Helvetica-Bold').fontSize(11.5).text(safeCourseTitle, 64, tableTop + 54, {
    width: 310,
  });
  doc.fillColor('#111827').font('Helvetica-Bold').fontSize(12).text(formattedAmount, pageWidth - 180, tableTop + 54, {
    width: 116,
    align: 'right',
  });

  // Payment metadata rows
  const metaTop = 436;
  const rows = [
    ['Payment Method', safeMethod],
    ['Payment Status', safeStatus.toUpperCase()],
    ['Total Paid', formattedAmount],
  ];

  rows.forEach(([label, val], idx) => {
    const y = metaTop + idx * 34;
    doc.fillColor('#4B5563').font('Helvetica').fontSize(10.5).text(label, 48, y);
    doc.fillColor('#111827').font('Helvetica-Bold').fontSize(10.5).text(val, pageWidth - 260, y, {
      width: 212,
      align: 'right',
    });
    doc.lineWidth(0.5).strokeColor('#E5E7EB').moveTo(48, y + 22).lineTo(pageWidth - 48, y + 22).stroke();
  });

  // Footer disclaimer
  doc.lineWidth(1).strokeColor('#E5E7EB').moveTo(48, pageHeight - 96).lineTo(pageWidth - 48, pageHeight - 96).stroke();
  doc.fillColor('#6B7280').font('Helvetica').fontSize(9.5).text(
    'Demo receipt. Test payment, no real money was charged. Not a tax invoice.',
    48,
    pageHeight - 76,
    { width: pageWidth - 96, align: 'center' }
  );

  return collectPdfBuffer(doc);
}
