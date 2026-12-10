import fs from 'fs';
import path from 'path';
import PDFDocument from 'pdfkit';
import { fileURLToPath } from 'url';
import { getCompanySettings } from './settingsService.js';
import { UPLOADS_ROOT } from './storageService.js';
import { formatCurrencyINR, formatLongDate } from '../utils/helpers.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ASSETS_DIR = path.resolve(__dirname, '../../assets');

function resolveImagePath(urlOrRelative, fallbackFile) {
  if (urlOrRelative && urlOrRelative.startsWith('/uploads/')) {
    const candidate = path.join(UPLOADS_ROOT, urlOrRelative.replace(/^\/uploads\//, ''));
    if (fs.existsSync(candidate)) return candidate;
  }
  const fb = path.join(ASSETS_DIR, fallbackFile);
  return fs.existsSync(fb) ? fb : null;
}

function drawFooterAndRibbon(doc, settings) {
  const pageWidth = doc.page.width; // 595.28 for A4
  const pageHeight = doc.page.height; // 841.89 for A4
  const footerTop = pageHeight - 86;

  doc.save();
  // Divider line with centered ALPHA ELEVATORS text
  const titleText = settings.companyName || 'ALPHA ELEVATORS';
  doc.font('Helvetica-Bold').fontSize(10.5).fillColor('#0F172A');
  const titleW = doc.widthOfString(titleText);
  const centerX = pageWidth / 2;
  const lineY = footerTop + 5;

  doc
    .strokeColor('#CBD5E1')
    .lineWidth(0.8)
    .moveTo(42, lineY)
    .lineTo(centerX - titleW / 2 - 10, lineY)
    .stroke()
    .moveTo(centerX + titleW / 2 + 10, lineY)
    .lineTo(pageWidth - 42, lineY)
    .stroke();

  doc.text(titleText, centerX - titleW / 2, footerTop - 1, { width: titleW, align: 'center', lineBreak: false });

  // 3 columns of corporate details
  const infoY = footerTop + 16;
  doc.font('Helvetica-Bold').fontSize(6.8).fillColor('#1E293B');
  doc.text(settings.legalName || 'RANALPHA ELEVATORS PRIVATE LIMITED', 48, infoY, { width: 205, lineBreak: false });
  doc.font('Helvetica').fontSize(6.8).fillColor('#334155');
  doc.text(settings.address || '99, A-Block, Annanagar, Anna Nagar East, Chennai 600 102.', 48, infoY + 10, {
    width: 205,
    lineGap: 1.5,
  });

  // Middle column: website, email, phone
  doc.fillColor('#0891B2').font('Helvetica-Bold').fontSize(6.8);
  doc.text('•', 268, infoY, { lineBreak: false });
  doc.text('•', 268, infoY + 10, { lineBreak: false });
  doc.text('•', 268, infoY + 20, { lineBreak: false });
  doc.fillColor('#334155').font('Helvetica').fontSize(6.8);
  doc.text(settings.website || 'www.alphaelevators.in', 277, infoY, { width: 130, lineBreak: false });
  doc.text(settings.email || 'info@alphaelevators.in', 277, infoY + 10, { width: 130, lineBreak: false });
  doc.text(settings.phone || '+91 8015129224', 277, infoY + 20, { width: 130, lineBreak: false });

  // Right column: GSTIN & CIN
  doc.fillColor('#0891B2').font('Helvetica-Bold').fontSize(6.8);
  doc.text('GSTIN', 418, infoY + 2, { lineBreak: false });
  doc.text('CIN', 418, infoY + 13, { lineBreak: false });
  doc.fillColor('#334155').font('Helvetica').fontSize(6.8);
  doc.text(`- ${settings.gstin || '33AAOCR4869B1Z7'}`, 445, infoY + 2, { width: 112, lineBreak: false });
  doc.text(`- ${settings.cin || 'U46593TN2025PTC178816'}`, 445, infoY + 13, { width: 112, lineBreak: false });

  // Multi-tone geometric ribbon at very bottom (faithful to Alpha Elevators PDF)
  const ribbonH = 16;
  const ribbonY = pageHeight - ribbonH;
  const segments = [
    { x1: 0, x2: 120, color: '#D6ECEF' },
    { x1: 108, x2: 235, color: '#8ED7DF' },
    { x1: 223, x2: 365, color: '#45BFC8' },
    { x1: 353, x2: 485, color: '#1E8FA0' },
    { x1: 473, x2: pageWidth + 10, color: '#155E75' },
  ];

  for (const seg of segments) {
    doc
      .fillColor(seg.color)
      .polygon(
        [seg.x1, ribbonY],
        [seg.x2, ribbonY],
        [seg.x2 - 14, pageHeight],
        [seg.x1 - 14, pageHeight]
      )
      .fill();
  }

  doc.restore();
}

function drawHeaderAndWatermark(doc, settings) {
  const logoPath = resolveImagePath(settings.logoDarkUrl, 'alpha-logo-dark.png');
  const wmPath = resolveImagePath(null, 'alpha-logo-watermark.png');

  if (wmPath) {
    doc.save();
    doc.image(wmPath, (doc.page.width - 340) / 2, (doc.page.height - 80) / 2 - 20, { width: 340 });
    doc.restore();
  }

  if (logoPath) {
    try {
      doc.image(logoPath, 46, 26, { width: 155 });
    } catch {
      doc.font('Helvetica-Bold').fontSize(16).fillColor('#0F2942').text(settings.companyName || 'ALPHA ELEVATORS', 46, 30);
    }
  } else {
    doc.font('Helvetica-Bold').fontSize(16).fillColor('#0F2942').text(settings.companyName || 'ALPHA ELEVATORS', 46, 30);
  }
}

export async function generateOfferLetterPDF(offer) {
  const settings = await getCompanySettings();
  const offersDir = path.join(UPLOADS_ROOT, 'offers');
  fs.mkdirSync(offersDir, { recursive: true });

  const safeRef = String(offer.offerNumber || 'OFFER').replace(/[^a-zA-Z0-9_-]/g, '_');
  const fileName = `${safeRef}_v${offer.version || 1}_${Date.now()}.pdf`;
  const absolutePath = path.join(offersDir, fileName);
  const publicUrl = `/uploads/offers/${fileName}`;

  await new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margins: { top: 36, bottom: 36, left: 50, right: 50 },
      info: {
        Title: `Offer Letter - ${offer.candidateName} (${offer.offerNumber})`,
        Author: settings.companyName || 'ALPHA ELEVATORS',
        Subject: `Job Offer – ${offer.designation}`,
      },
    });

    const stream = fs.createWriteStream(absolutePath);
    doc.pipe(stream);

    // ================= PAGE 1: OFFER LETTER =================
    drawHeaderAndWatermark(doc, settings);

    let y = 84;
    const leftX = 50;
    const contentW = doc.page.width - 100;

    // Reference No & Candidate ID on same row
    doc.font('Helvetica-Bold').fontSize(10).fillColor('#0F172A');
    doc.text(offer.offerNumber, leftX, y, { width: contentW / 2 });
    doc.font('Helvetica-Bold').fontSize(9.5).fillColor('#0E7490');
    doc.text(`Candidate ID: ${offer.candidateId}`, leftX + contentW / 2, y, {
      width: contentW / 2,
      align: 'right',
    });

    y += 18;
    doc.font('Helvetica-Bold').fontSize(10).fillColor('#0F172A');
    doc.text(`Dated: ${formatLongDate(offer.offerDate || new Date())}`, leftX, y);

    y += 20;
    const salutationPrefix = offer.candidateSalutation ? `${offer.candidateSalutation} ` : '';
    doc.font('Helvetica-Bold').fontSize(10.5).fillColor('#0F172A');
    doc.text(`${salutationPrefix}${offer.candidateName}`, leftX, y);

    // Body Paragraph 1 (matching Alpha Elevators attached PDF)
    y += 20;
    const interviewDateStr = formatLongDate(offer.interviewDate || offer.offerDate || new Date());
    doc.font('Helvetica').fontSize(9.8).fillColor('#1E293B');
    doc
      .text('With reference to the discussions we had with you on ', leftX, y, { continued: true, width: contentW, lineGap: 3 })
      .font('Helvetica-Bold').text(interviewDateStr, { continued: true })
      .font('Helvetica').text(', we are pleased to offer you employment as ', { continued: true })
      .font('Helvetica-Bold').text(`'${offer.designation}'`, { continued: true })
      .font('Helvetica').text(` in the `, { continued: true })
      .font('Helvetica-Bold').text(offer.department, { continued: true })
      .font('Helvetica').text(' department on ', { continued: true })
      .font('Helvetica-Bold').text(offer.employmentType || 'Permanent', { continued: true })
      .font('Helvetica').text(` basis in ${settings.companyName || 'Alpha Elevators'}, located at `, { continued: true })
      .font('Helvetica-Bold').text(`${offer.jobLocation || 'Chennai'}.`);

    // Paragraph 2: Compensation & Probation
    y = doc.y + 10;
    const compText =
      settings.offerLetterTemplate?.compensationParagraph ||
      'Pertaining to your compensation and benefits, a detailed standard break-up along with your entitlements is enclosed below and shall also be handed over to you post completion of your joining and induction.';
    doc.font('Helvetica').fontSize(9.8).fillColor('#1E293B').text(compText, leftX, y, { width: contentW, lineGap: 2.5 });

    // Compact Compensation & Terms Summary Table
    y = doc.y + 9;
    const sal = offer.salaryStructure || {};
    const ctc = Number(offer.ctc || sal.annualCtc || 0);
    const grossMonthly = Number(sal.grossMonthly || Math.round(ctc / 12));
    const basic = Number(sal.basic || Math.round(grossMonthly * 0.45));
    const hra = Number(sal.hra || Math.round(grossMonthly * 0.2));
    const special = Number(sal.specialAllowance || Math.max(0, grossMonthly - basic - hra - (sal.conveyance || 0) - (sal.medical || 0)));

    const tableHeaderH = 20;
    const rowH = 18;
    const col1W = 165;
    const col2W = 82;
    const col3W = 165;
    const col4W = contentW - col1W - col2W - col3W;

    // Header row
    doc.rect(leftX, y, contentW, tableHeaderH).fillAndStroke('#0F2942', '#0F2942');
    doc.font('Helvetica-Bold').fontSize(8.5).fillColor('#FFFFFF');
    doc.text('Compensation Component', leftX + 6, y + 6, { width: col1W - 8 });
    doc.text('Monthly', leftX + col1W + 4, y + 6, { width: col2W - 8, align: 'right' });
    doc.text('Employment Terms', leftX + col1W + col2W + 8, y + 6, { width: col3W - 8 });
    doc.text('Details', leftX + col1W + col2W + col3W + 4, y + 6, { width: col4W - 8, align: 'right' });

    const compRows = [
      ['Basic Salary', formatCurrencyINR(basic), 'Employment Type', offer.employmentType || 'Permanent'],
      ['House Rent Allowance (HRA)', formatCurrencyINR(hra), 'Probation Period', offer.probationPeriod || '6 Months'],
      ['Special & Other Allowances', formatCurrencyINR(special + Number(sal.conveyance || 0) + Number(sal.medical || 0)), 'Work Location', offer.jobLocation || 'Chennai'],
      ['Gross Monthly Emoluments', formatCurrencyINR(grossMonthly), 'Annual CTC', formatCurrencyINR(ctc)],
    ];

    y += tableHeaderH;
    compRows.forEach((row, idx) => {
      const isSummary = idx === compRows.length - 1;
      doc.rect(leftX, y, contentW, rowH).fillAndStroke(isSummary ? '#E0F2FE' : idx % 2 === 0 ? '#FFFFFF' : '#F8FAFC', '#CBD5E1');
      doc.font(isSummary ? 'Helvetica-Bold' : 'Helvetica').fontSize(8.3).fillColor('#0F172A');
      doc.text(row[0], leftX + 6, y + 5, { width: col1W - 8 });
      doc.text(row[1], leftX + col1W + 4, y + 5, { width: col2W - 8, align: 'right' });
      doc.text(row[2], leftX + col1W + col2W + 8, y + 5, { width: col3W - 8 });
      doc.font('Helvetica-Bold').text(row[3], leftX + col1W + col2W + col3W + 4, y + 5, { width: col4W - 8, align: 'right' });
      y += rowH;
    });

    // Paragraph 3: Joining Commitment
    y += 11;
    doc.font('Helvetica').fontSize(9.8).fillColor('#1E293B')
      .text('The above offer is issued based on the commitment given by you that you will join Alpha Elevators India on or before ', leftX, y, {
        continued: true,
        width: contentW,
        lineGap: 2.5,
      })
      .font('Helvetica-Bold')
      .text(`${formatLongDate(offer.dateOfJoining)}.`);

    // Terms & Conditions paragraphs
    const terms =
      offer.termsAndConditions?.length
        ? offer.termsAndConditions
        : settings.offerLetterTemplate?.termsAndConditions || [];

    for (const term of terms) {
      y = doc.y + 8;
      doc.font('Helvetica').fontSize(9.5).fillColor('#1E293B').text(term, leftX, y, {
        width: contentW,
        lineGap: 2.5,
      });
    }

    // Acceptance Deadline Paragraph
    y = doc.y + 9;
    doc.font('Helvetica').fontSize(9.6).fillColor('#1E293B')
      .text('You are requested to send your acceptance of this offer, by signing below and forwarding to us the duplicate copy of this letter not later than ', leftX, y, {
        continued: true,
        width: contentW,
        lineGap: 2.5,
      })
      .font('Helvetica-Bold')
      .text(`${formatLongDate(offer.acceptanceDeadline)}.`);

    y = doc.y + 8;
    doc.font('Helvetica').fontSize(9.6).fillColor('#1E293B').text(
      `On behalf of ${settings.companyName || 'Alpha Elevators'}, I would like to welcome you and look forward to having you join us, at the earliest.`,
      leftX,
      y,
      { width: contentW, lineGap: 2.5 }
    );

    // Signatory
    y = doc.y + 12;
    doc.font('Helvetica-Bold').fontSize(10).fillColor('#0F172A').text('Best Wishes,', leftX, y);

    y += 28;
    doc.font('Helvetica-Bold').fontSize(10).fillColor('#0F172A')
      .text(offer.signatoryName || settings.signatoryName || 'JAISON MANICKAM, R', leftX, y);
    y += 14;
    doc.font('Helvetica-Bold').fontSize(9.5).fillColor('#0F172A')
      .text(offer.signatoryDesignation || settings.signatoryDesignation || 'HUMAN RESOURCES', leftX, y);

    // Divider line + Candidate Acceptance Block
    y += 16;
    doc.strokeColor('#0F172A').lineWidth(1.2).moveTo(leftX, y).lineTo(leftX + contentW, y).stroke();

    y += 9;
    doc.font('Helvetica').fontSize(9.6).fillColor('#1E293B').text(
      `I accept the employment with ${settings.companyName || 'Alpha Elevators'}, on the basis of the above letter and will be starting on ................................................ (Date)`,
      leftX,
      y,
      { width: contentW, lineGap: 3 }
    );

    y = doc.y + 24;
    doc.font('Helvetica-Bold').fontSize(10).fillColor('#0F172A').text(`(${offer.candidateName})`, leftX, y);

    drawFooterAndRibbon(doc, settings);

    // ================= PAGE 2: JOINING DOCUMENTS CHECKLIST =================
    doc.addPage();
    drawHeaderAndWatermark(doc, settings);

    let y2 = 86;
    doc.font('Helvetica-Bold').fontSize(11.5).fillColor('#0F172A').text(
      'Documents required to be submitted to HR on the date of joining',
      leftX,
      y2,
      { width: contentW, align: 'center' }
    );

    y2 += 24;
    const snoW = 54;
    const credW = contentW - snoW;

    // Table Header
    doc.rect(leftX, y2, snoW, 24).fillAndStroke('#D9D9D9', '#334155');
    doc.rect(leftX + snoW, y2, credW, 24).fillAndStroke('#D9D9D9', '#334155');
    doc.font('Helvetica-Bold').fontSize(9.8).fillColor('#0F172A');
    doc.text('S.No', leftX, y2 + 7, { width: snoW, align: 'center' });
    doc.text('List of Credentials', leftX + snoW, y2 + 7, { width: credW, align: 'center' });
    y2 += 24;

    const checklist =
      offer.checklistItems?.length
        ? offer.checklistItems
        : settings.offerLetterTemplate?.joiningChecklist || [];

    doc.font('Helvetica').fontSize(9.4).fillColor('#0F172A');
    checklist.forEach((item, index) => {
      const textH = doc.heightOfString(item, { width: credW - 16, lineGap: 2 });
      const cellH = Math.max(24, textH + 12);
      doc.rect(leftX, y2, snoW, cellH).stroke('#475569');
      doc.rect(leftX + snoW, y2, credW, cellH).stroke('#475569');
      doc.text(String(index + 1), leftX, y2 + (cellH - 10) / 2, { width: snoW, align: 'center' });
      doc.text(item, leftX + snoW + 8, y2 + 6, { width: credW - 16, lineGap: 2 });
      y2 += cellH;
    });

    // Important Note Section
    y2 += 18;
    doc.font('Helvetica-Bold').fontSize(10.5).fillColor('#0F172A').text('Important Note:', leftX, y2, { underline: true });
    y2 += 18;

    const notes =
      offer.importantNotes?.length
        ? offer.importantNotes
        : settings.offerLetterTemplate?.importantNotes || [];

    doc.font('Helvetica-Bold').fontSize(9.6).fillColor('#0F172A');
    notes.forEach((note) => {
      const textH = doc.heightOfString(note, { width: contentW - 16, lineGap: 2.5 });
      const boxH = Math.max(30, textH + 14);
      doc.rect(leftX, y2, contentW, boxH).stroke('#334155');
      doc.text(note, leftX + 8, y2 + 7, { width: contentW - 16, lineGap: 2.5 });
      y2 += boxH;
    });

    drawFooterAndRibbon(doc, settings);

    doc.end();
    stream.on('finish', resolve);
    stream.on('error', reject);
  });

  return { absolutePath, publicUrl, fileName };
}
