import crypto from 'crypto';
import Onboarding from '../models/Onboarding.js';
import Candidate from '../models/Candidate.js';
import CandidateStageHistory from '../models/CandidateStageHistory.js';
import OfferLetter from '../models/OfferLetter.js';
import Employee from '../models/Employee.js';
import User from '../models/User.js';
import Referral from '../models/Referral.js';
import { ROLES } from '../config/constants.js';
import { env } from '../config/env.js';
import { AppError, asyncHandler, formatLongDate, normalizeEmail } from '../utils/helpers.js';
import { generateEmployeeId } from '../utils/idGenerator.js';
import { getCompanySettings } from '../services/settingsService.js';
import { finalizeUploadedFile } from '../services/storageService.js';
import { sendTemplatedEmail } from '../services/emailService.js';
import {
  notifyAgencyForCandidate,
  notifyAllHR,
  notifyReferrerForCandidate,
} from '../services/notificationService.js';
import { logAudit } from '../services/auditService.js';

function parseOptionalDate(val, fallback = null) {
  if (val === undefined) return fallback;
  if (val === null || val === '') return null;
  const parsed = new Date(val);
  return Number.isNaN(parsed.getTime()) ? fallback : parsed;
}

function computeOnboardingProgress(onboarding) {
  const p = onboarding.personalInfo || {};
  const b = onboarding.bankDetails || {};
  const requiredPersonal = ['fullName', 'dob', 'gender', 'mobile', 'email', 'permanentAddress', 'currentAddress'];
  const requiredBank = ['bankName', 'accountNumber', 'ifscCode'];

  let filled = 0;
  let total = requiredPersonal.length + requiredBank.length;

  for (const k of requiredPersonal) {
    if (p[k] && String(p[k]).trim() !== '') filled += 1;
  }
  for (const k of requiredBank) {
    if (b[k] && String(b[k]).trim() !== '') filled += 1;
  }

  const reqDocs = (onboarding.documents || []).filter((d) => d.required);
  total += reqDocs.length;
  for (const d of reqDocs) {
    if (d.fileUrl) filled += 1;
  }

  if (total === 0) return 0;
  return Math.min(100, Math.round((filled / total) * 100));
}

export const listOnboardings = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const filter = {};
  if (status && status !== 'all') filter.status = status;

  const onboardings = await Onboarding.find(filter)
    .sort({ createdAt: -1 })
    .populate('candidateRef', 'candidateId name email mobile applyingPosition department source agencyName currentStage joiningDate joiningStatus convertedEmployeeId')
    .populate('hrApprovedBy', 'name email')
    .populate('employeeRef', 'employeeId fullName designation department status');

  res.json({ success: true, data: onboardings });
});

export const initiateOnboarding = asyncHandler(async (req, res) => {
  const { candidateRef, reportingManager = '', workLocation = '' } = req.body;
  const candidate = await Candidate.findById(candidateRef);
  if (!candidate) throw new AppError('Candidate not found.', 404);
  if (!candidate.candidateId) {
    throw new AppError('Candidate must have a generated Candidate ID before onboarding.', 400);
  }
  if (!['Joined', 'Joining Pending', 'Offer Accepted'].includes(candidate.currentStage)) {
    throw new AppError(
      `Onboarding can only be initiated once the candidate has accepted the offer or joined (current stage: ${candidate.currentStage}).`,
      400
    );
  }

  // Confirm joining if HR initiates directly from Joining Pending
  if (candidate.currentStage !== 'Joined') {
    const prevStage = candidate.currentStage;
    candidate.currentStage = 'Joined';
    candidate.joiningStatus = 'Joined';
    candidate.actualJoinedAt = candidate.actualJoinedAt || new Date();
    await candidate.save();

    await CandidateStageHistory.create({
      candidateRef: candidate._id,
      candidateId: candidate.candidateId,
      previousStage: prevStage,
      newStage: 'Joined',
      updatedBy: req.user._id,
      updatedByName: req.user.name,
      updatedByRole: req.user.role,
      remarks: 'HR confirmed joining and initiated digital onboarding.',
    });
  }

  const settings = await getCompanySettings();
  const latestOffer = await OfferLetter.findOne({ candidateRef: candidate._id }).sort({ createdAt: -1 });
  const validityDays = settings.onboardingLinkValidityDays || 7;
  const rawToken = crypto.randomBytes(28).toString('hex');
  const tokenExpiresAt = new Date(Date.now() + validityDays * 24 * 60 * 60 * 1000);

  let onboarding = await Onboarding.findOne({ candidateRef: candidate._id });

  if (onboarding) {
    onboarding.secureToken = rawToken;
    onboarding.tokenExpiresAt = tokenExpiresAt;
    onboarding.linkSentAt = new Date();
    if (reportingManager) onboarding.employmentInfo.reportingManager = reportingManager;
    if (workLocation) onboarding.employmentInfo.workLocation = workLocation;
    await onboarding.save();
  } else {
    const docsConfig = settings.onboardingRequiredDocuments || [];
    onboarding = await Onboarding.create({
      candidateRef: candidate._id,
      candidateId: candidate.candidateId,
      secureToken: rawToken,
      tokenExpiresAt,
      linkSentAt: new Date(),
      status: 'Link Sent',
      personalInfo: {
        fullName: candidate.name,
        mobile: candidate.mobile,
        email: candidate.email,
        education1: candidate.qualification || '',
        lastWorkingCompany: candidate.currentCompany || '',
        prevTotalExp: candidate.experience ? String(candidate.experience) : '',
      },
      employmentInfo: {
        designation: latestOffer?.designation || candidate.applyingPosition,
        department: latestOffer?.department || candidate.department,
        reportingManager: reportingManager || 'Department Manager',
        dateOfJoining: candidate.actualJoinedAt || candidate.joiningDate || latestOffer?.dateOfJoining || new Date(),
        employmentType: latestOffer?.employmentType || 'Permanent',
        workLocation: workLocation || latestOffer?.jobLocation || 'Chennai',
        salaryDetails: latestOffer?.salaryStructure
          ? {
              basic: latestOffer.salaryStructure.basic || 0,
              hra: latestOffer.salaryStructure.hra || 0,
              specialAllowance: latestOffer.salaryStructure.specialAllowance || 0,
              conveyance: latestOffer.salaryStructure.conveyance || 0,
              medical: latestOffer.salaryStructure.medical || 0,
              grossMonthly: latestOffer.salaryStructure.grossMonthly || 0,
              annualCtc: latestOffer.ctc || latestOffer.salaryStructure.annualCtc || 0,
            }
          : { annualCtc: candidate.expectedSalary || 0 },
      },
      documents: docsConfig.map((d) => ({
        docType: d.docType,
        label: d.label,
        description: d.description || '',
        required: Boolean(d.required),
        verificationStatus: 'Not Uploaded',
      })),
      initiatedBy: req.user._id,
    });
    onboarding.progressPercentage = computeOnboardingProgress(onboarding);
    await onboarding.save();
  }

  const onboardingUrl = `${env.CLIENT_URL}/onboarding/${onboarding.secureToken}`;

  try {
    await sendTemplatedEmail({
      to: candidate.email,
      templateKey: 'onboarding_link',
      variables: {
        candidateName: candidate.name,
        candidateId: candidate.candidateId,
        onboardingUrl,
        expiresAt: formatLongDate(tokenExpiresAt),
      },
      relatedCandidateRef: candidate._id,
      triggeredBy: req.user._id,
    });
  } catch (err) {
    console.error('[Onboarding] Failed to email onboarding link:', err.message);
  }

  await logAudit({
    req,
    action: 'INITIATE_ONBOARDING',
    resourceType: 'Onboarding',
    resourceId: onboarding._id,
    details: { candidateId: candidate.candidateId, expiresAt: tokenExpiresAt },
  });

  res.status(201).json({
    success: true,
    message: 'Digital onboarding link generated and emailed to the candidate.',
    onboardingUrl,
    data: onboarding,
  });
});

// ================= PUBLIC SECURE-TOKEN CANDIDATE ENDPOINTS =================

export const getPublicOnboarding = asyncHandler(async (req, res) => {
  const { token } = req.params;
  const onboarding = await Onboarding.findOne({ secureToken: token });
  if (!onboarding) {
    throw new AppError('Invalid onboarding link. Please contact Alpha Elevators HR.', 404);
  }
  if (onboarding.tokenExpiresAt < new Date() && onboarding.status !== 'Completed') {
    throw new AppError('This onboarding link has expired. Please request a fresh link from Alpha Elevators HR.', 410);
  }

  const settings = await getCompanySettings();
  res.json({
    success: true,
    data: onboarding,
    customFieldsConfig: settings.onboardingCustomFields || [],
    company: {
      companyName: settings.companyName,
      legalName: settings.legalName,
      logoLightUrl: settings.logoLightUrl,
      logoDarkUrl: settings.logoDarkUrl,
      email: settings.email,
      phone: settings.phone,
    },
  });
});

export const savePublicOnboarding = asyncHandler(async (req, res) => {
  const { token } = req.params;
  const { personalInfo, bankDetails, customFields, submit = false } = req.body;

  const onboarding = await Onboarding.findOne({ secureToken: token });
  if (!onboarding) throw new AppError('Invalid onboarding link.', 404);
  if (onboarding.tokenExpiresAt < new Date()) {
    throw new AppError('This onboarding link has expired.', 410);
  }
  if (['Approved', 'Completed'].includes(onboarding.status)) {
    throw new AppError('Onboarding has already been approved and locked.', 400);
  }

  if (personalInfo) {
    const existingPersonal = onboarding.personalInfo.toObject();
    onboarding.personalInfo = {
      ...existingPersonal,
      ...personalInfo,
      panNumber:
        personalInfo.panNumber !== undefined
          ? String(personalInfo.panNumber || '').trim().toUpperCase()
          : existingPersonal.panNumber,
      dob: parseOptionalDate(personalInfo.dob, existingPersonal.dob),
      spouseDob: parseOptionalDate(personalInfo.spouseDob, existingPersonal.spouseDob),
      dateOfAnniversary: parseOptionalDate(personalInfo.dateOfAnniversary, existingPersonal.dateOfAnniversary),
      kid1Dob: parseOptionalDate(personalInfo.kid1Dob, existingPersonal.kid1Dob),
      kid2Dob: parseOptionalDate(personalInfo.kid2Dob, existingPersonal.kid2Dob),
    };
  }
  if (bankDetails) {
    onboarding.bankDetails = {
      ...onboarding.bankDetails.toObject(),
      ...bankDetails,
    };
  }
  if (customFields && typeof customFields === 'object') {
    onboarding.customFields = customFields;
  }

  onboarding.progressPercentage = computeOnboardingProgress(onboarding);

  if (submit) {
    // Validate required personal fields & required documents before final submission
    const p = onboarding.personalInfo || {};
    const missingFields = [];
    if (!p.fullName) missingFields.push('Full Name');
    if (!p.dob) missingFields.push('Date of Birth');
    if (!p.gender) missingFields.push('Gender');
    if (!p.mobile) missingFields.push('Mobile Number');
    if (!p.email) missingFields.push('Email Address');
    if (!p.permanentAddress) missingFields.push('Permanent Address');
    if (!p.currentAddress) missingFields.push('Current Address');
    if (!onboarding.bankDetails?.bankName || !onboarding.bankDetails?.accountNumber || !onboarding.bankDetails?.ifscCode) {
      missingFields.push('Bank Account Details (Bank Name, Account Number, IFSC)');
    }

    const missingDocs = onboarding.documents
      .filter((d) => d.required && !d.fileUrl)
      .map((d) => d.label);

    if (missingFields.length > 0 || missingDocs.length > 0) {
      throw new AppError(
        `Please complete all required fields before submitting. Missing: ${[...missingFields, ...missingDocs].join(', ')}`,
        400
      );
    }

    onboarding.status = 'Submitted';
    onboarding.submittedAt = new Date();
    onboarding.progressPercentage = 100;

    await notifyAllHR({
      title: 'Onboarding Form Submitted for Verification',
      message: `${onboarding.personalInfo.fullName} (${onboarding.candidateId}) submitted the digital onboarding form and documents for HR verification.`,
      type: 'onboarding_submitted',
      relatedCandidateRef: onboarding.candidateRef,
      actionUrl: '/hr/onboarding',
    });
  } else if (onboarding.status === 'Link Sent') {
    onboarding.status = 'In Progress';
  }

  await onboarding.save();

  res.json({
    success: true,
    message: submit
      ? 'Onboarding form submitted successfully! HR will verify your documents and activate your Employee ID.'
      : 'Onboarding progress saved as draft.',
    data: onboarding,
  });
});

export const uploadPublicOnboardingDocument = asyncHandler(async (req, res) => {
  const { token, docType } = req.params;
  if (!req.file) throw new AppError('Please attach a document file to upload.', 400);

  const onboarding = await Onboarding.findOne({ secureToken: token });
  if (!onboarding) throw new AppError('Invalid onboarding link.', 404);
  if (onboarding.tokenExpiresAt < new Date()) throw new AppError('Onboarding link has expired.', 410);
  if (['Approved', 'Completed'].includes(onboarding.status)) {
    throw new AppError('Onboarding is already completed and locked.', 400);
  }

  const docSlot = onboarding.documents.find((d) => d.docType === docType);
  if (!docSlot) throw new AppError(`Unknown document type: ${docType}`, 400);

  const uploaded = await finalizeUploadedFile(req.file, 'onboarding');
  docSlot.fileUrl = uploaded.url;
  docSlot.originalName = uploaded.originalName;
  docSlot.mimeType = uploaded.mimeType;
  docSlot.size = uploaded.size;
  docSlot.uploadedAt = new Date();
  docSlot.verificationStatus = 'Pending';
  docSlot.rejectionReason = '';

  if (onboarding.status === 'Link Sent' || onboarding.status === 'Changes Requested') {
    onboarding.status = 'In Progress';
  }
  onboarding.progressPercentage = computeOnboardingProgress(onboarding);
  await onboarding.save();

  res.json({
    success: true,
    message: `${docSlot.label} uploaded successfully.`,
    data: onboarding,
  });
});

// ================= HR VERIFICATION & EMPLOYEE ID CONVERSION =================

export const verifyOnboardingDocument = asyncHandler(async (req, res) => {
  const { id, docId } = req.params;
  const { verificationStatus, rejectionReason = '' } = req.body;

  if (!['Verified', 'Rejected'].includes(verificationStatus)) {
    throw new AppError('Verification status must be either "Verified" or "Rejected".', 400);
  }

  const onboarding = await Onboarding.findById(id);
  if (!onboarding) throw new AppError('Onboarding record not found.', 404);

  const docSlot = onboarding.documents.id(docId);
  if (!docSlot) throw new AppError('Document entry not found.', 404);
  if (!docSlot.fileUrl) {
    throw new AppError('Cannot verify a document that has not been uploaded yet.', 400);
  }

  docSlot.verificationStatus = verificationStatus;
  docSlot.verifiedBy = req.user._id;
  docSlot.verifiedAt = new Date();
  docSlot.rejectionReason = verificationStatus === 'Rejected' ? rejectionReason : '';

  if (verificationStatus === 'Rejected') {
    onboarding.status = 'Changes Requested';
  } else if (onboarding.status === 'Submitted') {
    onboarding.status = 'Under Verification';
  }

  await onboarding.save();

  await logAudit({
    req,
    action: 'VERIFY_ONBOARDING_DOCUMENT',
    resourceType: 'Onboarding',
    resourceId: onboarding._id,
    details: { docType: docSlot.docType, verificationStatus, rejectionReason },
  });

  res.json({
    success: true,
    message: `Document "${docSlot.label}" marked as ${verificationStatus}.`,
    data: onboarding,
  });
});

// CRITICAL WORKFLOW #11: Automatic Candidate ID -> Employee ID Conversion
export const approveOnboardingAndConvert = asyncHandler(async (req, res) => {
  const onboarding = await Onboarding.findById(req.params.id);
  if (!onboarding) throw new AppError('Onboarding record not found.', 404);

  if (onboarding.employeeIdGenerated) {
    throw new AppError(`Candidate has already been converted to Employee ID ${onboarding.employeeIdGenerated}.`, 409);
  }

  const candidate = await Candidate.findById(onboarding.candidateRef);
  if (!candidate) throw new AppError('Candidate record not found.', 404);

  // Strict enforcement of all 4 prerequisites from Section 11:
  // 1. Candidate has actually joined
  if (candidate.currentStage !== 'Joined' && candidate.joiningStatus !== 'Joined') {
    throw new AppError('Employee ID cannot be generated until the candidate has officially Joined.', 400);
  }
  // 2. Onboarding form is completed/submitted
  if (!['Submitted', 'Under Verification', 'Approved'].includes(onboarding.status)) {
    throw new AppError('Employee ID cannot be generated until the candidate completes and submits the onboarding form.', 400);
  }
  // 3. All required documents are verified by HR
  const unverifiedRequired = onboarding.documents.filter((d) => d.required && d.verificationStatus !== 'Verified');
  if (unverifiedRequired.length > 0) {
    throw new AppError(
      `All required documents must be verified by HR before generating Employee ID. Pending verification: ${unverifiedRequired
        .map((d) => d.label)
        .join(', ')}`,
      400
    );
  }

  // 4. Generate atomic unique Employee ID (AE-EMP-YYYY-XXXX) while retaining Candidate ID as historical reference!
  const year = new Date().getFullYear();
  const newEmployeeId = await generateEmployeeId(year);

  const empEmail = normalizeEmail(onboarding.personalInfo?.email || candidate.email);
  const empName = onboarding.personalInfo?.fullName || candidate.name;

  // Create Employee record linked to original Candidate & retaining historical Candidate ID
  const pInfo = onboarding.personalInfo || {};
  const employee = await Employee.create({
    employeeId: newEmployeeId,
    candidateIdRef: candidate.candidateId,
    candidateRef: candidate._id,
    fullName: empName,
    email: empEmail,
    mobile: pInfo.mobile || candidate.mobile,
    mobile2: pInfo.mobile2 || '',
    dob: pInfo.dob || null,
    gender: pInfo.gender || '',
    bloodGroup: pInfo.bloodGroup || '',
    maritalStatus: pInfo.maritalStatus || '',
    panNumber: (pInfo.panNumber || '').toUpperCase(),
    aadharNumber: pInfo.aadharNumber || '',
    uanNumber: pInfo.uanNumber || '',
    education1: pInfo.education1 || candidate.qualification || '',
    education2: pInfo.education2 || '',
    lastWorkingCompany: pInfo.lastWorkingCompany || candidate.currentCompany || '',
    prevTotalExp: pInfo.prevTotalExp || (candidate.experience ? String(candidate.experience) : ''),
    permanentAddress: pInfo.permanentAddress || '',
    currentAddress: pInfo.currentAddress || '',
    presentAddressDetails: { address1: pInfo.currentAddress || '' },
    permanentAddressDetails: { address1: pInfo.permanentAddress || '' },
    emergencyContactName: pInfo.emergencyContactName || '',
    emergencyContactPhone: pInfo.emergencyContactPhone || '',
    emergencyContactRelationship: pInfo.emergencyContactRelationship || '',
    spouseName: pInfo.spouseName || '',
    spouseDob: pInfo.spouseDob || null,
    dateOfAnniversary: pInfo.dateOfAnniversary || null,
    kid1Name: pInfo.kid1Name || '',
    kid1Dob: pInfo.kid1Dob || null,
    kid2Name: pInfo.kid2Name || '',
    kid2Dob: pInfo.kid2Dob || null,
    designation: onboarding.employmentInfo?.designation || candidate.applyingPosition,
    department: onboarding.employmentInfo?.department || candidate.department,
    reportingManager: onboarding.employmentInfo?.reportingManager || '',
    approvedByName: req.user.name || '',
    dateOfJoining: onboarding.employmentInfo?.dateOfJoining || candidate.actualJoinedAt || new Date(),
    employmentType: onboarding.employmentInfo?.employmentType || 'Permanent',
    workLocation: onboarding.employmentInfo?.workLocation || 'Chennai',
    jdId: candidate.jobId || '',
    referralSource: candidate.referredByName || candidate.agencyName || candidate.source || '',
    salaryDetails: onboarding.employmentInfo?.salaryDetails || {},
    bankDetails: onboarding.bankDetails || {},
    documents: onboarding.documents
      .filter((d) => d.fileUrl)
      .map((d) => ({
        docType: d.docType,
        label: d.label,
        fileUrl: d.fileUrl,
        originalName: d.originalName,
        verifiedAt: d.verifiedAt,
        verifiedBy: d.verifiedBy,
      })),
    status: 'Active',
    onboardingApprovedBy: req.user._id,
    onboardingApprovedAt: new Date(),
  });

  // Create Employee Portal Login Account with secure activation token
  const rawActivationToken = crypto.randomBytes(32).toString('hex');
  const hashedActivationToken = crypto.createHash('sha256').update(rawActivationToken).digest('hex');
  const tempPasswordHash = await User.hashPassword(crypto.randomBytes(16).toString('hex'));

  let empUser = await User.findOne({ email: empEmail });
  if (empUser) {
    empUser.employeeRef = employee._id;
    empUser.designation = employee.designation;
    empUser.department = employee.department;
    empUser.activationToken = hashedActivationToken;
    empUser.activationExpires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await empUser.save();
  } else {
    empUser = await User.create({
      name: empName,
      email: empEmail,
      passwordHash: tempPasswordHash,
      role: ROLES.EMPLOYEE,
      phone: employee.mobile,
      designation: employee.designation,
      department: employee.department,
      isActive: true,
      isActivated: false,
      activationToken: hashedActivationToken,
      activationExpires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      employeeRef: employee._id,
    });
  }

  employee.userRef = empUser._id;
  await employee.save();

  // Update Onboarding record
  onboarding.status = 'Completed';
  onboarding.hrApprovedBy = req.user._id;
  onboarding.hrApprovedAt = new Date();
  onboarding.employeeRef = employee._id;
  onboarding.employeeIdGenerated = newEmployeeId;
  onboarding.hrNotes = req.body.hrNotes || onboarding.hrNotes;
  await onboarding.save();

  // Update Candidate record — NEVER delete candidateId! Retain it alongside convertedEmployeeId!
  const prevStage = candidate.currentStage;
  candidate.currentStage = 'Onboarding Completed';
  candidate.convertedEmployeeRef = employee._id;
  candidate.convertedEmployeeId = newEmployeeId;
  candidate.onboardingApprovedBy = req.user._id;
  candidate.onboardingApprovedAt = new Date();
  await candidate.save();

  await CandidateStageHistory.create({
    candidateRef: candidate._id,
    candidateId: candidate.candidateId,
    previousStage: prevStage,
    newStage: 'Onboarding Completed',
    updatedBy: req.user._id,
    updatedByName: req.user.name,
    updatedByRole: req.user.role,
    remarks: `Onboarding approved by ${req.user.name}. Converted Candidate ID ${candidate.candidateId} to Employee ID ${newEmployeeId}. Account activation email sent.`,
    metadata: {
      oldCandidateId: candidate.candidateId,
      newEmployeeId,
    },
  });

  // Update Referral reward eligibility if referred
  if (candidate.source === 'Employee Referral') {
    await Referral.findOneAndUpdate(
      { candidateRef: candidate._id },
      {
        $set: {
          currentStage: 'Onboarding Completed',
          rewardEligible: true,
          rewardStatus: 'Approved',
          rewardNotes: `Converted to Employee ${newEmployeeId}. Eligible for referral reward per company policy.`,
        },
      }
    );
  }

  // Send Employee Account Activation Email
  const activationUrl = `${env.CLIENT_URL}/activate-account/${rawActivationToken}`;
  try {
    await sendTemplatedEmail({
      to: employee.email,
      templateKey: 'employee_activation',
      variables: {
        employeeName: employee.fullName,
        employeeId: newEmployeeId,
        candidateId: candidate.candidateId,
        designation: employee.designation,
        department: employee.department,
        email: employee.email,
        activationUrl,
      },
      relatedCandidateRef: candidate._id,
      triggeredBy: req.user._id,
    });
  } catch (err) {
    console.error('[Onboarding] Failed to email activation link:', err.message);
  }

  // Notifications
  await notifyAllHR({
    title: `Onboarding Completed: ${newEmployeeId}`,
    message: `${employee.fullName} (${candidate.candidateId} → ${newEmployeeId}) completed onboarding and has been converted into an Employee.`,
    type: 'onboarding_completed',
    relatedCandidateRef: candidate._id,
    actionUrl: '/hr/employees',
  });

  await notifyAgencyForCandidate({
    candidate,
    title: `Candidate Onboarding Completed`,
    message: `Your placed candidate ${candidate.name} (${candidate.candidateId}) has completed onboarding at Alpha Elevators!`,
    type: 'onboarding_completed',
  });

  await notifyReferrerForCandidate({
    candidate,
    title: `Referral Onboarding Completed!`,
    message: `Your referred candidate ${candidate.name} has completed onboarding at Alpha Elevators! Check your referral rewards dashboard.`,
    type: 'onboarding_completed',
  });

  await logAudit({
    req,
    action: 'CONVERT_CANDIDATE_TO_EMPLOYEE',
    resourceType: 'Employee',
    resourceId: employee._id,
    details: {
      oldCandidateId: candidate.candidateId,
      newEmployeeId,
      approvedBy: req.user.name,
    },
  });

  res.json({
    success: true,
    message: `Onboarding approved! Candidate ${candidate.candidateId} successfully converted to Employee ${newEmployeeId}.`,
    activationUrl,
    data: {
      employee,
      onboarding,
      candidate,
      oldCandidateId: candidate.candidateId,
      newEmployeeId,
    },
  });
});
