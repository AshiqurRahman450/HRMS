import Candidate from '../models/Candidate.js';
import CandidateStageHistory from '../models/CandidateStageHistory.js';
import Interview from '../models/Interview.js';
import OfferLetter from '../models/OfferLetter.js';
import Onboarding from '../models/Onboarding.js';
import Reminder from '../models/Reminder.js';
import Referral from '../models/Referral.js';
import Agency from '../models/Agency.js';
import Employee from '../models/Employee.js';
import { PIPELINE_STAGES, ROLES } from '../config/constants.js';
import {
  AppError,
  asyncHandler,
  buildPagination,
  formatLongDate,
  normalizeEmail,
  normalizeMobile,
} from '../utils/helpers.js';
import { generateCandidateId } from '../utils/idGenerator.js';
import { finalizeUploadedFile } from '../services/storageService.js';
import {
  notifyAgencyForCandidate,
  notifyAllHR,
  notifyReferrerForCandidate,
} from '../services/notificationService.js';
import { sendTemplatedEmail } from '../services/emailService.js';
import { logAudit } from '../services/auditService.js';
import { getCompanySettings } from '../services/settingsService.js';

function sanitizeCandidateForRole(candidateDoc, user) {
  const c = candidateDoc.toObject ? candidateDoc.toObject() : { ...candidateDoc };
  if (user.role === ROLES.AGENCY) {
    const canViewSalary = Boolean(user.agencyRef?.allowSalaryDocumentView);
    if (!canViewSalary) {
      delete c.currentSalary;
      delete c.expectedSalary;
    }
    delete c.hrRemarks;
  } else if (user.role === ROLES.EMPLOYEE) {
    delete c.currentSalary;
    delete c.expectedSalary;
    delete c.hrRemarks;
  }
  return c;
}

export const listCandidates = asyncHandler(async (req, res) => {
  const { page, limit, skip } = buildPagination(req.query);
  const { search, stage, source, department, agencyId, duplicatesOnly, joiningStatus } = req.query;

  const filter = {};

  // Strict backend ownership enforcement
  if (req.user.role === ROLES.AGENCY) {
    if (!req.user.agencyRef?._id) {
      throw new AppError('Agency account is not linked to an agency profile.', 403);
    }
    filter.agencyRef = req.user.agencyRef._id;
    filter.source = 'Agency';
  } else if (req.user.role === ROLES.EMPLOYEE) {
    filter.referredByUserRef = req.user._id;
    filter.source = 'Employee Referral';
  }

  if (stage && stage !== 'all') {
    const stages = String(stage)
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    filter.currentStage = stages.length > 1 ? { $in: stages } : stages[0];
  }
  if (source && source !== 'all' && req.user.role === ROLES.HR) filter.source = source;
  if (department && department !== 'all') filter.department = department;
  if (agencyId && req.user.role === ROLES.HR) filter.agencyRef = agencyId;
  if (joiningStatus && joiningStatus !== 'all') filter.joiningStatus = joiningStatus;
  if (duplicatesOnly === 'true' && req.user.role === ROLES.HR) {
    filter.isDuplicateFlagged = true;
    filter.duplicateResolution = 'Pending Review';
  }

  if (search && search.trim()) {
    const rx = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [
      { name: rx },
      { email: rx },
      { mobile: rx },
      { candidateId: rx },
      { jobId: rx },
      { applyingPosition: rx },
      { agencyName: rx },
      { referredByName: rx },
    ];
  }

  const [candidates, total] = await Promise.all([
    Candidate.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('agencyRef', 'agencyCode name')
      .populate('referredByEmployeeRef', 'employeeId fullName')
      .populate('duplicateOfCandidateRef', 'candidateId name email mobile currentStage source'),
    Candidate.countDocuments(filter),
  ]);

  // Enrich with latest offer status for agency/HR tracking views
  const candIds = candidates.map((c) => c._id);
  const offers = await OfferLetter.find({ candidateRef: { $in: candIds } })
    .sort({ createdAt: -1 })
    .select('candidateRef offerNumber status emailDeliveryStatus emailSentAt candidateAcceptedAt dateOfJoining');

  const offerMap = new Map();
  for (const o of offers) {
    const key = String(o.candidateRef);
    if (!offerMap.has(key)) offerMap.set(key, o);
  }

  const data = candidates.map((c) => {
    const clean = sanitizeCandidateForRole(c, req.user);
    const latestOffer = offerMap.get(String(c._id));
    clean.offerSummary = latestOffer
      ? {
          offerNumber: latestOffer.offerNumber,
          status: latestOffer.status,
          emailDeliveryStatus: latestOffer.emailDeliveryStatus,
          emailSentAt: latestOffer.emailSentAt,
          candidateAcceptedAt: latestOffer.candidateAcceptedAt,
          dateOfJoining: latestOffer.dateOfJoining,
        }
      : null;
    return clean;
  });

  res.json({
    success: true,
    data,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
  });
});

export const getCandidateById = asyncHandler(async (req, res) => {
  const candidate = await Candidate.findById(req.params.id)
    .populate('agencyRef', 'agencyCode name contactPerson email phone allowSalaryDocumentView')
    .populate('referredByEmployeeRef', 'employeeId fullName designation department')
    .populate('duplicateOfCandidateRef', 'candidateId name email mobile currentStage source applicationDate')
    .populate('convertedEmployeeRef', 'employeeId fullName designation department status dateOfJoining');

  if (!candidate) {
    throw new AppError('Candidate not found.', 404);
  }

  // Ownership checks
  if (req.user.role === ROLES.AGENCY) {
    if (!candidate.agencyRef || String(candidate.agencyRef._id) !== String(req.user.agencyRef?._id)) {
      throw new AppError('Forbidden: You can only view candidates submitted by your agency.', 403);
    }
  } else if (req.user.role === ROLES.EMPLOYEE) {
    if (String(candidate.referredByUserRef) !== String(req.user._id)) {
      throw new AppError('Forbidden: You can only view candidates you referred.', 403);
    }
  }

  const [history, interviews, offers, onboarding, reminders] = await Promise.all([
    CandidateStageHistory.find({ candidateRef: candidate._id }).sort({ changedAt: -1 }),
    Interview.find({ candidateRef: candidate._id }).sort({ interviewDate: -1, createdAt: -1 }),
    OfferLetter.find({ candidateRef: candidate._id }).sort({ version: -1, createdAt: -1 }),
    req.user.role === ROLES.HR ? Onboarding.findOne({ candidateRef: candidate._id }) : Promise.resolve(null),
    req.user.role === ROLES.HR ? Reminder.find({ candidateRef: candidate._id }).sort({ createdAt: -1 }) : Promise.resolve([]),
  ]);

  const cleanCandidate = sanitizeCandidateForRole(candidate, req.user);

  // Filter confidential offer fields for agencies without permission
  let visibleOffers = offers;
  if (req.user.role === ROLES.AGENCY) {
    const allowDocs = Boolean(req.user.agencyRef?.allowSalaryDocumentView);
    visibleOffers = offers.map((o) => {
      const obj = o.toObject();
      if (!allowDocs) {
        delete obj.ctc;
        delete obj.salaryStructure;
        delete obj.pdfUrl;
        delete obj.pdfPath;
      }
      return obj;
    });
  } else if (req.user.role === ROLES.EMPLOYEE) {
    visibleOffers = offers.map((o) => ({
      _id: o._id,
      status: o.status,
      emailDeliveryStatus: o.emailDeliveryStatus,
      dateOfJoining: o.dateOfJoining,
    }));
  }

  // Filter interview feedback for agencies/employees
  const visibleInterviews =
    req.user.role === ROLES.HR
      ? interviews
      : interviews.map((iv) => {
          const obj = iv.toObject();
          if (req.user.role === ROLES.AGENCY && !obj.shareFeedbackWithAgency) {
            obj.remarks = 'Feedback restricted by HR';
            delete obj.technicalRating;
            delete obj.communicationRating;
            delete obj.overallRating;
          }
          if (req.user.role === ROLES.EMPLOYEE) {
            delete obj.remarks;
            delete obj.technicalRating;
            delete obj.communicationRating;
            delete obj.overallRating;
          }
          return obj;
        });

  res.json({
    success: true,
    data: {
      candidate: cleanCandidate,
      history,
      interviews: visibleInterviews,
      offers: visibleOffers,
      onboarding,
      reminders,
    },
  });
});

export const createCandidate = asyncHandler(async (req, res) => {
  const {
    name,
    mobile,
    email,
    location,
    qualification,
    experience,
    currentCompany,
    currentSalary,
    expectedSalary,
    jobId,
    applyingPosition,
    department,
    source: requestedSource,
    agencyId,
    referredByEmployeeId,
    hrRemarks,
    allowDuplicateOverride,
  } = req.body;

  if (!name || !mobile || !email || !location || !qualification || !applyingPosition || !department) {
    throw new AppError(
      'Missing required candidate fields: name, mobile, email, location, qualification, applyingPosition, and department are required.',
      400
    );
  }

  const normalizedEmail = normalizeEmail(email);
  const normMobile = normalizeMobile(mobile);
  if (normMobile.length < 10) {
    throw new AppError('Please provide a valid mobile number (at least 10 digits).', 400);
  }

  // Duplicate check by email or normalized mobile
  const existingDuplicate = await Candidate.findOne({
    $or: [{ email: normalizedEmail }, { normalizedMobile: normMobile }],
    duplicateResolution: { $ne: 'Merged' },
  }).select('candidateId name email mobile currentStage source agencyName referredByName applicationDate');

  let isDuplicateFlagged = false;
  let duplicateOfCandidateRef = null;
  let duplicateResolution = 'None';

  if (existingDuplicate) {
    const canOverride = req.user.role === ROLES.HR && (allowDuplicateOverride === 'true' || allowDuplicateOverride === true);
    if (!canOverride) {
      return res.status(409).json({
        success: false,
        code: 'DUPLICATE_CANDIDATE',
        message:
          req.user.role === ROLES.HR
            ? `A candidate with this email or mobile already exists (${existingDuplicate.name}${existingDuplicate.candidateId ? ` – ${existingDuplicate.candidateId}` : ''}). You may review the existing record or submit with duplicate override for HR resolution.`
            : 'A candidate with this email address or mobile number already exists in the Alpha Elevators recruitment system.',
        duplicate:
          req.user.role === ROLES.HR
            ? existingDuplicate
            : {
                currentStage: existingDuplicate.currentStage,
                applicationDate: existingDuplicate.applicationDate,
              },
      });
    }
    isDuplicateFlagged = true;
    duplicateOfCandidateRef = existingDuplicate._id;
    duplicateResolution = 'Pending Review';
  }

  // Automatically determine & enforce source based on logged-in portal
  let source = 'Direct Walk-in';
  let agencyRef = null;
  let agencyName = '';
  let referredByEmployeeRef = null;
  let referredByUserRef = null;
  let referredByName = '';

  if (req.user.role === ROLES.AGENCY) {
    const agency = await Agency.findById(req.user.agencyRef?._id);
    if (!agency || agency.status !== 'Active') {
      throw new AppError('Your recruitment agency account is inactive.', 403);
    }
    source = 'Agency';
    agencyRef = agency._id;
    agencyName = agency.name;
  } else if (req.user.role === ROLES.EMPLOYEE) {
    const emp = req.user.employeeRef?._id ? await Employee.findById(req.user.employeeRef._id) : null;
    source = 'Employee Referral';
    referredByEmployeeRef = emp?._id || null;
    referredByUserRef = req.user._id;
    referredByName = emp?.fullName || req.user.name;
  } else {
    // HR can specify Direct Walk-in, Agency, or Employee Referral
    source = requestedSource || 'Direct Walk-in';
    if (source === 'Agency' && agencyId) {
      const agency = await Agency.findById(agencyId);
      if (!agency) throw new AppError('Selected recruitment agency not found.', 400);
      agencyRef = agency._id;
      agencyName = agency.name;
    } else if (source === 'Employee Referral' && referredByEmployeeId) {
      const emp = await Employee.findById(referredByEmployeeId);
      if (!emp) throw new AppError('Selected referring employee not found.', 400);
      referredByEmployeeRef = emp._id;
      referredByUserRef = emp.userRef || null;
      referredByName = emp.fullName;
    }
  }

  // Handle optional resume upload
  let resumeData = {};
  if (req.file) {
    resumeData = await finalizeUploadedFile(req.file, 'resumes');
  }

  // CRITICAL: Do NOT generate candidateId on initial submission! Only on New Application -> Screening!
  const candidate = await Candidate.create({
    name: name.trim(),
    mobile: mobile.trim(),
    normalizedMobile: normMobile,
    email: normalizedEmail,
    location: location.trim(),
    qualification: qualification.trim(),
    experience: Number(experience || 0),
    currentCompany: (currentCompany || '').trim(),
    currentSalary: Number(currentSalary || 0),
    expectedSalary: Number(expectedSalary || 0),
    jobId: (jobId || '').trim(),
    applyingPosition: applyingPosition.trim(),
    department: department.trim(),
    resume: resumeData,
    source,
    agencyRef,
    agencyName,
    referredByEmployeeRef,
    referredByUserRef,
    referredByName,
    applicationDate: new Date(),
    currentStage: 'New Application',
    hrRemarks: req.user.role === ROLES.HR ? (hrRemarks || '').trim() : '',
    isDuplicateFlagged,
    duplicateOfCandidateRef,
    duplicateResolution,
    createdBy: req.user._id,
  });

  // Record initial stage history
  await CandidateStageHistory.create({
    candidateRef: candidate._id,
    previousStage: null,
    newStage: 'New Application',
    updatedBy: req.user._id,
    updatedByName: req.user.name,
    updatedByRole: req.user.role,
    remarks: `Candidate submitted via ${source}${agencyName ? ` (${agencyName})` : ''}${referredByName ? ` (Referred by ${referredByName})` : ''}.`,
  });

  // Create Referral record if Employee Referral
  if (source === 'Employee Referral' && referredByUserRef) {
    const settings = await getCompanySettings();
    await Referral.create({
      candidateRef: candidate._id,
      employeeRef: referredByEmployeeRef,
      referredByUserRef,
      referredByName,
      candidateName: candidate.name,
      candidateEmail: candidate.email,
      candidateMobile: candidate.mobile,
      applyingPosition: candidate.applyingPosition,
      department: candidate.department,
      currentStage: 'New Application',
      rewardAmount: settings.referralPolicy?.enabled ? settings.referralPolicy.rewardAmount || 0 : 0,
      rewardStatus: 'Not Eligible',
    });

    await notifyReferrerForCandidate({
      candidate,
      title: 'Referral Received',
      message: `Thank you! Your referral for ${candidate.name} (${candidate.applyingPosition}) has been received by Alpha Elevators HR.`,
      type: 'employee_referral',
    });
  }

  // Notify HR & Agency
  if (source === 'Agency') {
    await notifyAllHR({
      title: 'New Agency Candidate Submission',
      message: `${agencyName} submitted ${candidate.name} for ${candidate.applyingPosition} (${candidate.department}).`,
      type: 'agency_submission',
      relatedCandidateRef: candidate._id,
      actionUrl: `/hr/candidates/${candidate._id}`,
    });
    await notifyAgencyForCandidate({
      candidate,
      title: 'Candidate Application Received',
      message: `Your submission for ${candidate.name} (${candidate.applyingPosition}) has been received by Alpha Elevators.`,
      type: 'agency_submission',
    });
  } else if (source === 'Employee Referral') {
    await notifyAllHR({
      title: 'New Employee Referral Received',
      message: `${referredByName} referred ${candidate.name} for ${candidate.applyingPosition} (${candidate.department}).`,
      type: 'employee_referral',
      relatedCandidateRef: candidate._id,
      actionUrl: `/hr/candidates/${candidate._id}`,
    });
  } else {
    await notifyAllHR({
      title: 'New Direct Walk-in Candidate',
      message: `${candidate.name} added for ${candidate.applyingPosition} (${candidate.department}).`,
      type: 'new_candidate',
      relatedCandidateRef: candidate._id,
      actionUrl: `/hr/candidates/${candidate._id}`,
    });
  }

  // Send Candidate Application Acknowledgement email
  try {
    await sendTemplatedEmail({
      to: candidate.email,
      templateKey: 'application_acknowledgement',
      variables: {
        candidateName: candidate.name,
        position: candidate.applyingPosition,
        department: candidate.department,
        applicationDate: formatLongDate(candidate.applicationDate),
      },
      relatedCandidateRef: candidate._id,
      triggeredBy: req.user._id,
    });
  } catch (err) {
    console.error('[Candidate] Acknowledgement email error:', err.message);
  }

  await logAudit({
    req,
    action: 'CREATE_CANDIDATE',
    resourceType: 'Candidate',
    resourceId: candidate._id,
    details: { name: candidate.name, source, position: candidate.applyingPosition, isDuplicateFlagged },
  });

  res.status(201).json({
    success: true,
    message: isDuplicateFlagged
      ? 'Candidate created and flagged for HR duplicate review.'
      : 'Candidate submitted successfully.',
    data: sanitizeCandidateForRole(candidate, req.user),
  });
});

export const updateCandidate = asyncHandler(async (req, res) => {
  const candidate = await Candidate.findById(req.params.id);
  if (!candidate) throw new AppError('Candidate not found.', 404);

  const editableFields = [
    'name',
    'mobile',
    'email',
    'location',
    'qualification',
    'experience',
    'currentCompany',
    'currentSalary',
    'expectedSalary',
    'applyingPosition',
    'department',
    'hrRemarks',
    'joiningDate',
    'joiningStatus',
    'joiningRemarks',
  ];

  for (const field of editableFields) {
    if (req.body[field] !== undefined) {
      candidate[field] = req.body[field];
    }
  }
  if (req.body.email) candidate.email = normalizeEmail(req.body.email);
  if (req.body.mobile) candidate.normalizedMobile = normalizeMobile(req.body.mobile);
  if (req.file) {
    candidate.resume = await finalizeUploadedFile(req.file, 'resumes');
  }

  await candidate.save();

  await logAudit({
    req,
    action: 'UPDATE_CANDIDATE',
    resourceType: 'Candidate',
    resourceId: candidate._id,
  });

  res.json({ success: true, data: candidate });
});

export const updateCandidateStage = asyncHandler(async (req, res) => {
  const { newStage, remarks = '' } = req.body;
  if (!PIPELINE_STAGES.includes(newStage)) {
    throw new AppError(`Invalid pipeline stage: ${newStage}`, 400);
  }

  const candidate = await Candidate.findById(req.params.id);
  if (!candidate) throw new AppError('Candidate not found.', 404);

  const previousStage = candidate.currentStage;
  if (previousStage === newStage) {
    return res.json({ success: true, message: 'Candidate is already in this stage.', data: candidate });
  }

  // Enforce guardrails for sensitive HR approvals
  if (newStage === 'Onboarding Completed' && !candidate.convertedEmployeeId) {
    throw new AppError(
      'Cannot move directly to Onboarding Completed. Please verify onboarding documents and use "Approve Onboarding & Convert to Employee".',
      400
    );
  }

  let generatedCandidateId = null;

  // CRITICAL WORKFLOW #5: Generate Candidate ID ONLY when transitioning from New Application -> Screening (or if moving past New Application for the first time)
  // Strictly ensure: generated by backend using atomic counter, generated ONLY ONCE, NEVER on initial submission!
  if (previousStage === 'New Application' && newStage === 'Screening' && !candidate.candidateId) {
    generatedCandidateId = await generateCandidateId(new Date().getFullYear());
    candidate.candidateId = generatedCandidateId;
  } else if (previousStage === 'New Application' && newStage !== 'Rejected' && !candidate.candidateId) {
    // Require moving through Screening first so the workflow rule is respected cleanly
    throw new AppError(
      'Please move the candidate from "New Application" to "Screening" first so the unique Candidate ID (AE-CAN-YYYY-XXXX) is generated.',
      400
    );
  }

  candidate.currentStage = newStage;
  if (newStage === 'Joined') {
    candidate.joiningStatus = 'Joined';
    candidate.actualJoinedAt = candidate.actualJoinedAt || new Date();
  }
  if (remarks) {
    candidate.hrRemarks = remarks;
  }
  await candidate.save();

  // Save stage history
  await CandidateStageHistory.create({
    candidateRef: candidate._id,
    candidateId: candidate.candidateId || null,
    previousStage,
    newStage,
    updatedBy: req.user._id,
    updatedByName: req.user.name,
    updatedByRole: req.user.role,
    remarks:
      remarks ||
      (generatedCandidateId
        ? `Moved from ${previousStage} to ${newStage}. Unique Candidate ID ${generatedCandidateId} automatically generated.`
        : `Stage updated from ${previousStage} to ${newStage}.`),
    metadata: generatedCandidateId ? { generatedCandidateId } : {},
  });

  // Sync Referral record if Employee Referral
  if (candidate.source === 'Employee Referral') {
    const refUpdate = {
      currentStage: newStage,
      ...(candidate.candidateId ? { candidateId: candidate.candidateId } : {}),
    };
    if (newStage === 'Selected' || newStage === 'Joined') {
      refUpdate.rewardStatus = 'Pending';
    }
    await Referral.findOneAndUpdate({ candidateRef: candidate._id }, { $set: refUpdate });
  }

  // Trigger automated portal notifications based on stage
  const cidLabel = candidate.candidateId ? ` (${candidate.candidateId})` : '';

  if (newStage === 'Screening') {
    await notifyAllHR({
      title: 'Candidate Moved to Screening',
      message: `${candidate.name}${cidLabel} moved to Screening.${generatedCandidateId ? ` Generated ID: ${generatedCandidateId}.` : ''}`,
      type: 'screening_update',
      relatedCandidateRef: candidate._id,
      actionUrl: `/hr/candidates/${candidate._id}`,
    });
  }

  if (newStage === 'Shortlisted') {
    await notifyAgencyForCandidate({
      candidate,
      title: 'Candidate Shortlisted',
      message: `Your submitted candidate ${candidate.name}${cidLabel} has been Shortlisted for ${candidate.applyingPosition}.`,
      type: 'candidate_shortlisted',
    });
    await notifyReferrerForCandidate({
      candidate,
      title: 'Referred Candidate Shortlisted',
      message: `Good news! Your referred candidate ${candidate.name}${cidLabel} has been Shortlisted for ${candidate.applyingPosition}.`,
      type: 'candidate_shortlisted',
    });
  } else if (newStage === 'Selected') {
    await notifyAllHR({
      title: 'Candidate Selected – Offer Letter Pending',
      message: `${candidate.name}${cidLabel} has been Selected for ${candidate.applyingPosition}. Please prepare and approve the Offer Letter.`,
      type: 'candidate_selected',
      relatedCandidateRef: candidate._id,
      actionUrl: `/hr/offers?candidateId=${candidate._id}`,
    });
    await notifyAgencyForCandidate({
      candidate,
      title: 'Candidate Selected!',
      message: `Congratulations! Your submitted candidate ${candidate.name}${cidLabel} has been selected by Alpha Elevators for ${candidate.applyingPosition}. Offer letter preparation is underway.`,
      type: 'candidate_selected',
    });
    await notifyReferrerForCandidate({
      candidate,
      title: 'Referred Candidate Selected!',
      message: `Congratulations! Your referred candidate ${candidate.name}${cidLabel} has been selected by Alpha Elevators for ${candidate.applyingPosition}.`,
      type: 'candidate_selected',
    });
  } else if (newStage === 'Joined') {
    await notifyAgencyForCandidate({
      candidate,
      title: 'Candidate Joined Alpha Elevators',
      message: `Your submitted candidate ${candidate.name}${cidLabel} has officially joined Alpha Elevators.`,
      type: 'candidate_joined',
    });
    await notifyReferrerForCandidate({
      candidate,
      title: 'Referred Candidate Joined!',
      message: `Your referred candidate ${candidate.name}${cidLabel} has joined Alpha Elevators!`,
      type: 'candidate_joined',
    });
  } else if (candidate.source === 'Employee Referral') {
    await notifyReferrerForCandidate({
      candidate,
      title: `Referral Status Update: ${newStage}`,
      message: `Your referred candidate ${candidate.name}${cidLabel} moved to "${newStage}".`,
      type: 'stage_change',
    });
  } else if (candidate.source === 'Agency') {
    await notifyAgencyForCandidate({
      candidate,
      title: `Candidate Status Update: ${newStage}`,
      message: `Your submitted candidate ${candidate.name}${cidLabel} moved to "${newStage}".`,
      type: 'stage_change',
    });
  }

  await logAudit({
    req,
    action: 'UPDATE_CANDIDATE_STAGE',
    resourceType: 'Candidate',
    resourceId: candidate._id,
    details: { previousStage, newStage, generatedCandidateId, remarks },
  });

  res.json({
    success: true,
    message: generatedCandidateId
      ? `Candidate moved to Screening and assigned unique Candidate ID: ${generatedCandidateId}`
      : `Candidate stage updated to ${newStage}.`,
    generatedCandidateId,
    triggerOfferWorkflow: newStage === 'Selected',
    data: candidate,
  });
});

export const resolveDuplicate = asyncHandler(async (req, res) => {
  const { resolution, notes = '' } = req.body;
  if (!['Merged', 'Approved Separate', 'Dismissed'].includes(resolution)) {
    throw new AppError('Invalid resolution value. Use Merged, Approved Separate, or Dismissed.', 400);
  }

  const candidate = await Candidate.findById(req.params.id);
  if (!candidate) throw new AppError('Candidate not found.', 404);

  candidate.duplicateResolution = resolution;
  candidate.duplicateResolvedBy = req.user._id;
  candidate.duplicateResolvedAt = new Date();
  candidate.duplicateResolutionNotes = notes;
  if (resolution !== 'Pending Review') {
    candidate.isDuplicateFlagged = false;
  }
  if (resolution === 'Merged' && candidate.currentStage === 'New Application') {
    candidate.currentStage = 'Rejected';
    candidate.hrRemarks = `Merged as duplicate record. ${notes}`.trim();
  }
  await candidate.save();

  await logAudit({
    req,
    action: 'RESOLVE_DUPLICATE_CANDIDATE',
    resourceType: 'Candidate',
    resourceId: candidate._id,
    details: { resolution, notes },
  });

  res.json({ success: true, message: `Duplicate record marked as ${resolution}.`, data: candidate });
});
