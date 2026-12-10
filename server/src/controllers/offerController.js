import fs from 'fs';
import OfferLetter from '../models/OfferLetter.js';
import Candidate from '../models/Candidate.js';
import CandidateStageHistory from '../models/CandidateStageHistory.js';
import Interview from '../models/Interview.js';
import Agency from '../models/Agency.js';
import Referral from '../models/Referral.js';
import { ROLES } from '../config/constants.js';
import {
  AppError,
  asyncHandler,
  buildPagination,
  formatCurrencyINR,
  formatLongDate,
} from '../utils/helpers.js';
import { generateOfferNumber } from '../utils/idGenerator.js';
import { getCompanySettings } from '../services/settingsService.js';
import { generateOfferLetterPDF } from '../services/pdfService.js';
import { sendTemplatedEmail } from '../services/emailService.js';
import {
  notifyAgencyForCandidate,
  notifyAllHR,
  notifyReferrerForCandidate,
} from '../services/notificationService.js';
import { scheduleTwoDayJoiningReminder } from '../services/reminderService.js';
import { logAudit } from '../services/auditService.js';

function computeSalaryStructure(ctcInput, salaryInput = {}) {
  const annualCtc = Number(ctcInput || salaryInput.annualCtc || 0);
  const grossMonthly = Number(salaryInput.grossMonthly || Math.round(annualCtc / 12));
  const basic = Number(salaryInput.basic || Math.round(grossMonthly * 0.45));
  const hra = Number(salaryInput.hra || Math.round(grossMonthly * 0.2));
  const conveyance = Number(salaryInput.conveyance ?? 2000);
  const medical = Number(salaryInput.medical ?? 1500);
  const specialAllowance = Number(
    salaryInput.specialAllowance !== undefined
      ? salaryInput.specialAllowance
      : Math.max(0, grossMonthly - basic - hra - conveyance - medical)
  );
  const pfEmployer = Number(salaryInput.pfEmployer ?? Math.min(1800, Math.round(basic * 0.12)));
  const pfEmployee = Number(salaryInput.pfEmployee ?? Math.min(1800, Math.round(basic * 0.12)));
  const professionalTax = Number(salaryInput.professionalTax ?? 200);
  const netMonthly = Math.max(0, grossMonthly - pfEmployee - professionalTax);

  return {
    basic,
    hra,
    specialAllowance,
    conveyance,
    medical,
    pfEmployer,
    pfEmployee,
    professionalTax,
    grossMonthly,
    netMonthly,
    annualCtc,
  };
}

export const listOffers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = buildPagination(req.query);
  const { status, candidateId, search } = req.query;

  const filter = {};
  if (req.user.role === ROLES.AGENCY) {
    const agencyCandidates = await Candidate.find({ agencyRef: req.user.agencyRef?._id }).select('_id');
    filter.candidateRef = { $in: agencyCandidates.map((c) => c._id) };
  }

  if (status && status !== 'all') filter.status = status;
  if (candidateId) filter.candidateRef = candidateId;
  if (search && search.trim()) {
    const rx = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ candidateName: rx }, { candidateId: rx }, { offerNumber: rx }, { designation: rx }];
  }

  const [offers, total] = await Promise.all([
    OfferLetter.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('candidateRef', 'candidateId name email mobile source agencyName currentStage joiningStatus')
      .populate('approvedBy', 'name email'),
    OfferLetter.countDocuments(filter),
  ]);

  const allowAgencyDocs = req.user.role === ROLES.HR || Boolean(req.user.agencyRef?.allowSalaryDocumentView);

  const data = offers.map((o) => {
    const obj = o.toObject();
    if (!allowAgencyDocs) {
      delete obj.ctc;
      delete obj.salaryStructure;
      delete obj.pdfUrl;
      delete obj.pdfPath;
    }
    return obj;
  });

  res.json({
    success: true,
    data,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
  });
});

export const createOffer = asyncHandler(async (req, res) => {
  const {
    candidateRef,
    candidateSalutation = 'Mr./Ms.',
    designation,
    department,
    jobLocation,
    interviewDate,
    dateOfJoining,
    acceptanceDeadline,
    employmentType = 'Permanent',
    probationPeriod,
    ctc,
    salaryStructure,
    termsAndConditions,
    checklistItems,
    importantNotes,
    signatoryName,
    signatoryDesignation,
  } = req.body;

  const candidate = await Candidate.findById(candidateRef);
  if (!candidate) throw new AppError('Candidate not found.', 404);
  if (!candidate.candidateId) {
    throw new AppError('Candidate ID is required before creating an offer letter.', 400);
  }
  if (!dateOfJoining || !acceptanceDeadline || !ctc || Number(ctc) <= 0) {
    throw new AppError('Designation, Date of Joining, Acceptance Deadline, and valid CTC are required.', 400);
  }

  const settings = await getCompanySettings();
  const offerNumber = await generateOfferNumber(
    settings.offerLetterTemplate?.referencePrefix || 'AE:HRD:OL',
    new Date().getFullYear()
  );

  // Pull latest interview date automatically if not supplied
  let resolvedInterviewDate = interviewDate ? new Date(interviewDate) : null;
  if (!resolvedInterviewDate) {
    const lastInterview = await Interview.findOne({ candidateRef: candidate._id }).sort({ interviewDate: -1 });
    resolvedInterviewDate = lastInterview?.interviewDate || new Date();
  }

  const computedSalary = computeSalaryStructure(ctc, salaryStructure);

  const offer = await OfferLetter.create({
    offerNumber,
    candidateRef: candidate._id,
    candidateId: candidate.candidateId,
    candidateName: candidate.name,
    candidateSalutation,
    candidateEmail: candidate.email,
    designation: designation || candidate.applyingPosition,
    department: department || candidate.department,
    jobLocation: jobLocation || settings.offerLetterTemplate?.defaultJobLocation || 'Chennai',
    interviewDate: resolvedInterviewDate,
    offerDate: new Date(),
    dateOfJoining: new Date(dateOfJoining),
    acceptanceDeadline: new Date(acceptanceDeadline),
    employmentType,
    probationPeriod: probationPeriod || settings.offerLetterTemplate?.defaultProbationPeriod || '6 Months',
    salaryStructure: computedSalary,
    ctc: computedSalary.annualCtc,
    termsAndConditions: termsAndConditions?.length
      ? termsAndConditions
      : settings.offerLetterTemplate?.termsAndConditions || [],
    checklistItems: checklistItems?.length
      ? checklistItems
      : settings.offerLetterTemplate?.joiningChecklist || [],
    importantNotes: importantNotes?.length
      ? importantNotes
      : settings.offerLetterTemplate?.importantNotes || [],
    signatoryName: signatoryName || settings.signatoryName || 'JAISON MANICKAM, R',
    signatoryDesignation: signatoryDesignation || settings.signatoryDesignation || 'HUMAN RESOURCES',
    status: 'Pending Approval',
    version: 1,
    createdBy: req.user._id,
  });

  // Generate PDF preview right away (does NOT send email until HR explicitly approves!)
  const pdfResult = await generateOfferLetterPDF(offer);
  offer.pdfPath = pdfResult.absolutePath;
  offer.pdfUrl = pdfResult.publicUrl;
  await offer.save();

  // Move candidate to Offer Letter Generated if currently Selected
  if (candidate.currentStage === 'Selected') {
    const prevStage = candidate.currentStage;
    candidate.currentStage = 'Offer Letter Generated';
    candidate.joiningDate = offer.dateOfJoining;
    await candidate.save();

    await CandidateStageHistory.create({
      candidateRef: candidate._id,
      candidateId: candidate.candidateId,
      previousStage: prevStage,
      newStage: 'Offer Letter Generated',
      updatedBy: req.user._id,
      updatedByName: req.user.name,
      updatedByRole: req.user.role,
      remarks: `Draft offer letter ${offer.offerNumber} generated (awaiting HR approval & dispatch).`,
    });
  }

  await logAudit({
    req,
    action: 'CREATE_OFFER_LETTER',
    resourceType: 'OfferLetter',
    resourceId: offer._id,
    details: { offerNumber: offer.offerNumber, candidateId: candidate.candidateId, ctc: offer.ctc },
  });

  res.status(201).json({
    success: true,
    message: `Offer letter ${offer.offerNumber} generated and saved. Review and click "Approve & Send" when ready.`,
    data: offer,
  });
});

export const updateOffer = asyncHandler(async (req, res) => {
  const offer = await OfferLetter.findById(req.params.id);
  if (!offer) throw new AppError('Offer letter not found.', 404);

  const fields = [
    'candidateSalutation',
    'designation',
    'department',
    'jobLocation',
    'interviewDate',
    'dateOfJoining',
    'acceptanceDeadline',
    'employmentType',
    'probationPeriod',
    'termsAndConditions',
    'checklistItems',
    'importantNotes',
    'signatoryName',
    'signatoryDesignation',
  ];

  for (const f of fields) {
    if (req.body[f] !== undefined) {
      offer[f] = ['interviewDate', 'dateOfJoining', 'acceptanceDeadline'].includes(f)
        ? new Date(req.body[f])
        : req.body[f];
    }
  }

  if (req.body.ctc !== undefined || req.body.salaryStructure !== undefined) {
    const computed = computeSalaryStructure(req.body.ctc ?? offer.ctc, req.body.salaryStructure || offer.salaryStructure);
    offer.salaryStructure = computed;
    offer.ctc = computed.annualCtc;
  }

  offer.version = (offer.version || 1) + 1;
  offer.updatedBy = req.user._id;

  const pdfResult = await generateOfferLetterPDF(offer);
  offer.pdfPath = pdfResult.absolutePath;
  offer.pdfUrl = pdfResult.publicUrl;
  await offer.save();

  await logAudit({
    req,
    action: 'REGENERATE_OFFER_LETTER',
    resourceType: 'OfferLetter',
    resourceId: offer._id,
    details: { offerNumber: offer.offerNumber, version: offer.version },
  });

  res.json({ success: true, message: `Offer letter updated and regenerated (v${offer.version}).`, data: offer });
});

export const approveAndSendOffer = asyncHandler(async (req, res) => {
  const offer = await OfferLetter.findById(req.params.id);
  if (!offer) throw new AppError('Offer letter not found.', 404);

  const candidate = await Candidate.findById(offer.candidateRef);
  if (!candidate) throw new AppError('Associated candidate not found.', 404);

  // Enforce complete required fields before HR approval & sending
  if (!offer.designation || !offer.department || !offer.dateOfJoining || !offer.ctc || offer.ctc <= 0) {
    throw new AppError('All required offer details (designation, department, date of joining, CTC) must be complete before approval.', 400);
  }

  // Always regenerate fresh PDF before dispatch so latest Candidate ID & template edits are included
  const pdfResult = await generateOfferLetterPDF(offer);
  offer.pdfPath = pdfResult.absolutePath;
  offer.pdfUrl = pdfResult.publicUrl;

  offer.status = 'Sent';
  offer.approvedBy = req.user._id;
  offer.approvedAt = new Date();

  // Email the PDF offer letter to candidate with exact required subject: "Job Offer – Alpha Elevators"
  const emailLog = await sendTemplatedEmail({
    to: offer.candidateEmail,
    templateKey: 'offer_letter',
    subjectOverride: 'Job Offer – Alpha Elevators',
    variables: {
      candidateName: offer.candidateName,
      candidateId: offer.candidateId,
      offerNumber: offer.offerNumber,
      designation: offer.designation,
      department: offer.department,
      jobLocation: offer.jobLocation,
      employmentType: offer.employmentType,
      dateOfJoining: formatLongDate(offer.dateOfJoining),
      probationPeriod: offer.probationPeriod,
      ctc: formatCurrencyINR(offer.ctc),
      acceptanceDeadline: formatLongDate(offer.acceptanceDeadline),
      signatoryName: offer.signatoryName,
      signatoryDesignation: offer.signatoryDesignation,
    },
    attachments: [
      {
        filename: `Offer_Letter_${offer.candidateId}_${offer.candidateName.replace(/\s+/g, '_')}.pdf`,
        path: offer.pdfPath,
      },
    ],
    relatedCandidateRef: candidate._id,
    triggeredBy: req.user._id,
  });

  offer.emailDeliveryStatus = emailLog.status;
  offer.emailSentAt = emailLog.sentAt || new Date();
  offer.emailLogRef = emailLog._id;
  await offer.save();

  // Update candidate stage & joining date
  const prevStage = candidate.currentStage;
  if (['Selected', 'Management Interview', 'HR Interview'].includes(prevStage)) {
    candidate.currentStage = 'Offer Letter Generated';
  }
  candidate.joiningDate = offer.dateOfJoining;
  await candidate.save();

  await CandidateStageHistory.create({
    candidateRef: candidate._id,
    candidateId: candidate.candidateId,
    previousStage: prevStage,
    newStage: candidate.currentStage,
    updatedBy: req.user._id,
    updatedByName: req.user.name,
    updatedByRole: req.user.role,
    remarks: `Offer letter ${offer.offerNumber} approved by ${req.user.name} and emailed to ${offer.candidateEmail} (${emailLog.status}).`,
  });

  // CRITICAL WORKFLOW #8: Agency Notification Automation (and Employee Referral Notification!)
  if (candidate.source === 'Agency' && candidate.agencyRef) {
    const exactAgencyMsg = `Your submitted candidate ${candidate.name} has been selected by Alpha Elevators. The offer letter has been sent to the candidate's registered email address.`;

    await notifyAgencyForCandidate({
      candidate,
      title: 'Candidate Selected & Offer Letter Sent',
      message: exactAgencyMsg,
      type: 'offer_sent',
      actionUrl: '/agency/candidates',
    });

    const agency = await Agency.findById(candidate.agencyRef);
    if (agency?.email) {
      try {
        await sendTemplatedEmail({
          to: agency.email,
          templateKey: 'selection_notification',
          variables: {
            recipientName: agency.contactPerson || agency.name,
            candidateName: candidate.name,
            candidateId: candidate.candidateId,
            position: offer.designation,
            customMessage: exactAgencyMsg,
          },
          relatedCandidateRef: candidate._id,
          triggeredBy: req.user._id,
        });
      } catch (err) {
        console.error('[Offer] Failed to email agency:', err.message);
      }
    }
  } else if (candidate.source === 'Employee Referral') {
    await notifyReferrerForCandidate({
      candidate,
      title: 'Offer Letter Sent to Your Referral!',
      message: `Your referred candidate ${candidate.name} (${candidate.candidateId}) has been selected and the Offer Letter has been sent!`,
      type: 'offer_sent',
    });
    await Referral.findOneAndUpdate(
      { candidateRef: candidate._id },
      { $set: { currentStage: candidate.currentStage, rewardStatus: 'Pending' } }
    );
  }

  // Schedule 2-Day Joining Reminder automatically!
  await scheduleTwoDayJoiningReminder({
    candidate,
    offerLetter: offer,
    joiningDate: offer.dateOfJoining,
  });

  await logAudit({
    req,
    action: 'APPROVE_AND_SEND_OFFER',
    resourceType: 'OfferLetter',
    resourceId: offer._id,
    details: {
      offerNumber: offer.offerNumber,
      candidateId: candidate.candidateId,
      emailStatus: emailLog.status,
      source: candidate.source,
    },
  });

  res.json({
    success: true,
    message: `Offer ${offer.offerNumber} approved and dispatched (${emailLog.status}). ${candidate.source === 'Agency' ? 'Recruitment agency has been automatically notified.' : ''}`,
    data: offer,
  });
});

export const recordOfferAcceptance = asyncHandler(async (req, res) => {
  const { accepted = true, confirmedJoiningDate, remarks = '' } = req.body;
  const offer = await OfferLetter.findById(req.params.id);
  if (!offer) throw new AppError('Offer letter not found.', 404);

  const candidate = await Candidate.findById(offer.candidateRef);
  if (!candidate) throw new AppError('Candidate not found.', 404);

  const prevStage = candidate.currentStage;

  if (accepted) {
    offer.status = 'Accepted';
    offer.candidateAcceptedAt = new Date();
    offer.candidateResponseRemarks = remarks;
    if (confirmedJoiningDate) {
      offer.dateOfJoining = new Date(confirmedJoiningDate);
    }
    await offer.save();

    candidate.joiningDate = offer.dateOfJoining;
    candidate.currentStage = 'Joining Pending';
    candidate.joiningStatus = 'Pending';
    await candidate.save();

    // Record Offer Accepted and transition to Joining Pending
    await CandidateStageHistory.insertMany([
      {
        candidateRef: candidate._id,
        candidateId: candidate.candidateId,
        previousStage: prevStage,
        newStage: 'Offer Accepted',
        updatedBy: req.user._id,
        updatedByName: req.user.name,
        updatedByRole: req.user.role,
        remarks: remarks || `Offer ${offer.offerNumber} accepted by candidate.`,
      },
      {
        candidateRef: candidate._id,
        candidateId: candidate.candidateId,
        previousStage: 'Offer Accepted',
        newStage: 'Joining Pending',
        updatedBy: req.user._id,
        updatedByName: req.user.name,
        updatedByRole: req.user.role,
        remarks: `Joining scheduled for ${formatLongDate(offer.dateOfJoining)}. 2-day joining reminder scheduled.`,
      },
    ]);

    // Schedule/update 2-day joining reminder
    await scheduleTwoDayJoiningReminder({
      candidate,
      offerLetter: offer,
      joiningDate: offer.dateOfJoining,
    });

    // Send Offer Acceptance Acknowledgement email
    try {
      await sendTemplatedEmail({
        to: candidate.email,
        templateKey: 'offer_acceptance',
        variables: {
          candidateName: candidate.name,
          candidateId: candidate.candidateId,
          designation: offer.designation,
          dateOfJoining: formatLongDate(offer.dateOfJoining),
        },
        relatedCandidateRef: candidate._id,
        triggeredBy: req.user._id,
      });
    } catch (err) {
      console.error('[Offer] Acceptance acknowledgement email error:', err.message);
    }

    await notifyAgencyForCandidate({
      candidate,
      title: 'Candidate Accepted Offer!',
      message: `Your submitted candidate ${candidate.name} (${candidate.candidateId}) has accepted the offer. Expected Date of Joining: ${formatLongDate(offer.dateOfJoining)}.`,
      type: 'stage_change',
    });

    await notifyReferrerForCandidate({
      candidate,
      title: 'Referred Candidate Accepted Offer',
      message: `Your referred candidate ${candidate.name} has accepted the Alpha Elevators offer and is scheduled to join on ${formatLongDate(offer.dateOfJoining)}.`,
      type: 'stage_change',
    });

    if (candidate.source === 'Employee Referral') {
      await Referral.findOneAndUpdate({ candidateRef: candidate._id }, { $set: { currentStage: 'Joining Pending' } });
    }
  } else {
    offer.status = 'Declined';
    offer.candidateResponseRemarks = remarks;
    await offer.save();

    candidate.currentStage = 'Rejected';
    candidate.joiningStatus = 'Not Joining';
    await candidate.save();

    await CandidateStageHistory.create({
      candidateRef: candidate._id,
      candidateId: candidate.candidateId,
      previousStage: prevStage,
      newStage: 'Rejected',
      updatedBy: req.user._id,
      updatedByName: req.user.name,
      updatedByRole: req.user.role,
      remarks: `Candidate declined offer ${offer.offerNumber}. ${remarks}`.trim(),
    });
  }

  await logAudit({
    req,
    action: accepted ? 'RECORD_OFFER_ACCEPTED' : 'RECORD_OFFER_DECLINED',
    resourceType: 'OfferLetter',
    resourceId: offer._id,
    details: { offerNumber: offer.offerNumber, joiningDate: offer.dateOfJoining },
  });

  res.json({
    success: true,
    message: accepted
      ? 'Offer acceptance recorded, candidate moved to Joining Pending, and 2-day joining reminder scheduled.'
      : 'Offer marked as declined.',
    data: offer,
  });
});

export const downloadOfferPdf = asyncHandler(async (req, res) => {
  const offer = await OfferLetter.findById(req.params.id).populate('candidateRef', 'agencyRef');
  if (!offer) throw new AppError('Offer letter not found.', 404);

  if (req.user.role === ROLES.AGENCY) {
    const ownsCandidate = String(offer.candidateRef?.agencyRef) === String(req.user.agencyRef?._id);
    if (!ownsCandidate || !req.user.agencyRef?.allowSalaryDocumentView) {
      throw new AppError(
        'Forbidden: Confidential offer documents are restricted unless HR explicitly enables document access for your agency.',
        403
      );
    }
  } else if (req.user.role !== ROLES.HR) {
    throw new AppError('Forbidden: You do not have access to this offer letter PDF.', 403);
  }

  if (req.query.refresh === 'true' || !offer.pdfPath || !fs.existsSync(offer.pdfPath)) {
    const pdfResult = await generateOfferLetterPDF(offer);
    offer.pdfPath = pdfResult.absolutePath;
    offer.pdfUrl = pdfResult.publicUrl;
    await offer.save();
  }

  const downloadFileId = String(offer.candidateId || offer.offerNumber || 'Offer_Letter').replace(/[^a-zA-Z0-9_-]/g, '_');
  res.removeHeader('X-Frame-Options');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `${req.query.download === 'true' ? 'attachment' : 'inline'}; filename="Offer_Letter_${downloadFileId}.pdf"`
  );
  fs.createReadStream(offer.pdfPath).pipe(res);
});
